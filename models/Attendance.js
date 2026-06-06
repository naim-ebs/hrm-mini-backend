const mongoose = require('mongoose');

/**
 * @swagger
 * components:
 *   schemas:
 *     Attendance:
 *       type: object
 *       required:
 *         - employee
 *         - date
 *         - status
 *       properties:
 *         employee:
 *           type: string
 *           description: Employee ID
 *         date:
 *           type: string
 *           format: date
 *         status:
 *           type: string
 *           enum: [present, absent, half-day]
 *         checkInTime:
 *           type: string
 *         checkOutTime:
 *           type: string
 *         notes:
 *           type: string
 */

const attendanceSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['present', 'absent', 'half-day'],
    required: true
  },
  checkInTime: {
    type: String,
    default: null
  },
  checkOutTime: {
    type: String,
    default: null
  },
  notes: {
    type: String,
    default: ''
  },
  // Security fields to prevent fraud
  checkInLocation: {
    latitude: { type: Number },
    longitude: { type: Number },
    accuracy: { type: Number }
  },
  checkOutLocation: {
    latitude: { type: Number },
    longitude: { type: Number },
    accuracy: { type: Number }
  },
  checkInPhoto: {
    type: String, // Base64 or URL to stored photo
    default: null
  },
  checkOutPhoto: {
    type: String,
    default: null
  },
  ipAddress: {
    type: String,
    default: null
  },
  deviceInfo: {
    userAgent: String,
    deviceId: String,
    browser: String,
    os: String
  },
  verificationStatus: {
    locationVerified: { type: Boolean, default: false },
    ipVerified: { type: Boolean, default: false },
    photoVerified: { type: Boolean, default: false }
  },
  flagged: {
    type: Boolean,
    default: false
  },
  flaggedReason: {
    type: String,
    default: null
  },
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null // If admin marks attendance, track who did it
  }
}, {
  timestamps: true
});

// Compound index to ensure one attendance record per employee per day
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
