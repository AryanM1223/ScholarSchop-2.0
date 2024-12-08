const jwt = require('jsonwebtoken');
const User = require('../models/userModel'); 
const dotenv = require('dotenv');
const ErrorHandler = require('../utils/errorHandler'); 


exports.isAuthenticated = async (req, res, next) => {
  const token = req.headers['authorization'] && req.headers['authorization'].split(' ')[1];
  console.log('Authorization Header:', req.headers['authorization']);
  console.log('Extracted Token:', token);

  if (!token) {
    return res.status(401).json({ message: 'Access Denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Decoded Token:', decoded);

    req.user = await User.findByPk(decoded.id);
    console.log('Authenticated User:', req.user);

    if (!req.user) {
      return res.status(404).json({ message: 'User not found in database.' });
    }

    next();
  } catch (error) {
    console.error('Authentication Error:', error.message);
    return res.status(401).json({ message: 'Invalid or malformed token.' });
  }
};

