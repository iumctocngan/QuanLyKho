/**
 * Model ImportOrder - Quản lý phiếu nhập kho
 * Lưu thông tin về các lần nhập hàng từ nhà cung cấp
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ImportOrder = sequelize.define('ImportOrder', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    order_code: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true,
      comment: 'Mã phiếu nhập (VD: PN20241023001)'
    },
    supplier_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'suppliers',
        key: 'id'
      },
      comment: 'ID nhà cung cấp'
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
    import_date: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: 'Ngày nhập hàng'
    },
    total_amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      comment: 'Tổng giá trị phiếu nhập'
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'cancelled'),
      defaultValue: 'pending',
      comment: 'Trạng thái: pending-Đang xử lý, completed-Hoàn thành, cancelled-Đã hủy'
    },
    payment_status: {
      type: DataTypes.ENUM('unpaid', 'partial', 'paid'),
      defaultValue: 'unpaid',
      comment: 'Trạng thái thanh toán'
    },
    paid_amount: {
      type: DataTypes.DECIMAL(15, 2),
      defaultValue: 0,
      comment: 'Số tiền đã thanh toán'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Ghi chú'
    }
  }, {
    tableName: 'import_orders',
    timestamps: true,
    underscored: true,
    hooks: {
      // Tự động tạo mã phiếu nhập nếu chưa có
      beforeCreate: async (order) => {
        if (!order.order_code) {
          const count = await ImportOrder.count();
          const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
          order.order_code = `PN${date}${String(count + 1).padStart(3, '0')}`;
        }
      }
    }
  });

  // Instance method - Kiểm tra đã thanh toán đủ chưa
  ImportOrder.prototype.isFullyPaid = function() {
    return this.paid_amount >= this.total_amount;
  };

  // Instance method - Tính số tiền còn nợ
  ImportOrder.prototype.getRemainingAmount = function() {
    return Math.max(0, this.total_amount - this.paid_amount);
  };

  return ImportOrder;
};