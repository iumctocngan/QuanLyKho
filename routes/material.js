/**
 * Routes cho quản lý Nguyên liệu
 */

const express = require('express');
const router = express.Router();
const materialController = require('../controllers/materialController');
const { isAuthenticated, authorize } = require('../middleware/auth');

// Tất cả routes yêu cầu đăng nhập
router.use(isAuthenticated);

// Danh sách nguyên liệu
router.get('/', materialController.listMaterials);

// Form thêm nguyên liệu mới - chỉ manager và admin
router.get('/create', authorize(['admin', 'manager']), materialController.showMaterialForm);

// Xử lý thêm nguyên liệu
router.post('/', authorize(['admin', 'manager']), materialController.createMaterial);

// Chi tiết nguyên liệu
router.get('/:id', materialController.getMaterial);

// Form sửa nguyên liệu - chỉ manager và admin
router.get('/:id/edit', authorize(['admin', 'manager']), materialController.showMaterialForm);

// Xử lý cập nhật nguyên liệu
router.put('/:id', authorize(['admin', 'manager']), materialController.updateMaterial);

// Xóa nguyên liệu - chỉ admin
router.delete('/:id', authorize(['admin']), materialController.deleteMaterial);

module.exports = router;