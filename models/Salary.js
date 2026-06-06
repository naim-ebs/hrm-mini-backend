const mongoose = require('mongoose');

/**
 * @swagger
 * components:
 *   schemas:
 *     Salary:
 *       type: object
 *       required:
 *         - employee
 *         - month
 *         - year
 *         - basicSalary
 *       properties:
 *         employee:
 *           type: string
 *           description: Employee ID
 *         month:
 *           type: number
 *         year:
 *           type: number
 *         basicSalary:
 *           type: number
 *         allowances:
 *           type: number
 *         deductions:
 *           type: number
 *         netSalary:
 *           type: number
 *         paymentDate:
 *           type: string
 *           format: date
 *         status:
 *           type: string
 *           enum: [pending, paid]
 */

const salarySchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  month: {
    type: Number,
    required: true,
    min: 1,
    max: 12
  },
  year: {
    type: Number,
    required: true
  },
  basicSalary: {
    type: Number,
    required: true
  },
  allowances: {
    type: Number,
    default: 0
  },
  deductions: {
    type: Number,
    default: 0
  },
  netSalary: {
    type: Number,
    default: 0
  },
  paymentDate: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['pending', 'paid'],
    default: 'pending'
  }
}, {
  timestamps: true
});

// Calculate net salary before saving
salarySchema.pre('save', function(next) {
  this.netSalary = this.basicSalary + this.allowances - this.deductions;
  next();
});

// Compound index to ensure one salary record per employee per month
salarySchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Salary', salarySchema);
