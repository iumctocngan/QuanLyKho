/**
 * Model Material - Quản lý nguyên liệu
 * Bao gồm thông tin nguyên liệu, giá, tồn kho, hạn sử dụng
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Material = sequelize.define('Material', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    material_code: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true,
      comment: 'Mã nguyên liệu'
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: true
      },
      comment: 'Tên nguyên liệu'
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'categories',
        key: 'id'
      },
      onDelete: 'SET NULL'
    },
    supplier_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'suppliers',
        key: 'id'
      },
      onDelete: 'SET NULL',
      comment: 'Nhà cung cấp chính'
    },
    unit: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'kg',
      comment: 'Đơn vị tính: kg, lít, bao, thùng...'
    },
    price: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      comment: 'Giá nhập trung bình'
    },
    quantity: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      comment: 'Số lượng tồn kho hiện tại'
    },
    min_stock: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 10,
      comment: 'Mức tồn kho tối thiểu (cảnh báo khi < min_stock)'
    },
    max_stock: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
      comment: 'Mức tồn kho tối đa'
    },
    expiry_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: 'Hạn sử dụng'
    },
    status: {
      type: DataTypes.ENUM('available', 'low_stock', 'out_of_stock', 'expired'),
      defaultValue: 'available',
      comment: 'Trạng thái'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Mô tả'
    },
    image_url: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'URL hình ảnh'
    }
  }, {
    tableName: 'materials',
    timestamps: true,
    underscored: true,
    hooks: {
      // Tự động tạo mã nguyên liệu
      beforeCreate: async (material) => {
        if (!material.material_code) {
          const count = await Material.count();
          material.material_code = `NL${String(count + 1).padStart(4, '0')}`;
        }
      },
      // Tự động cập nhật trạng thái
      beforeSave: async (material) => {
        if (material.quantity <= 0) {
          material.status = 'out_of_stock';
        } else if (material.quantity < material.min_stock) {
          material.status = 'low_stock';
        } else if (material.expiry_date && new Date(material.expiry_date) < new Date()) {
          material.status = 'expired';
        } else {
          material.status = 'available';
        }
      }
    }
  });

  // Instance method - Kiểm tra còn hàng
  Material.prototype.isAvailable = function() {
    return this.quantity > 0 && this.status !== 'expired';
  };

  // Instance method - Kiểm tra sắp hết hạn (trong vòng 30 ngày)
  Material.prototype.isExpiringSoon = function() {
    if (!this.expiry_date) return false;
    const daysUntilExpiry = Math.ceil((new Date(this.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry > 0 && daysUntilExpiry <= 30;
  };

  return Material;
};