const User = require('../models/userModel');

const sendToken = async (user, statusCode, res) => {
  // Sensible defaults so a missing expiry variable can't break login
  const jwtExpiry = process.env.JWT_EXPIRY || '1d';
  const refreshExpiry = process.env.REFRESH_EXPIRY || '15d';
  const refreshSecret = process.env.REFRESH_SECRET || process.env.JWT_SECRET;
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set on the server');
  }

  const accessToken = user.getJWTToken(jwtExpiry, process.env.JWT_SECRET);
  const refreshToken = user.getJWTToken(refreshExpiry, refreshSecret);

  await User.update(
    { refreshToken },
    { where: { id: user.id } }
  );

  const cookieExpiryDays = parseInt(process.env.COOKIE_EXPIRY, 10) || 1;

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
