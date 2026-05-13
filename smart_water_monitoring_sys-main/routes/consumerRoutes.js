const express = require('express');
const router = express.Router();
const consumerController = require('../controllers/consumerController');
const authMiddleware = require('../middleware/authMiddleware');

// Protect all consumer routes
router.use(authMiddleware(['consumer']));

router.get('/dashboard', consumerController.getDashboard);
router.get('/bills', consumerController.getBillHistory);
router.post('/complaints', consumerController.raiseComplaint);
router.post('/pay', consumerController.payBill);

module.exports = router;
