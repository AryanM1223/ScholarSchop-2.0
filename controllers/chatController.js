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



