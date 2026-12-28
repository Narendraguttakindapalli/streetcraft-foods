import mongoose from 'mongoose';
import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import Expense from '../models/Expense.js';
import Stall from '../models/Stall.js';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const getISTBoundaries = () => {
  const now = new Date();
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);

  const year = istNow.getUTCFullYear();
  const month = istNow.getUTCMonth();
  const date = istNow.getUTCDate();
  const dayOfWeek = istNow.getUTCDay(); // 0 = Sun, 1 = Mon...
  const daysSinceMonday = (dayOfWeek + 6) % 7;

  const startOfToday = new Date(Date.UTC(year, month, date) - IST_OFFSET_MS);
  const startOfWeek = new Date(
    Date.UTC(year, month, date - daysSinceMonday) - IST_OFFSET_MS
  );
  const startOfMonth = new Date(Date.UTC(year, month, 1) - IST_OFFSET_MS);
  const last14Days = new Date(Date.UTC(year, month, date - 13) - IST_OFFSET_MS);
  const last8Weeks = new Date(
    Date.UTC(year, month, date - daysSinceMonday - 7 * 7) - IST_OFFSET_MS
  );
  const last6Months = new Date(Date.UTC(year, month - 5, 1) - IST_OFFSET_MS);

  return {
    istNow,
    startOfToday,
    startOfWeek,
    startOfMonth,
    last14Days,
    last8Weeks,
    last6Months,
  };
};

const formatDateKeyIST = (dateObj) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dateObj);

const formatShortDayIST = (dateObj) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
  }).format(dateObj);

const formatMonthKeyIST = (dateObj) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  })
    .format(dateObj)
    .slice(0, 7);

const formatMonthLabelIST = (dateObj) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    year: '2-digit',
  }).format(dateObj);

const csvEscape = (val) => {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

// @desc    Full Analytics & Profit/Loss Overview (scoped by All or Single Stall)
// @route   GET /api/analytics/overview?stallId=all|<id>
// @access  Private (Owner only)
export const getAnalyticsOverview = async (req, res, next) => {
  try {
    const { stallId } = req.query;
    let scopedMatch = {};

    if (stallId && stallId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(stallId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid stallId parameter.',
        });
      }
      scopedMatch = { stallId: new mongoose.Types.ObjectId(stallId) };
    }

    const {
      startOfToday,
      startOfWeek,
      startOfMonth,
      last14Days,
      last8Weeks,
      last6Months,
    } = getISTBoundaries();

    const paidFilter = { ...scopedMatch, paymentStatus: 'paid' };
    const expenseFilter = { ...scopedMatch, isActive: true };

    const [
      salesTodayAgg,
      salesWeekAgg,
      salesMonthAgg,
      salesAllAgg,
      expTodayAgg,
      expWeekAgg,
      expMonthAgg,
      expAllAgg,
      pendingOrders,
      dailySalesAgg,
      dailyExpAgg,
      weeklySalesAgg,
      weeklyExpAgg,
      monthlySalesAgg,
      monthlyExpAgg,
      allStalls,
      stallSalesAgg,
      stallExpAgg,
      productSalesAgg,
      expenseCategoryAgg,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { ...paidFilter, createdAt: { $gte: startOfToday } } },
        { $group: { _id: null, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { ...paidFilter, createdAt: { $gte: startOfWeek } } },
        { $group: { _id: null, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { ...paidFilter, createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: paidFilter },
        { $group: { _id: null, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: { ...expenseFilter, expenseDate: { $gte: startOfToday } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Expense.aggregate([
        { $match: { ...expenseFilter, expenseDate: { $gte: startOfWeek } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Expense.aggregate([
        { $match: { ...expenseFilter, expenseDate: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Expense.aggregate([
        { $match: expenseFilter },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Order.countDocuments({
        ...paidFilter,
        orderStatus: { $in: ['new', 'preparing', 'ready'] },
      }),
      // Daily (last 14 days)
      Order.aggregate([
        { $match: { ...paidFilter, createdAt: { $gte: last14Days } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt',
                timezone: 'Asia/Kolkata',
              },
            },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { ...expenseFilter, expenseDate: { $gte: last14Days } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$expenseDate',
                timezone: 'Asia/Kolkata',
              },
            },
            expenses: { $sum: '$amount' },
          },
        },
      ]),
      // Weekly (last 8 weeks)
      Order.aggregate([
        { $match: { ...paidFilter, createdAt: { $gte: last8Weeks } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%G-W%V',
                date: '$createdAt',
                timezone: 'Asia/Kolkata',
              },
            },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Expense.aggregate([
        { $match: { ...expenseFilter, expenseDate: { $gte: last8Weeks } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%G-W%V',
                date: '$expenseDate',
                timezone: 'Asia/Kolkata',
              },
            },
            expenses: { $sum: '$amount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      // Monthly (last 6 months)
      Order.aggregate([
        { $match: { ...paidFilter, createdAt: { $gte: last6Months } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m',
                date: '$createdAt',
                timezone: 'Asia/Kolkata',
              },
            },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { ...expenseFilter, expenseDate: { $gte: last6Months } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m',
                date: '$expenseDate',
                timezone: 'Asia/Kolkata',
              },
            },
            expenses: { $sum: '$amount' },
          },
        },
      ]),
      // Stall Comparison (always across all stalls)
      Stall.find().sort({ createdAt: 1 }),
      Order.aggregate([
        { $match: { paymentStatus: 'paid' } },
        {
          $group: {
            _id: '$stallId',
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$stallId', expenses: { $sum: '$amount' } } },
      ]),
      // Product-wise sales report (strictly paid orders)
      OrderItem.aggregate([
        { $match: scopedMatch },
        {
          $lookup: {
            from: 'orders',
            localField: 'orderId',
            foreignField: '_id',
            as: 'orderDoc',
          },
        },
        { $unwind: '$orderDoc' },
        { $match: { 'orderDoc.paymentStatus': 'paid' } },
        {
          $group: {
            _id: '$productId',
            productName: { $first: '$productName' },
            totalQuantity: { $sum: '$quantity' },
            totalRevenue: { $sum: '$lineTotal' },
            orderCount: { $sum: 1 },
          },
        },
        { $sort: { totalRevenue: -1, totalQuantity: -1 } },
      ]),
      // Expense Category Breakdown
      Expense.aggregate([
        { $match: expenseFilter },
        { $group: { _id: '$category', total: { $sum: '$amount' } } },
        { $sort: { total: -1 } },
      ]),
    ]);

    const num = (v) => Number((v || 0).toFixed(2));

    const salesToday = num(salesTodayAgg[0]?.revenue);
    const ordersToday = salesTodayAgg[0]?.orders || 0;
    const expensesToday = num(expTodayAgg[0]?.total);

    const salesThisWeek = num(salesWeekAgg[0]?.revenue);
    const ordersThisWeek = salesWeekAgg[0]?.orders || 0;
    const expensesThisWeek = num(expWeekAgg[0]?.total);

    const salesThisMonth = num(salesMonthAgg[0]?.revenue);
    const ordersThisMonth = salesMonthAgg[0]?.orders || 0;
    const expensesThisMonth = num(expMonthAgg[0]?.total);

    const totalRevenue = num(salesAllAgg[0]?.revenue);
    const totalOrders = salesAllAgg[0]?.orders || 0;
    const totalExpenses = num(expAllAgg[0]?.total);

    // Build complete 14-day timeline (including zero-activity days)
    const dailySalesMap = Object.fromEntries(dailySalesAgg.map((d) => [d._id, d]));
    const dailyExpMap = Object.fromEntries(dailyExpAgg.map((d) => [d._id, d]));
    const dailySeries = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = formatDateKeyIST(d);
      const rev = num(dailySalesMap[key]?.revenue);
      const exp = num(dailyExpMap[key]?.expenses);
      dailySeries.push({
        key,
        label: formatShortDayIST(d),
        revenue: rev,
        expenses: exp,
        netProfit: num(rev - exp),
        orders: dailySalesMap[key]?.orders || 0,
      });
    }

    // Build weekly series
    const weekKeys = Array.from(
      new Set([
        ...weeklySalesAgg.map((w) => w._id),
        ...weeklyExpAgg.map((w) => w._id),
      ])
    ).sort();
    const wSalesMap = Object.fromEntries(weeklySalesAgg.map((w) => [w._id, w]));
    const wExpMap = Object.fromEntries(weeklyExpAgg.map((w) => [w._id, w]));
    const weeklySeries = weekKeys.map((wk) => {
      const rev = num(wSalesMap[wk]?.revenue);
      const exp = num(wExpMap[wk]?.expenses);
      return {
        key: wk,
        label: wk,
        revenue: rev,
        expenses: exp,
        netProfit: num(rev - exp),
        orders: wSalesMap[wk]?.orders || 0,
      };
    });

    // Build complete 6-month timeline
    const mSalesMap = Object.fromEntries(monthlySalesAgg.map((m) => [m._id, m]));
    const mExpMap = Object.fromEntries(monthlyExpAgg.map((m) => [m._id, m]));
    const monthlySeries = [];
    const istNow = new Date(Date.now() + IST_OFFSET_MS);
    for (let i = 5; i >= 0; i--) {
      const d = new Date(
        Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth() - i, 15) -
          IST_OFFSET_MS
      );
      const key = formatMonthKeyIST(d);
      const rev = num(mSalesMap[key]?.revenue);
      const exp = num(mExpMap[key]?.expenses);
      monthlySeries.push({
        key,
        label: formatMonthLabelIST(d),
        revenue: rev,
        expenses: exp,
        netProfit: num(rev - exp),
        orders: mSalesMap[key]?.orders || 0,
      });
    }

    // Stall comparison
    const sSalesMap = Object.fromEntries(
      stallSalesAgg.map((s) => [s._id.toString(), s])
    );
    const sExpMap = Object.fromEntries(
      stallExpAgg.map((s) => [s._id.toString(), s])
    );
    const stallComparison = allStalls.map((st) => {
      const idStr = st._id.toString();
      const rev = num(sSalesMap[idStr]?.revenue);
      const exp = num(sExpMap[idStr]?.expenses);
      return {
        stallId: st._id,
        name: st.name,
        stallCode: st.stallCode,
        isActive: st.isActive,
        orders: sSalesMap[idStr]?.orders || 0,
        revenue: rev,
        expenses: exp,
        netProfit: num(rev - exp),
      };
    });

    const productReport = productSalesAgg.map((p) => ({
      productId: p._id,
      productName: p.productName,
      totalQuantity: p.totalQuantity,
      totalRevenue: num(p.totalRevenue),
      orderCount: p.orderCount,
    }));

    const expenseBreakdown = expenseCategoryAgg.map((c) => ({
      category: c._id,
      total: num(c.total),
    }));

    res.json({
      success: true,
      summary: {
        salesToday,
        ordersToday,
        expensesToday,
        netProfitToday: num(salesToday - expensesToday),
        salesThisWeek,
        ordersThisWeek,
        expensesThisWeek,
        netProfitThisWeek: num(salesThisWeek - expensesThisWeek),
        salesThisMonth,
        ordersThisMonth,
        expensesThisMonth,
        netProfitThisMonth: num(salesThisMonth - expensesThisMonth),
        totalRevenue,
        totalOrders,
        totalExpenses,
        netProfitAllTime: num(totalRevenue - totalExpenses),
        pendingOrders,
      },
      charts: {
        daily: dailySeries,
        weekly: weeklySeries,
        monthly: monthlySeries,
      },
      stallComparison,
      productReport,
      bestSellingProducts: productReport.slice(0, 5),
      expenseBreakdown,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download Business P&L + Orders + Expenses CSV Report
// @route   GET /api/analytics/export-csv?stallId=all|<id>
// @access  Private (Owner only)
export const exportBusinessReportCSV = async (req, res, next) => {
  try {
    const { stallId } = req.query;
    let scopedMatch = {};
    let scopeLabel = 'All Stalls Combined';

    if (stallId && stallId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(stallId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid stallId parameter.',
        });
      }
      const stall = await Stall.findById(stallId);
      if (stall) scopeLabel = `${stall.name} (${stall.stallCode})`;
      scopedMatch = { stallId: new mongoose.Types.ObjectId(stallId) };
    }

    const [orders, expenses] = await Promise.all([
      Order.find({ ...scopedMatch, paymentStatus: 'paid' })
        .populate('stallId', 'name stallCode')
        .sort({ createdAt: -1 })
        .limit(1000),
      Expense.find({ ...scopedMatch, isActive: true })
        .populate('stallId', 'name stallCode')
        .sort({ expenseDate: -1 })
        .limit(1000),
    ]);

    const totalRevenue = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const netProfit = totalRevenue - totalExpenses;

    const lines = [];
    lines.push('StreetCraft Foods — BUSINESS PROFIT & LOSS REPORT');
    lines.push(`Scope,${csvEscape(scopeLabel)}`);
    lines.push(`Generated At (IST),${csvEscape(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }))}`);
    lines.push('');
    lines.push('SUMMARY');
    lines.push(`Total Paid Orders,${orders.length}`);
    lines.push(`Total Verified Revenue (INR),${totalRevenue.toFixed(2)}`);
    lines.push(`Total Recorded Expenses (INR),${totalExpenses.toFixed(2)}`);
    lines.push(`Net Profit (Revenue - Expenses) (INR),${netProfit.toFixed(2)}`);
    lines.push('');
    lines.push('PAID ORDERS');
    lines.push('Order Number,Token,Stall,Source,Customer,Total (INR),Order Status,Date (IST)');
    for (const o of orders) {
      lines.push(
        [
          o.orderNumber,
          o.tokenNumber || '',
          `${o.stallId?.name || ''} (${o.stallId?.stallCode || ''})`,
          o.orderSource,
          o.customerName,
          o.totalAmount.toFixed(2),
          o.orderStatus,
          new Date(o.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        ]
          .map(csvEscape)
          .join(',')
      );
    }

    lines.push('');
    lines.push('BUSINESS EXPENSES');
    lines.push('Title,Category,Stall,Payment Mode,Amount (INR),Expense Date (IST),Notes');
    for (const e of expenses) {
      lines.push(
        [
          e.title,
          e.category,
          `${e.stallId?.name || ''} (${e.stallId?.stallCode || ''})`,
          e.paymentMode,
          e.amount.toFixed(2),
          new Date(e.expenseDate).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }),
          e.notes || '',
        ]
          .map(csvEscape)
          .join(',')
      );
    }

    const csvContent = lines.join('\r\n');
    const todayStr = formatDateKeyIST(new Date());

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="streetcraft-foods-report-${todayStr}.csv"`
    );
    res.send(csvContent);
  } catch (error) {
    next(error);
  }
};