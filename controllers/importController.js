/**
 * Import Controller - Quản lý phiếu nhập kho
 * Bao gồm: CRUD phiếu nhập, cập nhật tồn kho tự động
 */

const db = require('../models');
const { Op } = require('sequelize');

/**
 * Hiển thị danh sách phiếu nhập
 */
exports.listImports = async (req, res) => {
  try {
    const { search, status, supplier_id, from_date, to_date, page = 1 } = req.query;
    const limit = 20;
    const offset = (page - 1) * limit;

    // Build where clause
    const where = {};
    if (search) {
      where.order_code = { [Op.like]: `%${search}%` };
    }
    if (status) where.status = status;
    if (supplier_id) where.supplier_id = supplier_id;
    if (from_date && to_date) {
      where.import_date = {
        [Op.between]: [new Date(from_date), new Date(to_date)]
      };
    }

    // Lấy dữ liệu
    const { count, rows: imports } = await db.ImportOrder.findAndCountAll({
      where,
      include: [
        {
          model: db.Supplier,
          as: 'supplier',
          attributes: ['id', 'name', 'supplier_code']
        },
        {
          model: db.Employee,
          as: 'employee',
          include: [{
            model: db.User,
            as: 'user',
            attributes: ['full_name']
          }]
        }
      ],
      limit,
      offset,
      order: [['import_date', 'DESC']]
    });

    // Lấy danh sách nhà cung cấp để filter
    const suppliers = await db.Supplier.findAll({
      where: { status: 'active' },
      attributes: ['id', 'name'],
      order: [['name', 'ASC']]
    });

    // Thống kê
    const stats = {
      totalValue: await db.ImportOrder.sum('total_amount', {
        where: { status: 'completed' }
      }) || 0,
      pendingCount: await db.ImportOrder.count({
        where: { status: 'pending' }
      })
    };

    res.render('imports/list', {
      title: 'Quản lý Phiếu nhập',
      imports,
      suppliers,
      stats,
      pagination: {
        page: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalItems: count
      },
      filters: { search, status, supplier_id, from_date, to_date }
    });

  } catch (error) {
    console.error('List imports error:', error);
    req.flash('error_msg', 'Không thể tải danh sách phiếu nhập');
    res.redirect('/dashboard');
  }
};

/**
 * Hiển thị chi tiết phiếu nhập
 */
exports.getImport = async (req, res) => {
  try {
    const importOrder = await db.ImportOrder.findByPk(req.params.id, {
      include: [
        {
          model: db.Supplier,
          as: 'supplier'
        },
        {
          model: db.Employee,
          as: 'employee',
          include: [{
            model: db.User,
            as: 'user',
            attributes: ['full_name']
          }]
        },
        {
          model: db.ImportOrderDetail,
          as: 'details',
          include: [{
            model: db.Material,
            as: 'material',
            include: [{
              model: db.Category,
              as: 'category'
            }]
          }]
        }
      ]
    });

    if (!importOrder) {
      req.flash('error_msg', 'Không tìm thấy phiếu nhập');
      return res.redirect('/imports');
    }

    res.render('imports/detail', {
      title: `Phiếu nhập: ${importOrder.order_code}`,
      importOrder
    });

  } catch (error) {
    console.error('Get import error:', error);
    req.flash('error_msg', 'Không thể tải thông tin phiếu nhập');
    res.redirect('/imports');
  }
};

/**
 * Hiển thị form tạo phiếu nhập
 */
exports.showImportForm = async (req, res) => {
  try {
    let importOrder = null;

    if (req.params.id) {
      importOrder = await db.ImportOrder.findByPk(req.params.id, {
        include: [
          { model: db.Supplier, as: 'supplier' },
          {
            model: db.ImportOrderDetail,
            as: 'details',
            include: [{ model: db.Material, as: 'material' }]
          }
        ]
      });

      if (!importOrder) {
        req.flash('error_msg', 'Không tìm thấy phiếu nhập');
        return res.redirect('/imports');
      }

      // Chỉ cho phép sửa phiếu pending
      if (importOrder.status !== 'pending') {
        req.flash('error_msg', 'Chỉ có thể sửa phiếu nhập đang chờ xử lý');
        return res.redirect(`/imports/${importOrder.id}`);
      }
    }

    // Lấy danh sách nhà cung cấp
    const suppliers = await db.Supplier.findAll({
      where: { status: 'active' },
      order: [['name', 'ASC']]
    });

    // Lấy danh sách nguyên liệu
    const materials = await db.Material.findAll({
      include: [{ model: db.Category, as: 'category' }],
      order: [['name', 'ASC']]
    });

    res.render('imports/form', {
      title: importOrder ? 'Cập nhật Phiếu nhập' : 'Tạo Phiếu nhập',
      importOrder,
      suppliers,
      materials
    });

  } catch (error) {
    console.error('Show import form error:', error);
    req.flash('error_msg', 'Không thể tải form');
    res.redirect('/imports');
  }
};

/**
 * Tạo phiếu nhập mới
 */
exports.createImport = async (req, res) => {
  const transaction = await db.sequelize.transaction();

  try {
    const { supplier_id, import_date, notes, materials } = req.body;

    // Validate
    if (!supplier_id || !materials || materials.length === 0) {
      req.flash('error_msg', 'Vui lòng chọn nhà cung cấp và ít nhất 1 nguyên liệu');
      return res.redirect('/imports/create');
    }

    // Parse materials nếu là string JSON
    const materialsList = typeof materials === 'string' ? JSON.parse(materials) : materials;

    // Tạo phiếu nhập
    const importOrder = await db.ImportOrder.create({
      supplier_id,
      employee_id: req.session.user.employee_id,
      import_date: import_date || new Date(),
      status: 'pending',
      notes: notes || null,
      total_amount: 0
    }, { transaction });

    // Tạo chi tiết phiếu nhập
    let totalAmount = 0;
    for (const item of materialsList) {
      const subtotal = parseFloat(item.quantity) * parseFloat(item.price);
      totalAmount += subtotal;

      await db.ImportOrderDetail.create({
        import_order_id: importOrder.id,
        material_id: item.material_id,
        quantity: item.quantity,
        price: item.price,
        subtotal
      }, { transaction });
    }

    // Cập nhật tổng tiền
    await importOrder.update({ total_amount: totalAmount }, { transaction });

    await transaction.commit();

    req.flash('success_msg', 'Tạo phiếu nhập thành công');
    res.redirect(`/imports/${importOrder.id}`);

  } catch (error) {
    await transaction.rollback();
    console.error('Create import error:', error);
    req.flash('error_msg', 'Không thể tạo phiếu nhập');
    res.redirect('/imports/create');
  }
};

/**
 * Cập nhật phiếu nhập
 */
exports.updateImport = async (req, res) => {
  const transaction = await db.sequelize.transaction();

  try {
    const importOrder = await db.ImportOrder.findByPk(req.params.id);

    if (!importOrder) {
      req.flash('error_msg', 'Không tìm thấy phiếu nhập');
      return res.redirect('/imports');
    }

    if (importOrder.status !== 'pending') {
      req.flash('error_msg', 'Chỉ có thể sửa phiếu nhập đang chờ xử lý');
      return res.redirect(`/imports/${importOrder.id}`);
    }

    const { supplier_id, import_date, notes, materials } = req.body;

    // Parse materials
    const materialsList = typeof materials === 'string' ? JSON.parse(materials) : materials;

    // Xóa chi tiết cũ
    await db.ImportOrderDetail.destroy({
      where: { import_order_id: importOrder.id },
      transaction
    });

    // Tạo chi tiết mới
    let totalAmount = 0;
    for (const item of materialsList) {
      const subtotal = parseFloat(item.quantity) * parseFloat(item.price);
      totalAmount += subtotal;

      await db.ImportOrderDetail.create({
        import_order_id: importOrder.id,
        material_id: item.material_id,
        quantity: item.quantity,
        price: item.price,
        subtotal
      }, { transaction });
    }

    // Cập nhật phiếu nhập
    await importOrder.update({
      supplier_id,
      import_date: import_date || importOrder.import_date,
      notes: notes || null,
      total_amount: totalAmount
    }, { transaction });

    await transaction.commit();

    req.flash('success_msg', 'Cập nhật phiếu nhập thành công');
    res.redirect(`/imports/${importOrder.id}`);

  } catch (error) {
    await transaction.rollback();
    console.error('Update import error:', error);
    req.flash('error_msg', 'Không thể cập nhật phiếu nhập');
    res.redirect(`/imports/${req.params.id}/edit`);
  }
};

/**
 * Duyệt phiếu nhập (cập nhật tồn kho)
 */
exports.approveImport = async (req, res) => {
  const transaction = await db.sequelize.transaction();

  try {
    const importOrder = await db.ImportOrder.findByPk(req.params.id, {
      include: [{
        model: db.ImportOrderDetail,
        as: 'details'
      }]
    });

    if (!importOrder) {
      req.flash('error_msg', 'Không tìm thấy phiếu nhập');
      return res.redirect('/imports');
    }

    if (importOrder.status !== 'pending') {
      req.flash('error_msg', 'Phiếu nhập này đã được xử lý');
      return res.redirect(`/imports/${importOrder.id}`);
    }

    // ✅ Cập nhật tồn kho cho từng nguyên liệu (dùng instance)
    for (const detail of importOrder.details) {
      const material = await db.Material.findByPk(detail.material_id, { transaction });
      
      if (material) {
        // Tăng số lượng
        material.quantity = parseFloat(material.quantity) + parseFloat(detail.quantity);
        
        // Cập nhật giá trung bình (nếu cần)
        material.price = detail.price;
        
        // ✅ save() sẽ kích hoạt hook beforeSave → tự động cập nhật status
        await material.save({ transaction });
      }
    }

    // Cập nhật trạng thái phiếu nhập
    await importOrder.update({ 
      status: 'completed' 
    }, { transaction });

    await transaction.commit();

    req.flash('success_msg', 'Duyệt phiếu nhập thành công. Tồn kho đã được cập nhật.');
    res.redirect(`/imports/${importOrder.id}`);

  } catch (error) {
    await transaction.rollback();
    console.error('Approve import error:', error);
    req.flash('error_msg', 'Không thể duyệt phiếu nhập');
    res.redirect(`/imports/${req.params.id}`);
  }
};

/**
 * Hủy phiếu nhập
 */
exports.cancelImport = async (req, res) => {
  try {
    const importOrder = await db.ImportOrder.findByPk(req.params.id);

    if (!importOrder) {
      req.flash('error_msg', 'Không tìm thấy phiếu nhập');
      return res.redirect('/imports');
    }

    if (importOrder.status === 'completed') {
      req.flash('error_msg', 'Không thể hủy phiếu nhập đã hoàn thành');
      return res.redirect(`/imports/${importOrder.id}`);
    }

    await importOrder.update({ status: 'cancelled' });

    req.flash('success_msg', 'Hủy phiếu nhập thành công');
    res.redirect(`/imports/${importOrder.id}`);

  } catch (error) {
    console.error('Cancel import error:', error);
    req.flash('error_msg', 'Không thể hủy phiếu nhập');
    res.redirect(`/imports/${req.params.id}`);
  }
};

/**
 * Xóa phiếu nhập
 */
exports.deleteImport = async (req, res) => {
  try {
    const importOrder = await db.ImportOrder.findByPk(req.params.id);

    if (!importOrder) {
      req.flash('error_msg', 'Không tìm thấy phiếu nhập');
      return res.redirect('/imports');
    }

    if (importOrder.status === 'completed') {
      req.flash('error_msg', 'Không thể xóa phiếu nhập đã hoàn thành');
      return res.redirect(`/imports/${importOrder.id}`);
    }

    await importOrder.destroy();

    req.flash('success_msg', 'Xóa phiếu nhập thành công');
    res.redirect('/imports');

  } catch (error) {
    console.error('Delete import error:', error);
    req.flash('error_msg', 'Không thể xóa phiếu nhập');
    res.redirect('/imports');
  }
};