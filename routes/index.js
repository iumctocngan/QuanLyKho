// ===== MAIN ROUTES (routes/index.js) =====

const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const dashboardController = require('../controllers/dashboardController');

// Trang chủ - redirect đến dashboard nếu đã login, ngược lại đến login
router.get('/', (req, res) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  res.redirect('/auth/login');
});

// Dashboard - yêu cầu đăng nhập
router.get('/dashboard', isAuthenticated, dashboardController.dashboard);

module.exports = router;
