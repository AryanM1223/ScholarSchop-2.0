const express = require('express');
const passport = require('passport');
const router = express.Router();
const {loginUser,registerUser,validateUser,googleAuth,handleGoogleCallback,fetchUser,getUser} = require('../controllers/authController');
const {isAuthenticated} = require("../middleware/auth")


router.post("/register",registerUser);
router.post("/login",loginUser);
router.put("/validate",isAuthenticated,validateUser);
router.get("/user/:userId",fetchUser); 
router.get("/",isAuthenticated,getUser);

router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));


router.get('/google/callback', passport.authenticate('google', {
  failureRedirect: `${(process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '')}/login?error=google_failed`,
}), handleGoogleCallback);



router.get('/profile', (req, res) => {
  res.send('Welcome to your profile!');
});

// Add error handling middleware for debugging
router.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something broke!');
});

// Log to confirm routes are initialized
console.log('Auth routes initialized');

module.exports = router;
