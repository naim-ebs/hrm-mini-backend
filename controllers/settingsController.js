const SystemSettings = require('../models/SystemSettings');

// @desc    Get attendance security settings
// @route   GET /api/settings/attendance-security
// @access  Private/Admin
exports.getAttendanceSecuritySettings = async (req, res) => {
  try {
    let settings = await SystemSettings.findOne({ settingType: 'attendance_security' });
    
    // If no settings exist, create default settings
    if (!settings) {
      settings = await SystemSettings.create({
        settingType: 'attendance_security',
        officeLocation: {
          latitude: 40.7128,
          longitude: -74.0060,
          radiusInMeters: 100,
          address: 'Office Address'
        },
        ipWhitelist: [
          {
            ip: '192.168.1.0/24',
            description: 'Office Network',
            active: true
          }
        ],
        securityMode: 'lenient',
        verificationRequirements: {
          requireLocation: true,
          requirePhoto: true,
          requireOfficeIP: false
        }
      });
    }

    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update attendance security settings
// @route   PUT /api/settings/attendance-security
// @access  Private/Admin
exports.updateAttendanceSecuritySettings = async (req, res) => {
  try {
    const { 
      officeLocation, 
      ipWhitelist, 
      securityMode, 
      verificationRequirements 
    } = req.body;

    let settings = await SystemSettings.findOne({ settingType: 'attendance_security' });

    if (!settings) {
      // Create new settings if they don't exist
      settings = await SystemSettings.create({
        settingType: 'attendance_security',
        officeLocation,
        ipWhitelist,
        securityMode,
        verificationRequirements,
        lastUpdatedBy: req.user.id
      });
    } else {
      // Update existing settings
      if (officeLocation) {
        settings.officeLocation = {
          ...settings.officeLocation,
          ...officeLocation
        };
      }
      
      if (ipWhitelist) {
        settings.ipWhitelist = ipWhitelist;
      }
      
      if (securityMode) {
        settings.securityMode = securityMode;
      }
      
      if (verificationRequirements) {
        settings.verificationRequirements = {
          ...settings.verificationRequirements,
          ...verificationRequirements
        };
      }

      settings.lastUpdatedBy = req.user.id;
      await settings.save();
    }

    const populatedSettings = await SystemSettings.findById(settings._id)
      .populate('lastUpdatedBy', 'name email');

    res.json({
      message: 'Settings updated successfully',
      settings: populatedSettings
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Test location against office location
// @route   POST /api/settings/test-location
// @access  Private/Admin
exports.testLocation = async (req, res) => {
  try {
    const { latitude, longitude } = req.body;

    const settings = await SystemSettings.findOne({ settingType: 'attendance_security' });
    
    if (!settings) {
      return res.status(404).json({ message: 'Settings not found' });
    }

    // Calculate distance using Haversine formula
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

    const distance = calculateDistance(
      settings.officeLocation.latitude,
      settings.officeLocation.longitude,
      latitude,
      longitude
    );

    const withinRange = distance <= settings.officeLocation.radiusInMeters;

    res.json({
      distance: Math.round(distance),
      withinRange,
      allowedRadius: settings.officeLocation.radiusInMeters,
      officeLocation: settings.officeLocation
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current location from address (geocoding helper)
// @route   GET /api/settings/geocode?address=...
// @access  Private/Admin
exports.geocodeAddress = async (req, res) => {
  try {
    const { address } = req.query;
    
    if (!address) {
      return res.status(400).json({ message: 'Address is required' });
    }

    // Note: In production, integrate with a geocoding service like Google Maps API
    // For now, return a helpful message
    res.json({
      message: 'To get coordinates from an address:',
      instructions: [
        '1. Go to Google Maps (https://maps.google.com)',
        '2. Search for your office address',
        '3. Right-click on the location',
        '4. Click on the coordinates to copy them',
        '5. Paste them in the form below'
      ],
      example: {
        address: '1600 Amphitheatre Parkway, Mountain View, CA',
        latitude: 37.4224764,
        longitude: -122.0842499
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
