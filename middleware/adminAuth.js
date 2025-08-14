const jwt = require('jsonwebtoken');
const Admin = require('../models/adminModel');
const { errorLogger } = require('../utils/logger');

exports.isAdminAuthenticated = async (req, res, next) => {
    const token = req.headers['authorization'] && req.headers['authorization'].split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Access Denied. No admin token provided.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET);
        
        if (decoded.type !== 'admin') {
            return res.status(403).json({ message: 'Access Denied. Invalid admin token.' });
        }

        req.admin = await Admin.findByPk(decoded.id);

        if (!req.admin) {
            return res.status(404).json({ message: 'Admin not found in database.' });
        }

        if (!req.admin.isActive) {
            return res.status(403).json({ message: 'Admin account is deactivated.' });
        }

        // Update last activity to 'lastLogin' as defined in Admin model
        await Admin.update(
            { lastLogin: new Date() }, // <--- CORRECTED FIELD NAME
            { where: { id: req.admin.id } }
        );

        next();
    } catch (error) {
        errorLogger.error('Admin Authentication Error:', error.message);
        return res.status(401).json({ message: 'Invalid or malformed admin token.' });
    }
};

exports.checkAdminRole = (...requiredRoles) => {
    return (req, res, next) => {
        if (!req.admin) {
            return res.status(401).json({ message: 'Admin authentication required.' });
        }

        if (!requiredRoles.includes(req.admin.roleLevel)) {
            return res.status(403).json({
                message: `Access Denied. Required role: ${requiredRoles.join(' or ')}. Your role: ${req.admin.roleLevel}`
            });
        }

        next();
    };
};

exports.isSuperAdmin = (req, res, next) => {
    if (!req.admin || req.admin.roleLevel !== 'super_admin') {
        return res.status(403).json({ message: 'Access Denied. Super Admin privileges required.' });
    }
    next();
};

exports.isModerator = (req, res, next) => {
    if (!req.admin || !['super_admin', 'moderator'].includes(req.admin.roleLevel)) {
        return res.status(403).json({ message: 'Access Denied. Moderator privileges required.' });
    }
    next();
};

exports.hasPermission = (permission) => {
    return (req, res, next) => {
        if (!req.admin) {
            return res.status(401).json({ message: 'Admin authentication required.' });
        }

        const rolePermissions = {
            analyst: ['view_analytics', 'view_reports', 'view_users', 'view_items'],
            moderator: ['view_analytics', 'view_reports', 'view_users', 'view_items', 'manage_users', 'manage_items', 'manage_reports'],
            super_admin: ['all_permissions']
        };

        const adminPermissions = rolePermissions[req.admin.roleLevel] || [];
        
        if (adminPermissions.includes('all_permissions') || adminPermissions.includes(permission)) {
            return next();
        }

        return res.status(403).json({
            message: `Access Denied. Required permission: ${permission}`
        });
    };
};