/**
 * Supplier Controller - Quản lý nhà cung cấp
 * Bao gồm: CRUD nhà cung cấp, tìm kiếm, phân loại
 */

const db = require('../models');
const { Op } = require('sequelize');

/**
 * Hiển thị danh sách nhà cung cấp
 */
exports.listSuppliers = async (req, res) => {
  try {
    const { search, priority, region, status, page = 1 } = req.query;
    const limit = 20;
    const offset = (page - 1) * limit;

    // Build where clause
    const where = {};
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { supplier_code: { [Op.like]: `%${search}%` } },
        { contact_person: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } }
      ];
    }
    if (priority) where.priority = priority;
    if (region) where.region = region;
    if (status) where.status = status;

    // Lấy dữ liệu
    const { count, rows: suppliers } = await db.Supplier.findAndCountAll({
      where,
      limit,
      offset,
      order: [
        ['priority', 'ASC'], // Ưu tiên cao lên trước
        ['name', 'ASC']
      ]
    });

    // Lấy danh sách khu vực để filter
    const regions = await db.Supplier.findAll({
      attributes: [[db.sequelize.fn('DISTINCT', db.sequelize.col('region')), 'region']],
      where: { 
        region: { [Op.ne]: null },
        status: 'active'
      },
      raw: true
    });

    res.render('suppliers/list', {
      title: 'Quản lý Nhà cung cấp',
      suppliers,
      regions: regions.map(r => r.region),
      pagination: {
        page: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalItems: count
      },
      filters: { search, priority, region, status }
    });

  } catch (error) {
    console.error('List suppliers error:', error);
    req.flash('error_msg', 'Không thể tải danh sách nhà cung cấp');
    res.redirect('/dashboard');
  }
};

/**
 * Hiển thị chi tiết nhà cung cấp
 */
exports.getSupplier = async (req, res) => {
  try {
    const supplier = await db.Supplier.findByPk(req.params.id, {
      include: [
        {
          model: db.Material,
          as: 'materials',
          limit: 10,
          order: [['name', 'ASC']]
        },
        {
          model: db.ImportOrder,
          as: 'importOrders',
          limit: 10,
          order: [['import_date', 'DESC']],
          include: [{
            model: db.Employee,
            as: 'employee',
            include: [{
              model: db.User,
              as: 'user',
              attributes: ['full_name']
            }]
          }]
        }
      ]
    });

    if (!supplier) {
      req.flash('error_msg', 'Không tìm thấy nhà cung cấp');
      return res.redirect('/suppliers');
    }

    // Thống kê
    const stats = {
      totalMaterials: await db.Material.count({
        where: { supplier_id: supplier.id }
      }),
      totalImportOrders: await db.ImportOrder.count({
        where: { 
          supplier_id: supplier.id,
          status: 'completed'
        }
      }),
      totalImportValue: await db.ImportOrder.sum('total_amount', {
        where: { 
          supplier_id: supplier.id,
          status: 'completed'
        }
      }) || 0
    };

    res.render('suppliers/detail', {
      title: `Chi tiết: ${supplier.name}`,
      supplier,
      stats
    });

  } catch (error) {
    console.error('Get supplier error:', error);
    req.flash('error_msg', 'Không thể tải thông tin nhà cung cấp');
    res.redirect('/suppliers');
  }
};

/**
 * Hiển thị form thêm/sửa nhà cung cấp
 */
exports.showSupplierForm = async (req, res) => {
  try {
    let supplier = null;

    if (req.params.id) {
      supplier = await db.Supplier.findByPk(req.params.id);
      
      if (!supplier) {
        req.flash('error_msg', 'Không tìm thấy nhà cung cấp');
        return res.redirect('/suppliers');
      }
    }

    res.render('suppliers/form', {
      title: supplier ? 'Cập nhật Nhà cung cấp' : 'Thêm Nhà cung cấp',
      supplier
    });

  } catch (error) {
    console.error('Show supplier form error:', error);
    req.flash('error_msg', 'Không thể tải form');
    res.redirect('/suppliers');
  }
};

/**
 * Tạo nhà cung cấp mới
 */
exports.createSupplier = async (req, res) => {
  try {
    const {
      name,
      contact_person,
      phone,
      email,
      address,
      region,
      priority,
      tax_code,
      bank_account,
      bank_name,
      notes
    } = req.body;

    // Validate
    if (!name || !phone) {
      req.flash('error_msg', 'Vui lòng điền đầy đủ thông tin bắt buộc');
      return res.redirect('/suppliers/create');
    }

    const supplier = await db.Supplier.create({
      name,
      contact_person: contact_person || null,
      phone,
      email: email || null,
      address: address || null,
      region: region || null,
      priority: priority || 'medium',
      tax_code: tax_code || null,
      bank_account: bank_account || null,
      bank_name: bank_name || null,
      status: 'active',
      notes: notes || null
    });

    req.flash('success_msg', 'Thêm nhà cung cấp thành công');
    res.redirect(`/suppliers/${supplier.id}`);

  } catch (error) {
    console.error('Create supplier error:', error);
    req.flash('error_msg', 'Không thể thêm nhà cung cấp');
    res.redirect('/suppliers/create');
  }
};

/**
 * Cập nhật nhà cung cấp
 */
exports.updateSupplier = async (req, res) => {
  try {
    const supplier = await db.Supplier.findByPk(req.params.id);

    if (!supplier) {
      req.flash('error_msg', 'Không tìm thấy nhà cung cấp');
      return res.redirect('/suppliers');
    }

    const {
      name,
      contact_person,
      phone,
      email,
      address,
      region,
      priority,
      tax_code,
      bank_account,
      bank_name,
      status,
      notes
    } = req.body;

    await supplier.update({
      name,
      contact_person: contact_person || null,
      phone,
      email: email || null,
      address: address || null,
      region: region || null,
      priority: priority || supplier.priority,
      tax_code: tax_code || null,
      bank_account: bank_account || null,
      bank_name: bank_name || null,
      status: status || supplier.status,
      notes: notes || null
    });

    req.flash('success_msg', 'Cập nhật nhà cung cấp thành công');
    res.redirect(`/suppliers/${supplier.id}`);

  } catch (error) {
    console.error('Update supplier error:', error);
    req.flash('error_msg', 'Không thể cập nhật nhà cung cấp');
    res.redirect(`/suppliers/${req.params.id}/edit`);
  }
};

/**
 * Xóa nhà cung cấp (soft delete)
 */
exports.deleteSupplier = async (req, res) => {
  try {
    const supplier = await db.Supplier.findByPk(req.params.id);

    if (!supplier) {
      req.flash('error_msg', 'Không tìm thấy nhà cung cấp');
      return res.redirect('/suppliers');
    }

    // Kiểm tra có nguyên liệu nào đang dùng nhà cung cấp này không
    const materialsCount = await db.Material.count({
      where: { supplier_id: supplier.id }
    });

    if (materialsCount > 0) {
      // Soft delete - chuyển sang inactive
      await supplier.update({ status: 'inactive' });
      req.flash('success_msg', 'Đã chuyển nhà cung cấp sang trạng thái không hoạt động');
    } else {
      // Hard delete nếu không có nguyên liệu nào
      await supplier.destroy();
      req.flash('success_msg', 'Xóa nhà cung cấp thành công');
    }

    res.redirect('/suppliers');

  } catch (error) {
    console.error('Delete supplier error:', error);
    req.flash('error_msg', 'Không thể xóa nhà cung cấp');
    res.redirect('/suppliers');
  }
};