const User = require('../models/userModel');

const sendToken = async (user, statusCode, res) => {
  const accessToken = user.getJWTToken(process.env.JWT_EXPIRY, process.env.JWT_SECRET);
  const refreshToken = user.getJWTToken(process.env.REFRESH_EXPIRY, process.env.REFRESH_SECRET);

  // Update the user's refreshToken in the database
  await User.update(
    { refreshToken }, // Data to update
    { where: { id: user.id } } // Condition
  );

  // Ensure COOKIE_EXPIRY is a valid integer (in days)
  const cookieExpiryDays = parseInt(process.env.COOKIE_EXPIRY, 10);
  if (isNaN(cookieExpiryDays)) {
    throw new Error('COOKIE_EXPIRY must be a valid number.');
  }

  const options = {
    expires: new Date(Date.now() + cookieExpiryDays * 24 * 60 * 60 * 1000), // Convert days to milliseconds
    httpOnly: true, // Secure the cookie
  };

  // Send the response with cookies and tokens
  res
    .status(statusCode)
    .cookie('refreshToken', refreshToken, options) // Set the refreshToken as a cookie
    .header('Authorization', `Bearer ${accessToken}`) // Set the accessToken in the Authorization header
    .json({
      success: true,
      accessToken,
      refreshToken,
      user, // Include the user data in the response
    });
};
module.exports = sendToken;
