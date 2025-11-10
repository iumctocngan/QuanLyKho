/**
 * Employee Controller - Quản lý nhân viên
 * Bao gồm: CRUD nhân viên, chấm công, thưởng phạt
 */

const db = require('../models');
const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');

// ===== QUẢN LÝ NHÂN VIÊN =====

/**
 * Hiển thị danh sách nhân viên
 */
exports.listEmployees = async (req, res) => {
  try {
    const { search, status, department, page = 1 } = req.query;
    const limit = 20;
    const offset = (page - 1) * limit;

    // Build where clause
    const where = {};
    if (search) {
      where[Op.or] = [
        { employee_code: { [Op.like]: `%${search}%` } },
        { position: { [Op.like]: `%${search}%` } },
        { department: { [Op.like]: `%${search}%` } },
        { '$user.full_name$': { [Op.like]: `%${search}%` } }
      ];
    }
    if (status) where.status = status;
    if (department) where.department = department;

    // Lấy dữ liệu
    const { count, rows: employees } = await db.Employee.findAndCountAll({
      where,
      include: [{
        model: db.User,
        as: 'user',
        attributes: ['id', 'username', 'full_name', 'email', 'role']
      }],
      limit,
      offset,
      order: [['created_at', 'ASC']]
    });

    // Lấy danh sách phòng ban để filter
    const departments = await db.Employee.findAll({
      attributes: [[db.sequelize.fn('DISTINCT', db.sequelize.col('department')), 'department']],
      where: { department: { [Op.ne]: null } },
      raw: true
    });

    res.render('employees/list', {
      title: 'Quản lý Nhân viên',
      employees,
      departments: departments.map(d => d.department),
      pagination: {
        page: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalItems: count
      },
      filters: { search, status, department }
    });

  } catch (error) {
    console.error('List employees error:', error);
    req.flash('error_msg', 'Không thể tải danh sách nhân viên');
    res.redirect('/dashboard');
  }
};

/**
 * Hiển thị chi tiết nhân viên
 */
exports.getEmployee = async (req, res) => {
  try {
    const employee = await db.Employee.findByPk(req.params.id, {
      include: [
        {
          model: db.User,
          as: 'user',
          attributes: ['id', 'username', 'full_name', 'email', 'role', 'last_login']
        },
        {
          model: db.Attendance,
          as: 'attendances',
          limit: 10,
          order: [['date', 'DESC']]
        },
        {
          model: db.RewardPenalty,
          as: 'rewardsPenalties',
          limit: 10,
          order: [['date', 'DESC']]
        }
      ]
    });

    if (!employee) {
      req.flash('error_msg', 'Không tìm thấy nhân viên');
      return res.redirect('/employees');
    }

    // Thống kê chấm công tháng hiện tại
    const currentMonth = new Date();
    const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

    const attendanceStats = await db.Attendance.findAll({
      where: {
        employee_id: employee.id,
        date: {
          [Op.between]: [startOfMonth, endOfMonth]
        }
      },
      attributes: [
        'status',
        [db.sequelize.fn('COUNT', db.sequelize.col('status')), 'count']
      ],
      group: ['status'],
      raw: true
    });

    // Tính tổng thưởng phạt
    const rewardPenaltyStats = await db.RewardPenalty.findAll({
      where: { employee_id: employee.id },
      attributes: [
        'type',
        [db.sequelize.fn('SUM', db.sequelize.col('amount')), 'total']
      ],
      group: ['type'],
      raw: true
    });

    res.render('employees/detail', {
      title: `Chi tiết: ${employee.user.full_name}`,
      employee,
      attendanceStats,
      rewardPenaltyStats
    });

  } catch (error) {
    console.error('Get employee error:', error);
    req.flash('error_msg', 'Không thể tải thông tin nhân viên');
    res.redirect('/employees');
  }
};

/**
 * Hiển thị form thêm/sửa nhân viên
 */
exports.showEmployeeForm = async (req, res) => {
  try {
    let employee = null;
    let user = null;

    if (req.params.id) {
      employee = await db.Employee.findByPk(req.params.id, {
        include: [{
          model: db.User,
          as: 'user'
        }]
      });

      if (!employee) {
        req.flash('error_msg', 'Không tìm thấy nhân viên');
        return res.redirect('/employees');
      }

      user = employee.user;
    }

    res.render('employees/form', {
      title: employee ? 'Cập nhật Nhân viên' : 'Thêm Nhân viên',
      employee,
      user
    });

  } catch (error) {
    console.error('Show employee form error:', error);
    req.flash('error_msg', 'Không thể tải form');
    res.redirect('/employees');
  }
};

/**
 * Tạo nhân viên mới
 */
exports.createEmployee = async (req, res) => {
  const transaction = await db.sequelize.transaction();

  try {
    const {
      username,
      password,
      full_name,
      email,
      role,
      position,
      department,
      phone,
      address,
      date_of_birth,
      hire_date,
      salary
    } = req.body;

    // Validate
    if (!username || !password || !full_name || !position) {
      req.flash('error_msg', 'Vui lòng điền đầy đủ thông tin bắt buộc');
      return res.redirect('/employees/create');
    }

    // Kiểm tra username đã tồn tại
    const existingUser = await db.User.findOne({ where: { username } });
    if (existingUser) {
      req.flash('error_msg', 'Tên đăng nhập đã tồn tại');
      return res.redirect('/employees/create');
    }

    // Tạo User
    const user = await db.User.create({
      username,
      password, // Sẽ tự động hash qua hook
      full_name,
      email: email || null,
      role: role || 'staff'
    }, { transaction });

    // Tạo Employee
    const employee = await db.Employee.create({
      user_id: user.id,
      position,
      department: department || null,
      phone: phone || null,
      address: address || null,
      date_of_birth: date_of_birth || null,
      hire_date: hire_date || new Date(),
      salary: salary || 0,
      status: 'active'
    }, { transaction });

    await transaction.commit();

    req.flash('success_msg', 'Thêm nhân viên thành công');
    res.redirect(`/employees/${employee.id}`);

  } catch (error) {
    await transaction.rollback();
    console.error('Create employee error:', error);
    req.flash('error_msg', 'Không thể thêm nhân viên');
    res.redirect('/employees/create');
  }
};

/**
 * Cập nhật thông tin nhân viên
 */
exports.updateEmployee = async (req, res) => {
  const transaction = await db.sequelize.transaction();

  try {
    const employee = await db.Employee.findByPk(req.params.id, {
      include: [{ model: db.User, as: 'user' }]
    });

    if (!employee) {
      req.flash('error_msg', 'Không tìm thấy nhân viên');
      return res.redirect('/employees');
    }

    const {
      full_name,
      email,
      role,
      position,
      department,
      phone,
      address,
      date_of_birth,
      salary,
      status,
      password // Optional: chỉ update nếu có
    } = req.body;

    // Update User
    const userUpdate = {
      full_name,
      email: email || null,
      role: role || employee.user.role
    };
    
    // Chỉ update password nếu có nhập
    if (password && password.trim() !== '') {
      userUpdate.password = password;
    }

    await employee.user.update(userUpdate, { transaction });

    // Update Employee
    await employee.update({
      position,
      department: department || null,
      phone: phone || null,
      address: address || null,
      date_of_birth: date_of_birth || null,
      salary: salary || employee.salary,
      status: status || employee.status
    }, { transaction });

    await transaction.commit();

    req.flash('success_msg', 'Cập nhật nhân viên thành công');
    res.redirect(`/employees/${employee.id}`);

  } catch (error) {
    await transaction.rollback();
    console.error('Update employee error:', error);
    req.flash('error_msg', 'Không thể cập nhật nhân viên');
    res.redirect(`/employees/${req.params.id}/edit`);
  }
};

/**
 * Xóa nhân viên
 */
exports.deleteEmployee = async (req, res) => {
  const transaction = await db.sequelize.transaction();
  
  try {
    const employee = await db.Employee.findByPk(req.params.id, {
      include: [{ model: db.User, as: 'user' }]
    });

    if (!employee) {
      req.flash('error_msg', 'Không tìm thấy nhân viên');
      return res.redirect('/employees');
    }

    // Kiểm tra xem nhân viên có dữ liệu liên quan không
    const hasImportOrders = await db.ImportOrder.count({
      where: { employee_id: employee.id }
    });
    
    const hasExportOrders = await db.ExportOrder.count({
      where: { employee_id: employee.id }
    });

    if (hasImportOrders > 0 || hasExportOrders > 0) {
      // Nếu có phiếu nhập/xuất → Chỉ cho phép soft delete
      await employee.update({ status: 'resigned' }, { transaction });
      await transaction.commit();
      
      req.flash('success_msg', `Không thể xóa vì nhân viên đã tạo ${hasImportOrders + hasExportOrders} phiếu. Đã chuyển sang trạng thái "Nghỉ việc".`);
    } else {
      // Không có dữ liệu liên quan → Xóa hoàn toàn
      const userId = employee.user_id;
      
      // Xóa employee (sẽ tự động xóa attendance, rewards_penalties do CASCADE)
      await employee.destroy({ transaction });
      
      // Xóa user
      await db.User.destroy({
        where: { id: userId },
        transaction
      });
      
      await transaction.commit();
      
      req.flash('success_msg', 'Đã xóa nhân viên hoàn toàn khỏi hệ thống');
    }
    
    res.redirect('/employees');

  } catch (error) {
    await transaction.rollback();
    console.error('Delete employee error:', error);
    req.flash('error_msg', 'Không thể xóa nhân viên: ' + error.message);
    res.redirect('/employees');
  }
};

// ===== CHẤM CÔNG =====

/**
 * Hiển thị bảng chấm công
 */
exports.showAttendance = async (req, res) => {
  try {
    const { month, year, employee_id } = req.query;
    const currentDate = new Date();
    const selectedMonth = month || (currentDate.getMonth() + 1);
    const selectedYear = year || currentDate.getFullYear();

    // Lấy danh sách nhân viên active
    const employees = await db.Employee.findAll({
      where: { status: 'active' },
      include: [{
        model: db.User,
        as: 'user',
        attributes: ['full_name']
      }],
      order: [['employee_code', 'ASC']]
    });

    // Lấy dữ liệu chấm công
    const startDate = new Date(selectedYear, selectedMonth - 1, 1);
    const endDate = new Date(selectedYear, selectedMonth, 0);

    const where = {
      date: {
        [Op.between]: [startDate, endDate]
      }
    };

    if (employee_id) {
      where.employee_id = employee_id;
    }

    const attendances = await db.Attendance.findAll({
      where,
      include: [{
        model: db.Employee,
        as: 'employee',
        include: [{
          model: db.User,
          as: 'user',
          attributes: ['full_name']
        }]
      }],
      order: [['date', 'DESC']]
    });

    res.render('employees/attendance', {
      title: 'Chấm công',
      employees,
      attendances,
      filters: { month: selectedMonth, year: selectedYear, employee_id }
    });

  } catch (error) {
    console.error('Show attendance error:', error);
    req.flash('error_msg', 'Không thể tải dữ liệu chấm công');
    res.redirect('/employees');
  }
};

/**
 * Tạo/Cập nhật chấm công
 */
exports.saveAttendance = async (req, res) => {
  try {
    const { employee_id, date, status, check_in, check_out, notes } = req.body;

    if (!employee_id || !date || !status) {
      req.flash('error_msg', 'Vui lòng điền đầy đủ thông tin');
      // Redirect về trang chi tiết nhân viên nếu có employee_id
      if (employee_id) {
        return res.redirect(`/employees/${employee_id}`);
      }
      return res.redirect('/employees/attendance');
    }

    // Kiểm tra nhân viên có tồn tại không
    const employee = await db.Employee.findByPk(employee_id);
    if (!employee) {
      req.flash('error_msg', 'Không tìm thấy nhân viên');
      return res.redirect('/employees');
    }

    // Kiểm tra đã có chấm công chưa
    const [attendance, created] = await db.Attendance.findOrCreate({
      where: {
        employee_id,
        date
      },
      defaults: {
        status,
        check_in: check_in || null,
        check_out: check_out || null,
        notes: notes || null
      }
    });

    // Nếu đã có thì update
    if (!created) {
      await attendance.update({
        status,
        check_in: check_in || null,
        check_out: check_out || null,
        notes: notes || null
      });
    }

    req.flash('success_msg', 'Lưu chấm công thành công');
    // Redirect về trang chi tiết nhân viên
    res.redirect(`/employees/${employee_id}`);

  } catch (error) {
    console.error('Save attendance error:', error);
    req.flash('error_msg', 'Không thể lưu chấm công');
    // Nếu có employee_id trong body thì quay về trang đó
    const employeeId = req.body.employee_id;
    if (employeeId) {
      return res.redirect(`/employees/${employeeId}`);
    }
    res.redirect('/employees/attendance');
  }
};

// ===== THƯỞNG PHẠT =====

/**
 * Hiển thị danh sách thưởng phạt
 */
exports.showRewardsPenalties = async (req, res) => {
  try {
    const { type, employee_id, page = 1 } = req.query;
    const limit = 20;
    const offset = (page - 1) * limit;

    const where = {};
    if (type) where.type = type;
    if (employee_id) where.employee_id = employee_id;

    const { count, rows: rewardsPenalties } = await db.RewardPenalty.findAndCountAll({
      where,
      include: [
        {
          model: db.Employee,
          as: 'employee',
          include: [{
            model: db.User,
            as: 'user',
            attributes: ['full_name']
          }]
        }
      ],
      limit,
      offset,
      order: [['date', 'DESC']]
    });

    // Lấy danh sách nhân viên để filter
    const employees = await db.Employee.findAll({
      where: { status: 'active' },
      include: [{
        model: db.User,
        as: 'user',
        attributes: ['full_name']
      }],
      order: [[{ model: db.User, as: 'user' }, 'full_name', 'ASC']]
    });

    res.render('employees/rewards-penalties', {
      title: 'Thưởng - Phạt',
      rewardsPenalties,
      employees,
      pagination: {
        page: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalItems: count
      },
      filters: { type, employee_id }
    });

  } catch (error) {
    console.error('Show rewards penalties error:', error);
    req.flash('error_msg', 'Không thể tải dữ liệu thưởng phạt');
    res.redirect('/employees');
  }
};

/**
 * Tạo thưởng/phạt
 */
/**
 * Tạo thưởng/phạt
 */
exports.createRewardPenalty = async (req, res) => {
  try {
    const { employee_id, type, amount, reason, date } = req.body;

    if (!employee_id || !type || !amount || !reason || !date) {
      req.flash('error_msg', 'Vui lòng điền đầy đủ thông tin');
      if (employee_id) {
        return res.redirect(`/employees/${employee_id}`);
      }
      return res.redirect('/employees/rewards-penalties');
    }

    // Kiểm tra nhân viên có tồn tại không
    const employee = await db.Employee.findByPk(employee_id);
    if (!employee) {
      req.flash('error_msg', 'Không tìm thấy nhân viên');
      return res.redirect('/employees');
    }

    await db.RewardPenalty.create({
      employee_id,
      type,
      amount,
      reason,
      date,
      created_by: req.session.user.id
    });

    req.flash('success_msg', `Thêm ${type === 'reward' ? 'thưởng' : 'phạt'} thành công`);
    // Redirect về trang chi tiết nhân viên
    res.redirect(`/employees/${employee_id}`);

  } catch (error) {
    console.error('Create reward/penalty error:', error);
    req.flash('error_msg', 'Không thể tạo thưởng/phạt');
    const employeeId = req.body.employee_id;
    if (employeeId) {
      return res.redirect(`/employees/${employeeId}`);
    }
    res.redirect('/employees/rewards-penalties');
  }
};

/**
 * Xóa thưởng/phạt
 */
exports.deleteRewardPenalty = async (req, res) => {
  try {
    const rewardPenalty = await db.RewardPenalty.findByPk(req.params.id);

    if (!rewardPenalty) {
      req.flash('error_msg', 'Không tìm thấy bản ghi');
      // Lấy employee_id từ query nếu có
      const employeeId = req.query.employee_id;
      if (employeeId) {
        return res.redirect(`/employees/${employeeId}`);
      }
      return res.redirect('/employees/rewards-penalties');
    }

    // Lưu employee_id trước khi xóa
    const employeeId = rewardPenalty.employee_id;

    await rewardPenalty.destroy();

    req.flash('success_msg', 'Xóa thành công');
    
    // Ưu tiên employee_id từ query parameter
    const redirectEmployeeId = req.query.employee_id || employeeId;
    
    if (redirectEmployeeId) {
      return res.redirect(`/employees/${redirectEmployeeId}`);
    }
    
    res.redirect('/employees/rewards-penalties');

  } catch (error) {
    console.error('Delete reward/penalty error:', error);
    req.flash('error_msg', 'Không thể xóa');
    
    // Quay về trang nhân viên nếu có employee_id
    const employeeId = req.query.employee_id;
    if (employeeId) {
      return res.redirect(`/employees/${employeeId}`);
    }
    res.redirect('/employees/rewards-penalties');
  }
};