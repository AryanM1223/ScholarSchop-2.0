const express = require('express');
const router = express.Router();
const {loginUser,registerUser,validateUser, fetchUser} = require('../controllers/authController');
const {isAuthenticated} = require("../middleware/auth")


router.post("/register",registerUser);
router.post("/login",loginUser);
router.put("/validate",isAuthenticated,validateUser);
router.get("/:userId",fetchUser);

module.exports = router;