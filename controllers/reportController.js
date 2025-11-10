/**
 * Report Controller - Báo cáo và thống kê
 * Bao gồm: Báo cáo tồn kho, cảnh báo, thu mua, doanh số
 */

const db = require('../models');
const { Op } = require('sequelize');

/**
 * Báo cáo tồn kho
 */
exports.inventoryReport = async (req, res) => {
  try {
    const { category_id, status, sort = 'name' } = req.query;

    // Build where clause
    const where = {};
    if (category_id) where.category_id = category_id;
    if (status) where.status = status;

    // Xác định sắp xếp
    let order = [['name', 'ASC']];
    if (sort === 'quantity') {
      order = [['quantity', 'ASC']];
    } else if (sort === 'value') {
      order = [[db.sequelize.literal('quantity * price'), 'DESC']];
    } else if (sort === 'expiry') {
      order = [['expiry_date', 'ASC']];
    }

    // Lấy danh sách nguyên liệu
    const materials = await db.Material.findAll({
      where,
      include: [
        { model: db.Category, as: 'category' },
        { model: db.Supplier, as: 'supplier' }
      ],
      order
    });

    // Tính tổng giá trị tồn kho
    const totalInventoryValue = materials.reduce((sum, material) => {
      return sum + (parseFloat(material.quantity) * parseFloat(material.price));
    }, 0);

    // Lấy danh sách categories để filter
    const categories = await db.Category.findAll({
      order: [['name', 'ASC']]
    });

    res.render('reports/inventory', {
      title: 'Báo cáo Tồn kho',
      materials,
      categories,
      totalInventoryValue,
      filters: { category_id, status, sort }
    });

  } catch (error) {
    console.error('Inventory report error:', error);
    req.flash('error_msg', 'Không thể tải báo cáo tồn kho');
    res.redirect('/dashboard');
  }
};

/**
 * Báo cáo cảnh báo (hết hạn, sắp hết tồn)
 */
exports.alertsReport = async (req, res) => {
  try {
    const { alert_type = 'all' } = req.query;

    // Nguyên liệu sắp hết tồn kho
    const lowStockMaterials = await db.Material.findAll({
      where: {
        quantity: {
          [Op.lt]: db.sequelize.col('min_stock')
        },
        status: { [Op.ne]: 'out_of_stock' }
      },
      include: [
        { model: db.Category, as: 'category' },
        { model: db.Supplier, as: 'supplier' }
      ],
      order: [['quantity', 'ASC']]
    });

    // Nguyên liệu đã hết tồn
    const outOfStockMaterials = await db.Material.findAll({
      where: { 
        quantity: { [Op.lte]: 0 }
      },
      include: [
        { model: db.Category, as: 'category' },
        { model: db.Supplier, as: 'supplier' }
      ],
      order: [['name', 'ASC']]
    });

    // Nguyên liệu sắp hết hạn (30 ngày)
    const expiringMaterials = await db.Material.findAll({
      where: {
        expiry_date: {
          [Op.between]: [
            new Date(),
            new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          ]
        },
        quantity: { [Op.gt]: 0 }
      },
      include: [
        { model: db.Category, as: 'category' },
        { model: db.Supplier, as: 'supplier' }
      ],
      order: [['expiry_date', 'ASC']]
    });

    // Nguyên liệu đã hết hạn
    const expiredMaterials = await db.Material.findAll({
      where: {
        expiry_date: {
          [Op.lt]: new Date()
        },
        quantity: { [Op.gt]: 0 }
      },
      include: [
        { model: db.Category, as: 'category' },
        { model: db.Supplier, as: 'supplier' }
      ],
      order: [['expiry_date', 'ASC']]
    });

    // Tổng hợp cảnh báo
    const alertsSummary = {
      lowStock: lowStockMaterials.length,
      outOfStock: outOfStockMaterials.length,
      expiring: expiringMaterials.length,
      expired: expiredMaterials.length,
      total: lowStockMaterials.length + outOfStockMaterials.length + 
             expiringMaterials.length + expiredMaterials.length
    };

    res.render('reports/alerts', {
      title: 'Báo cáo Cảnh báo',
      lowStockMaterials,
      outOfStockMaterials,
      expiringMaterials,
      expiredMaterials,
      alertsSummary,
      filters: { alert_type }
    });

  } catch (error) {
    console.error('Alerts report error:', error);
    req.flash('error_msg', 'Không thể tải báo cáo cảnh báo');
    res.redirect('/dashboard');
  }
};

/**
 * Báo cáo thu mua (nhập xuất)
 */
/**
 * Báo cáo thu mua (nhập xuất)
 */
exports.purchaseReport = async (req, res) => {
  try {
    const { 
      from_date = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
      to_date = new Date().toISOString().split('T')[0],
      supplier_id,
      report_type = 'summary'
    } = req.query;

    const startDate = new Date(from_date);
    const endDate = new Date(to_date);
    endDate.setHours(23, 59, 59, 999);

    // Thống kê phiếu nhập
    const importStats = {
      count: await db.ImportOrder.count({
        where: {
          import_date: { [Op.between]: [startDate, endDate] },
          status: 'completed',
          ...(supplier_id && { supplier_id })
        }
      }),
      totalValue: await db.ImportOrder.sum('total_amount', {
        where: {
          import_date: { [Op.between]: [startDate, endDate] },
          status: 'completed',
          ...(supplier_id && { supplier_id })
        }
      }) || 0
    };

    // Thống kê phiếu xuất
    const exportStats = {
      count: await db.ExportOrder.count({
        where: {
          export_date: { [Op.between]: [startDate, endDate] },
          status: 'completed'
        }
      }),
      totalValue: await db.ExportOrder.sum('total_amount', {
        where: {
          export_date: { [Op.between]: [startDate, endDate] },
          status: 'completed'
        }
      }) || 0
    };

    // Chi tiết phiếu nhập theo nhà cung cấp
    const importsBySupplier = await db.ImportOrder.findAll({
      attributes: [
        'supplier_id',
        [db.sequelize.fn('COUNT', db.sequelize.col('ImportOrder.id')), 'order_count'],
        [db.sequelize.fn('SUM', db.sequelize.col('ImportOrder.total_amount')), 'total_value'] // ✅ Thêm table name
      ],
      where: {
        import_date: { [Op.between]: [startDate, endDate] },
        status: 'completed',
        ...(supplier_id && { supplier_id })
      },
      include: [{
        model: db.Supplier,
        as: 'supplier',
        attributes: ['id', 'name', 'supplier_code']
      }],
      group: ['supplier_id', 'supplier.id', 'supplier.name', 'supplier.supplier_code'],
      order: [[db.sequelize.literal('total_value'), 'DESC']],
      raw: false
    });

    // ✅ Top nguyên liệu nhập nhiều nhất - SỬA ĐÂY
    const topImportedMaterials = await db.ImportOrderDetail.findAll({
      attributes: [
        'material_id',
        [db.sequelize.fn('SUM', db.sequelize.col('ImportOrderDetail.quantity')), 'total_quantity'], // ✅ Chỉ định rõ table
        [db.sequelize.fn('SUM', db.sequelize.col('ImportOrderDetail.subtotal')), 'total_value']
      ],
      include: [
        {
          model: db.ImportOrder,
          as: 'importOrder',
          where: {
            import_date: { [Op.between]: [startDate, endDate] },
            status: 'completed'
          },
          attributes: []
        },
        {
          model: db.Material,
          as: 'material',
          attributes: ['id', 'name', 'unit']
        }
      ],
      group: ['material_id', 'material.id', 'material.name', 'material.unit'],
      order: [[db.sequelize.literal('total_quantity'), 'DESC']],
      limit: 10,
      raw: false
    });

    // ✅ Top nguyên liệu xuất nhiều nhất - SỬA ĐÂY
    const topExportedMaterials = await db.ExportOrderDetail.findAll({
      attributes: [
        'material_id',
        [db.sequelize.fn('SUM', db.sequelize.col('ExportOrderDetail.quantity')), 'total_quantity'], // ✅ Chỉ định rõ table
        [db.sequelize.fn('SUM', db.sequelize.literal('ExportOrderDetail.quantity * ExportOrderDetail.price')), 'total_value'] // ✅ Chỉ định rõ table
      ],
      include: [
        {
          model: db.ExportOrder,
          as: 'exportOrder',
          where: {
            export_date: { [Op.between]: [startDate, endDate] },
            status: 'completed'
          },
          attributes: []
        },
        {
          model: db.Material,
          as: 'material',
          attributes: ['id', 'name', 'unit']
        }
      ],
      group: ['material_id', 'material.id', 'material.name', 'material.unit'],
      order: [[db.sequelize.literal('total_quantity'), 'DESC']],
      limit: 10,
      raw: false
    });

    // Lấy danh sách nhà cung cấp để filter
    const suppliers = await db.Supplier.findAll({
      where: { status: 'active' },
      attributes: ['id', 'name'],
      order: [['name', 'ASC']]
    });

    res.render('reports/purchase', {
      title: 'Báo cáo Thu mua',
      importStats,
      exportStats,
      importsBySupplier,
      topImportedMaterials,
      topExportedMaterials,
      suppliers,
      filters: { from_date, to_date, supplier_id, report_type }
    });

  } catch (error) {
    console.error('Purchase report error:', error);
    console.error('Error stack:', error.stack);
    req.flash('error_msg', `Không thể tải báo cáo thu mua: ${error.message}`);
    res.redirect('/dashboard');
  }
};
