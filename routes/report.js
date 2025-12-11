/**
 * Report Routes - Định tuyến cho các báo cáo và thống kê
 */

const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// === Báo cáo tồn kho ===
router.get('/inventory', reportController.inventoryReport);

// === Báo cáo cảnh báo ===
router.get('/alerts', reportController.alertsReport);

// === Báo cáo thu mua ===
router.get('/purchase', reportController.purchaseReport); // 

// === AI Purchase Plan ===
router.get('/purchase/ai-plan', reportController.getAiPurchasePlan);

module.exports = router;