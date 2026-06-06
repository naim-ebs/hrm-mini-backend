const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

// @desc    Get all attendance records
// @route   GET /api/attendance
// @access  Private/Admin
exports.getAttendance = async (req, res) => {
  try {
    const { startDate, endDate, employeeId } = req.query;
    
    let query = {};
    
    if (employeeId) {
      query.employee = employeeId;
    }
    
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const attendance = await Attendance.find(query)
      .populate('employee', 'name designation')
      .sort('-date');
    
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get attendance by employee
// @route   GET /api/attendance/employee/:id
// @access  Private
exports.getAttendanceByEmployee = async (req, res) => {
  try {
    const attendance = await Attendance.find({ employee: req.params.id })
      .sort('-date')
      .limit(30);
    
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark attendance
// @route   POST /api/attendance
// @access  Private
exports.markAttendance = async (req, res) => {
  try {
    const { 
      employee, 
      date, 
      status, 
      checkInTime, 
      checkOutTime, 
      notes,
      location,
      photo
    } = req.body;

    // Check if employee exists
    const employeeExists = await Employee.findById(employee);
    if (!employeeExists) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Security: Only allow marking own attendance unless admin
    if (req.user.role !== 'admin' && employee !== req.user.id) {
      return res.status(403).json({ 
        message: 'You can only mark your own attendance' 
      });
    }

    // Check if attendance already marked for this date
    const existingAttendance = await Attendance.findOne({
      employee,
      date: new Date(date)
    });

    if (existingAttendance) {
      return res.status(400).json({ message: 'Attendance already marked for this date' });
    }

    // Get verification data from middleware
    const verification = req.attendanceVerification || {};

    // Create attendance record with security data
    const attendance = await Attendance.create({
      employee,
      date,
      status,
      checkInTime,
      checkOutTime,
      notes,
      checkInLocation: location,
      checkInPhoto: photo,
      ipAddress: verification.ipAddress,
      deviceInfo: verification.deviceInfo,
      verificationStatus: verification.verificationStatus,
      flagged: verification.flagged,
      flaggedReason: verification.flaggedReason,
      markedBy: req.user.role === 'admin' ? req.user.id : null
    });

    const populatedAttendance = await Attendance.findById(attendance._id)
      .populate('employee', 'name designation')
      .populate('markedBy', 'name email');

    // If flagged, send warning in response
    if (verification.flagged) {
      return res.status(201).json({
        attendance: populatedAttendance,
        warning: 'Attendance marked but flagged for review',
        reason: verification.flaggedReason
      });
    }

    res.status(201).json(populatedAttendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update attendance
// @route   PUT /api/attendance/:id
// @access  Private/Admin
exports.updateAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.findById(req.params.id);

    if (!attendance) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    const updatedAttendance = await Attendance.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('employee', 'name designation');

    res.json(updatedAttendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete attendance
// @route   DELETE /api/attendance/:id
// @access  Private/Admin
exports.deleteAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.findById(req.params.id);

    if (!attendance) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    await attendance.deleteOne();
    res.json({ message: 'Attendance record deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark own attendance (Check In)
// @route   POST /api/attendance/my-attendance
// @access  Private (Employee)
exports.markOwnAttendance = async (req, res) => {
  try {
    const { status, checkInTime, notes, location, photo } = req.body;
    const employee = req.user.employee;
    const date = new Date().setHours(0, 0, 0, 0);

    // Check if attendance already marked for today
    const existingAttendance = await Attendance.findOne({
      employee,
      date: { $gte: new Date(date), $lt: new Date(date + 86400000) }
    });

    if (existingAttendance) {
      return res.status(400).json({ message: 'You have already checked in for today' });
    }

    // Get verification data from middleware
    const verification = req.attendanceVerification || {};

    const attendance = await Attendance.create({
      employee,
      date: new Date(),
      status: status || 'present',
      checkInTime: checkInTime || new Date().toLocaleTimeString('en-US', { hour12: false }),
      checkOutTime: null,
      notes,
      checkInLocation: location,
      checkInPhoto: photo,
      ipAddress: verification.ipAddress,
      deviceInfo: verification.deviceInfo,
      verificationStatus: verification.verificationStatus,
      flagged: verification.flagged,
      flaggedReason: verification.flaggedReason
    });

    const populatedAttendance = await Attendance.findById(attendance._id)
      .populate('employee', 'name designation');

    // If flagged, send warning in response
    if (verification.flagged) {
      return res.status(201).json({
        attendance: populatedAttendance,
        warning: 'Attendance marked but flagged for review',
        reason: verification.flaggedReason
      });
    }

    res.status(201).json(populatedAttendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark own checkout
// @route   PATCH /api/attendance/my-checkout
// @access  Private (Employee)
exports.markOwnCheckout = async (req, res) => {
  try {
    const { checkOutTime } = req.body;
    const employee = req.user.employee;
    const date = new Date().setHours(0, 0, 0, 0);

    // Find today's attendance record
    const attendance = await Attendance.findOne({
      employee,
      date: { $gte: new Date(date), $lt: new Date(date + 86400000) }
    });

    if (!attendance) {
      return res.status(404).json({ message: 'No check-in record found for today. Please check in first.' });
    }

    if (attendance.checkOutTime) {
      return res.status(400).json({ message: 'You have already checked out for today' });
    }

    attendance.checkOutTime = checkOutTime || new Date().toLocaleTimeString('en-US', { hour12: false });
    await attendance.save();

    const populatedAttendance = await Attendance.findById(attendance._id)
      .populate('employee', 'name designation');

    res.json(populatedAttendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get today's attendance status
// @route   GET /api/attendance/today
// @access  Private (Employee)
exports.getTodayAttendance = async (req, res) => {
  try {
    const employee = req.user.employee;
    const date = new Date().setHours(0, 0, 0, 0);

    const attendance = await Attendance.findOne({
      employee,
      date: { $gte: new Date(date), $lt: new Date(date + 86400000) }
    }).populate('employee', 'name designation');

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get attendance summary
// @route   GET /api/attendance/summary
// @access  Private/Admin
exports.getAttendanceSummary = async (req, res) => {
  try {
    const { month, year } = req.query;
    
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const summary = await Attendance.aggregate([
      {
        $match: {
          date: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: '$employee',
          totalPresent: {
            $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] }
          },
          totalAbsent: {
            $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] }
          },
          totalHalfDay: {
            $sum: { $cond: [{ $eq: ['$status', 'half-day'] }, 1, 0] }
          }
        }
      },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'employee'
        }
      },
      {
        $unwind: '$employee'
      }
    ]);

    res.json(summary);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
