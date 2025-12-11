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

    // 3. Tạo Suppliers
    console.log('🏢 Đang tạo Suppliers...');
    
    const supplier1 = await db.Supplier.create({
      supplier_code: 'NCC0001',
      name: 'Công ty Hạt Việt',
      contact_person: 'Nguyễn Văn A',
      phone: '0241234567',
      email: 'hatviet@example.com',
      address: 'Hà Nội',
      region: 'Miền Bắc',
      priority: 'high',
      tax_code: '0123456789',
      status: 'active'
    });

    const supplier2 = await db.Supplier.create({
      supplier_code: 'NCC0002',
      name: 'Công ty Đường Sạch',
      contact_person: 'Trần Thị B',
      phone: '0241234568',
      email: 'duongsach@example.com',
      address: 'TP.HCM',
      region: 'Miền Nam',
      priority: 'medium',
      tax_code: '0123456790',
      status: 'active'
    });

    // 4. Tạo Materials
    console.log('📦 Đang tạo Materials...');
    
    await db.Material.create({
      material_code: 'NL0001',
      name: 'Hạt điều',
      category_id: catHat.id,
      supplier_id: supplier1.id,
      unit: 'kg',
      price: 200000,
      quantity: 50,
      min_stock: 10,
      expiry_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), // 180 ngày
      status: 'available'
    });

    await db.Material.create({
      material_code: 'NL0002',
      name: 'Hạt hạnh nhân',
      category_id: catHat.id,
      supplier_id: supplier1.id,
      unit: 'kg',
      price: 250000,
      quantity: 30,
      min_stock: 10,
      expiry_date: new Date(Date.now() + 150 * 24 * 60 * 60 * 1000),
      status: 'available'
    });

    await db.Material.create({
      material_code: 'NL0003',
      name: 'Hạt óc chó',
      category_id: catHat.id,
      supplier_id: supplier1.id,
      unit: 'kg',
      price: 300000,
      quantity: 15, // Sắp hết tồn
      min_stock: 10,
      expiry_date: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000),
      status: 'low_stock'
    });

    await db.Material.create({
      material_code: 'NL0004',
      name: 'Đường mía',
      category_id: catDuong.id,
      supplier_id: supplier2.id,
      unit: 'kg',
      price: 20000,
      quantity: 30,
      min_stock: 20,
      expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      status: 'available'
    });

    await db.Material.create({
      material_code: 'NL0005',
      name: 'Vani tự nhiên',
      category_id: catHuongLieu.id,
      supplier_id: supplier2.id,
      unit: 'chai',
      price: 150000,
      quantity: 15,
      min_stock: 25,
      expiry_date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // Sắp hết hạn
      status: 'available'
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