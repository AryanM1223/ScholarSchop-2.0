const jwt = require('jsonwebtoken');
const User = require('../models/userModel'); 
const dotenv = require('dotenv');
const ErrorHandler = require('../utils/errorHandler'); 
console.log("hee");



exports.isAuthenticated = async (req, res, next) => {
  const token = req.headers['authorization'] && req.headers['authorization'].split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access Denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    

    req.user = await User.findByPk(decoded.id);
    

    if (!req.user) {
      return res.status(404).json({ message: 'User not found in database.' });
    }

    next();
  } catch (error) {
    console.error('Authentication Error:', error.message);
    return res.status(401).json({ message: 'Invalid or malformed token.' });
  }
};

