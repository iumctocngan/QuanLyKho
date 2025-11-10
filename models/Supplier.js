/**
 * Model Supplier - Quản lý nhà cung cấp
 * Bao gồm thông tin liên hệ, địa chỉ, mức độ ưu tiên
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Supplier = sequelize.define('Supplier', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    supplier_code: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true,
      comment: 'Mã nhà cung cấp'
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: true
      },
      comment: 'Tên nhà cung cấp'
    },
    contact_person: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Người liên hệ'
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
      validate: {
        is: /^[0-9+\-\s()]*$/
      }
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: true,
      validate: {
        isEmail: true
      }
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Địa chỉ'
    },
    region: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Khu vực: Hà Nội, TP.HCM, Miền Bắc, Miền Nam...'
    },
    priority: {
      type: DataTypes.ENUM('high', 'medium', 'low'),
      defaultValue: 'medium',
      comment: 'Mức độ ưu tiên: high-Cao, medium-Trung bình, low-Thấp'
    },
    tax_code: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: 'Mã số thuế'
    },
    bank_account: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: 'Số tài khoản ngân hàng'
    },
    bank_name: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Tên ngân hàng'
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive'),
      defaultValue: 'active',
      comment: 'Trạng thái hợp tác'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Ghi chú'
    }
  }, {
    tableName: 'suppliers',
    timestamps: true,
    underscored: true,
    hooks: {
      // Tự động tạo mã nhà cung cấp
      beforeCreate: async (supplier) => {
        if (!supplier.supplier_code) {
          const count = await Supplier.count();
          supplier.supplier_code = `NCC${String(count + 1).padStart(4, '0')}`;
        }
      }
    }
  });

  return Supplier;
};