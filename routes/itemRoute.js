const express = require('express');
const router = express.Router();
const {addItem, getItemDetails, getAllItems, updateItemStatus, deleteItem, getItemById, getItemBuyers} = require('../controllers/ItemController');
const { isAuthenticated }= require('../middleware/auth')

router.post("/add-item",isAuthenticated,addItem);
router.get("/get-item-details/:itemId",getItemDetails);
router.get("/get-all-items",getAllItems);
router.put("/update-item-status/:itemId",updateItemStatus);
router.delete("/delete-item/:itemId",isAuthenticated,deleteItem);
router.get('/:itemId', isAuthenticated, getItemById);
router.get('/:itemId/buyers',isAuthenticated,getItemBuyers);


module.exports = router;