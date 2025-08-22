const express = require('express');
const router = express.Router();
const {addItem, getItemDetails, getAllItems, updateItemStatus, deleteItem, getItemById, getItemBuyers,updateItem, getItemsByCategory,markItemAsSold} = require('../controllers/ItemController');
const { isAuthenticated }= require('../middleware/auth')
const parser = require("../storage/multer")

router.post("/add-item",isAuthenticated,parser.array("images",4),addItem);
router.get("/get-item-details/:itemId",getItemDetails);
router.get("/get-all-items",getAllItems);
router.put("/update-item-status/:itemId",updateItemStatus);
router.delete("/delete-item/:itemId",isAuthenticated,deleteItem);
router.get('/:itemId', isAuthenticated, getItemById);
router.get('/:itemId/buyers',isAuthenticated,getItemBuyers);
router.put("/update-item/:itemId", isAuthenticated, parser.array("images",4), updateItem);
router.route("/item/mark-as-sold/:itemId").patch(isAuthenticated, markItemAsSold);
router.get("/get-item-by-category/:category", getItemsByCategory);

module.exports = router;