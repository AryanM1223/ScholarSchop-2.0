const Chat = require("../models/chatModel")
const User = require('../models/userModel');
const Item = require("../models/itemModel");
const { Sequelize } = require('sequelize');
const {activityLogger,errorLogger} = require("../utils/logger");

exports.sendMessage = async (req, res) => {
  const { roomId, message } = req.body;
  const senderId = req.user.id; 

  try {
      if (!roomId || !message) {
          return res.status(400).json({ message: "Room ID and message are required" });
      }

      const [itemId, buyerIdStr] = roomId.split("-");
      const buyerId = parseInt(buyerIdStr);

      if (!itemId || isNaN(buyerId)) {
          return res.status(400).json({ message: "Invalid Room ID format" });
      }
      
      const item = await Item.findByPk(itemId);
      if (!item) {
          return res.status(404).json({ message: "Item not found" });
      }

      const sellerId = item.userId;
      
      
      let receiverId;
      if (senderId === sellerId) {
         
          receiverId = buyerId;
      } else {
         
          receiverId = sellerId;
      }

      const newMessage = await Chat.create({
          userId: senderId, 
          message: message,
          itemId: itemId,
          recieverId: receiverId, 
          timestamp: new Date()
      });

      return res.status(201).json(newMessage);
  } catch (error) {
      errorLogger.error("Error in sendMessage:", error);
      return res.status(500).json({ message: "Internal Server Error" });
  }
};

exports.getAllChatsForItem = async (req, res) => {
  try {
      const { itemId } = req.params;
      const chats = await Chat.findAll({
          where: { itemId: itemId },
          order: [['createdAt', 'ASC']],
          raw: true
      });
      return res.status(200).json(chats);
  } catch (error) {
      errorLogger.error('Error fetching all chats for item:', error);
      return res.status(500).json({ error: 'Failed to fetch chats for item' });
  }
};

exports.getChatBetweenUsers = async (req, res) => {
  try {
      const { itemId, buyerId } = req.params;
      const item = await Item.findByPk(itemId);

      if (!item) {
          return res.status(404).json({ error: 'Item not found' });
      }
      
      const sellerId = item.userId;

      const chats = await Chat.findAll({
          where: {
              itemId: itemId,
              [Sequelize.Op.or]: [
                  { userId: buyerId, recieverId: sellerId },
                  { userId: sellerId, recieverId: buyerId }
              ]
          },
          order: [['createdAt', 'ASC']],
          raw: true
      });

      return res.status(200).json(chats);
  } catch (error) {
      errorLogger.error('Error fetching chat between users:', error);
      return res.status(500).json({ error: 'Failed to fetch chat conversation' });
  }
};




// GET /chat/recent/:itemId
// Seller: every message on the item. Anyone else: only messages they sent or received.
// Oldest first, so the frontend can render it as a conversation.
exports.getRecentChats = async (req, res) => {
  try {
    const { itemId } = req.params;
    const item = await Item.findByPk(itemId);
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const me = req.user.id;
    const where = { itemId };
    if (item.userId !== me) {
      where[Sequelize.Op.or] = [{ userId: me }, { recieverId: me }];
    }

    const chats = await Chat.findAll({
      where,
      order: [['createdAt', 'ASC']],
      raw: true,
    });
    return res.status(200).json(chats);
  } catch (error) {
    errorLogger.error('Error fetching recent chats:', error);
    return res.status(500).json({ error: 'Failed to fetch recent chats' });
  }
};

// GET /chat/history/:roomId   (roomId = "<itemId>-<buyerId>", used by the chat service)
exports.getChatHistory = async (req, res) => {
  try {
    const [itemId, buyerIdStr] = String(req.params.roomId).split('-');
    const buyerId = parseInt(buyerIdStr, 10);
    if (!itemId || isNaN(buyerId)) {
      return res.status(400).json({ error: 'Invalid room ID format' });
    }

    const item = await Item.findByPk(itemId);
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const sellerId = item.userId;
    const me = req.user.id;
    if (me !== sellerId && me !== buyerId) {
      return res.status(403).json({ error: 'Not a participant in this conversation' });
    }

    const chats = await Chat.findAll({
      where: {
        itemId,
        [Sequelize.Op.or]: [
          { userId: buyerId, recieverId: sellerId },
          { userId: sellerId, recieverId: buyerId },
        ],
      },
      order: [['createdAt', 'ASC']],
      raw: true,
    });
    return res.status(200).json(chats);
  } catch (error) {
    errorLogger.error('Error fetching chat history:', error);
    return res.status(500).json({ error: 'Failed to fetch chat history' });
  }
};
