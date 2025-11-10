// ===== routes/supplier.js =====
const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const { isAuthenticated, authorize } = require('../middleware/auth');

// Tất cả routes yêu cầu đăng nhập
router.use(isAuthenticated);

// Danh sách nhà cung cấp
router.get('/', supplierController.listSuppliers);

// Form thêm nhà cung cấp - chỉ manager và admin
router.get('/create', authorize(['admin', 'manager']), supplierController.showSupplierForm);

// Xử lý thêm nhà cung cấp
router.post('/', authorize(['admin', 'manager']), supplierController.createSupplier);

// Chi tiết nhà cung cấp
router.get('/:id', supplierController.getSupplier);

// Form sửa nhà cung cấp
router.get('/:id/edit', authorize(['admin', 'manager']), supplierController.showSupplierForm);

// Xử lý cập nhật nhà cung cấp
router.put('/:id', authorize(['admin', 'manager']), supplierController.updateSupplier);

// Xóa nhà cung cấp - chỉ admin
router.delete('/:id', authorize(['admin']), supplierController.deleteSupplier);

module.exports = router;