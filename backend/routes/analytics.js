const express = require('express');
const Transaction = require('../models/Transaction');
const Alert = require('../models/Alert');
const User = require('../models/User');
const { auth, analystOrAdmin } = require('../middleware/auth');

const router = express.Router();

// Get analytics summary
router.get('/summary', auth, async (req, res) => {
  try {
    const { range = 'week' } = req.query;
    const isAdmin = req.user.role === 'admin';
    const isAnalyst = req.user.role === 'analyst';
    const isPrivileged = isAdmin || isAnalyst;

    let startDate = new Date();
    switch (range) {
      case 'day':
        startDate.setHours(startDate.getHours() - 24);
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
    }

    const matchQuery = { createdAt: { $gte: startDate } };
    // Regular users can only see their own transactions
    if (!isPrivileged) {
      matchQuery.userId = req.user._id;
    }

    // Transaction stats
    const transactionStats = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          avgAmount: { $avg: '$amount' },
          fraudCount: {
            $sum: { $cond: [{ $eq: ['$status', 'fraud'] }, 1, 0] }
          },
          suspiciousCount: {
            $sum: { $cond: [{ $eq: ['$status', 'suspicious'] }, 1, 0] }
          },
          safeCount: {
            $sum: { $cond: [{ $eq: ['$status', 'safe'] }, 1, 0] }
          },
          avgRiskScore: { $avg: '$riskScore' }
        }
      }
    ]);

    const stats = transactionStats[0] || {
      totalTransactions: 0,
      totalAmount: 0,
      avgAmount: 0,
      fraudCount: 0,
      suspiciousCount: 0,
      safeCount: 0,
      avgRiskScore: 0
    };

    // Alert stats
    const alertMatchQuery = { createdAt: { $gte: startDate } };
    if (!isPrivileged) {
      alertMatchQuery.userId = req.user._id;
    }

    const alertStats = await Alert.aggregate([
      { $match: alertMatchQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get User Stats (Always full count for admins)
    const totalUsers = isPrivileged ? await User.countDocuments() : 1;
    const activeUsers = isPrivileged ? await User.countDocuments({ status: 'active' }) : (req.user.status === 'active' ? 1 : 0);
    const pendingKYC = isPrivileged ? await User.countDocuments({ kycStatus: 'pending' }) : (req.user.kycStatus === 'pending' ? 1 : 0);

    // Calculate Model Accuracy (Based on resolved alerts)
    const resolvedMatch = isPrivileged ? {} : { userId: req.user._id };
    const resolvedAlerts = await Alert.find({ ...resolvedMatch, status: { $in: ['resolved', 'dismissed'] } });
    const totalResolved = resolvedAlerts.length;
    const confirmedFraud = resolvedAlerts.filter(a => a.finalVerdict === 'fraud').length;
    const modelAccuracy = totalResolved > 0 ? Math.round((confirmedFraud / totalResolved) * 100) : 94;

    const fraudRate = stats.totalTransactions > 0 
      ? ((stats.fraudCount + stats.suspiciousCount) / stats.totalTransactions * 100).toFixed(1)
      : 0;

    res.json({
      totalTransactions: stats.totalTransactions,
      flaggedTransactions: stats.fraudCount + stats.suspiciousCount,
      totalAmount: stats.totalAmount,
      avgRiskScore: Math.round(stats.avgRiskScore || 0),
      fraudRate: parseFloat(fraudRate),
      totalUsers,
      activeUsers,
      pendingKYC,
      detectionRate: modelAccuracy,
      modelConfidence: modelAccuracy,
      alerts: alertStats
    });
  } catch (error) {
    console.error('Get analytics summary error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get fraud trends
router.get('/trends', auth, async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const isPrivileged = req.user.role === 'admin' || req.user.role === 'analyst';

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const matchQuery = { createdAt: { $gte: startDate } };
    if (!isPrivileged) {
      matchQuery.userId = req.user._id;
    }

    const trends = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalTransactions: { $sum: 1 },
          fraudCount: {
            $sum: { $cond: [{ $eq: ['$status', 'fraud'] }, 1, 0] }
          },
          suspiciousCount: {
            $sum: { $cond: [{ $eq: ['$status', 'suspicious'] }, 1, 0] }
          },
          safeCount: {
            $sum: { $cond: [{ $eq: ['$status', 'safe'] }, 1, 0] }
          },
          totalAmount: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({ trends });
  } catch (error) {
    console.error('Get trends error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get risk distribution
router.get('/risk-distribution', auth, async (req, res) => {
  try {
    const isPrivileged = req.user.role === 'admin' || req.user.role === 'analyst';
    const matchQuery = {};
    if (!isPrivileged) {
      matchQuery.userId = req.user._id;
    }

    const distribution = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $bucket: {
          groupBy: '$riskScore',
          boundaries: [0, 20, 40, 60, 80, 101],
          default: 'Other',
          output: {
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' }
          }
        }
      }
    ]);

    res.json({ distribution });
  } catch (error) {
    console.error('Get risk distribution error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get transaction types analysis
router.get('/transaction-types', auth, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const isPrivileged = req.user.role === 'admin' || req.user.role === 'analyst';

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const matchQuery = { createdAt: { $gte: startDate } };
    if (!isPrivileged) {
      matchQuery.userId = req.user._id;
    }

    const types = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          avgAmount: { $avg: '$amount' },
          fraudCount: {
            $sum: { $cond: [{ $eq: ['$status', 'fraud'] }, 1, 0] }
          },
          suspiciousCount: {
            $sum: { $cond: [{ $eq: ['$status', 'suspicious'] }, 1, 0] }
          }
        }
      }
    ]);

    res.json({ types });
  } catch (error) {
    console.error('Get transaction types error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get geographic analysis
router.get('/geographic', auth, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const isPrivileged = req.user.role === 'admin' || req.user.role === 'analyst';

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const matchQuery = { createdAt: { $gte: startDate } };
    if (!isPrivileged) {
      matchQuery.userId = req.user._id;
    }

    const geographic = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$location.country',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          fraudCount: {
            $sum: { $cond: [{ $eq: ['$status', 'fraud'] }, 1, 0] }
          }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    res.json({ geographic });
  } catch (error) {
    console.error('Get geographic error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get detailed transaction analytics
router.get('/transactions', auth, async (req, res) => {
  try {
    const { range = 'week' } = req.query;
    const isPrivileged = req.user.role === 'admin' || req.user.role === 'analyst';

    const days = range === 'year' ? 365 : range === 'month' ? 30 : range === 'week' ? 7 : 1;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const matchQuery = { createdAt: { $gte: startDate } };
    if (!isPrivileged) {
      matchQuery.userId = req.user._id;
    }

    // Timeline data
    const timeline = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          amount: { $sum: '$amount' },
          count: { $sum: 1 },
          safe: { $sum: { $cond: [{ $eq: ['$status', 'safe'] }, 1, 0] } },
          fraud: { $sum: { $cond: [{ $ne: ['$status', 'safe'] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          date: '$_id',
          amount: 1,
          count: 1,
          safe: 1,
          fraud: 1,
          _id: 0
        }
      }
    ]);

    // By category data
    const byCategory = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$type',
          value: { $sum: '$amount' },
          transactions: { $sum: 1 }
        }
      },
      {
        $project: {
          name: '$_id',
          value: 1,
          transactions: 1,
          _id: 0
        }
      }
    ]);

    res.json({ timeline, byCategory });
  } catch (error) {
    console.error('Get transaction analytics error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get hourly activity
router.get('/hourly', auth, async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const isPrivileged = req.user.role === 'admin' || req.user.role === 'analyst';

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const matchQuery = { createdAt: { $gte: startDate } };
    if (!isPrivileged) {
      matchQuery.userId = req.user._id;
    }

    const hourly = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: { $hour: '$createdAt' },
          count: { $sum: 1 },
          fraudCount: {
            $sum: { $cond: [{ $eq: ['$status', 'fraud'] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Fill in missing hours
    const result = Array.from({ length: 24 }, (_, i) => {
      const hour = hourly.find(h => h._id === i);
      return {
        hour: i,
        count: hour?.count || 0,
        fraudCount: hour?.fraudCount || 0
      };
    });

    res.json({ hourly: result });
  } catch (error) {
    console.error('Get hourly error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get wallet stats
router.get('/wallet/stats', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const stats = await Transaction.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' }
        }
      }
    ]);

    const income = stats.find(s => s._id === 'deposit')?.total || 0;
    const expense = stats.find(s => s._id === 'purchase' || s._id === 'bill')?.total || 0;
    const transfers = stats.find(s => s._id === 'transfer' || s._id === 'withdrawal')?.total || 0;

    const result = {
      income,
      expense,
      transfers,
      savings: Math.max(0, income - (expense + transfers))
    };

    res.json(result);
  } catch (error) {
    console.error('Get wallet stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
