/**
 * Script tạo dữ liệu demo cho hệ thống
 * Chạy: node seeders/demo-data.js
 */

require('dotenv').config();
const db = require('../models');

async function seedDatabase() {
  try {
    console.log('🌱 Bắt đầu tạo dữ liệu demo...');

    // Đồng bộ database (tạo bảng nếu chưa có)
    await db.sequelize.sync({ force: true });
    console.log('✅ Đã đồng bộ database');

    // 1. Tạo Users và Employees
    const admin = await db.User.create({
      username: 'admin',
      password: 'admin123',
      full_name: 'Admin',
      email: 'admin@example.com',
      role: 'admin'
    });

    const staff1 = await db.User.create({
      username: 'staff1',
      password: 'staff123',
      full_name: 'Nhân Viên',
      email: 'staff1@example.com',
      role: 'staff'
    });

    // Tạo thông tin nhân viên
    await db.Employee.create({
      user_id: admin.id,
      employee_code: 'NV0001',
      position: 'Giám đốc',
      department: 'Ban giám đốc',
      phone: '0901234567',
      address: 'Hà Nội',
      hire_date: '2020-01-01',
      salary: 20000000,
      status: 'active'
    });

    const empStaff1 = await db.Employee.create({
      user_id: staff1.id,
      employee_code: 'NV0003',
      position: 'Nhân viên kho',
      department: 'Kho',
      phone: '0901234569',
      address: 'Hà Nội',
      hire_date: '2022-06-01',
      salary: 10000000,
      status: 'active'
    });


    // 2. Tạo Categories
    const catHat = await db.Category.create({
      name: 'Hạt nguyên liệu',
      description: 'Các loại hạt dùng làm sữa'
    });

    const catDuong = await db.Category.create({
      name: 'Đường và chất ngọt',
      description: 'Đường, mật ong, stevia...'
    });

    const catHuongLieu = await db.Category.create({
      name: 'Hương liệu',
      description: 'Vani, socola, trái cây...'
    });
    const catKhac = await db.Category.create({
      name: 'Khác',
      description: 'Các nguyên liệu khác'
    });

    console.log('\n🎉 Tạo dữ liệu demo thành công!');
    console.log('\n📝 Thông tin đăng nhập:');
    console.log('   Admin:   username: admin   | password: admin123');
    console.log('   Staff:   username: staff1  | password: staff123');
    
    process.exit(0);

  } catch (error) {
    console.error('❌ Lỗi khi tạo dữ liệu demo:', error);
    process.exit(1);
  }
}

// Chạy seeder
seedDatabase();