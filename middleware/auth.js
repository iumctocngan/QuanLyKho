/**
 * Middleware xác thực và phân quyền
 */

// Kiểm tra đã đăng nhập chưa
exports.isAuthenticated = (req, res, next) => {
  if (req.session && req.session.user) {
    return next();
  }
  req.flash('error_msg', 'Vui lòng đăng nhập để tiếp tục');
  res.redirect('/auth/login');
};

// Kiểm tra quyền truy cập theo role
exports.authorize = (roles = []) => {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      req.flash('error_msg', 'Vui lòng đăng nhập');
      return res.redirect('/auth/login');
    }

    const userRole = req.session.user.role;
    
    // Nếu không truyền roles hoặc user có role phù hợp
    if (roles.length === 0 || roles.includes(userRole)) {
      return next();
    }

    // Không có quyền
    req.flash('error_msg', 'Bạn không có quyền truy cập chức năng này');
    return res.redirect('/dashboard');
  };
};

// Middleware kiểm tra chỉ admin
exports.isAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  req.flash('error_msg', 'Chỉ Admin mới có quyền truy cập');
  res.redirect('/dashboard');
};

// Middleware kiểm tra admin hoặc manager
exports.isManagerOrAdmin = (req, res, next) => {
  if (req.session && req.session.user) {
    const role = req.session.user.role;
    if (role === 'admin' || role === 'manager') {
      return next();
    }
  }
  req.flash('error_msg', 'Bạn không có quyền truy cập');
  res.redirect('/dashboard');
};