const Report = require('../models/reportModel');
const User = require('../models/userModel');
const Item = require('../models/itemModel');
const { errorLogger } = require("../utils/logger");

exports.reportItem = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findByPk(userId);

        
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const itemId = parseInt(req.params['itemId']);
        const item = await Item.findByPk(itemId);

       
        if (!item) {
            return res.status(404).json({ message: "Item not found" });
        }

        const { complaint } = req.body;

        
        const newReport = await Report.create({
            userId,
            itemId,
            complaint
        });

        return res.status(201).json({
            success: true,
            data: newReport
        });
    } catch (error) {
        errorLogger.error("Error adding complaint:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};
