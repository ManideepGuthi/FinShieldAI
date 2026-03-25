const express = require('express');
const Alert = require('../models/Alert');
const { auth, analystOrAdmin } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/auditLogger');

const router = express.Router();

// Get all alerts
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, type, severity, status } = req.query;

    const query = {};

    // Regular users can only see their own alerts
    if (req.user.role === 'user') {
      query.userId = req.user._id;
    }

    if (type && type !== 'all') {
      query.type = type;
    }

    if (severity) {
      query.severity = severity;
    }

    if (status) {
      query.status = status;
    }

    const alerts = await Alert.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('userId', 'name email')
      .populate('assignedTo', 'name email')
      .populate('resolvedBy', 'name email');

    const total = await Alert.countDocuments(query);

    res.json({
      alerts,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single alert
router.get('/:id', auth, async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id)
      .populate('userId', 'name email')
      .populate('transactionId')
      .populate('assignedTo', 'name email')
      .populate('resolvedBy', 'name email');

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    // Regular users can only see their own alerts
    if (req.user.role === 'user' && alert.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ alert });
  } catch (error) {
    console.error('Get alert error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update alert status
router.put('/:id', auth, async (req, res) => {
  try {
    const { status, assignedTo, resolution } = req.body;

    // Validate status
    if (status && !['pending', 'investigating', 'resolved', 'dismissed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const alert = await Alert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    // Permission checks
    const isOwner = alert.userId.toString() === req.user._id.toString();
    const isAnalyst = req.user.role === 'analyst';
    const isAdmin = req.user.role === 'admin';
    const isPrivileged = isAnalyst || isAdmin;

    // Regular users can only view and acknowledge their own alerts
    if (!isPrivileged && !isOwner) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Role-based action restrictions
    if (!isPrivileged) {
      // Users can only acknowledge (dismiss) their own pending alerts
      if (status !== 'dismissed' || alert.status !== 'pending') {
        return res.status(403).json({ error: 'Users can only dismiss their own pending alerts' });
      }
    }

    // Analysts can investigate and mark as safe/false positive
    if (isAnalyst && !isAdmin) {
      if (status === 'resolved' && resolution?.action !== 'false_positive' && resolution?.action !== 'safe') {
        return res.status(403).json({ error: 'Analysts can only mark alerts as safe/false positive. Fraud classification requires admin approval.' });
      }
    }

    if (status) alert.status = status;

    // Only admins/analysts can assign
    if (assignedTo && isPrivileged) {
      alert.assignedTo = assignedTo;
    }

    if (status === 'resolved' || status === 'dismissed') {
      alert.resolvedBy = req.user._id;
      alert.resolvedAt = new Date();
      if (resolution) {
        alert.resolution = resolution;
      }

      const action = status === 'resolved' ? 'ALERT_RESOLVED' : 'ALERT_DISMISSED'
      await logAuditAction(req.user._id, action, alert._id, 'Alert', { resolution }, req);
    }

    await alert.save();

    // Populate user info for socket/response
    await alert.populate('userId', 'name email');

    // Emit alert update via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.emit('alert-updated', alert);
    }

    res.json({ alert });
  } catch (error) {
    console.error('Update alert error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Assign alert to user
router.put('/:id/assign', auth, analystOrAdmin, async (req, res) => {
  try {
    const { userId } = req.body;

    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      {
        assignedTo: userId,
        status: 'investigating'
      },
      { new: true }
    )
      .populate('userId', 'name email')
      .populate('assignedTo', 'name email');

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({ alert });
  } catch (error) {
    console.error('Assign alert error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Resolve alert
router.put('/:id/resolve', auth, analystOrAdmin, async (req, res) => {
  try {
    const { action, notes } = req.body;

    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      {
        status: 'resolved',
        resolvedBy: req.user._id,
        resolvedAt: new Date(),
        resolution: { action, notes }
      },
      { new: true }
    )
      .populate('userId', 'name email')
      .populate('resolvedBy', 'name email');

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    // Emit alert resolution via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.emit('alert-resolved', alert);
    }

    res.json({ alert });
  } catch (error) {
    console.error('Resolve alert error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get alert statistics
router.get('/stats/summary', auth, analystOrAdmin, async (req, res) => {
  try {
    const stats = await Alert.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const severityStats = await Alert.aggregate([
      {
        $group: {
          _id: '$severity',
          count: { $sum: 1 }
        }
      }
    ]);

    const typeStats = await Alert.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      byStatus: stats,
      bySeverity: severityStats,
      byType: typeStats
    });
  } catch (error) {
    console.error('Get alert stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
