const express = require('express');
const router = express.Router();
const{isAuthenticated} = require("../middleware/auth");
const {getProfile, updateProfilePicture} = require("../controllers/profileController");
const {profileParser} = require("../storage/multer");

router.route("/get-profile").get(isAuthenticated,getProfile);
router.route("/update-profile-picture/:userId").put(isAuthenticated, profileParser.single("profilePicture"), updateProfilePicture);

module.exports = router;