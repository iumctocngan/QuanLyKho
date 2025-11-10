/**
 * Report Routes - Định tuyến cho các báo cáo và thống kê
 */

const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// === Báo cáo tồn kho ===
// URL: /reports/inventory
router.get('/inventory', reportController.inventoryReport);

// === Báo cáo cảnh báo (hết hạn, sắp hết tồn) ===
// URL: /reports/alerts
router.get('/alerts', reportController.alertsReport);

// === Báo cáo thu mua (nhập/xuất kho) ===
// URL: /reports/purchase
router.get('/purchase', reportController.purchaseReport);

module.exports = router;
