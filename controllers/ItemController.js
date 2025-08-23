const User = require("../models/userModel");
const Item = require("../models/itemModel");
const Chat = require("../models/chatModel")
const ErrorHandler = require('../utils/errorHandler');
const { errorLogger } = require("../utils/logger");

exports.addItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId);

    if (!user || !user.isVerified) {
      return res.status(403).json({ message: "Not Authorised to list items" });
    }

    const { title, description, price, category } = req.body;
    const photos = req.files ? req.files.map(file => file.path) : []; 

    if (!photos || photos.length === 0) {
      return res.status(400).json({ message: "At least one photo is required" });
    }


    const newItem = await Item.create({
      title,
      description,
      price: parseFloat(price),
      imageUrl: photos,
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

exports.updateItem = async (req, res) => {
  try {
    console.log("Update item request received:", req.params.itemId);
    console.log("Request body:", req.body);
    console.log("Files uploaded:", req.files ? req.files.length : 0);

    const userId = req.user.id;
    const itemId = parseInt(req.params.itemId);

    if (isNaN(itemId)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }

    const item = await Item.findByPk(itemId);

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    if (item.userId !== userId) {
      return res.status(403).json({ message: "Not authorized to update this item" });
    }

    const { title, description, price, category, keepExistingImages } = req.body;

    if (title !== undefined) item.title = title;
    if (description !== undefined) item.description = description;
    if (price !== undefined) item.price = parseFloat(price);
    if (category !== undefined) item.category = category;

    let finalImages = [];

    if (keepExistingImages) {
      try {
        const imagesToKeep = JSON.parse(keepExistingImages);
        if (Array.isArray(imagesToKeep)) {
          finalImages = [...imagesToKeep];
        }
      } catch (e) {
        console.error("Error parsing keepExistingImages:", e);
      }
    }

    if (req.files && req.files.length > 0) {
      const newPhotos = req.files.map(file => file.path);
      finalImages = [...finalImages, ...newPhotos];
    }

    if (finalImages.length > 0) {
      item.imageUrl = finalImages;
      console.log("Final images:", finalImages);
    } else if (keepExistingImages !== undefined) {
      if (req.files && req.files.length === 0) {
        return res.status(400).json({ message: "At least one image is required" });
      }
    }

    await item.save();

    res.status(200).json({
      success: true,
      data: item
    });

  } catch (error) {
    console.error("Error updating item:", error);
    errorLogger.error("Error updating item:", error);
    return res.status(500).json({
      message: "Internal Server Error",
      error: error.message
    });
  }
};

exports.getItemDetails = async (req, res, next) => {
  try {
    const itemId = parseInt(req.params['itemId']);

    const item = await Item.findByPk(itemId, {
      include: {
        model: User,
        attributes: ["userName"]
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
      where: { isAvailable: true },
      raw: true  
    });

    const safeItems = items.map(item => {
      let processedImageUrl = [];
      
      if (item.imageUrl) {
        if (typeof item.imageUrl === 'string') {
          if (item.imageUrl.trim().startsWith('[')) {
            try {
              processedImageUrl = JSON.parse(item.imageUrl);
            } catch (e) {
              processedImageUrl = [item.imageUrl];
            }
          } else {
            processedImageUrl = [item.imageUrl];
          }
        } else if (Array.isArray(item.imageUrl)) {
          processedImageUrl = item.imageUrl;
        }
      }

      return {
        id: item.id,
        title: item.title,
        description: item.description,
        price: item.price,
        category: item.category,
        isAvailable: item.isAvailable,
        userId: item.userId,
        imageUrl: processedImageUrl,
      };
    });

    res.status(200).json(safeItems);
  } catch (error) {
    console.error("Error in getAllItems:", error);
    next(new ErrorHandler("Error fetching items: " + error.message, 500));
  }
};

exports.updateItemStatus = async (req, res, next) => {
  try {
    const itemId = parseInt(req.params['itemId']);
    const item = await Item.findByPk(itemId);

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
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
    const itemId = parseInt(req.params['itemId']);
    const item = await Item.findByPk(itemId);

    if (!item) {
      return next(new ErrorHandler('Item not found', 404));
    }

    if (item.userId != userId) {
      res.status(401).json({ message: "Not Authorised" });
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

exports.getItemById = async (req, res, next) => {
  try {
    const itemId = parseInt(req.params.itemId);
    
    const item = await Item.findByPk(itemId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    res.status(200).json({
      id: item.id,
      title: item.title,
      sellerId: item.userId,
      userId: item.userId,
      price: item.price,
      description: item.description,
      lastBuyerInteraction: item.lastBuyerInteraction || null
    });
  } catch (error) {
    console.error('Error in getItemById:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving item'
    });
  }
};

exports.getItemBuyers = async (req, res) => {
  try {
    const { itemId } = req.params;
    
    const chats = await Chat.findAll({
      where: { itemId: itemId },
      attributes: ['userId'],
      group: ['userId'],
      raw: true
    });
    
    return res.status(200).json(chats);
  } catch (error) {
    console.error('Error fetching item buyers:', error);
    return res.status(500).json({ error: 'Failed to fetch item buyers' });
  }
};

exports.getItemsByCategory = async (req, res) => {
  try {
    const { category } = req.params;

    if(!category){
      return res.status(400).json({ error: 'Category parameter is required' });
    }
    const items = await Item.findAll({
      where: {
        category: category,
        isAvailable: true
      },
      raw: true  
    });
    console.log(items);
    return res.status(200).json(items);
    
  } catch (error) {
    console.error('Error fetching items by category:', error);
    return res.status(500).json({ error: 'Failed to fetch items by category' });
  }
}

exports.markItemAsSold = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const itemId = parseInt(req.params['itemId']);

    if (isNaN(itemId)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }

    const item = await Item.findByPk(itemId);

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    if (item.userId !== userId) {
      return res.status(403).json({ message: "Not authorized to modify this item" });
    }

    if (!item.isAvailable) {
      return res.status(400).json({ message: "This item has already been marked as sold." });
    }

    item.isAvailable = false;
    await item.save();

    res.status(200).json({
      success: true,
      message: 'Item has been successfully marked as sold.'
    });
  } catch (error) {
    errorLogger.error("Error marking item as sold:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
