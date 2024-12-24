const express = require('express');
const router = express.Router();
const {reportItem} = require('../controllers/reportController');
const { isAuthenticated }= require('../middleware/auth');

router.post("/report-item/:itemId",isAuthenticated,reportItem);

module.exports = router;