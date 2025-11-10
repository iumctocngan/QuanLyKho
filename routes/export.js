// ===== routes/export.js =====
const express = require('express');
const router = express.Router();
const exportController = require('../controllers/exportController');
const { isAuthenticated: isAuth2, authorize: auth2 } = require('../middleware/auth');

// Tất cả routes yêu cầu đăng nhập
router.use(isAuth2);

// Danh sách phiếu xuất
router.get('/', exportController.listExports);

// Form tạo phiếu xuất
router.get('/create', exportController.showExportForm);

// Xử lý tạo phiếu xuất
router.post('/', exportController.createExport);

// Chi tiết phiếu xuất
router.get('/:id', exportController.getExport);

// Form sửa phiếu xuất
router.get('/:id/edit', exportController.showExportForm);

// Xử lý cập nhật phiếu xuất
router.put('/:id', exportController.updateExport);

// Duyệt phiếu xuất (trừ tồn kho) - chỉ manager và admin
router.post('/:id/approve', auth2(['admin', 'manager']), exportController.approveExport);

// Hủy phiếu xuất
router.post('/:id/cancel', exportController.cancelExport);

// Xóa phiếu xuất - chỉ admin
router.delete('/:id', auth2(['admin']), exportController.deleteExport);

module.exports = router;