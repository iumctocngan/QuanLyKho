/**
 * Model Employee - Quản lý thông tin nhân viên
 * Bao gồm thông tin cá nhân, lương, vị trí làm việc
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Employee = sequelize.define('Employee', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    employee_code: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true,
      comment: 'Mã nhân viên'
    },
    position: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: 'Chức vụ: Thủ kho, Nhân viên kho, Kế toán...'
    },
    department: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Phòng ban'
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
      validate: {
        is: /^[0-9+\-\s()]*$/
      }
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    date_of_birth: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    hire_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: 'Ngày vào làm'
    },
    salary: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      comment: 'Lương cơ bản'
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'resigned'),
      defaultValue: 'active',
      comment: 'Trạng thái làm việc'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Ghi chú'
    }
  }, {
    tableName: 'employees',
    timestamps: true,
    underscored: true,
    hooks: {
      // Tự động tạo mã nhân viên nếu chưa có
      beforeCreate: async (employee) => {
        if (!employee.employee_code) {
          const count = await Employee.count();
          employee.employee_code = `NV${String(count + 1).padStart(4, '0')}`;
        }
      }
    }
  });

  return Employee;
};