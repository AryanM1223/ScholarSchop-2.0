const express = require('express');
const router = express.Router();
const {loginUser,registerUser,validateUser} = require('../controllers/authController');
const {isAuthenticated} = require("../middleware/auth")


router.post("/register",registerUser);
router.post("/login",loginUser);
router.put("/validate",isAuthenticated,validateUser)

module.exports = router;