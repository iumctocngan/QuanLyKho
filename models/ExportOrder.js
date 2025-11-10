/**
 * Model ExportOrder - Quản lý phiếu xuất kho
 * Lưu thông tin về các lần xuất hàng (sản xuất, bán, hủy...)
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ExportOrder = sequelize.define('ExportOrder', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    order_code: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true,
      comment: 'Mã phiếu xuất (VD: PX20241023001)'
    },
    employee_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'employees',
        key: 'id'
      },
      comment: 'ID nhân viên lập phiếu'
    },
    export_date: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: 'Ngày xuất hàng'
    },
    purpose: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: 'Mục đích xuất: Sản xuất, Bán hàng, Hủy hàng hết hạn, Trả nhà cung cấp...'
    },
    receiver: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Người/Đơn vị nhận hàng'
    },
    total_amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      comment: 'Tổng giá trị phiếu xuất'
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'cancelled'),
      defaultValue: 'pending',
      comment: 'Trạng thái: pending-Đang xử lý, completed-Hoàn thành, cancelled-Đã hủy'
    },
    approved_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      },
      comment: 'ID người phê duyệt'
    },
    approved_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Thời gian phê duyệt'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Ghi chú'
    }
  }, {
    tableName: 'export_orders',
    timestamps: true,
    underscored: true,
    hooks: {
      // Tự động tạo mã phiếu xuất nếu chưa có
      beforeCreate: async (order) => {
        if (!order.order_code) {
          const count = await ExportOrder.count();
          const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
          order.order_code = `PX${date}${String(count + 1).padStart(3, '0')}`;
        }
      }
    }
  });

  // Instance method - Kiểm tra đã được phê duyệt chưa
  ExportOrder.prototype.isApproved = function() {
    return this.approved_by !== null && this.approved_at !== null;
  };

  // Instance method - Kiểm tra có thể chỉnh sửa không
  ExportOrder.prototype.canEdit = function() {
    return this.status === 'pending';
  };

  return ExportOrder;
};