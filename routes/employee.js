/**
 * Routes cho quản lý Nhân viên
 */

const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const { isAuthenticated, authorize } = require('../middleware/auth');

// Tất cả routes yêu cầu đăng nhập và quyền admin
router.use(isAuthenticated);
router.use(authorize(['admin']));

// ===== QUẢN LÝ NHÂN VIÊN =====

// Danh sách nhân viên
router.get('/', employeeController.listEmployees);

// Form thêm nhân viên mới
router.get('/create', employeeController.showEmployeeForm);

// Xử lý thêm nhân viên
router.post('/', employeeController.createEmployee);

// Chi tiết nhân viên
router.get('/:id', employeeController.getEmployee);

// Form sửa nhân viên
router.get('/:id/edit', employeeController.showEmployeeForm);

// Xử lý cập nhật nhân viên
router.put('/:id', employeeController.updateEmployee);

// Xóa nhân viên
router.delete('/:id', employeeController.deleteEmployee);

// ===== CHẤM CÔNG =====

// Trang chấm công
router.get('/attendance/list', employeeController.showAttendance);

// Lưu chấm công
router.post('/attendance', employeeController.saveAttendance);

// ===== THƯỞNG PHẠT =====

// Danh sách thưởng phạt
router.get('/rewards-penalties/list', employeeController.showRewardsPenalties);

// Tạo thưởng/phạt
router.post('/rewards-penalties', employeeController.createRewardPenalty);

// Xóa thưởng/phạt
router.delete('/rewards-penalties/:id', employeeController.deleteRewardPenalty);

module.exports = router;