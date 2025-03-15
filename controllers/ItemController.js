const User = require("../models/userModel");
const Item = require("../models/itemModel");
const ErrorHandler = require('../utils/errorHandler');
const { errorLogger } = require("../utils/logger");

exports.addItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId);

    if (!user || !user.isVerified) {
      return res.status(403).json({ message: "Not Authorised to list items" });
    }

    const { title, description, price, imageUrl, category } = req.body;
  

    const newItem = await Item.create({
      title,
      description,
      price,
      imageUrl,
      isAvailable: true,
      category,
      userId
    });

    res.status(201).json({
      success: true,
      data: newItem
    });

  } catch (error) {
    errorLogger.error("Error adding item:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};



exports.getItemDetails = async (req, res, next) => {
    try {
      const itemId = parseInt(req.params['itemId']);
      const item = await Item.findByPk(itemId,{
        include:{
          model:User,
          attributes:["email"]
        }
      });
  
      if (!item) {
        return next(new ErrorHandler('Item not found', 404));
      }
  
      res.status(200).json({
        success: true,
        data: item
      });
    } catch (error) {
      next(new ErrorHandler(error.message, 500));
    }
};

  exports.getAllItems = async (req, res, next) => {
    try {
      const items = await Item.findAll({
        where: { isAvailable: true } 
      });
  
      res.status(200).json({
        success: true,
        data: items
      });
    } catch (error) {
      next(new ErrorHandler(error.message, 500));
    }
  };

  
exports.updateItemStatus = async (req, res, next) => {
  

    try {

      
      
    
      const itemId = parseInt(req.params['itemId'])
  
      const item = await Item.findByPk(itemId);
  
      if (!item) {
        return res.status(404).json({message:"Item not found"});
      }
  
     
      
  
      item.isAvailable = !item.isAvailable;
      await item.save();
  
      res.status(200).json({
        success: true,
        message: `Item status updated to ${item.isAvailable}`
      });
    } catch (error) {
      errorLogger.error("Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
    }
  };
  
  
exports.deleteItem = async (req, res, next) => {
    try {
      const userId = req.user.id;
      const itemId = parseInt(req.params['itemId'])
      const item = await Item.findByPk(itemId);
  
      if (!item) {
        return next(new ErrorHandler('Item not found', 404));
      }
  
      if(item.userId!=userId){
         res.status(401).json({message:"Not Authroised"});
      }
  
      await item.destroy();
  
      res.status(200).json({
        success: true,
        message: 'Item deleted successfully'
      });
    } catch (error) {
      next(new ErrorHandler(error.message, 500));
    }
  };
