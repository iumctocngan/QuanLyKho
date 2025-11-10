/**
 * Models chấm công nhân viên
 * File này chứa: Attendance
 */

// models/attendance.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Attendance = sequelize.define('Attendance', {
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
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: 'Ngày chấm công'
    },
    status: {
      type: DataTypes.ENUM('present', 'absent', 'late', 'leave'),
      defaultValue: 'present',
      comment: 'Trạng thái: present-Có mặt, absent-Vắng, late-Trễ, leave-Nghỉ phép'
    },
    check_in: {
      type: DataTypes.TIME,
      allowNull: true,
      comment: 'Giờ vào'
    },
    check_out: {
      type: DataTypes.TIME,
      allowNull: true,
      comment: 'Giờ ra'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Ghi chú'
    }
  }, {
    tableName: 'attendances',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['employee_id', 'date']
      }
    ]
  });

  return Attendance;
};
