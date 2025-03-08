const express = require('express');
const router = express.Router();
const{sendMessage, getRecentChats} = require("../controllers/chatController");
const {isAuthenticated} = require("../middleware/auth")

router.route("/store-message").post(isAuthenticated,sendMessage);
router.get('/recent/:itemId',isAuthenticated,getRecentChats);


module.exports = router;