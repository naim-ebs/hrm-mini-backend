const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getSalaries,
  getSalaryById,
  getSalariesByEmployee,
  createSalary,
  updateSalary,
  markSalaryAsPaid,
  generatePayslip,
  deleteSalary
} = require('../controllers/salaryController');
const { protect, admin } = require('../middleware/auth');
const validate = require('../middleware/validation');

/**
 * @swagger
 * /api/salary:
 *   get:
 *     summary: Get all salary records
 *     tags: [Salary]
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
 *       - in: query
 *         name: employeeId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of salary records
 *   post:
 *     summary: Create salary record
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Salary'
 *     responses:
 *       201:
 *         description: Salary record created
 */
router.route('/')
  .get(protect, getSalaries)
  .post(protect, admin, [
    body('employee').notEmpty().withMessage('Employee ID is required'),
    body('month').isInt({ min: 1, max: 12 }).withMessage('Valid month is required'),
    body('year').isInt().withMessage('Valid year is required'),
    body('basicSalary').isNumeric().withMessage('Valid basic salary is required'),
    validate
  ], createSalary);

/**
 * @swagger
 * /api/salary/employee/{id}:
 *   get:
 *     summary: Get salaries by employee
 *     tags: [Salary]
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
 *         description: Employee salary records
 */
router.get('/employee/:id', protect, getSalariesByEmployee);

/**
 * @swagger
 * /api/salary/{id}:
 *   get:
 *     summary: Get salary by ID
 *     tags: [Salary]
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
 *         description: Salary record data
 *   put:
 *     summary: Update salary record
 *     tags: [Salary]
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
 *             $ref: '#/components/schemas/Salary'
 *     responses:
 *       200:
 *         description: Salary record updated
 *   delete:
 *     summary: Delete salary record
 *     tags: [Salary]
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
 *         description: Salary record deleted
 */
router.route('/:id')
  .get(protect, getSalaryById)
  .put(protect, admin, updateSalary)
  .delete(protect, admin, deleteSalary);

/**
 * @swagger
 * /api/salary/{id}/pay:
 *   put:
 *     summary: Mark salary as paid
 *     tags: [Salary]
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
 *         description: Salary marked as paid
 */
router.put('/:id/pay', protect, admin, markSalaryAsPaid);

/**
 * @swagger
 * /api/salary/{id}/payslip:
 *   get:
 *     summary: Generate payslip PDF
 *     tags: [Salary]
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
 *         description: Payslip PDF generated
 */
router.get('/:id/payslip', protect, generatePayslip);

module.exports = router;
