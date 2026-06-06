const mongoose = require('mongoose');

/**
 * System Settings Model
 * Stores configurable system-wide settings like office location, IP whitelist, etc.
 */

const systemSettingsSchema = new mongoose.Schema({
  settingType: {
    type: String,
    enum: ['attendance_security', 'general', 'notification'],
    required: true,
    default: 'attendance_security'
  },
  
  // Office location configuration
  officeLocation: {
    latitude: {
      type: Number,
      required: true,
      default: 40.7128 // Default: New York (example)
    },
    longitude: {
      type: Number,
      required: true,
      default: -74.0060
    },
    radiusInMeters: {
      type: Number,
      required: true,
      default: 100,
      min: 10,
      max: 1000
    },
    address: {
      type: String,
      default: ''
    }
  },

  // IP whitelist configuration
  ipWhitelist: [{
    ip: String,
    description: String,
    active: {
      type: Boolean,
      default: true
    }
  }],

  // Security mode
  securityMode: {
    type: String,
    enum: ['lenient', 'strict'],
    default: 'lenient'
  },

  // Verification requirements
  verificationRequirements: {
    requireLocation: {
      type: Boolean,
      default: true
    },
    requirePhoto: {
      type: Boolean,
      default: true
    },
    requireOfficeIP: {
      type: Boolean,
      default: false // Set to true for strict IP checking
    }
  },

  // Last updated tracking
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Ensure only one settings document exists
systemSettingsSchema.index({ settingType: 1 }, { unique: true });

module.exports = mongoose.model('SystemSettings', systemSettingsSchema);
