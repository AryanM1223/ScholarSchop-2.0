const express = require('express');
const router = express.Router();
const{sendMessage} = require("../controllers/chatController");
const {isAuthenticated} = require("../middleware/auth")

router.route("/store-message").post(isAuthenticated,sendMessage);



module.exports = router;