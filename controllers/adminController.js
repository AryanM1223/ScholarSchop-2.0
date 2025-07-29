const Admin = require('../models/adminModel');
const sendAdminToken = require('../utils/adminJwtToken');
const bcrypt = require('bcrypt');
const { Sequelize, Op } = require('sequelize');
const { errorLogger, activityLogger } = require('../utils/logger');
const User = require('../models/userModel');
const Item = require('../models/itemModel');
const Report = require('../models/reportModel');
const SystemSettings = require('../models/systemSettingsModel');
//const AuditLog = require('../models/auditLogModel'); 

// Helper function to get a specific setting
const getSetting = async (settingName, defaultValue) => {
  try {
      const setting = await SystemSettings.findOne({ where: { name: settingName } });
      return setting ? JSON.parse(setting.value) : defaultValue;
  } catch (error) {
      errorLogger.error(`Error fetching setting ${settingName}:`, error);
      return defaultValue;
  }
};


exports.registerAdmin = async (req, res) => {
  const { username, email, password, roleLevel } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ message: "Username, email, and password are required" });
  }

  try {
    const existingAdmin = await Admin.findOne({
      where: {
        [Sequelize.Op.or]: [{ email }, { username }]
      }
    });

    if (existingAdmin) {
      return res.status(400).json({ message: 'Admin with this email or username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newAdmin = await Admin.create({
      username,
      email,
      password: hashedPassword,
      roleLevel: roleLevel || 'analyst'
    });

    activityLogger.info(`New admin registered: ${username} with role: ${roleLevel || 'analyst'}`);
    sendAdminToken(newAdmin, 201, res);
    
  } catch (error) {
    errorLogger.error("Error registering admin:", error);
    return res.status(500).json({ message: 'Error registering admin', error: error.message });
  }
};

exports.loginAdmin = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const admin = await Admin.findOne({ where: { email } });

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const isPasswordValid = await bcrypt.compare(password, admin.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid Password" });
    }

    sendAdminToken(admin, 200, res);
    activityLogger.info(`Admin login successful: ${admin.username}`);
  } catch (error) {
    errorLogger.error("An error occurred during admin login:", error);
    return res.status(500).json({ message: "An error has occurred", error });
  }
};

exports.logoutAdmin = async (req, res) => {
  try {
    await Admin.update(
      { refreshToken: null }, 
      { where: { id: req.admin.id } }
    );

    res.clearCookie('adminRefreshToken');
    
    res.status(200).json({
      success: true,
      message: 'Admin logged out successfully'
    });

    activityLogger.info(`Admin logout: ${req.admin.username}`);
  } catch (error) {
    errorLogger.error("Error during admin logout:", error);
    return res.status(500).json({ message: 'Error logging out', error });
  }
};

exports.getAdminProfile = async (req, res) => {
  try {
    const admin = await Admin.findByPk(req.admin.id, {
      attributes: { exclude: ['password', 'refreshToken'] }
    });

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    res.status(200).json({
      success: true,
      admin
    });
  } catch (error) {
    errorLogger.error("Error fetching admin profile:", error);
    return res.status(500).json({ message: 'Error fetching profile', error });
  }
};

exports.updateAdminProfile = async (req, res) => {
  try {
    const { username, email, notificationPreferences } = req.body;
    const adminId = req.admin.id;

    activityLogger.info(`Admin ${req.admin.username} updating profile`);

    const updateData = {};
    if (username) updateData.username = username;
    if (email) updateData.email = email;
    if (notificationPreferences) updateData.notificationPreferences = notificationPreferences;

    await Admin.update(updateData, { where: { id: adminId } });

    const updatedAdmin = await Admin.findByPk(adminId, {
      attributes: { exclude: ['password', 'refreshToken'] }
    });

    activityLogger.info(`Admin ${req.admin.username} successfully updated profile`);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      admin: updatedAdmin
    });
  } catch (error) {
    errorLogger.error(`Error updating admin profile for ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error updating profile', error: error.message });
  }
};

// User Management APIs
exports.getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', isVerified = 'all' } = req.query;
    const offset = (page - 1) * limit;

    activityLogger.info(`Admin ${req.admin.username} requesting users list - Page: ${page}, Limit: ${limit}, Search: '${search}', IsVerified: ${isVerified}`);

    const whereClause = {
      ...(search && {
        [Op.or]: [
          { userName: { [Op.iLike]: `%${search}%` } },
          { email: { [Op.iLike]: `%${search}%` } }
        ]
      }),
      ...(isVerified !== 'all' && { isVerified: isVerified === 'true' })
    };

    const { count, rows: users } = await User.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: { exclude: ['password', 'refreshToken'] },
      order: [['createdAt', 'DESC']]
    });

    activityLogger.info(`Admin ${req.admin.username} successfully fetched ${users.length} users out of ${count} total users`);

    res.status(200).json({
      success: true,
      users,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalUsers: count,
        hasNext: offset + users.length < count,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    errorLogger.error(`Error fetching users for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error fetching users', error: error.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    
    activityLogger.info(`Admin ${req.admin.username} requesting details for user ID: ${id}`);

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password', 'refreshToken'] },
      include: [
        {
          model: Item,
          attributes: ['id', 'title', 'isAvailable', 'createdAt']
        }
      ]
    });

    if (!user) {
      activityLogger.info(`Admin ${req.admin.username} attempted to view non-existent user ID: ${id}`);
      return res.status(404).json({ message: "User not found" });
    }

    activityLogger.info(`Admin ${req.admin.username} successfully viewed user ${user.userName} (ID: ${id}) with ${user.Items?.length || 0} items`);

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    errorLogger.error(`Error fetching user ${req.params.id} for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error fetching user', error: error.message });
  }
};

exports.verifyUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { isVerified } = req.body;

    activityLogger.info(`Admin ${req.admin.username} attempting to ${isVerified ? 'verify' : 'unverify'} user ID: ${id}`);

    const user = await User.findByPk(id);
    if (!user) {
      activityLogger.info(`Admin ${req.admin.username} attempted to verify non-existent user ID: ${id}`);
      return res.status(404).json({ message: "User not found" });
    }

    const previousStatus = user.isVerified;
    await user.update({ isVerified: isVerified });

    activityLogger.info(`Admin ${req.admin.username} successfully ${isVerified ? 'verified' : 'unverified'} user ${user.userName} (ID: ${id}). Previous status: ${previousStatus}`);

    res.status(200).json({
      success: true,
      message: `User ${isVerified ? 'verified' : 'unverified'} successfully`,
      user: {
        id: user.id,
        userName: user.userName,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    errorLogger.error(`Error updating user verification for user ${req.params.id} by admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error updating user verification', error: error.message });
  }
};

// Item Management APIs
exports.getAllItems = async (req, res) => {
  try {
    const { page = 1, limit = 10, isAvailable = 'all', category = 'all' } = req.query;
    const offset = (page - 1) * limit;

    activityLogger.info(`Admin ${req.admin.username} requesting items list - Page: ${page}, Limit: ${limit}, IsAvailable: ${isAvailable}, Category: ${category}`);

    const whereClause = {};
    if (isAvailable !== 'all') {
      whereClause.isAvailable = isAvailable === 'true';
    }
    if (category !== 'all') {
      whereClause.category = category;
    }

    const { count, rows: items } = await Item.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      include: [
        {
          model: User,
          attributes: ['id', 'userName', 'email']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    activityLogger.info(`Admin ${req.admin.username} successfully fetched ${items.length} items out of ${count} total items`);

    res.status(200).json({
      success: true,
      items,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        hasNext: offset + items.length < count,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    errorLogger.error(`Error fetching items for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error fetching items', error: error.message });
  }
};

exports.banItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    activityLogger.info(`Admin ${req.admin.username} attempting to ban item ID: ${id}${reason ? ` with reason: ${reason}` : ''}`);

    const item = await Item.findByPk(id, {
      include: [{ model: User, attributes: ['userName', 'email'] }]
    });

    if (!item) {
      activityLogger.info(`Admin ${req.admin.username} attempted to ban non-existent item ID: ${id}`);
      return res.status(404).json({ message: "Item not found" });
    }

    const previousStatus = item.isAvailable;
    await item.update({ 
      isAvailable: false,
      ...(reason && { adminNotes: reason })
    });

    activityLogger.info(`Admin ${req.admin.username} successfully banned item '${item.title}' (ID: ${id}) by user ${item.User?.userName}. Previous status: ${previousStatus}${reason ? `. Reason: ${reason}` : ''}`);

    res.status(200).json({
      success: true,
      message: 'Item banned successfully',
      item: {
        id: item.id,
        title: item.title,
        isAvailable: item.isAvailable,
        adminNotes: item.adminNotes
      }
    });
  } catch (error) {
    errorLogger.error(`Error banning item ${req.params.id} by admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error banning item', error: error.message });
  }
};

exports.unbanItem = async (req, res) => {
  try {
    const { id } = req.params;

    activityLogger.info(`Admin ${req.admin.username} attempting to unban item ID: ${id}`);

    const item = await Item.findByPk(id, {
      include: [{ model: User, attributes: ['userName', 'email'] }]
    });

    if (!item) {
      activityLogger.info(`Admin ${req.admin.username} attempted to unban non-existent item ID: ${id}`);
      return res.status(404).json({ message: "Item not found" });
    }

    await item.update({ 
      isAvailable: true,
      adminNotes: null
    });

    activityLogger.info(`Admin ${req.admin.username} successfully unbanned item '${item.title}' (ID: ${id}) by user ${item.User?.userName}`);

    res.status(200).json({
      success: true,
      message: 'Item unbanned successfully',
      item: {
        id: item.id,
        title: item.title,
        isAvailable: item.isAvailable
      }
    });
  } catch (error) {
    errorLogger.error(`Error unbanning item ${req.params.id} by admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error unbanning item', error: error.message });
  }
};

exports.deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    activityLogger.info(`Admin ${req.admin.username} attempting to delete item ID: ${id}${reason ? ` with reason: ${reason}` : ''}`);

    const item = await Item.findByPk(id, {
      include: [{ model: User, attributes: ['userName'] }]
    });

    if (!item) {
      activityLogger.info(`Admin ${req.admin.username} attempted to delete non-existent item ID: ${id}`);
      return res.status(404).json({ message: "Item not found" });
    }

    const itemTitle = item.title;
    const itemOwner = item.User?.userName;
    await item.destroy();

    activityLogger.info(`Admin ${req.admin.username} successfully deleted item '${itemTitle}' (ID: ${id}) by user ${itemOwner}. Reason: ${reason || 'No reason provided'}`);

    res.status(200).json({
      success: true,
      message: 'Item deleted successfully',
      reason: reason || 'No reason provided'
    });
  } catch (error) {
    errorLogger.error(`Error deleting item ${req.params.id} by admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error deleting item', error: error.message });
  }
};

exports.getItemAnalytics = async (req, res) => {
  try {
    activityLogger.info(`Admin ${req.admin.username} requesting item analytics`);

    const totalItems = await Item.count();
    const availableItems = await Item.count({ where: { isAvailable: true } });
    const unavailableItems = await Item.count({ where: { isAvailable: false } });

    const recentItems = await Item.count({
      where: {
        createdAt: {
          [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        }
      }
    });

    const categoryStats = await Item.findAll({
      attributes: [
        'category',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where: { isAvailable: true },
      group: ['category'],
      raw: true
    });

    const analytics = {
      totalItems,
      availableItems,
      unavailableItems,
      recentItems,
      categoryStats
    };

    activityLogger.info(`Admin ${req.admin.username} successfully accessed item analytics - Total: ${totalItems}, Available: ${availableItems}, Unavailable: ${unavailableItems}, Recent: ${recentItems}`);

    res.status(200).json({
      success: true,
      analytics
    });
  } catch (error) {
    errorLogger.error(`Error fetching item analytics for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error fetching item analytics', error: error.message });
  }
};



exports.getAllReports = async (req, res) => {
  try {
      const { page = 1, limit = 10, sortBy = 'createdAt', order = 'DESC', status = 'all' } = req.query;
      const offset = (parseInt(page) - 1) * parseInt(limit);

      activityLogger.info(`Admin ${req.admin.username} requesting reports list - Page: ${page}, Status: ${status}`);

      const reviewDeadlineHours = await getSetting('reportReviewDeadline', 48);
      const deadlineDate = new Date(Date.now() - reviewDeadlineHours * 60 * 60 * 1000);

      const whereClause = {};
      if (status && status !== 'all') {
          whereClause.status = status;
      }

      const { count, rows: reports } = await Report.findAndCountAll({
          where: whereClause,
          limit: parseInt(limit),
          offset: parseInt(offset),
          include: [
              {
                  model: User,
                  as: 'reporter', // This alias is for Report.userId, it's correct
                  attributes: ['id', 'userName', 'email']
              },
              {
                  model: Item,
                  attributes: ['id', 'title', 'category', 'isAvailable'],
                  include: [{
                      model: User,
                      // REMOVE 'as: 'Owner',' from here
                      attributes: ['id', 'userName']
                  }]
              },
              {
                  model: Report.associations.resolver.target,
                  as: 'resolver', // This alias is for Report.resolvedBy, it's correct
                  attributes: ['id', 'username'],
                  required: false
              }
          ],
          order: [[sortBy, order]]
      });

      const reportsWithDeadline = reports.map(report => {
          const isPastDeadline = report.status === 'pending' && report.createdAt < deadlineDate;
          const hoursRemaining = report.resolvedAt ? null : Math.max(0, Math.floor((new Date(report.createdAt).getTime() + reviewDeadlineHours * 60 * 60 * 1000 - Date.now()) / (1000 * 60 * 60)));

          return {
              ...report.toJSON(),
              isPastDeadline,
              hoursRemaining
          };
      });

      activityLogger.info(`Admin ${req.admin.username} fetched ${reports.length} reports out of ${count} total`);

      res.status(200).json({
          success: true,
          reports: reportsWithDeadline,
          pagination: {
              currentPage: parseInt(page),
              totalPages: Math.ceil(count / parseInt(limit)),
              totalReports: count,
              hasNext: offset + reports.length < count,
              hasPrev: parseInt(page) > 1
          },
          deadlineInfo: {
              reviewDeadlineHours,
              deadlineDate
          }
      });
  } catch (error) {
      errorLogger.error(`Error fetching reports for admin ${req.admin.username}:`, error);
      res.status(500).json({ message: 'Error fetching reports', error: error.message });
  }
};

exports.getReportById = async (req, res) => {
  try {
      const { id } = req.params;

      activityLogger.info(`Admin ${req.admin.username} requesting report ID: ${id}`);

      const report = await Report.findByPk(id, {
          include: [
              {
                  model: User,
                  as: 'reporter', 
                  attributes: ['id', 'userName', 'email', 'isVerified']
              },
              {
                  model: Item,
                  attributes: ['id', 'title', 'description', 'category', 'isAvailable'],
                  include: [{
                      model: User,
                      attributes: ['id', 'userName', 'email']
                  }]
              },
              {
                  model: Report.associations.resolver.target,
                  as: 'resolver', 
                  attributes: ['id', 'username'],
                  required: false
              }
          ]
      });

      if (!report) {
          return res.status(404).json({ message: 'Report not found' });
      }

      activityLogger.info(`Admin ${req.admin.username} viewed report ${id}`);

      res.status(200).json({
          success: true,
          report
      });
  } catch (error) {
      errorLogger.error(`Error fetching report ${req.params.id} for admin ${req.admin.username}:`, error);
      res.status(500).json({ message: 'Error fetching report', error: error.message });
  }
};

exports.resolveReport = async (req, res) => {
  try {
      const { id } = req.params;
      const { action, notes } = req.body;

      if (!req.admin || !req.admin.id) {
          return res.status(401).json({ message: 'Unauthorized: Admin ID not found in request.' });
      }

      activityLogger.info(`Admin ${req.admin.username} resolving report ${id} with action: ${action}`);

      const report = await Report.findByPk(id, {
          
          include: [{ model: Item, attributes: ['id', 'userId'] }] // Simplified Item attributes
      });
      if (!report) {
          return res.status(404).json({ message: 'Report not found' });
      }

      if (report.status !== 'pending') {
          return res.status(400).json({ message: `Report already ${report.status}.` });
      }

      await report.update({
          status: 'resolved',
          resolvedBy: req.admin.id,
          resolvedAt: new Date(),
          adminNotes: notes,
          action: action || 'none'
      });

      if (action === 'item_banned') {
          await Item.update(
              { isAvailable: false }, // No adminNotes on Item as per your request
              { where: { id: report.itemId } }
          );
      }

      activityLogger.info(`Admin ${req.admin.username} resolved report ${id} with action: ${action}`);

      res.status(200).json({
          success: true,
          message: 'Report resolved successfully',
          report
      });
  } catch (error) {
      errorLogger.error(`Error resolving report ${req.params.id} by admin ${req.admin.username}:`, error);
      res.status(500).json({ message: 'Error resolving report', error: error.message });
  }
};

exports.dismissReport = async (req, res) => {
  try {
      const { id } = req.params;
      const { notes } = req.body;

      if (!req.admin || !req.admin.id) {
          return res.status(401).json({ message: 'Unauthorized: Admin ID not found in request.' });
      }

      activityLogger.info(`Admin ${req.admin.username} dismissing report ${id}`);

      const report = await Report.findByPk(id); // No need for Item include here if not using Item data
      if (!report) {
          return res.status(404).json({ message: 'Report not found' });
      }

      if (report.status !== 'pending') {
          return res.status(400).json({ message: `Report already ${report.status}.` });
      }

      await report.update({
          status: 'dismissed',
          resolvedBy: req.admin.id,
          resolvedAt: new Date(),
          adminNotes: notes,
          action: 'none'
      });

      activityLogger.info(`Admin ${req.admin.username} dismissed report ${id}`);

      res.status(200).json({
          success: true,
          message: 'Report dismissed successfully'
      });
  } catch (error) {
      errorLogger.error(`Error dismissing report ${req.params.id} by admin ${req.admin.username}:`, error);
      res.status(500).json({ message: 'Error dismissing report', error: error.message });
  }
};

// Advanced Analytics
exports.getAdvancedAnalytics = async (req, res) => {
  try {
    const { startDate, endDate, granularity = 'day' } = req.query;
    
    activityLogger.info(`Admin ${req.admin.username} requesting advanced analytics from ${startDate} to ${endDate}`);

    const dateFilter = {};
    if (startDate && endDate) {
      dateFilter.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    // User growth analytics
    const userGrowth = await User.findAll({
      attributes: [
        [Sequelize.fn('DATE_TRUNC', granularity, Sequelize.col('createdAt')), 'date'],
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where: dateFilter,
      group: [Sequelize.fn('DATE_TRUNC', granularity, Sequelize.col('createdAt'))],
      order: [[Sequelize.fn('DATE_TRUNC', granularity, Sequelize.col('createdAt')), 'ASC']],
      raw: true
    });

    // Item submission analytics
    const itemSubmissions = await Item.findAll({
      attributes: [
        [Sequelize.fn('DATE_TRUNC', granularity, Sequelize.col('createdAt')), 'date'],
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where: dateFilter,
      group: [Sequelize.fn('DATE_TRUNC', granularity, Sequelize.col('createdAt'))],
      order: [[Sequelize.fn('DATE_TRUNC', granularity, Sequelize.col('createdAt')), 'ASC']],
      raw: true
    });

    // Report analytics (simplified without status grouping)
    const reportStats = await Report.findAll({
      attributes: [
        [Sequelize.fn('DATE_TRUNC', granularity, Sequelize.col('createdAt')), 'date'],
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where: dateFilter,
      group: [Sequelize.fn('DATE_TRUNC', granularity, Sequelize.col('createdAt'))],
      order: [[Sequelize.fn('DATE_TRUNC', granularity, Sequelize.col('createdAt')), 'ASC']],
      raw: true
    });

    // Category distribution
    const categoryDistribution = await Item.findAll({
      attributes: [
        'category',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where: { isAvailable: true },
      group: ['category'],
      raw: true
    });

    const analytics = {
      userGrowth,
      itemSubmissions,
      reportStats,
      categoryDistribution,
      dateRange: { startDate, endDate },
      granularity
    };

    res.status(200).json({
      success: true,
      analytics
    });
  } catch (error) {
    errorLogger.error(`Error fetching advanced analytics for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error fetching advanced analytics', error: error.message });
  }
};

exports.exportAnalytics = async (req, res) => {
  try {
    const { format = 'json', dataType, startDate, endDate } = req.body;

    activityLogger.info(`Admin ${req.admin.username} exporting ${dataType} analytics in ${format} format`);

    let data = {};
    const dateFilter = startDate && endDate ? {
      createdAt: { [Op.between]: [new Date(startDate), new Date(endDate)] }
    } : {};

    switch (dataType) {
      case 'users':
        data = await User.findAll({
          where: dateFilter,
          attributes: { exclude: ['password', 'refreshToken'] }
        });
        break;
      case 'items':
        data = await Item.findAll({
          where: dateFilter,
          include: [{ model: User, attributes: ['userName'] }]
        });
        break;
      case 'reports':
        data = await Report.findAll({
          where: dateFilter,
          include: [
            { model: User, attributes: ['userName'] },
            { model: Item, attributes: ['title'] }
          ]
        });
        break;
    }

    res.status(200).json({
      success: true,
      data,
      exportInfo: {
        format,
        dataType,
        dateRange: { startDate, endDate },
        recordCount: data.length,
        exportedAt: new Date()
      }
    });
  } catch (error) {
    errorLogger.error(`Error exporting analytics for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error exporting analytics', error: error.message });
  }
};

// Admin Management
exports.getAllAdmins = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    activityLogger.info(`Super Admin ${req.admin.username} requesting admins list`);

    const { count, rows: admins } = await Admin.findAndCountAll({
      where: { id: { [Op.ne]: req.admin.id } }, // Exclude current admin
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: { exclude: ['password', 'refreshToken'] },
      order: [['createdAt', 'DESC']]
    });

    res.status(200).json({
      success: true,
      admins,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalAdmins: count
      }
    });
  } catch (error) {
    errorLogger.error(`Error fetching admins for super admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error fetching admins', error: error.message });
  }
};

exports.createAdmin = async (req, res) => {
  try {
    const { username, email, password, roleLevel } = req.body;

    // Validate required fields
    if (!username || !email || !password) {
      return res.status(400).json({ 
        message: "Username, email, and password are required",
        missing: {
          username: !username,
          email: !email,
          password: !password
        }
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long" });
    }

    activityLogger.info(`Super Admin ${req.admin.username} creating new admin: ${username}`);

    const existingAdmin = await Admin.findOne({
      where: { [Op.or]: [{ email }, { username }] }
    });

    if (existingAdmin) {
      return res.status(400).json({ message: 'Admin with this email or username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const newAdmin = await Admin.create({
      username,
      email,
      password: hashedPassword,
      roleLevel: roleLevel || 'analyst',
      isActive: true // Ensure new admins are active by default
    });

    activityLogger.info(`Super Admin ${req.admin.username} created new admin: ${username} with role: ${roleLevel}`);

    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      admin: {
        id: newAdmin.id,
        username: newAdmin.username,
        email: newAdmin.email,
        roleLevel: newAdmin.roleLevel,
        isActive: newAdmin.isActive
      }
    });
  } catch (error) {
    errorLogger.error(`Error creating admin by super admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error creating admin', error: error.message });
  }
};

exports.activateAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    activityLogger.info(`Super Admin ${req.admin.username} activating admin ID: ${id}`);

    const admin = await Admin.findByPk(id);
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    if (admin.isActive) {
      return res.status(400).json({ message: 'Admin is already active' });
    }

    await admin.update({ isActive: true });

    activityLogger.info(`Super Admin ${req.admin.username} activated admin ${admin.username}`);

    res.status(200).json({
      success: true,
      message: 'Admin activated successfully',
      admin: {
        id: admin.id,
        username: admin.username,
        isActive: admin.isActive
      }
    });
  } catch (error) {
    errorLogger.error(`Error activating admin by super admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error activating admin', error: error.message });
  }
};

exports.deactivateAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    activityLogger.info(`Super Admin ${req.admin.username} deactivating admin ID: ${id}`);

    if (id == req.admin.id) {
      return res.status(400).json({ message: 'Cannot deactivate your own account' });
    }

    const admin = await Admin.findByPk(id);
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    if (!admin.isActive) {
      return res.status(400).json({ message: 'Admin is already inactive' });
    }

    await admin.update({ isActive: false });

    activityLogger.info(`Super Admin ${req.admin.username} deactivated admin ${admin.username}`);

    res.status(200).json({
      success: true,
      message: 'Admin deactivated successfully',
      admin: {
        id: admin.id,
        username: admin.username,
        isActive: admin.isActive
      }
    });
  } catch (error) {
    errorLogger.error(`Error deactivating admin by super admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error deactivating admin', error: error.message });
  }
};

exports.updateAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { roleLevel, isActive } = req.body;

    activityLogger.info(`Super Admin ${req.admin.username} updating admin ID: ${id}`);

    const admin = await Admin.findByPk(id);
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    await admin.update({ roleLevel, isActive });

    activityLogger.info(`Super Admin ${req.admin.username} updated admin ${admin.username}`);

    res.status(200).json({
      success: true,
      message: 'Admin updated successfully',
      admin: {
        id: admin.id,
        username: admin.username,
        roleLevel: admin.roleLevel,
        isActive: admin.isActive
      }
    });
  } catch (error) {
    errorLogger.error(`Error updating admin by super admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error updating admin', error: error.message });
  }
};

exports.deleteAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    activityLogger.info(`Super Admin ${req.admin.username} deleting admin ID: ${id}`);

    const admin = await Admin.findByPk(id);
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    const adminUsername = admin.username;
    await admin.destroy();

    activityLogger.info(`Super Admin ${req.admin.username} deleted admin: ${adminUsername}`);

    res.status(200).json({
      success: true,
      message: 'Admin deleted successfully'
    });
  } catch (error) {
    errorLogger.error(`Error deleting admin by super admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error deleting admin', error: error.message });
  }
};

// System Settings
exports.getSystemSettings = async (req, res) => {
  try {
    const settings = await SystemSettings.findAll();
    
    // Convert to key-value object
    const settingsObj = {};
    settings.forEach(setting => {
      settingsObj[setting.key] = setting.value;
    });

    // If no settings exist, create defaults
    if (settings.length === 0) {
      const defaultSettings = {
        maxReportsPerUser: { value: 10, dataType: 'number', description: 'Maximum reports a user can submit per day' },
        autoVerifyUsers: { value: false, dataType: 'boolean', description: 'Automatically verify new users' },
        allowGuestBrowsing: { value: true, dataType: 'boolean', description: 'Allow non-logged users to browse items' },
        maintenanceMode: { value: false, dataType: 'boolean', description: 'Enable maintenance mode' },
        emailNotifications: { value: true, dataType: 'boolean', description: 'Send email notifications' },
        reportReviewDeadline: { value: 48, dataType: 'number', description: 'Hours before report review deadline' },
        itemExpiryDays: { value: 30, dataType: 'number', description: 'Days before items expire' },
        maxItemsPerUser: { value: 50, dataType: 'number', description: 'Maximum items a user can post' },
        minPasswordLength: { value: 6, dataType: 'number', description: 'Minimum password length' },
        enableImageUpload: { value: true, dataType: 'boolean', description: 'Allow users to upload images' }
      };

      // Create default settings in database
      await Promise.all(
        Object.entries(defaultSettings).map(([key, config]) =>
          SystemSettings.create({
            key,
            value: config.value,
            dataType: config.dataType,
            description: config.description
          })
        )
      );

      // Return default values
      Object.entries(defaultSettings).forEach(([key, config]) => {
        settingsObj[key] = config.value;
      });
    }

    res.status(200).json({
      success: true,
      settings: settingsObj
    });
  } catch (error) {
    errorLogger.error(`Error fetching system settings:`, error);
    res.status(500).json({ message: 'Error fetching settings', error: error.message });
  }
};

exports.updateSystemSettings = async (req, res) => {
  try {
    const settings = req.body;

    activityLogger.info(`Super Admin ${req.admin.username} updating system settings: ${JSON.stringify(settings)}`);

    // Update each setting in the database
    const updatePromises = Object.entries(settings).map(async ([key, value]) => {
      const [setting, created] = await SystemSettings.findOrCreate({
        where: { key },
        defaults: { 
          key, 
          value, 
          dataType: typeof value === 'boolean' ? 'boolean' : typeof value === 'number' ? 'number' : 'string'
        }
      });

      if (!created) {
        await setting.update({ value });
      }

      return setting;
    });

    await Promise.all(updatePromises);

    activityLogger.info(`Super Admin ${req.admin.username} successfully updated system settings`);

    res.status(200).json({
      success: true,
      message: 'Settings updated successfully',
      settings
    });
  } catch (error) {
    errorLogger.error(`Error updating system settings by super admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error updating settings', error: error.message });
  }
};

// Analytics APIs
exports.getUserAnalytics = async (req, res) => {
  try {
    activityLogger.info(`Admin ${req.admin.username} requesting user analytics`);

    const totalUsers = await User.count();
    const verifiedUsers = await User.count({ where: { isVerified: true } });
    const unverifiedUsers = await User.count({ where: { isVerified: false } });
    
    const recentUsers = await User.count({
      where: {
        createdAt: {
          [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        }
      }
    });

    const recentVerifiedUsers = await User.count({
      where: {
        isVerified: true,
        updatedAt: {
          [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        }
      }
    });

    const analytics = {
      totalUsers,
      verifiedUsers,
      unverifiedUsers,
      recentUsers,
      recentVerifiedUsers,
      verificationRate: totalUsers > 0 ? ((verifiedUsers / totalUsers) * 100).toFixed(2) : 0
    };

    activityLogger.info(`Admin ${req.admin.username} successfully accessed user analytics - Total: ${totalUsers}, Verified: ${verifiedUsers}, Unverified: ${unverifiedUsers}, Recent: ${recentUsers}`);

    res.status(200).json({
      success: true,
      analytics
    });
  } catch (error) {
    errorLogger.error(`Error fetching user analytics for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error fetching user analytics', error: error.message });
  }
};

exports.getActivityAnalytics = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const daysAgo = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    activityLogger.info(`Admin ${req.admin.username} requesting activity analytics for last ${days} days`);

    const recentUserRegistrations = await User.findAll({
      where: {
        createdAt: { [Op.gte]: daysAgo }
      },
      attributes: ['id', 'userName', 'createdAt'],
      order: [['createdAt', 'DESC']],
      limit: 10
    });

    const recentItemSubmissions = await Item.findAll({
      where: {
        createdAt: { [Op.gte]: daysAgo }
      },
      attributes: ['id', 'title', 'isAvailable', 'createdAt'],
      include: [{ model: User, attributes: ['userName'] }],
      order: [['createdAt', 'DESC']],
      limit: 10
    });

    const dailyStats = await Promise.all(
      Array.from({ length: days }, async (_, i) => {
        const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
        const nextDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);
        
        const userCount = await User.count({
          where: {
            createdAt: { [Op.between]: [date, nextDate] }
          }
        });

        const itemCount = await Item.count({
          where: {
            createdAt: { [Op.between]: [date, nextDate] }
          }
        });

        return {
          date: date.toISOString().split('T')[0],
          users: userCount,
          items: itemCount
        };
      })
    );

    activityLogger.info(`Admin ${req.admin.username} successfully accessed activity analytics - Recent registrations: ${recentUserRegistrations.length}, Recent submissions: ${recentItemSubmissions.length}, Daily stats for ${days} days generated`);

    res.status(200).json({
      success: true,
      analytics: {
        recentUserRegistrations,
        recentItemSubmissions,
        dailyStats: dailyStats.reverse()
      }
    });
  } catch (error) {
    errorLogger.error(`Error fetching activity analytics for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error fetching activity analytics', error: error.message });
  }
};

// Notification Management
exports.getNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 20, type = 'all' } = req.query;
    const offset = (page - 1) * limit;

    activityLogger.info(`Admin ${req.admin.username} requesting notifications`);

    // For now, we'll create mock notifications based on recent activities
    const notifications = [];

    // Get recent reports
    const recentReports = await Report.findAll({
      where: {
        createdAt: {
          [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      },
      include: [
        { model: User, attributes: ['userName'] },
        { model: Item, attributes: ['title'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: 10
    });

    recentReports.forEach(report => {
      notifications.push({
        id: `report_${report.id}`,
        type: 'report',
        title: 'New Report Submitted',
        message: `Report about "${report.Item?.title}" by ${report.User?.userName}`,
        createdAt: report.createdAt,
        isRead: false,
        priority: 'high'
      });
    });

    // Get recent user registrations
    const recentUsers = await User.findAll({
      where: {
        createdAt: {
          [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000)
        }
      },
      order: [['createdAt', 'DESC']],
      limit: 5
    });

    recentUsers.forEach(user => {
      notifications.push({
        id: `user_${user.id}`,
        type: 'user',
        title: 'New User Registration',
        message: `New user ${user.userName} registered`,
        createdAt: user.createdAt,
        isRead: false,
        priority: 'medium'
      });
    });

    // Sort by creation date
    notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const totalNotifications = notifications.length;
    const paginatedNotifications = notifications.slice(offset, offset + parseInt(limit));

    res.status(200).json({
      success: true,
      notifications: paginatedNotifications,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalNotifications / limit),
        totalNotifications,
        unreadCount: notifications.filter(n => !n.isRead).length
      }
    });
  } catch (error) {
    errorLogger.error(`Error fetching notifications for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error fetching notifications', error: error.message });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;

    activityLogger.info(`Admin ${req.admin.username} marking notification ${id} as read`);

    // In a real implementation, you would update the notification in the database
    // For now, we'll just return success
    res.status(200).json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    errorLogger.error(`Error marking notification read for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error marking notification as read', error: error.message });
  }
};

// Bulk Operations
exports.bulkDeleteItems = async (req, res) => {
  try {
    const { itemIds, reason } = req.body;

    if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0) {
      return res.status(400).json({ message: 'Item IDs array is required' });
    }

    activityLogger.info(`Admin ${req.admin.username} bulk deleting ${itemIds.length} items`);

    const items = await Item.findAll({
      where: { id: { [Op.in]: itemIds } },
      include: [{ model: User, attributes: ['userName'] }]
    });

    if (items.length === 0) {
      return res.status(404).json({ message: 'No items found to delete' });
    }

    await Item.destroy({
      where: { id: { [Op.in]: itemIds } }
    });

    activityLogger.info(`Admin ${req.admin.username} successfully bulk deleted ${items.length} items. Reason: ${reason || 'No reason provided'}`);

    res.status(200).json({
      success: true,
      message: `Successfully deleted ${items.length} items`,
      deletedCount: items.length,
      reason: reason || 'No reason provided'
    });
  } catch (error) {
    errorLogger.error(`Error bulk deleting items for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error bulk deleting items', error: error.message });
  }
};

exports.bulkVerifyUsers = async (req, res) => {
  try {
    const { userIds, isVerified = true } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: 'User IDs array is required' });
    }

    activityLogger.info(`Admin ${req.admin.username} bulk ${isVerified ? 'verifying' : 'unverifying'} ${userIds.length} users`);

    const users = await User.findAll({
      where: { id: { [Op.in]: userIds } }
    });

    if (users.length === 0) {
      return res.status(404).json({ message: 'No users found to update' });
    }

    await User.update(
      { isVerified },
      { where: { id: { [Op.in]: userIds } } }
    );

    activityLogger.info(`Admin ${req.admin.username} successfully bulk ${isVerified ? 'verified' : 'unverified'} ${users.length} users`);

    res.status(200).json({
      success: true,
      message: `Successfully ${isVerified ? 'verified' : 'unverified'} ${users.length} users`,
      updatedCount: users.length
    });
  } catch (error) {
    errorLogger.error(`Error bulk updating user verification for admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error bulk updating users', error: error.message });
  }
};

/* Audit Logs
exports.getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, startDate, endDate, action, adminId } = req.query;
    const offset = (page - 1) * limit;

    activityLogger.info(`Super Admin ${req.admin.username} requesting audit logs`);

    // Create mock audit logs from activity logger
    const auditLogs = [
      {
        id: 1,
        adminId: req.admin.id,
        adminUsername: req.admin.username,
        action: 'USER_VERIFIED',
        target: 'User ID: 123',
        details: 'Verified user john_doe',
        timestamp: new Date(),
        ipAddress: req.ip
      },
      {
        id: 2,
        adminId: req.admin.id,
        adminUsername: req.admin.username,
        action: 'ITEM_BANNED',
        target: 'Item ID: 456',
        details: 'Banned item "Laptop for sale" - Policy violation',
        timestamp: new Date(Date.now() - 60000),
        ipAddress: req.ip
      }
    ];

    res.status(200).json({
      success: true,
      auditLogs,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(auditLogs.length / limit),
        totalLogs: auditLogs.length
      }
    });
  } catch (error) {
    errorLogger.error(`Error fetching audit logs for super admin ${req.admin.username}:`, error);
    res.status(500).json({ message: 'Error fetching audit logs', error: error.message });
  }
};
*/
exports.getMaintenancePage = async (req, res) => {
  try {
    const maintenanceMode = await getSetting('maintenanceMode', false);
    const maintenanceMessage = await getSetting('maintenanceMessage', 'System is under maintenance. Please try again later.');

    res.status(503).json({
      maintenance: true,
      message: maintenanceMessage,
      estimatedDowntime: await getSetting('estimatedDowntime', 'Unknown')
    });
  } catch (error) {
    res.status(503).json({
      maintenance: true,
      message: 'System is under maintenance. Please try again later.'
    });
  }
};

module.exports.getSetting = getSetting;
