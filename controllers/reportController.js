/**
 * Report Controller - Báo cáo và thống kê
 * Bao gồm: Báo cáo tồn kho, cảnh báo, thu mua, doanh số
 */
const { GoogleGenerativeAI } = require("@google/generative-ai");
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

/**
 * ✅ AI Purchase Plan Generator - FIXED VERSION
 */
exports.getAiPurchasePlan = async (req, res) => {
    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return res.status(500).json({ 
                error: "Chưa cấu hình GEMINI_API_KEY trong file .env" 
            });
        }

        // 1. Lấy dữ liệu nguyên liệu sắp hết hàng từ DB
        const lowStockMaterials = await db.Material.findAll({
            where: {
                quantity: { 
                    [Op.lte]: db.sequelize.col('min_stock') 
                }
            },
            include: [{ 
                model: db.Supplier, 
                as: 'supplier'
            }]
        });

        if (lowStockMaterials.length === 0) {
            return res.json({ 
                message: "🎉 Kho hàng đang ổn định! Không có nguyên liệu nào dưới mức tối thiểu." 
            });
        }

        // 2. Chuẩn bị dữ liệu context cho AI
        const contextData = {
            lowStockItems: lowStockMaterials.map(m => ({
                name: m.name,
                current: m.quantity,
                minRequired: m.min_stock,
                unit: m.unit,
                price: m.price,
                supplier: m.supplier ? m.supplier.name : "Chưa xác định"
            }))
        };

        // 3. Gọi Gemini API
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `
Vai trò: Bạn là Chuyên gia Quản lý Chuỗi cung ứng cho kho Sữa Hạt cao cấp.
Nhiệm vụ: Phân tích danh sách hàng tồn kho thấp dưới đây và tạo kế hoạch nhập hàng chiến lược.

Dữ liệu:
${JSON.stringify(contextData, null, 2)}

Yêu cầu:
1. Đề xuất số lượng cần đặt (mục tiêu đạt 2x mức minRequired để an toàn).
2. Ước tính tổng chi phí cho lần nhập này.
3. Trình bày kết quả dưới dạng Markdown tiếng Việt.
4. Bắt buộc có một bảng (Table) chi tiết gồm các cột: Tên nguyên liệu, Tồn hiện tại, Số lượng cần đặt, Đơn giá, Thành tiền, Nhà cung cấp.
5. Viết một đoạn văn ngắn tóm tắt chiến lược nhập hàng ở cuối.
        `;

        const result = await model.generateContent(prompt);
        const aiText = result.response.text();

        // Trả về kết quả JSON để frontend hiển thị
        res.json({ success: true, plan: aiText });

    } catch (error) {
        console.error("⚠️ AI Error:", error);
        res.status(500).json({ 
            error: "Lỗi khi tạo báo cáo AI: " + error.message 
        });
    }
};