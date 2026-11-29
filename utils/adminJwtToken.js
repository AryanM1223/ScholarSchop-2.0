const Admin = require('../models/adminModel');

const sendAdminToken = async (admin, statusCode, res) => {
  const accessToken = admin.getJWTToken(
    process.env.ADMIN_JWT_EXPIRY || '24h', 
    process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET
  );
  
  const refreshToken = admin.getJWTToken(
    process.env.ADMIN_REFRESH_EXPIRY || '7d',
    process.env.ADMIN_REFRESH_SECRET || process.env.REFRESH_SECRET
  );

  await Admin.update(
    { refreshToken, lastLogin: new Date() }, 
    { where: { id: admin.id } } 
  );

  const cookieExpiryDays = parseInt(process.env.COOKIE_EXPIRY, 10) || 7;
  const options = {
    expires: new Date(Date.now() + cookieExpiryDays * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict'
  };

  // Enhanced admin data with permissions
  const adminData = {
    id: admin.id,
    username: admin.username,
    email: admin.email,
    roleLevel: admin.roleLevel,
    permissions: getPermissionsByRole(admin.roleLevel),
    lastLogin: admin.lastLogin,
    notificationPreferences: admin.notificationPreferences || {
      emailReports: true,
      dashboardAlerts: true,
      systemMaintenance: true
    }
  };

  res
    .status(statusCode)
    .cookie('adminRefreshToken', refreshToken, options)
    .header('Authorization', `Bearer ${accessToken}`)
    .json({
      success: true,
      accessToken,
      refreshToken,
      admin: adminData,
    });
};

const getPermissionsByRole = (roleLevel) => {
  const permissions = {
    analyst: ['view_analytics', 'view_reports', 'view_users', 'view_items'],
    moderator: ['view_analytics', 'view_reports', 'view_users', 'view_items', 'manage_users', 'manage_items', 'manage_reports'],
    super_admin: ['all_permissions', 'manage_admins', 'system_settings']
  };

  return permissions[roleLevel] || permissions.analyst;
};

module.exports = sendAdminToken;
