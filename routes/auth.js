/**
 * Routes cho Authentication và Main routes
 */

const express = require('express');
const router = express.Router();

// ===== AUTH ROUTES (routes/auth.js) =====
const authController = require('../controllers/authController');

router.get('/login', authController.showLogin);
router.post('/login', authController.login);
router.get('/logout', authController.logout);
router.get('/check-session', authController.checkSession);

module.exports = router;

