const mongoose = require('mongoose');

/**
 * @swagger
 * components:
 *   schemas:
 *     Leave:
 *       type: object
 *       required:
 *         - employee
 *         - startDate
 *         - endDate
 *         - reason
 *       properties:
 *         employee:
 *           type: string
 *           description: Employee ID
 *         startDate:
 *           type: string
 *           format: date
 *         endDate:
 *           type: string
 *           format: date
 *         reason:
 *           type: string
 *         leaveType:
 *           type: string
 *           enum: [sick, casual, annual]
 *         status:
 *           type: string
 *           enum: [pending, approved, rejected]
 *         approvedBy:
 *           type: string
 *         approvalDate:
 *           type: string
 *           format: date
 */

const leaveSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  reason: {
    type: String,
    required: true
  },
  leaveType: {
    type: String,
    enum: ['sick', 'casual', 'annual'],
    default: 'casual'
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  approvalDate: {
    type: Date,
    default: null
  },
  totalDays: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true
});

// Calculate total days before saving
leaveSchema.pre('save', function(next) {
  const start = new Date(this.startDate);
  const end = new Date(this.endDate);
  const diffTime = Math.abs(end - start);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  this.totalDays = diffDays;
  next();
});

module.exports = mongoose.model('Leave', leaveSchema);
