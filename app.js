/**
 * File khởi chạy chính của ứng dụng Quản lý Kho Sữa Hạt
 * Mô hình MVC với Node.js + Express + Sequelize + MySQL
 */

require('dotenv').config();
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const path = require('path');
const methodOverride = require('method-override');
const engine = require('ejs-mate');
// Import database
const db = require('./models');

// Import routes
const indexRoutes = require('./routes/index');
const authRoutes = require('./routes/auth');
const employeeRoutes = require('./routes/employee');
const supplierRoutes = require('./routes/supplier');
const materialRoutes = require('./routes/material');
const importRoutes = require('./routes/import');
const exportRoutes = require('./routes/export');
const reportRoutes = require('./routes/report');

// Khởi tạo Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Cấu hình view engine EJS
app.engine('ejs', engine);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(methodOverride('_method'));

// Cấu hình session
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 // 24 giờ
  }
}));

// Flash messages
app.use(flash());

// Global variables cho views
app.use((req, res, next) => {
  res.locals.success_msg = req.flash('success_msg');
  res.locals.error_msg = req.flash('error_msg');
  res.locals.error = req.flash('error');
  res.locals.user = req.session.user || null;
  res.locals.appName = process.env.APP_NAME || 'Quản Lý Kho';
  next();
});

// Routes
app.use('/', indexRoutes);
app.use('/auth', authRoutes);
app.use('/employees', employeeRoutes);
app.use('/suppliers', supplierRoutes);
app.use('/materials', materialRoutes);
app.use('/imports', importRoutes);
app.use('/exports', exportRoutes);
app.use('/reports', reportRoutes);

// Đồng bộ database và khởi chạy server
db.sequelize.sync({ alter: false })
  .then(() => {
    console.log('✅ Database synchronized successfully');
    app.listen(PORT, () => {
      console.log(`🚀 Server is running on http://localhost:${PORT}`);
      console.log(`📦 Environment: ${process.env.NODE_ENV}`);
    });
  })
  .catch(err => {
    console.error('❌ Unable to sync database:', err);
  });

module.exports = app;