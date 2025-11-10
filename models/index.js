/**
 * Khởi tạo Sequelize và import tất cả models
 * Thiết lập các mối quan hệ giữa các bảng
 */

const { Sequelize } = require('sequelize');
const config = require('../config/database');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

// Khởi tạo Sequelize instance
const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: dbConfig.dialect,
    logging: dbConfig.logging,
    timezone: dbConfig.timezone,
    pool: dbConfig.pool
  }
);

// Import models
const User = require('./User')(sequelize);
const Employee = require('./Employee')(sequelize);
const Attendance = require('./Attendance')(sequelize);
const RewardPenalty = require('./RewardPenalty')(sequelize);
const Supplier = require('./Supplier')(sequelize);
const Category = require('./Category')(sequelize);
const Material = require('./Material')(sequelize);
const ImportOrder = require('./ImportOrder')(sequelize);
const ImportOrderDetail = require('./ImportOrderDetail')(sequelize);
const ExportOrder = require('./ExportOrder')(sequelize);
const ExportOrderDetail = require('./ExportOrderDetail')(sequelize);

// Thiết lập các mối quan hệ (Relationships)

// User - Employee (1:1)
User.hasOne(Employee, { foreignKey: 'user_id', as: 'employee' });
Employee.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Employee - Attendance (1:N)
Employee.hasMany(Attendance, { foreignKey: 'employee_id', as: 'attendances' });
Attendance.belongsTo(Employee, { foreignKey: 'employee_id', as: 'employee' });

// Employee - RewardPenalty (1:N)
Employee.hasMany(RewardPenalty, { foreignKey: 'employee_id', as: 'rewardsPenalties' });
RewardPenalty.belongsTo(Employee, { foreignKey: 'employee_id', as: 'employee' });

// Category - Material (1:N)
Category.hasMany(Material, { foreignKey: 'category_id', as: 'materials' });
Material.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });

// Supplier - Material (1:N)
Supplier.hasMany(Material, { foreignKey: 'supplier_id', as: 'materials' });
Material.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });

// Supplier - ImportOrder (1:N)
Supplier.hasMany(ImportOrder, { foreignKey: 'supplier_id', as: 'importOrders' });
ImportOrder.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });

// Employee - ImportOrder (1:N)
Employee.hasMany(ImportOrder, { foreignKey: 'employee_id', as: 'importOrders' });
ImportOrder.belongsTo(Employee, { foreignKey: 'employee_id', as: 'employee' });

// ImportOrder - ImportOrderDetail (1:N)
ImportOrder.hasMany(ImportOrderDetail, { foreignKey: 'import_order_id', as: 'details' });
ImportOrderDetail.belongsTo(ImportOrder, { foreignKey: 'import_order_id', as: 'importOrder' });

// Material - ImportOrderDetail (1:N)
Material.hasMany(ImportOrderDetail, { foreignKey: 'material_id', as: 'importDetails' });
ImportOrderDetail.belongsTo(Material, { foreignKey: 'material_id', as: 'material' });

// Employee - ExportOrder (1:N)
Employee.hasMany(ExportOrder, { foreignKey: 'employee_id', as: 'exportOrders' });
ExportOrder.belongsTo(Employee, { foreignKey: 'employee_id', as: 'employee' });

// ExportOrder - ExportOrderDetail (1:N)
ExportOrder.hasMany(ExportOrderDetail, { foreignKey: 'export_order_id', as: 'details' });
ExportOrderDetail.belongsTo(ExportOrder, { foreignKey: 'export_order_id', as: 'exportOrder' });

// Material - ExportOrderDetail (1:N)
Material.hasMany(ExportOrderDetail, { foreignKey: 'material_id', as: 'exportDetails' });
ExportOrderDetail.belongsTo(Material, { foreignKey: 'material_id', as: 'material' });

// Export tất cả
const db = {
  sequelize,
  Sequelize,
  User,
  Employee,
  Attendance,
  RewardPenalty,
  Supplier,
  Category,
  Material,
  ImportOrder,
  ImportOrderDetail,
  ExportOrder,
  ExportOrderDetail
};

module.exports = db;