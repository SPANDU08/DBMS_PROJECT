const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');

// Protect all admin routes
router.use(authMiddleware(['admin']));

router.get('/stats', adminController.getStats);
router.get('/consumers', adminController.getAllConsumers);
router.get('/consumers/:id', adminController.getConsumerDetails);
router.post('/consumers', adminController.addConsumer);
router.post('/readings', adminController.addReading);
router.get('/complaints', adminController.getComplaints);
router.put('/complaints/:id', adminController.updateComplaintStatus);

router.get('/admins', adminController.getAdmins);
router.post('/admins', adminController.addAdmin);

module.exports = router;
