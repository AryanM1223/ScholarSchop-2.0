const express = require('express');
const router = express.Router();
const { reportUser, getUserReports } = require('../controllers/userReportController');
const { isAuthenticated } = require('../middleware/auth');

router.post("/report-user/:reportedUserId", isAuthenticated, reportUser);
router.get("/my-reports", isAuthenticated, getUserReports);

module.exports = router;
