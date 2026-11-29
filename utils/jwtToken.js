const User = require('../models/userModel');

const sendToken = async (user, statusCode, res) => {
  const accessToken = user.getJWTToken(process.env.JWT_EXPIRY, process.env.JWT_SECRET);
  const refreshToken = user.getJWTToken(process.env.REFRESH_EXPIRY, process.env.REFRESH_SECRET);

  
  await User.update(
    { refreshToken }, 
    { where: { id: user.id } } 
  );

 
  const cookieExpiryDays = parseInt(process.env.COOKIE_EXPIRY, 10);
  if (isNaN(cookieExpiryDays)) {
    throw new Error('COOKIE_EXPIRY must be a valid number.');
  }

  const options = {
    expires: new Date(Date.now() + cookieExpiryDays * 24 * 60 * 60 * 1000), 
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  };


  // Never send the password hash or stored refresh token to the browser
  const { password, refreshToken: _stored, ...safeUser } = user.toJSON ? user.toJSON() : user;

  res
    .status(statusCode)
    .cookie('refreshToken', refreshToken, options) 
    .header('Authorization', `Bearer ${accessToken}`) 
    .json({
      success: true,
      accessToken,
      refreshToken,
      user: safeUser,
    });
};
module.exports = sendToken;
