
const express = require('express');
const router = express.Router();
const { sendMessage, getAllChatsForItem, getChatBetweenUsers } = require("../controllers/chatController");
const { isAuthenticated } = require("../middleware/auth");

router.route("/store-message").post(isAuthenticated, sendMessage);

router.get('/item-chats/:itemId', isAuthenticated, getAllChatsForItem);

router.get('/conversation/:itemId/:buyerId', isAuthenticated, getChatBetweenUsers);

module.exports = router;