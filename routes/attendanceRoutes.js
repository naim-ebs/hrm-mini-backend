const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getAttendance,
  getAttendanceByEmployee,
  markAttendance,
  updateAttendance,
  deleteAttendance,
  getAttendanceSummary,
  markOwnAttendance,
  markOwnCheckout,
  getTodayAttendance
} = require('../controllers/attendanceController');
const { protect, admin } = require('../middleware/auth');
const validate = require('../middleware/validation');
const { verifyAttendance, checkEligibility } = require('../middleware/attendanceVerification');

/**
 * @swagger
 * /api/attendance:
 *   get:
 *     summary: Get all attendance records
 *     tags: [Attendance]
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
 *         name: employeeId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of attendance records
 *   post:
 *     summary: Mark attendance
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Attendance'
 *     responses:
 *       201:
 *         description: Attendance marked
 */
router.route('/')
  .get(protect, getAttendance)
  .post(protect, verifyAttendance, [
    body('employee').notEmpty().withMessage('Employee ID is required'),
    body('date').isDate().withMessage('Valid date is required'),
    body('status').isIn(['present', 'absent', 'half-day']).withMessage('Invalid status'),
    validate
  ], markAttendance);

/**
 * @swagger
 * /api/attendance/summary:
 *   get:
 *     summary: Get attendance summary
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: month
 *         required: true
 *         schema:
 *           type: number
 *       - in: query
 *         name: year
 *         required: true
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: Attendance summary
 */
router.get('/summary', protect, admin, getAttendanceSummary);

/**
 * @swagger
 * /api/attendance/check-eligibility:
 *   get:
 *     summary: Check if location and network are eligible for attendance
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: latitude
 *         required: true
 *         schema:
 *           type: number
 *       - in: query
 *         name: longitude
 *         required: true
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: Eligibility status
 */
router.get('/check-eligibility', protect, checkEligibility);

/**
 * @swagger
 * /api/attendance/my-attendance:
 *   post:
 *     summary: Mark own check-in for today
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [present, absent, half-day]
 *               checkInTime:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Checked in successfully
 */
router.post('/my-attendance', protect, verifyAttendance, [
  body('status').optional().isIn(['present', 'absent', 'half-day']).withMessage('Invalid status'),
  validate
], markOwnAttendance);

/**
 * @swagger
 * /api/attendance/my-checkout:
 *   patch:
 *     summary: Mark own check-out for today
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               checkOutTime:
 *                 type: string
 *     responses:
 *       200:
 *         description: Checked out successfully
 */
router.patch('/my-checkout', protect, markOwnCheckout);

/**
 * @swagger
 * /api/attendance/today:
 *   get:
 *     summary: Get today's attendance status
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Today's attendance record
 */
router.get('/today', protect, getTodayAttendance);

/**
 * @swagger
 * /api/attendance/employee/{id}:
 *   get:
 *     summary: Get attendance by employee
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Employee attendance records
 */
router.get('/employee/:id', protect, getAttendanceByEmployee);

/**
 * @swagger
 * /api/attendance/{id}:
 *   put:
 *     summary: Update attendance
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Attendance'
 *     responses:
 *       200:
 *         description: Attendance updated
 *   delete:
 *     summary: Delete attendance
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Attendance deleted
 */
router.route('/:id')
  .put(protect, admin, updateAttendance)
  .delete(protect, admin, deleteAttendance);

module.exports = router;
