
const { getSetting } = require('../controllers/adminController');

const checkMaintenanceMode = async (req, res, next) => {
  try {
    const maintenanceMode = await getSetting('maintenanceMode', false);
    
    if (maintenanceMode) {
      // Allow admin routes to work during maintenance
      if (req.path.startsWith('/admin')) {
        return next();
      }
      
      return res.status(503).json({
        success: false,
        message: 'System is currently under maintenance. Please try again later.',
        maintenanceMode: true
      });
    }
    
    next();
  } catch (error) {
    // If we can't check settings, allow request to proceed
    next();
  }
};

module.exports = checkMaintenanceMode;