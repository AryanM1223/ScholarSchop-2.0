const express = require('express');
const router = express.Router();
const {addService, getServiceDetails, getAllServices, deleteService} = require('../controllers/serviceController');
const { isAuthenticated } = require('../middleware/auth');

router.post("/add-service",isAuthenticated,addService);
router.get("/get-service-details/:serviceId",getServiceDetails);
router.get("/get-all-services",getAllServices);
router.delete("/delete-service/:serviceId",deleteService);

module.exports = router;