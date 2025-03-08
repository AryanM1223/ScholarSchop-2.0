const Chat = require("../models/chatModel")
const User = require('../models/userModel');
const Item = require("../models/itemModel");
const {activityLogger,errorLogger} = require("../utils/logger");

exports.sendMessage = async (req, res) => {
    const { roomId, message } = req.body;
    const senderId = req.user.id;
    console.log("SenderId: ", senderId);
    console.log("Message:", message);

    try {
        if (!roomId || !message) {
            return res.status(400).json({ message: "Room ID and message are required" });
        }

        const [itemId, buyerId] = roomId.split("-"); // buyerId is actually senderId
        console.log("ItemId and BuyerId:", itemId, buyerId);

        // Fix: Correct method to fetch item
        const item = await Item.findByPk(itemId);
        if (!item) {
            return res.status(404).json({ message: "Item not found" });
        }

        const receiverId = item.userId; // Seller's ID as receiver
        console.log("Receiver ID (Seller):", receiverId);

        const newMessage = await Chat.create({
            userId: senderId, 
            message: message,
            itemId: itemId,
            recieverId: receiverId, // Fix: receiver should be the seller
            timestamp: new Date()
        });

        console.log("New Message:", newMessage);

        return res.status(201).json(newMessage);
    } catch (error) {
        console.error("Error in sendMessage:", error);
        return res.status(500).json({ message: "Internal Server Error" });
    }
};

exports.getRecentChats = async (req, res) => {
    try {
      const { itemId } = req.params;
      
      // Get recent chat messages for this item
      const chats = await Chat.findAll({
        where: {
          itemId: itemId
        },
        order: [['createdAt', 'DESC']],
        limit: 10, // Get the 10 most recent messages
        raw: true
      });
      
      return res.status(200).json(chats);
    } catch (error) {
      console.error('Error fetching recent chats:', error);
      return res.status(500).json({ error: 'Failed to fetch recent chats' });
    }
  };



