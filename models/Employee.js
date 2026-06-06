const mongoose = require('mongoose');

/**
 * @swagger
 * components:
 *   schemas:
 *     Employee:
 *       type: object
 *       required:
 *         - name
 *         - email
 *         - designation
 *         - contactNumber
 *       properties:
 *         name:
 *           type: string
 *         email:
 *           type: string
 *           format: email
 *         designation:
 *           type: string
 *         contactNumber:
 *           type: string
 *         dateOfJoining:
 *           type: string
 *           format: date
 *         salary:
 *           type: number
 *         department:
 *           type: string
 *         address:
 *           type: string
 *         leaveBalance:
 *           type: number
 *           default: 20
 */

const employeeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  designation: {
    type: String,
    required: true
  },
  contactNumber: {
    type: String,
    required: true
  },
  dateOfJoining: {
    type: Date,
    default: Date.now
  },
  salary: {
    type: Number,
    default: 0
  },
  department: {
    type: String,
    default: 'General'
  },
  address: {
    type: String,
    default: ''
  },
  currentLocation: {
    latitude: {
      type: Number,
      default: null
    },
    longitude: {
      type: Number,
      default: null
    },
    accuracy: {
      type: Number,
      default: null
    },
    updatedAt: {
      type: Date,
      default: null
    }
  },
  leaveBalance: {
    type: Number,
    default: 20
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Employee', employeeSchema);
