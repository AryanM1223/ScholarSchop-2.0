const Feedback = require('../models/feedbackModel');
const Admin = require('../models/adminModel');
const { Sequelize, Op } = require('sequelize');
const { sequelize } = require('../config/db'); // Add this import
const { activityLogger, errorLogger, logAuditAction } = require('../utils/logger');

// Public endpoint to submit feedback
exports.submitFeedback = async (req, res) => {
  try {
    const { name, email, rating, category, feedback } = req.body;

    // Validation
    if (!name || !email || !rating || !feedback) {
      return res.status(400).json({ 
        message: "Name, email, rating, and feedback are required" 
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ 
        message: "Rating must be between 1 and 5" 
      });
    }

    // Rate limiting check (optional)
    const recentFeedback = await Feedback.count({
      where: {
        email,
        createdAt: {
          [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      }
    });

    if (recentFeedback >= 5) {
      return res.status(429).json({ 
        message: "Maximum 5 feedback submissions per day allowed" 
      });
    }

    const newFeedback = await Feedback.create({
      name,
      email,
      rating,
      category: category || 'general',
      feedback,
      ipAddress: req.ip
    });

    activityLogger.info(`New feedback submitted by ${name} (${email}) with rating ${rating}`);

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully! It will be reviewed before publication.',
      feedback: {
        id: newFeedback.id,
        rating: newFeedback.rating,
        category: newFeedback.category
      }
    });

  } catch (error) {
    errorLogger.error("Error submitting feedback:", error);
    res.status(500).json({ 
      message: 'Error submitting feedback', 
      error: error.message 
    });
  }
};

// Public endpoint to get approved feedbacks
exports.getPublicFeedbacks = async (req, res) => {
  try {
    const { limit = 10, category = 'all', featured = false } = req.query;

    const whereClause = {
      status: 'approved',
      isPublic: true
    };

    if (category !== 'all') {
      whereClause.category = category;
    }

    if (featured === 'true') {
      whereClause.isFeatured = true;
    }

    const feedbacks = await Feedback.findAll({
      where: whereClause,
      attributes: ['id', 'name', 'rating', 'category', 'feedback', 'createdAt'],
      order: [
        ['isFeatured', 'DESC'],
        ['rating', 'DESC'],
        ['createdAt', 'DESC']
      ],
      limit: parseInt(limit)
    });

    res.status(200).json({
      success: true,
      feedbacks,
      count: feedbacks.length
    });

  } catch (error) {
    errorLogger.error("Error fetching public feedbacks:", error);
    res.status(500).json({ 
      message: 'Error fetching feedbacks', 
      error: error.message 
    });
  }
};

// Admin: Get all feedbacks with filters
exports.getAllFeedbacks = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status = 'all', 
      category = 'all',
      rating = 'all',
      sortBy = 'createdAt',
      order = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    const whereClause = {};

    if (status !== 'all') {
      whereClause.status = status;
    }

    if (category !== 'all') {
      whereClause.category = category;
    }

    if (rating !== 'all') {
      whereClause.rating = parseInt(rating);
    }

    const { count, rows: feedbacks } = await Feedback.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      include: [{
        model: Admin,
        as: 'reviewer',
        attributes: ['id', 'username'],
        required: false
      }],
      order: [[sortBy, order]]
    });

    // Audit Log
    await logAuditAction(
      req.admin.id,
      req.admin.username,
      'VIEW_FEEDBACKS',
      `Admin '${req.admin.username}' viewed feedbacks list. Filters: Status: ${status}, Category: ${category}, Rating: ${rating}. Fetched ${feedbacks.length} out of ${count} total.`,
      'LOW',
      req.ip
    );

    res.status(200).json({
      success: true,
      feedbacks,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalFeedbacks: count,
        hasNext: offset + feedbacks.length < count,
        hasPrev: page > 1
      }
    });

  } catch (error) {
    errorLogger.error(`Error fetching feedbacks for admin ${req.admin.username}:`, error);
    res.status(500).json({ 
      message: 'Error fetching feedbacks', 
      error: error.message 
    });
  }
};

// Admin: Get feedback by ID
exports.getFeedbackById = async (req, res) => {
  try {
    const { id } = req.params;

    const feedback = await Feedback.findByPk(id, {
      include: [{
        model: Admin,
        as: 'reviewer',
        attributes: ['id', 'username'],
        required: false
      }]
    });

    if (!feedback) {
      await logAuditAction(
        req.admin.id,
        req.admin.username,
        'VIEW_FEEDBACK_DETAILS_FAIL',
        `Admin '${req.admin.username}' attempted to view non-existent feedback ID: ${id}`,
        'HIGH',
        req.ip
      );
      return res.status(404).json({ message: 'Feedback not found' });
    }

    await logAuditAction(
      req.admin.id,
      req.admin.username,
      'VIEW_FEEDBACK_DETAILS',
      `Admin '${req.admin.username}' viewed feedback details ID: ${id}. Status: ${feedback.status}, Rating: ${feedback.rating}`,
      'LOW',
      req.ip
    );

    res.status(200).json({
      success: true,
      feedback
    });

  } catch (error) {
    errorLogger.error(`Error fetching feedback ${req.params.id} for admin ${req.admin.username}:`, error);
    res.status(500).json({ 
      message: 'Error fetching feedback', 
      error: error.message 
    });
  }
};

// Admin: Approve feedback
exports.approveFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { isPublic = true, isFeatured = false, adminNotes = '' } = req.body;

    const feedback = await Feedback.findByPk(id);

    if (!feedback) {
      await logAuditAction(
        req.admin.id,
        req.admin.username,
        'ATTEMPT_APPROVE_FEEDBACK',
        `Admin '${req.admin.username}' attempted to approve non-existent feedback ID: ${id}`,
        'HIGH',
        req.ip
      );
      return res.status(404).json({ message: 'Feedback not found' });
    }

    if (feedback.status !== 'pending') {
      await logAuditAction(
        req.admin.id,
        req.admin.username,
        'ATTEMPT_APPROVE_FEEDBACK_FAIL',
        `Admin '${req.admin.username}' attempted to approve feedback ID: ${id} which is already ${feedback.status}`,
        'MEDIUM',
        req.ip
      );
      return res.status(400).json({ 
        message: `Feedback is already ${feedback.status}` 
      });
    }

    await feedback.update({
      status: 'approved',
      isPublic,
      isFeatured,
      reviewedBy: req.admin.id,
      reviewedAt: new Date(),
      adminNotes
    });

    await logAuditAction(
      req.admin.id,
      req.admin.username,
      'FEEDBACK_APPROVED',
      `Approved feedback ID: ${id} from ${feedback.name}. Rating: ${feedback.rating}. Public: ${isPublic}, Featured: ${isFeatured}`,
      'MEDIUM',
      req.ip
    );

    res.status(200).json({
      success: true,
      message: 'Feedback approved successfully',
      feedback: {
        id: feedback.id,
        status: feedback.status,
        isPublic,
        isFeatured
      }
    });

  } catch (error) {
    errorLogger.error(`Error approving feedback ${req.params.id} by admin ${req.admin.username}:`, error);
    res.status(500).json({ 
      message: 'Error approving feedback', 
      error: error.message 
    });
  }
};

// Admin: Reject feedback
exports.rejectFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminNotes = '' } = req.body;

    const feedback = await Feedback.findByPk(id);

    if (!feedback) {
      await logAuditAction(
        req.admin.id,
        req.admin.username,
        'ATTEMPT_REJECT_FEEDBACK',
        `Admin '${req.admin.username}' attempted to reject non-existent feedback ID: ${id}`,
        'HIGH',
        req.ip
      );
      return res.status(404).json({ message: 'Feedback not found' });
    }

    if (feedback.status !== 'pending') {
      return res.status(400).json({ 
        message: `Feedback is already ${feedback.status}` 
      });
    }

    await feedback.update({
      status: 'rejected',
      isPublic: false,
      isFeatured: false,
      reviewedBy: req.admin.id,
      reviewedAt: new Date(),
      adminNotes
    });

    await logAuditAction(
      req.admin.id,
      req.admin.username,
      'FEEDBACK_REJECTED',
      `Rejected feedback ID: ${id} from ${feedback.name}. Reason: ${adminNotes || 'No reason provided'}`,
      'MEDIUM',
      req.ip
    );

    res.status(200).json({
      success: true,
      message: 'Feedback rejected successfully'
    });

  } catch (error) {
    errorLogger.error(`Error rejecting feedback ${req.params.id} by admin ${req.admin.username}:`, error);
    res.status(500).json({ 
      message: 'Error rejecting feedback', 
      error: error.message 
    });
  }
};

// Admin: Toggle featured status
exports.toggleFeatured = async (req, res) => {
  try {
    const { id } = req.params;

    const feedback = await Feedback.findByPk(id);

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    if (feedback.status !== 'approved') {
      return res.status(400).json({ 
        message: 'Only approved feedback can be featured' 
      });
    }

    await feedback.update({
      isFeatured: !feedback.isFeatured
    });

    await logAuditAction(
      req.admin.id,
      req.admin.username,
      'FEEDBACK_FEATURED_TOGGLED',
      `${feedback.isFeatured ? 'Featured' : 'Unfeatured'} feedback ID: ${id} from ${feedback.name}`,
      'LOW',
      req.ip
    );

    res.status(200).json({
      success: true,
      message: `Feedback ${feedback.isFeatured ? 'featured' : 'unfeatured'} successfully`,
      isFeatured: feedback.isFeatured
    });

  } catch (error) {
    errorLogger.error(`Error toggling featured status for feedback ${req.params.id}:`, error);
    res.status(500).json({ 
      message: 'Error updating feedback', 
      error: error.message 
    });
  }
};

// Admin: Delete feedback
exports.deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = '' } = req.body;

    const feedback = await Feedback.findByPk(id);

    if (!feedback) {
      await logAuditAction(
        req.admin.id,
        req.admin.username,
        'ATTEMPT_DELETE_FEEDBACK',
        `Admin '${req.admin.username}' attempted to delete non-existent feedback ID: ${id}`,
        'HIGH',
        req.ip
      );
      return res.status(404).json({ message: 'Feedback not found' });
    }

    const feedbackData = {
      name: feedback.name,
      email: feedback.email,
      rating: feedback.rating
    };

    await feedback.destroy();

    await logAuditAction(
      req.admin.id,
      req.admin.username,
      'FEEDBACK_DELETED',
      `Deleted feedback ID: ${id} from ${feedbackData.name} (${feedbackData.email}). Rating: ${feedbackData.rating}. Reason: ${reason || 'No reason provided'}`,
      'HIGH',
      req.ip
    );

    res.status(200).json({
      success: true,
      message: 'Feedback deleted successfully'
    });

  } catch (error) {
    errorLogger.error(`Error deleting feedback ${req.params.id} by admin ${req.admin.username}:`, error);
    res.status(500).json({ 
      message: 'Error deleting feedback', 
      error: error.message 
    });
  }
};

// Admin: Get feedback analytics
exports.getFeedbackAnalytics = async (req, res) => {
  try {
    const totalFeedbacks = await Feedback.count();
    const pendingFeedbacks = await Feedback.count({ where: { status: 'pending' } });
    const approvedFeedbacks = await Feedback.count({ where: { status: 'approved' } });
    const rejectedFeedbacks = await Feedback.count({ where: { status: 'rejected' } });
    const featuredFeedbacks = await Feedback.count({ where: { isFeatured: true } });

    // Rating distribution
    const ratingStats = await Feedback.findAll({
      attributes: [
        'rating',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      group: ['rating'],
      raw: true
    });

    // Category distribution
    const categoryStats = await Feedback.findAll({
      attributes: [
        'category',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      group: ['category'],
      raw: true
    });

    // Average rating
    const avgRating = await Feedback.findOne({
      attributes: [[Sequelize.fn('AVG', Sequelize.col('rating')), 'average']],
      where: { status: 'approved' },
      raw: true
    });

    const analytics = {
      totalFeedbacks,
      pendingFeedbacks,
      approvedFeedbacks,
      rejectedFeedbacks,
      featuredFeedbacks,
      averageRating: parseFloat(avgRating.average || 0).toFixed(2),
      ratingDistribution: ratingStats,
      categoryDistribution: categoryStats,
      approvalRate: totalFeedbacks > 0 ? ((approvedFeedbacks / totalFeedbacks) * 100).toFixed(2) : 0
    };

    await logAuditAction(
      req.admin.id,
      req.admin.username,
      'VIEW_FEEDBACK_ANALYTICS',
      `Admin '${req.admin.username}' viewed feedback analytics. Total: ${totalFeedbacks}, Pending: ${pendingFeedbacks}, Approved: ${approvedFeedbacks}`,
      'LOW',
      req.ip
    );

    res.status(200).json({
      success: true,
      analytics
    });

  } catch (error) {
    errorLogger.error(`Error fetching feedback analytics for admin ${req.admin.username}:`, error);
    res.status(500).json({ 
      message: 'Error fetching feedback analytics', 
      error: error.message 
    });
  }
};

// Admin: Bulk operations
exports.bulkApproveFeedbacks = async (req, res) => {
  try {
    const { feedbackIds, isPublic = true } = req.body;

    if (!feedbackIds || !Array.isArray(feedbackIds) || feedbackIds.length === 0) {
      return res.status(400).json({ message: 'Feedback IDs array is required' });
    }

    const feedbacks = await Feedback.findAll({
      where: { 
        id: { [Op.in]: feedbackIds },
        status: 'pending'
      }
    });

    if (feedbacks.length === 0) {
      return res.status(404).json({ message: 'No pending feedbacks found to approve' });
    }

    await Feedback.update(
      { 
        status: 'approved',
        isPublic,
        reviewedBy: req.admin.id,
        reviewedAt: new Date()
      },
      { where: { id: { [Op.in]: feedbackIds }, status: 'pending' } }
    );

    await logAuditAction(
      req.admin.id,
      req.admin.username,
      'BULK_APPROVE_FEEDBACKS',
      `Bulk approved ${feedbacks.length} feedbacks. IDs: ${feedbackIds.join(', ')}`,
      'MEDIUM',
      req.ip
    );

    res.status(200).json({
      success: true,
      message: `Successfully approved ${feedbacks.length} feedbacks`,
      approvedCount: feedbacks.length
    });

  } catch (error) {
    errorLogger.error(`Error bulk approving feedbacks by admin ${req.admin.username}:`, error);
    res.status(500).json({ 
      message: 'Error bulk approving feedbacks', 
      error: error.message 
    });
  }
};
