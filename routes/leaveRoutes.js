const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getLeaves,
  getLeaveById,
  getLeavesByEmployee,
  createLeave,
  updateLeaveStatus,
  deleteLeave
} = require('../controllers/leaveController');
const { protect, admin } = require('../middleware/auth');
const validate = require('../middleware/validation');

/**
 * @swagger
 * /api/leaves:
 *   get:
 *     summary: Get all leave requests
 *     tags: [Leaves]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected]
 *       - in: query
 *         name: employeeId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of leave requests
 *   post:
 *     summary: Create leave request
 *     tags: [Leaves]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Leave'
 *     responses:
 *       201:
 *         description: Leave request created
 */
router.route('/')
  .get(protect, getLeaves)
  .post(protect, [
    body('employee').notEmpty().withMessage('Employee ID is required'),
    body('startDate').isDate().withMessage('Valid start date is required'),
    body('endDate').isDate().withMessage('Valid end date is required'),
    body('reason').notEmpty().withMessage('Reason is required'),
    validate
  ], createLeave);

/**
 * @swagger
 * /api/leaves/employee/{id}:
 *   get:
 *     summary: Get leaves by employee
 *     tags: [Leaves]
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
 *         description: Employee leave requests
 */
router.get('/employee/:id', protect, getLeavesByEmployee);

/**
 * @swagger
 * /api/leaves/{id}:
 *   get:
 *     summary: Get leave by ID
 *     tags: [Leaves]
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
 *         description: Leave request data
 *   delete:
 *     summary: Delete leave request
 *     tags: [Leaves]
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
 *         description: Leave request deleted
 */
router.route('/:id')
  .get(protect, getLeaveById)
  .delete(protect, deleteLeave);

/**
 * @swagger
 * /api/leaves/{id}/status:
 *   put:
 *     summary: Update leave status (approve/reject)
 *     tags: [Leaves]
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
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [approved, rejected]
 *     responses:
 *       200:
 *         description: Leave status updated
 */
router.put('/:id/status', protect, admin, [
  body('status').isIn(['approved', 'rejected']).withMessage('Invalid status'),
  validate
], updateLeaveStatus);

module.exports = router;
