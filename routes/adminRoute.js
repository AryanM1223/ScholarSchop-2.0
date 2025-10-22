const express = require('express');
const router = express.Router();
const {
  registerAdmin,
  loginAdmin,
  logoutAdmin,
  getAdminProfile,
  updateAdminProfile,
  getAllUsers,
  getUserById,
  verifyUser,
  getAllItems,
  banItem,
  unbanItem,
  deleteItem,
  getUserAnalytics,
  getItemAnalytics,
  getActivityAnalytics,
  getAllReports,
  getReportById,
  resolveReport,
  dismissReport,
  getAdvancedAnalytics,
  exportAnalytics,
  getAllAdmins,
  createAdmin,
  updateAdmin,
  deleteAdmin,
  activateAdmin,
  deactivateAdmin,
  getSystemSettings,
  updateSystemSettings,
  getNotifications,
  markNotificationRead,
  bulkDeleteItems,
  bulkVerifyUsers,
  getAuditLogs,
  getMaintenancePage,
  getMaintenanceStatus,
  getAllUserReports,
  getUserReportById,
  resolveUserReport,
  dismissUserReport
} = require('../controllers/adminController');
const {
  isAdminAuthenticated,
  checkAdminRole,
  isSuperAdmin,
  isModerator
} = require('../middleware/adminAuth');

const {
  getAllFeedbacks, 
  getFeedbackById, 
  approveFeedback, 
  rejectFeedback, 
  toggleFeatured,        
  deleteFeedback, 
  getFeedbackAnalytics,
  bulkApproveFeedbacks   
} = require('../controllers/feedbackController');



router.get('/maintenance-status', getMaintenanceStatus);

router.post('/vader', registerAdmin);

router.post('/login', loginAdmin);
router.post('/logout', isAdminAuthenticated, logoutAdmin);

router.get('/profile', isAdminAuthenticated, getAdminProfile);
router.put('/profile', isAdminAuthenticated, updateAdminProfile);

router.get('/dashboard', isAdminAuthenticated, (req, res) => {
  res.json({
    success: true,
    message: `Welcome to admin dashboard, ${req.admin.username}`,
    roleLevel: req.admin.roleLevel
  });
});

router.get('/super-admin-only', isAdminAuthenticated, isSuperAdmin, (req, res) => {
  res.json({
    success: true,
    message: 'Super Admin access granted',  
    admin: req.admin.username
  });
});

router.get('/moderator-access', isAdminAuthenticated, isModerator, (req, res) => {
  res.json({
    success: true,
    message: 'Moderator access granted',
    admin: req.admin.username
  });
});

router.get('/analytics', 
  isAdminAuthenticated, 
  checkAdminRole('super_admin', 'moderator', 'analyst'),
  (req, res) => {
    res.json({
      success: true,
      message: 'Analytics access granted',
      admin: req.admin.username,
      roleLevel: req.admin.roleLevel
    });
  }
);

router.get('/users', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), getAllUsers);
router.get('/users/:id', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), getUserById);
router.put('/users/:id/verify', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), verifyUser);

router.get('/items', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getAllItems);
router.put('/items/:id/ban', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), banItem);
router.put('/items/:id/unban', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), unbanItem);
router.delete('/items/:id', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), deleteItem);

router.get('/analytics/users', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getUserAnalytics);
router.get('/analytics/items', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getItemAnalytics);
router.get('/analytics/activity', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getActivityAnalytics);
router.get('/analytics/advanced', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getAdvancedAnalytics);
router.post('/analytics/export', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), exportAnalytics);

router.get('/reports', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getAllReports);
router.get('/reports/:id', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getReportById);
router.put('/reports/:id/resolve', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), resolveReport);
router.put('/reports/:id/dismiss', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), dismissReport);

router.get('/notifications', isAdminAuthenticated, getNotifications);
router.put('/notifications/:id/read', isAdminAuthenticated, markNotificationRead);

router.post('/bulk/items/delete', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), bulkDeleteItems);
router.post('/bulk/users/verify', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), bulkVerifyUsers);

router.get('/maintenance', isAdminAuthenticated,isSuperAdmin,getMaintenancePage);

router.get('/admins', isAdminAuthenticated, isSuperAdmin, getAllAdmins);
router.post('/admins', isAdminAuthenticated, isSuperAdmin, createAdmin);
router.put('/admins/:id', isAdminAuthenticated, isSuperAdmin, updateAdmin);
router.put('/admins/:id/activate', isAdminAuthenticated, isSuperAdmin, activateAdmin);
router.put('/admins/:id/deactivate', isAdminAuthenticated, isSuperAdmin, deactivateAdmin);
router.delete('/admins/:id', isAdminAuthenticated, isSuperAdmin, deleteAdmin);

router.get('/settings', isAdminAuthenticated, isSuperAdmin, getSystemSettings);
router.put('/settings', isAdminAuthenticated, isSuperAdmin, updateSystemSettings);


router.get('/audit-logs', isAdminAuthenticated, isSuperAdmin, getAuditLogs);

router.get('/feedback', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getAllFeedbacks);
router.get('/feedback/analytics', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getFeedbackAnalytics);
router.get('/feedback/:id', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getFeedbackById);
router.put('/feedback/:id/approve', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), approveFeedback);
router.put('/feedback/:id/reject', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), rejectFeedback);
router.put('/feedback/:id/toggle-featured', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), toggleFeatured);
router.delete('/feedback/:id', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), deleteFeedback);
router.post('/feedback/bulk/approve', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), bulkApproveFeedbacks);

router.get('/user-reports', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getAllUserReports);
router.get('/user-reports/:id', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator', 'analyst'), getUserReportById);
router.put('/user-reports/:id/resolve', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), resolveUserReport);
router.put('/user-reports/:id/dismiss', isAdminAuthenticated, checkAdminRole('super_admin', 'moderator'), dismissUserReport);



router.use((err, req, res, next) => {
  console.error('Admin route error:', err.stack);
  res.status(500).json({ message: 'Admin route error occurred' });
});

console.log('Admin routes initialized');

module.exports = router;
