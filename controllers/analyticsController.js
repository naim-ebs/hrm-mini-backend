const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');

// @desc    Get dashboard analytics
// @route   GET /api/analytics/dashboard
// @access  Private
exports.getDashboardAnalytics = async (req, res) => {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    // Total employees
    const totalEmployees = await Employee.countDocuments({ isActive: true });

    // Attendance rate for current month
    const totalWorkingDays = endOfMonth.getDate();
    const attendanceRecords = await Attendance.countDocuments({
      date: { $gte: startOfMonth, $lte: endOfMonth },
      status: 'present'
    });
    
    const totalPossibleAttendance = totalEmployees * totalWorkingDays;
    const attendanceRate = totalPossibleAttendance > 0 
      ? Math.round((attendanceRecords / totalPossibleAttendance) * 100)
      : 0;

    // Pending leaves
    const pendingLeaves = await Leave.countDocuments({ status: 'pending' });

    // On leave today
    const onLeaveToday = await Leave.countDocuments({
      status: 'approved',
      startDate: { $lte: today },
      endDate: { $gte: today }
    });

    res.json({
      totalEmployees,
      attendanceRate,
      pendingLeaves,
      onLeave: onLeaveToday
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get monthly attendance Analytics
// @route   GET /api/analytics/attendance-monthly
// @access  Private
exports.getMonthlyAttendance = async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();
    const monthsData = [];

    for (let month = 0; month < 12; month++) {
      const startDate = new Date(currentYear, month, 1);
      const endDate = new Date(currentYear, month + 1, 0);

      // Count active employees at the start of each month
      const employeeCount = await Employee.countDocuments({
        isActive: true,
        createdAt: { $lte: endDate }
      });

      // Count new hires in the month
      const newHires = await Employee.countDocuments({
        isActive: true,
        createdAt: { $gte: startDate, $lte: endDate }
      });

      // Count attendance for the month
      const attendanceCount = await Attendance.countDocuments({
        date: { $gte: startDate, $lte: endDate },
        status: 'present'
      });

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      
      monthsData.push({
        month: monthNames[month],
        employees: employeeCount,
        hires: newHires,
        attendance: attendanceCount
      });
    }

    res.json(monthsData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get attendance rate trend
// @route   GET /api/analytics/attendance-rate
// @access  Private/Admin
exports.getAttendanceRate = async (req, res) => {
  try {
    const { month, year } = req.query;
    const targetDate = month && year 
      ? new Date(parseInt(year), parseInt(month) - 1, 1)
      : new Date();

    const startOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
    const endOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0);

    const totalEmployees = await Employee.countDocuments({ 
      isActive: true,
      createdAt: { $lte: endOfMonth }
    });
    
    const workingDays = endOfMonth.getDate();
    
    const presentCount = await Attendance.countDocuments({
      date: { $gte: startOfMonth, $lte: endOfMonth },
      status: 'present'
    });

    const absentCount = await Attendance.countDocuments({
      date: { $gte: startOfMonth, $lte: endOfMonth },
      status: 'absent'
    });

    const halfDayCount = await Attendance.countDocuments({
      date: { $gte: startOfMonth, $lte: endOfMonth },
      status: 'half-day'
    });

    const totalPossibleAttendance = totalEmployees * workingDays;
    const attendanceRate = totalPossibleAttendance > 0
      ? ((presentCount + (halfDayCount * 0.5)) / totalPossibleAttendance * 100).toFixed(2)
      : 0;

    res.json({
      month: targetDate.toLocaleString('default', { month: 'long' }),
      year: targetDate.getFullYear(),
      attendanceRate: parseFloat(attendanceRate),
      totalEmployees,
      workingDays,
      presentCount,
      absentCount,
      halfDayCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get flagged attendance records
// @route   GET /api/analytics/flagged-attendance
// @access  Private/Admin
exports.getFlaggedAttendance = async (req, res) => {
  try {
    const { startDate, endDate, limit = 50 } = req.query;
    
    let query = { flagged: true };
    
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const flaggedRecords = await Attendance.find(query)
      .populate('employee', 'name email designation department')
      .populate('markedBy', 'name email')
      .sort('-date')
      .limit(parseInt(limit));

    // Get summary statistics
    const stats = await Attendance.aggregate([
      { $match: { flagged: true } },
      {
        $group: {
          _id: '$employee',
          count: { $sum: 1 },
          reasons: { $push: '$flaggedReason' }
        }
      },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'employeeInfo'
        }
      },
      { $unwind: '$employeeInfo' },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      flaggedRecords,
      topOffenders: stats,
      totalFlagged: flaggedRecords.length
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get attendance security summary
// @route   GET /api/analytics/security-summary
// @access  Private/Admin
exports.getSecuritySummary = async (req, res) => {
  try {
    const today = new Date();
    const last30Days = new Date(today);
    last30Days.setDate(last30Days.getDate() - 30);

    // Total flagged in last 30 days
    const totalFlagged = await Attendance.countDocuments({
      flagged: true,
      date: { $gte: last30Days }
    });

    // Breakdown by reason
    const flaggedByReason = await Attendance.aggregate([
      { 
        $match: { 
          flagged: true,
          date: { $gte: last30Days }
        } 
      },
      {
        $group: {
          _id: '$flaggedReason',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Verification status breakdown
    const verificationStats = await Attendance.aggregate([
      { $match: { date: { $gte: last30Days } } },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          locationVerified: {
            $sum: { $cond: ['$verificationStatus.locationVerified', 1, 0] }
          },
          ipVerified: {
            $sum: { $cond: ['$verificationStatus.ipVerified', 1, 0] }
          },
          photoVerified: {
            $sum: { $cond: ['$verificationStatus.photoVerified', 1, 0] }
          }
        }
      }
    ]);

    // Attendance marked by admins (proxy marking)
    const adminMarked = await Attendance.countDocuments({
      markedBy: { $ne: null },
      date: { $gte: last30Days }
    });

    res.json({
      period: '30 days',
      totalFlagged,
      flaggedByReason,
      verificationStats: verificationStats[0] || {},
      adminMarkedCount: adminMarked,
      flaggedPercentage: verificationStats[0] 
        ? Math.round((totalFlagged / verificationStats[0].totalRecords) * 100)
        : 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
