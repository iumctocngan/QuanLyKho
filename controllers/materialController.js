/**
 * Material Controller
 */

const db = require('../models');
const { Op } = require('sequelize');

// ===== MATERIAL CONTROLLER =====
// Danh sách nguyên liệu
exports.listMaterials = async (req, res) => {
  try {
    const { search, category, status, page = 1 } = req.query;
    const limit = 20;
    const offset = (page - 1) * limit;

    // Build where clause
    const where = {};
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { material_code: { [Op.like]: `%${search}%` } }
      ];
    }
    if (category) where.category_id = category;
    if (status) where.status = status;

    // Lấy dữ liệu
    const { count, rows: materials } = await db.Material.findAndCountAll({
      where,
      include: [
        { model: db.Category, as: 'category' },
        { model: db.Supplier, as: 'supplier' }
      ],
      limit,
      offset,
      order: [['created_at', 'ASC']]
    });

    // Lấy danh sách categories cho filter
    const categories = await db.Category.findAll({
      order: [['name', 'ASC']]
    });

    res.render('materials/list', {
      title: 'Quản lý Nguyên liệu',
      materials,
      categories,
      pagination: {
        page: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalItems: count
      },
      filters: { search, category, status }
    });

  } catch (error) {
    console.error('List materials error:', error);
    req.flash('error_msg', 'Không thể tải danh sách nguyên liệu');
    res.redirect('/dashboard');
  }
};

// Chi tiết nguyên liệu
exports.getMaterial = async (req, res) => {
  try {
    const material = await db.Material.findByPk(req.params.id, {
      include: [
        { model: db.Category, as: 'category' },
        { model: db.Supplier, as: 'supplier' }
      ]
    });

    if (!material) {
      req.flash('error_msg', 'Không tìm thấy nguyên liệu');
      return res.redirect('/materials');
    }

    res.render('materials/detail', {
      title: `Chi tiết: ${material.name}`,
      material
    });

  } catch (error) {
    console.error('Get material error:', error);
    req.flash('error_msg', 'Không thể tải thông tin nguyên liệu');
    res.redirect('/materials');
  }
};

// Form thêm/sửa nguyên liệu
exports.showMaterialForm = async (req, res) => {
  try {
    const categories = await db.Category.findAll({ order: [['name', 'ASC']] });
    const suppliers = await db.Supplier.findAll({ 
      where: { status: 'active' },
      order: [['name', 'ASC']] 
    });

    let material = null;
    if (req.params.id) {
      material = await db.Material.findByPk(req.params.id);
      if (!material) {
        req.flash('error_msg', 'Không tìm thấy nguyên liệu');
        return res.redirect('/materials');
      }
    }

    res.render('materials/form', {
      title: material ? 'Cập nhật Nguyên liệu' : 'Thêm Nguyên liệu',
      material,
      categories,
      suppliers
    });

  } catch (error) {
    console.error('Show material form error:', error);
    req.flash('error_msg', 'Không thể tải form');
    res.redirect('/materials');
  }
};

// Tạo nguyên liệu mới
exports.createMaterial = async (req, res) => {
  try {
    const materialData = {
      name: req.body.name,
      category_id: req.body.category_id || null,
      supplier_id: req.body.supplier_id || null,
      unit: req.body.unit,
      price: req.body.price || 0,
      quantity: req.body.quantity || 0,
      min_stock: req.body.min_stock || 10,
      max_stock: req.body.max_stock || null,
      expiry_date: req.body.expiry_date || null,
      description: req.body.description || null
    };

    await db.Material.create(materialData);

    req.flash('success_msg', 'Thêm nguyên liệu thành công');
    res.redirect('/materials');

  } catch (error) {
    console.error('Create material error:', error);
    req.flash('error_msg', 'Không thể thêm nguyên liệu');
    res.redirect('/materials/create');
  }
};

// Cập nhật nguyên liệu
exports.updateMaterial = async (req, res) => {
  try {
    const material = await db.Material.findByPk(req.params.id);
    
    if (!material) {
      req.flash('error_msg', 'Không tìm thấy nguyên liệu');
      return res.redirect('/materials');
    }

    await material.update({
      name: req.body.name,
      category_id: req.body.category_id || null,
      supplier_id: req.body.supplier_id || null,
      unit: req.body.unit,
      price: req.body.price,
      min_stock: req.body.min_stock,
      max_stock: req.body.max_stock || null,
      expiry_date: req.body.expiry_date || null,
      description: req.body.description || null
    });

    req.flash('success_msg', 'Cập nhật nguyên liệu thành công');
    res.redirect(`/materials/${material.id}`);

  } catch (error) {
    console.error('Update material error:', error);
    req.flash('error_msg', 'Không thể cập nhật nguyên liệu');
    res.redirect(`/materials/${req.params.id}/edit`);
  }
};

// Xóa nguyên liệu
exports.deleteMaterial = async (req, res) => {
  try {
    const material = await db.Material.findByPk(req.params.id);
    
    if (!material) {
      req.flash('error_msg', 'Không tìm thấy nguyên liệu');
      return res.redirect('/materials');
    }
    // ✅ KIỂM TRA có phiếu nhập/xuất liên quan không
    const importCount = await db.ImportOrderDetail.count({
      where: { material_id: material.id }
    });

    const exportCount = await db.ExportOrderDetail.count({
      where: { material_id: material.id }
    });

    if (importCount > 0 || exportCount > 0) {
      req.flash('error_msg', `Không thể xóa nguyên liệu "${material.name}" vì đã có ${importCount} phiếu nhập và ${exportCount} phiếu xuất liên quan.`);
      return res.redirect(`/materials/${material.id}`);
    }

    // ✅ KIỂM tra còn tồn kho không
    if (material.quantity > 0) {
      req.flash('error_msg', `Không thể xóa nguyên liệu "${material.name}" vì còn ${material.quantity} ${material.unit} tồn kho.`);
      return res.redirect(`/materials/${material.id}`);
    }

    await material.destroy();

    req.flash('success_msg', 'Xóa nguyên liệu thành công');
    res.redirect('/materials');

  } catch (error) {
    console.error('Delete material error:', error);
    req.flash('error_msg', 'Không thể xóa nguyên liệu. Có thể đã có phiếu nhập/xuất liên quan.');
    res.redirect('/materials');
  }
};