const express = require('express');
const router = express.Router();

const {
  submitFeedback,
  getPublicFeedbacks
} = require('../controllers/feedbackController');

router.post('/submit', submitFeedback);
router.get('/public', getPublicFeedbacks);

module.exports = router;
