/**
 * Model: ExportOrderDetail (Chi tiết phiếu xuất)
 * Bảng: export_order_details
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ExportOrderDetail = sequelize.define('ExportOrderDetail', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    export_order_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'export_orders',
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
      comment: 'Số lượng xuất'
    },
    price: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0
      },
      comment: 'Giá xuất đơn vị (thường là giá nhập)'
    }
  }, {
    tableName: 'export_order_details',
    timestamps: true,
    underscored: true
  });

  return ExportOrderDetail;
};
