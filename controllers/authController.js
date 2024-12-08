const User = require('../models/userModel');
const sendToken = require('../utils/jwtToken');
const bcrypt = require('bcrypt');
const { Sequelize } = require('sequelize');
const { activityLogger, errorLogger } = require('../utils/logger');


exports.registerUser = async(req,res) => {
  const {firstName, lastName, phoneNumber, email, password,profilePicUrl } = req.body;


 try {

  const existingUser = await User.findOne({
    where: {
      [Sequelize.Op.or]: [
        { email },
        { phoneNumber }
      ]
    }
  });

  if (existingUser) {
    return res.status(400).json({ message: 'User with this email or phone number already exists' });
  }
  const hashedpassword = await bcrypt.hash(password,10);

  const newUser = await User.create({
    firstName,
    lastName,
    phoneNumber,
    email,
    password: hashedpassword,
    profilePicUrl
  });

  return res.status(201).json({ message: 'User registered successfully', user: newUser });
  
 } catch (error) {
  errorLogger.error("An error occured", error);
   return res.status(500).json({ message: 'Error registering user', error });
 }
};

exports.loginUser = async (req, res) => {
  const { email, phoneNumber, password } = req.body;

  try {
    // Find user by email or phone number
    const user = await User.findOne({
      where: {
        [Sequelize.Op.or]: [
          { email: email },
          { phoneNumber: phoneNumber }
        ]
      }
    });

    // If user not found
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Validate password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid Password" });
    }

    // Send JWT and user info
    sendToken(user, 200, res);
  } catch (error) {
    errorLogger.error("An error occurred during login:", error);
    return res.status(500).json({ message: "An error has occurred", error });
  }
};


