const User = require('../models/userModel');
const sendToken = require('../utils/jwtToken');
const bcrypt = require('bcryptjs');
const { Sequelize } = require('sequelize');
const { activityLogger, errorLogger } = require('../utils/logger');


exports.registerUser = async(req,res) => {
  const { userName, phoneNumber, email, password, profilePicUrl } = req.body;


  if (!email && !phoneNumber) {
    return res.status(400).json({ success: false, message: "Either email or phone number is required" });
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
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
      return res.status(400).json({ success: false, message: 'An account with this email or phone number already exists. Try logging in.' });
    }

    const hashedpassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      userName,
      phoneNumber,
      email,
      password: hashedpassword,
      profilePicUrl
    });

    await sendToken(newUser, 200, res);
    
  } catch (error) {
    errorLogger.error("An error occurred", error);
    return res.status(500).json({ success: false, message: 'Error registering user' });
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

    
    if (!user.password && user.googleId) {
      return res.status(400).json({ 
        message: "Please login with Google", 
        loginMethod: "google" 
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid Password" });
    }

    await sendToken(user, 200, res);
  } catch (error) {
    errorLogger.error("An error occurred during login:", error);
    return res.status(500).json({ success: false, message: "Login failed on the server. Please try again." });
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
    success:true,
    data:profile
  })
} catch (error) {
  errorLogger.error("An error has occured",error)
  return res.status(500).json({message:"Internal Server Error"});
}
  
}



exports.googleAuth = async (req, res) => {
  try {
    const { id, emails, displayName, photos } = req.user;

    const email = emails && emails[0] ? emails[0].value : null;
    const profilePicUrl = photos && photos[0] ? photos[0].value : null;

    if (!email) {
      return res.status(400).json({ message: "Email not provided by Google" });
    }

    let user = await User.findOne({ where: { email } });

    if (user) {
      await sendToken(user, 200, res);
    } else {
      user = await User.create({
        userName: displayName || `User_${Date.now()}`, // Use userName consistently
        email: email,
        googleId: id,
        profilePicUrl: profilePicUrl,
        isVerified: true,
      });

      await sendToken(user, 201, res);
    }

    activityLogger.info(`Google OAuth login successful for user: ${email}`);
  } catch (error) {
    errorLogger.error("Google OAuth error:", error);
    return res.status(500).json({ message: 'Google authentication failed', error });
  }
};

exports.googleAuthCallback = async (accessToken, refreshToken, profile) => {
  try {
    const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
    const profilePicUrl = profile.photos && profile.photos[0] ? profile.photos[0].value : null;

    if (!email) {
      throw new Error("Google profile did not provide an email");
    }

    // 1) already linked to Google  2) existing email/password account -> link it  3) new user
    let user = await User.findOne({ where: { googleId: profile.id } });
    if (!user) {
      user = await User.findOne({ where: { email } });
      if (user) {
        user.googleId = profile.id;
        if (!user.profilePicUrl && profilePicUrl) user.profilePicUrl = profilePicUrl;
        user.isVerified = true;
        await user.save();
      } else {
        user = await User.create({
          userName: profile.displayName || `User_${Date.now()}`,
          email,
          googleId: profile.id,
          profilePicUrl,
          isVerified: true,
        });
      }
    }

    return user;
  } catch (error) {
    throw new Error(`Error during Google authentication: ${error.message}`);
  }
};

exports.handleGoogleCallback = async (req, res) => {
  try {
    const user = req.user;
    if (user) {
      // Generate tokens manually for redirect
      const accessToken = user.getJWTToken(process.env.JWT_EXPIRY || '1d', process.env.JWT_SECRET);
      const refreshToken = user.getJWTToken(process.env.REFRESH_EXPIRY || '15d', process.env.REFRESH_SECRET || process.env.JWT_SECRET);
      
      // Update user with refresh token
      await User.update(
        { refreshToken }, 
        { where: { id: user.id } } 
      );

      // Set cookie for refresh token
      const cookieExpiryDays = parseInt(process.env.COOKIE_EXPIRY, 10) || 1;
      const options = {
        expires: new Date(Date.now() + cookieExpiryDays * 24 * 60 * 60 * 1000),
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      };
      
      res.cookie('refreshToken', refreshToken, options);
      
      // Redirect to frontend with access token
      const frontendURL = process.env.FRONTEND_URL || 'http://localhost:5173';
      res.redirect(`${frontendURL}/auth/success?token=${accessToken}`);
    } else {
      const frontendURL = process.env.FRONTEND_URL || 'http://localhost:5173';
      res.redirect(`${frontendURL}/login?error=authentication_failed`);
    }
  } catch (error) {
    errorLogger.error("Error during Google callback:", error);
    const frontendURL = process.env.FRONTEND_URL || 'http://localhost:5173';
    res.redirect(`${frontendURL}/login?error=server_error`);
  }
};

exports.getUser = async(req,res) =>{
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId,{
      attributes: { exclude: ['password'] }
    });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({user});
  } catch (error) {
    errorLogger.error("An error has occurred", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
