/**
 * Model: RewardPenalty (Thưởng / Phạt nhân viên)
 * Bảng: rewards_penalties
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const RewardPenalty = sequelize.define('RewardPenalty', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    employee_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'employees',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    type: {
      type: DataTypes.ENUM('reward', 'penalty'),
      allowNull: false,
      comment: 'Loại: reward-Thưởng, penalty-Phạt'
    },
    amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: {
        min: 0
      },
      comment: 'Số tiền thưởng/phạt'
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: 'Lý do thưởng/phạt'
    },
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: 'Ngày áp dụng'
    },
    created_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      },
      comment: 'ID người tạo quyết định'
    }
  }, {
    tableName: 'rewards_penalties',
    timestamps: true,
    underscored: true
  });

  return RewardPenalty;
};
