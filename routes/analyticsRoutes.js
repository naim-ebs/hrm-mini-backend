const express = require('express');
const router = express.Router();
const {
  getDashboardAnalytics,
  getMonthlyAttendance,
  getAttendanceRate,
  getFlaggedAttendance,
  getSecuritySummary
} = require('../controllers/analyticsController');
const { protect, admin } = require('../middleware/auth');

/**
 * @swagger
 * /api/analytics/dashboard:
 *   get:
 *     summary: Get dashboard analytics
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics
 */
router.get('/dashboard', protect, getDashboardAnalytics);

/**
 * @swagger
 * /api/analytics/attendance-monthly:
 *   get:
 *     summary: Get monthly attendance data
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Monthly attendance analytics
 */
router.get('/attendance-monthly', protect, getMonthlyAttendance);

/**
 * @swagger
 * /api/analytics/attendance-rate:
 *   get:
 *     summary: Get attendance rate for a specific period
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: month
 *         schema:
 *           type: number
 *       - in: query
 *         name: year
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: Attendance rate statistics
 */
router.get('/attendance-rate', protect, getAttendanceRate);

/**
 * @swagger
 * /api/analytics/flagged-attendance:
 *   get:
 *     summary: Get flagged attendance records for security review
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: limit
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: Flagged attendance records
 */
router.get('/flagged-attendance', protect, admin, getFlaggedAttendance);

/**
 * @swagger
 * /api/analytics/security-summary:
 *   get:
 *     summary: Get attendance security summary
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Security statistics for last 30 days
 */
router.get('/security-summary', protect, admin, getSecuritySummary);

module.exports = router;
