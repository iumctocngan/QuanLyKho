/**
 * Dashboard Controller
 */

const db = require('../models');
const { Op } = require('sequelize');

// ===== DASHBOARD CONTROLLER =====
exports.dashboard = async (req, res) => {
  try {
    // Thống kê tổng quan
    const stats = {
      totalMaterials: await db.Material.count(),
      lowStockMaterials: await db.Material.count({
        where: {
          quantity: {
            [Op.lt]: db.sequelize.col('min_stock')
          }
        }
      }),
      totalSuppliers: await db.Supplier.count({ where: { status: 'active' } }),
      totalEmployees: await db.Employee.count({ where: { status: 'active' } })
    };

    // Nguyên liệu sắp hết hạn (30 ngày)
    const expiringMaterials = await db.Material.findAll({
      where: {
        expiry_date: {
          [Op.between]: [
            new Date(),
            new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          ]
        }
      },
      include: [{ model: db.Category, as: 'category' }],
      limit: 5,
      order: [['expiry_date', 'ASC']]
    });

    // Nguyên liệu sắp hết tồn kho
    const lowStockItems = await db.Material.findAll({
      where: {
        quantity: {
          [Op.lt]: db.sequelize.col('min_stock')
        }
      },
      include: [{ model: db.Category, as: 'category' }],
      limit: 5,
      order: [['quantity', 'ASC']]
    });

    // Phiếu nhập gần đây
    const recentImports = await db.ImportOrder.findAll({
      limit: 5,
      order: [['created_at', 'DESC']],
      include: [
        { model: db.Supplier, as: 'supplier' },
        { model: db.Employee, as: 'employee', include: [{ model: db.User, as: 'user' }] }
      ]
    });

    res.render('dashboard/index', {
      title: 'Dashboard',
      stats,
      expiringMaterials,
      lowStockItems,
      recentImports
    });

  } catch (error) {
    console.error('Dashboard error:', error);
    req.flash('error_msg', 'Không thể tải dữ liệu dashboard');
    res.render('dashboard/index', {
      title: 'Dashboard',
      stats: {},
      expiringMaterials: [],
      lowStockItems: [],
      recentImports: []
    });
  }
};
