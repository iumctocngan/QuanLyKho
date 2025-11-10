/**
 * Export Controller - Quản lý phiếu xuất kho
 * Bao gồm: CRUD phiếu xuất, cập nhật tồn kho tự động, kiểm tra tồn kho
 */

const db = require('../models');
const { Op } = require('sequelize');

/**
 * Hiển thị danh sách phiếu xuất
 */
exports.listExports = async (req, res) => {
  try {
    const { search, status, purpose, from_date, to_date, page = 1 } = req.query;
    const limit = 20;
    const offset = (page - 1) * limit;

    // Build where clause
    const where = {};
    if (search) {
      where.order_code = { [Op.like]: `%${search}%` };
    }
    if (status) where.status = status;
    if (purpose) where.purpose = { [Op.like]: `%${purpose}%` };
    if (from_date && to_date) {
      where.export_date = {
        [Op.between]: [new Date(from_date), new Date(to_date)]
      };
    }

    // Lấy dữ liệu
    const { count, rows: exports } = await db.ExportOrder.findAndCountAll({
      where,
      include: [{
        model: db.Employee,
        as: 'employee',
        include: [{
          model: db.User,
          as: 'user',
          attributes: ['full_name']
        }]
      }],
      limit,
      offset,
      order: [['export_date', 'DESC']]
    });

    // Thống kê
    const stats = {
      totalValue: await db.ExportOrder.sum('total_amount', {
        where: { status: 'completed' }
      }) || 0,
      pendingCount: await db.ExportOrder.count({
        where: { status: 'pending' }
      })
    };

    res.render('exports/list', {
      title: 'Quản lý Phiếu xuất',
      exports,
      stats,
      pagination: {
        page: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalItems: count
      },
      filters: { search, status, purpose, from_date, to_date }
    });

  } catch (error) {
    console.error('List exports error:', error);
    req.flash('error_msg', 'Không thể tải danh sách phiếu xuất');
    res.redirect('/dashboard');
  }
};

/**
 * Hiển thị chi tiết phiếu xuất
 */
exports.getExport = async (req, res) => {
  try {
    const exportOrder = await db.ExportOrder.findByPk(req.params.id, {
      include: [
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
          model: db.ExportOrderDetail,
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

    if (!exportOrder) {
      req.flash('error_msg', 'Không tìm thấy phiếu xuất');
      return res.redirect('/exports');
    }

    // Lấy thông tin người phê duyệt nếu có
    let approver = null;
    if (exportOrder.approved_by) {
      approver = await db.User.findByPk(exportOrder.approved_by, {
        attributes: ['full_name']
      });
    }

    res.render('exports/detail', {
      title: `Phiếu xuất: ${exportOrder.order_code}`,
      exportOrder,
      approver
    });

  } catch (error) {
    console.error('Get export error:', error);
    req.flash('error_msg', 'Không thể tải thông tin phiếu xuất');
    res.redirect('/exports');
  }
};

/**
 * Hiển thị form tạo phiếu xuất
 */
exports.showExportForm = async (req, res) => {
  try {
    let exportOrder = null;

    if (req.params.id) {
      exportOrder = await db.ExportOrder.findByPk(req.params.id, {
        include: [{
          model: db.ExportOrderDetail,
          as: 'details',
          include: [{ model: db.Material, as: 'material' }]
        }]
      });

      if (!exportOrder) {
        req.flash('error_msg', 'Không tìm thấy phiếu xuất');
        return res.redirect('/exports');
      }

      // Chỉ cho phép sửa phiếu pending
      if (exportOrder.status !== 'pending') {
        req.flash('error_msg', 'Chỉ có thể sửa phiếu xuất đang chờ xử lý');
        return res.redirect(`/exports/${exportOrder.id}`);
      }
    }

    // Lấy danh sách nguyên liệu có tồn kho
    const materials = await db.Material.findAll({
      where: { 
        quantity: { [Op.gt]: 0 },
        status: { [Op.notIn]: ['expired', 'out_of_stock'] }
      },
      include: [{ model: db.Category, as: 'category' }],
      order: [['name', 'ASC']]
    });

    res.render('exports/form', {
      title: exportOrder ? 'Cập nhật Phiếu xuất' : 'Tạo Phiếu xuất',
      exportOrder,
      materials
    });

  } catch (error) {
    console.error('Show export form error:', error);
    req.flash('error_msg', 'Không thể tải form');
    res.redirect('/exports');
  }
};

/**
 * Tạo phiếu xuất mới
 */
exports.createExport = async (req, res) => {
  const transaction = await db.sequelize.transaction();

  try {
    const { export_date, purpose, receiver, notes, materials } = req.body;

    // Validate
    if (!materials || materials.length === 0) {
      req.flash('error_msg', 'Vui lòng chọn ít nhất 1 nguyên liệu');
      return res.redirect('/exports/create');
    }

    // Parse materials nếu là string JSON
    const materialsList = typeof materials === 'string' ? JSON.parse(materials) : materials;

    // Kiểm tra tồn kho trước khi tạo phiếu
    for (const item of materialsList) {
      const material = await db.Material.findByPk(item.material_id);
      if (!material) {
        throw new Error(`Không tìm thấy nguyên liệu ID: ${item.material_id}`);
      }
      if (material.quantity < parseFloat(item.quantity)) {
        throw new Error(`Nguyên liệu "${material.name}" không đủ tồn kho. Tồn: ${material.quantity}, Yêu cầu: ${item.quantity}`);
      }
    }

    // Tạo phiếu xuất
    const exportOrder = await db.ExportOrder.create({
      employee_id: req.session.user.employee_id,
      export_date: export_date || new Date(),
      purpose: purpose || null,
      receiver: receiver || null,
      status: 'pending',
      notes: notes || null,
      total_amount: 0
    }, { transaction });

    // Tạo chi tiết phiếu xuất
    let totalAmount = 0;
    for (const item of materialsList) {
      const material = await db.Material.findByPk(item.material_id);
      const price = item.price || material.price;
      const amount = parseFloat(item.quantity) * parseFloat(price);
      totalAmount += amount;

      await db.ExportOrderDetail.create({
        export_order_id: exportOrder.id,
        material_id: item.material_id,
        quantity: item.quantity,
        price: price
      }, { transaction });
    }

    // Cập nhật tổng tiền
    await exportOrder.update({ total_amount: totalAmount }, { transaction });

    await transaction.commit();

    req.flash('success_msg', 'Tạo phiếu xuất thành công');
    res.redirect(`/exports/${exportOrder.id}`);

  } catch (error) {
    await transaction.rollback();
    console.error('Create export error:', error);
    req.flash('error_msg', error.message || 'Không thể tạo phiếu xuất');
    res.redirect('/exports/create');
  }
};

/**
 * Cập nhật phiếu xuất
 */
exports.updateExport = async (req, res) => {
  const transaction = await db.sequelize.transaction();

  try {
    const exportOrder = await db.ExportOrder.findByPk(req.params.id);

    if (!exportOrder) {
      req.flash('error_msg', 'Không tìm thấy phiếu xuất');
      return res.redirect('/exports');
    }

    if (exportOrder.status !== 'pending') {
      req.flash('error_msg', 'Chỉ có thể sửa phiếu xuất đang chờ xử lý');
      return res.redirect(`/exports/${exportOrder.id}`);
    }

    const { export_date, purpose, receiver, notes, materials } = req.body;

    // Parse materials
    const materialsList = typeof materials === 'string' ? JSON.parse(materials) : materials;

    // Kiểm tra tồn kho
    for (const item of materialsList) {
      const material = await db.Material.findByPk(item.material_id);
      if (material.quantity < parseFloat(item.quantity)) {
        throw new Error(`Nguyên liệu "${material.name}" không đủ tồn kho`);
      }
    }

    // Xóa chi tiết cũ
    await db.ExportOrderDetail.destroy({
      where: { export_order_id: exportOrder.id },
      transaction
    });

    // Tạo chi tiết mới
    let totalAmount = 0;
    for (const item of materialsList) {
      const material = await db.Material.findByPk(item.material_id);
      const price = item.price || material.price;
      const amount = parseFloat(item.quantity) * parseFloat(price);
      totalAmount += amount;

      await db.ExportOrderDetail.create({
        export_order_id: exportOrder.id,
        material_id: item.material_id,
        quantity: item.quantity,
        price: price
      }, { transaction });
    }

    // Cập nhật phiếu xuất
    await exportOrder.update({
      export_date: export_date || exportOrder.export_date,
      purpose: purpose || null,
      receiver: receiver || null,
      notes: notes || null,
      total_amount: totalAmount
    }, { transaction });

    await transaction.commit();

    req.flash('success_msg', 'Cập nhật phiếu xuất thành công');
    res.redirect(`/exports/${exportOrder.id}`);

  } catch (error) {
    await transaction.rollback();
    console.error('Update export error:', error);
    req.flash('error_msg', error.message || 'Không thể cập nhật phiếu xuất');
    res.redirect(`/exports/${req.params.id}/edit`);
  }
};

/**
 * Duyệt phiếu xuất (trừ tồn kho)
 */
exports.approveExport = async (req, res) => {
  const transaction = await db.sequelize.transaction();

  try {
    const exportOrder = await db.ExportOrder.findByPk(req.params.id, {
      include: [{
        model: db.ExportOrderDetail,
        as: 'details'
      }]
    });

    if (!exportOrder) {
      req.flash('error_msg', 'Không tìm thấy phiếu xuất');
      return res.redirect('/exports');
    }

    if (exportOrder.status !== 'pending') {
      req.flash('error_msg', 'Phiếu xuất này đã được xử lý');
      return res.redirect(`/exports/${exportOrder.id}`);
    }

    // ✅ Kiểm tra và trừ tồn kho cho từng nguyên liệu (dùng instance)
    for (const detail of exportOrder.details) {
      const material = await db.Material.findByPk(detail.material_id, { transaction });
      
      if (!material) {
        throw new Error(`Không tìm thấy nguyên liệu ID: ${detail.material_id}`);
      }

      // Kiểm tra tồn kho
      if (parseFloat(material.quantity) < parseFloat(detail.quantity)) {
        throw new Error(`Nguyên liệu "${material.name}" không đủ tồn kho. Tồn: ${material.quantity}, Yêu cầu: ${detail.quantity}`);
      }

      // Trừ số lượng
      material.quantity = parseFloat(material.quantity) - parseFloat(detail.quantity);
      
      // ✅ save() sẽ trigger hook beforeSave → tự động cập nhật status
      await material.save({ transaction });
    }

    // Cập nhật trạng thái phiếu xuất
    await exportOrder.update({ 
      status: 'completed',
      approved_by: req.session.user.id,
      approved_at: new Date()
    }, { transaction });

    await transaction.commit();

    req.flash('success_msg', 'Duyệt phiếu xuất thành công. Tồn kho đã được cập nhật.');
    res.redirect(`/exports/${exportOrder.id}`);

  } catch (error) {
    await transaction.rollback();
    console.error('Approve export error:', error);
    req.flash('error_msg', error.message || 'Không thể duyệt phiếu xuất');
    res.redirect(`/exports/${req.params.id}`);
  }
};

/**
 * Hủy phiếu xuất
 */
exports.cancelExport = async (req, res) => {
  try {
    const exportOrder = await db.ExportOrder.findByPk(req.params.id);

    if (!exportOrder) {
      req.flash('error_msg', 'Không tìm thấy phiếu xuất');
      return res.redirect('/exports');
    }

    if (exportOrder.status === 'completed') {
      req.flash('error_msg', 'Không thể hủy phiếu xuất đã hoàn thành');
      return res.redirect(`/exports/${exportOrder.id}`);
    }

    await exportOrder.update({ status: 'cancelled' });

    req.flash('success_msg', 'Hủy phiếu xuất thành công');
    res.redirect(`/exports/${exportOrder.id}`);

  } catch (error) {
    console.error('Cancel export error:', error);
    req.flash('error_msg', 'Không thể hủy phiếu xuất');
    res.redirect(`/exports/${req.params.id}`);
  }
};

/**
 * Xóa phiếu xuất
 */
exports.deleteExport = async (req, res) => {
  try {
    const exportOrder = await db.ExportOrder.findByPk(req.params.id);

    if (!exportOrder) {
      req.flash('error_msg', 'Không tìm thấy phiếu xuất');
      return res.redirect('/exports');
    }

    if (exportOrder.status === 'completed') {
      req.flash('error_msg', 'Không thể xóa phiếu xuất đã hoàn thành');
      return res.redirect(`/exports/${exportOrder.id}`);
    }

    await exportOrder.destroy();

    req.flash('success_msg', 'Xóa phiếu xuất thành công');
    res.redirect('/exports');

  } catch (error) {
    console.error('Delete export error:', error);
    req.flash('error_msg', 'Không thể xóa phiếu xuất');
    res.redirect('/exports');
  }
};