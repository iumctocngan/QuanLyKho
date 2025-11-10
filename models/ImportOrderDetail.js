/**
 * Model: ImportOrderDetail (Chi tiết phiếu nhập)
 * Bảng: import_order_details
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ImportOrderDetail = sequelize.define('ImportOrderDetail', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    import_order_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'import_orders',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    material_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'materials',
        key: 'id'
      }
    },
    quantity: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0.01
      },
      comment: 'Số lượng nhập'
    },
    price: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0
      },
      comment: 'Giá nhập đơn vị'
    },
    subtotal: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      comment: 'Thành tiền = quantity × price'
    }
  }, {
    tableName: 'import_order_details',
    timestamps: true,
    underscored: true,
    hooks: {
      // === Hook: Tự động tính subtotal trước khi lưu ===
      beforeSave: async (detail) => {
        detail.subtotal = detail.quantity * detail.price;
      }
    }
  });

  return ImportOrderDetail;
};
