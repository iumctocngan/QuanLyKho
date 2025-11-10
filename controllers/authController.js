/**
 * Auth Controller - Xử lý đăng nhập, đăng xuất, xác thực
 */

const db = require('../models');
const User = db.User;

// Hiển thị trang đăng nhập
exports.showLogin = (req, res) => {
  // Nếu đã đăng nhập, chuyển về dashboard
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  
  res.render('auth/login', {
    title: 'Đăng nhập',
    layout: false // Không dùng layout chính
  });
};

// Xử lý đăng nhập
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      req.flash('error_msg', 'Vui lòng nhập đầy đủ thông tin');
      return res.redirect('/auth/login');
    }

    // Tìm user theo username
    const user = await User.findOne({
      where: { username },
      include: [{
        model: db.Employee,
        as: 'employee',
        required: false
      }]
    });

    if (!user) {
      req.flash('error_msg', 'Tên đăng nhập không tồn tại');
      return res.redirect('/auth/login');
    }

    // Kiểm tra tài khoản có active không
    if (!user.is_active) {
      req.flash('error_msg', 'Tài khoản đã bị khóa');
      return res.redirect('/auth/login');
    }

    // So sánh mật khẩu
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      req.flash('error_msg', 'Mật khẩu không chính xác');
      return res.redirect('/auth/login');
    }

    // Cập nhật last_login
    await user.update({ last_login: new Date() });

    // Lưu thông tin vào session
    req.session.user = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      employee_id: user.employee ? user.employee.id : null
    };

    req.flash('success_msg', `Xin chào ${user.full_name}!`);
    res.redirect('/dashboard');

  } catch (error) {
    console.error('Login error:', error);
    req.flash('error_msg', 'Có lỗi xảy ra, vui lòng thử lại');
    res.redirect('/auth/login');
  }
};

// Đăng xuất
exports.logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/auth/login');
  });
};

// API kiểm tra session (dùng cho AJAX)
exports.checkSession = (req, res) => {
  if (req.session.user) {
    res.json({ 
      authenticated: true, 
      user: req.session.user 
    });
  } else {
    res.json({ authenticated: false });
  }
};