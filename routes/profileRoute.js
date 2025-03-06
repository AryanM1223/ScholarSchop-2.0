const express = require('express');
const router = express.Router();
const{isAuthenticated} = require("../middleware/auth");
const {getProfile} = require("../controllers/profileController");

router.route("/get-profile").get(isAuthenticated,getProfile);
module.exports = router;