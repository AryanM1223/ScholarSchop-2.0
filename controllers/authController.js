const User = require('../models/userModel');
const sendToken = require('../utils/jwtToken');
const bcrypt = require('bcrypt');
const { Sequelize } = require('sequelize');
const { activityLogger, errorLogger } = require('../utils/logger');


exports.registerUser = async(req,res) => {
  const { userName, phoneNumber, email, password, profilePicUrl } = req.body;


  if (!email && !phoneNumber) {
    return res.status(400).json({ message: "Either email or phone number is required" });
  }

  try {
    const existingUser = await User.findOne({
      where: {
        [Sequelize.Op.or]: [
          email && { email },   
          phoneNumber && { phoneNumber } 
        ].filter(Boolean) 
      }
    });

    if (existingUser) {
      return res.status(400).json({ message: 'User with this email or phone number already exists' });
    }

    const hashedpassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      userName,
      phoneNumber,
      email,
      password: hashedpassword,
      profilePicUrl
    });

    sendToken(newUser, 200, res);
    
  } catch (error) {
    errorLogger.error("An error occurred", error);
    return res.status(500).json({ message: 'Error registering user', error });
  }
};


exports.loginUser = async (req, res) => {
  const { email, phoneNumber, password } = req.body;

  if (!email && !phoneNumber) {
    return res.status(400).json({ message: "Either email or phone number is required" });
  }

  try {
    
    const user = await User.findOne({
      where: {
        [Sequelize.Op.or]: [
          email && {email},
          phoneNumber && {phoneNumber} 
        ].filter(Boolean)
      }
    });

  
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

 
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid Password" });
    }

 
    sendToken(user, 200, res);
  } catch (error) {
    errorLogger.error("An error occurred during login:", error);
    return res.status(500).json({ message: "An error has occurred", error });
  }
};

exports.validateUser = async(req,res) => {
  const userId = req.user.id;
  const user = await User.findByPk(userId);
try {
  
  if(!user){
    return res.status(400).json({message:"User not found"});
  }
  const verified = user.isVerified;
  if(verified){
    return res.status(403).json({message:"User is already verified"})
  }

  user.isVerified = true;
  await user.save();
  return res.status(200).json({message:"User is verified"});

  
} catch (error) {
  errorLogger.error("An error occured",error);
  return res.status(500).json({message:"Internal Server Error"});
}

}


exports.fetchUser = async(req,res) =>{
  const {userId} = req.params;

try {
  const existingUser = await User.findByPk(userId);
  if(!existingUser){
     return res.status(404).json({message:"User not found"});
  }

  const profile = {
      userName:existingUser.userName,
      email:existingUser.email,
      phoneNumber:existingUser.phoneNumber,
      profilePicUrl:existingUser.profilePicUrl,
  }

  return res.status(200).json({
    sucess:true,
    data:profile
  })
} catch (error) {
  errorLogger.error("An error has occured",error)
  return res.status(500).json({message:"Internal Server Error"});
}
  
}