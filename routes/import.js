// ===== routes/import.js =====
const express = require('express');
const router = express.Router();
const importController = require('../controllers/importController');
const { isAuthenticated: isAuth, authorize: auth } = require('../middleware/auth');

// Tất cả routes yêu cầu đăng nhập
router.use(isAuth);

// Danh sách phiếu nhập
router.get('/', importController.listImports);

// Form tạo phiếu nhập
router.get('/create', importController.showImportForm);

// Xử lý tạo phiếu nhập
router.post('/', importController.createImport);

// Chi tiết phiếu nhập
router.get('/:id', importController.getImport);

// Form sửa phiếu nhập
router.get('/:id/edit', importController.showImportForm);

// Xử lý cập nhật phiếu nhập
router.put('/:id', importController.updateImport);

// Duyệt phiếu nhập (cập nhật tồn kho) - chỉ manager và admin
router.post('/:id/approve', auth(['admin', 'manager']), importController.approveImport);

// Hủy phiếu nhập
router.post('/:id/cancel', importController.cancelImport);

// Xóa phiếu nhập - chỉ admin
router.delete('/:id', auth(['admin']), importController.deleteImport);

module.exports = router;