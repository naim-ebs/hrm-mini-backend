/**
 * Middleware to verify attendance authenticity
 * Prevents proxy attendance and remote marking
 */

const SystemSettings = require('../models/SystemSettings');

// Cache for settings to avoid frequent DB queries
let settingsCache = null;
let cacheTimestamp = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Get settings from database with caching
const getSettings = async () => {
  const now = Date.now();
  
  // Return cached settings if still valid
  if (settingsCache && cacheTimestamp && (now - cacheTimestamp) < CACHE_DURATION) {
    return settingsCache;
  }

  // Fetch fresh settings from database
  let settings = await SystemSettings.findOne({ settingType: 'attendance_security' });
  
  // Create default settings if none exist
  if (!settings) {
    settings = await SystemSettings.create({
      settingType: 'attendance_security',
      officeLocation: {
        latitude: 40.7128,
        longitude: -74.0060,
        radiusInMeters: 100,
        address: 'Office Address - Please Update'
      },
      ipWhitelist: [
        { ip: '192.168.1.0/24', description: 'Office Network', active: true }
      ],
      securityMode: 'lenient',
      verificationRequirements: {
        requireLocation: true,
        requirePhoto: true,
        requireOfficeIP: false
      }
    });
  }

  // Update cache
  settingsCache = settings;
  cacheTimestamp = now;
  
  return settings;
};

// Calculate distance between two coordinates (Haversine formula)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
};

// Check if IP is in whitelist
const isIPWhitelisted = (ip, ipWhitelist) => {
  if (!ipWhitelist || ipWhitelist.length === 0) {
    return true; // No whitelist configured
  }

  // Filter only active IPs
  const activeIPs = ipWhitelist.filter(item => item.active).map(item => item.ip);
  
  // Simple IP check
  if (activeIPs.includes(ip)) {
    return true;
  }
  
  // Check IP ranges
  for (const ipEntry of activeIPs) {
    if (ipEntry.includes('/')) {
      // This is a simplified check - use 'ip-range-check' or 'ipaddr.js' library in production
      const [network] = ipEntry.split('/');
      if (ip.startsWith(network.substring(0, network.lastIndexOf('.')))) {
        return true;
      }
    }
  }
  
  return false;
};

// Extract device information from request
const getDeviceInfo = (req) => {
  const userAgent = req.headers['user-agent'] || '';
  
  return {
    userAgent,
    deviceId: req.headers['x-device-id'] || null,
    browser: userAgent.match(/(?:Chrome|Firefox|Safari|Edge)/)?.[0] || 'Unknown',
    os: userAgent.match(/(?:Windows|Mac|Linux|Android|iOS)/)?.[0] || 'Unknown'
  };
};

// Get client IP address
const getClientIP = (req) => {
  return (
    req.headers['x-forwarded-for']?.split(',')[0].trim() ||
    req.headers['x-real-ip'] ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    ''
  );
};

/**
 * Middleware to verify attendance marking request
 */
exports.verifyAttendance = async (req, res, next) => {
  try {
    const { location, photo } = req.body;
    const ipAddress = getClientIP(req);
    const deviceInfo = getDeviceInfo(req);

    // Get settings from database
    const settings = await getSettings();
    const { officeLocation, ipWhitelist, securityMode, verificationRequirements } = settings;

    // Initialize verification status
    const verificationStatus = {
      locationVerified: false,
      ipVerified: false,
      photoVerified: false
    };

    let flagged = false;
    let flaggedReason = null;

    // 1. Verify IP Address
    const ipVerified = isIPWhitelisted(ipAddress, ipWhitelist);
    verificationStatus.ipVerified = ipVerified;
    
    if (!ipVerified && verificationRequirements.requireOfficeIP) {
      flagged = true;
      flaggedReason = `Attendance marked from non-office IP: ${ipAddress}`;
    }

    // 2. Verify Location (if required and provided)
    if (verificationRequirements.requireLocation) {
      if (location && location.latitude && location.longitude) {
        const distance = calculateDistance(
          officeLocation.latitude,
          officeLocation.longitude,
          location.latitude,
          location.longitude
        );

        verificationStatus.locationVerified = distance <= officeLocation.radiusInMeters;
        
        if (!verificationStatus.locationVerified) {
          flagged = true;
          flaggedReason = flaggedReason 
            ? `${flaggedReason}; Location: ${Math.round(distance)}m from office`
            : `Attendance marked ${Math.round(distance)}m away from office`;
        }
      } else {
        flagged = true;
        flaggedReason = flaggedReason 
          ? `${flaggedReason}; No location data provided`
          : 'No location data provided';
      }
    }

    // 3. Verify Photo (if required)
    if (verificationRequirements.requirePhoto) {
      if (photo) {
        verificationStatus.photoVerified = true;
      } else {
        flagged = true;
        flaggedReason = flaggedReason 
          ? `${flaggedReason}; No photo provided`
          : 'No photo provided for verification';
      }
    }

    // Attach verification data to request
    req.attendanceVerification = {
      ipAddress,
      deviceInfo,
      verificationStatus,
      flagged,
      flaggedReason
    };

    // For strict mode: block if flagged
    if (securityMode === 'strict' && flagged && req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Attendance verification failed',
        reason: flaggedReason,
        verificationStatus
      });
    }

    next();
  } catch (error) {
    res.status(500).json({ message: 'Verification failed', error: error.message });
  }
};

/**
 * Check if current location and IP are valid for attendance
 */
exports.checkEligibility = async (req, res) => {
  try {
    const { latitude, longitude } = req.query;
    const ipAddress = getClientIP(req);

    // Get settings from database
    const settings = await getSettings();
    const { officeLocation, ipWhitelist } = settings;

    const distance = calculateDistance(
      officeLocation.latitude,
      officeLocation.longitude,
      parseFloat(latitude),
      parseFloat(longitude)
    );

    const ipVerified = isIPWhitelisted(ipAddress, ipWhitelist);
    const eligible = 
      distance <= officeLocation.radiusInMeters &&
      ipVerified;

    res.json({
      eligible,
      distance: Math.round(distance),
      ipVerified,
      ipAddress,
      officeLocation
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to check eligibility', error: error.message });
  }
};

