// ScholarSchop-2.0/utils/logger.js
const { createLogger, transports, format } = require('winston');
const path = require('path');
const fs = require('fs').promises;
const logsDir = path.join(__dirname, '..', 'logs');

// Ensure logs directory exists
(async () => {
  try {
    await fs.mkdir(logsDir, { recursive: true });
  } catch (err) {
    console.error('Failed to create logs directory:', err);
  }
})();

let AuditLog;
try {
  AuditLog = require('../models/auditLogModel'); 
} catch (e) {
  console.warn('AuditLog model not available yet, cannot log to DB directly:', e.message);
}


const customTimestampFormat = format.timestamp({ format: 'DD-MM-YYYY HH:mm:ss' });

const errorLogFormat = format.printf(({ timestamp, level, message, stack }) => {
  if (level === 'error') {
    return `${timestamp} - ${level.toUpperCase()}: ${message}\n${stack}`;
  }
  return `${timestamp} - ${level.toUpperCase()}: ${message}`;
});

const activityLogFormat = format.printf(({ timestamp, level, message }) => {
  return `${timestamp} - ${level.toUpperCase()}: ${message}`;
});

const activityLogger = createLogger({
  level: 'info',
  format: format.combine(
    customTimestampFormat,
    activityLogFormat
  ),
  transports: [
    new transports.File({ filename: path.join(logsDir, 'activity.log') })
  ]
});


const errorLogger = createLogger({
  level: 'error',
  format: format.combine(
    customTimestampFormat,
    errorLogFormat
  ),
  transports: [
    new transports.File({ filename: path.join(logsDir, 'error.log'), level: 'error' })
  ]
});


process.on('uncaughtException', (ex) => {
  errorLogger.error('An uncaught exception occurred:', ex);
});

// Revised function to log to database with simplified 'details'
const logAuditAction = async (adminId, adminUsername, action, details, severity, ipAddress) => {
  try {
    if (AuditLog) { 
      await AuditLog.create({
        loggedByAdminId: adminId,
        adminUsername,
        action,
        details, // Now this 'details' field contains all info about the target
        severity,
        ipAddress,
      });
    } else {
      console.warn("AuditLog model not loaded, skipping DB audit log for:", action, details);
    }
  } catch (error) {
    errorLogger.error(`Failed to write audit log to DB: ${action} - ${details}`, error); 
  }
};


module.exports = {
  activityLogger,
  errorLogger,
  logAuditAction // Export the new function
};