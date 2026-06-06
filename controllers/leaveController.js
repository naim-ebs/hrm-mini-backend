const Leave = require('../models/Leave');
const Employee = require('../models/Employee');

// @desc    Get all leave requests
// @route   GET /api/leaves
// @access  Private/Admin
exports.getLeaves = async (req, res) => {
  try {
    const { status, employeeId } = req.query;
    
    let query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (employeeId) {
      query.employee = employeeId;
    }

    const leaves = await Leave.find(query)
      .populate('employee', 'name designation')
      .populate('approvedBy', 'email')
      .sort('-createdAt');
    
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get leave by ID
// @route   GET /api/leaves/:id
// @access  Private
exports.getLeaveById = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id)
      .populate('employee', 'name designation email')
      .populate('approvedBy', 'email');

    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    res.json(leave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get leaves by employee
// @route   GET /api/leaves/employee/:id
// @access  Private
exports.getLeavesByEmployee = async (req, res) => {
  try {
    const leaves = await Leave.find({ employee: req.params.id })
      .sort('-createdAt');
    
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create leave request
// @route   POST /api/leaves
// @access  Private
exports.createLeave = async (req, res) => {
  try {
    const { employee, startDate, endDate, reason, leaveType } = req.body;

    // Check if employee exists
    const employeeExists = await Employee.findById(employee);
    if (!employeeExists) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Calculate total days
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    // Check if employee has enough leave balance
    if (employeeExists.leaveBalance < totalDays) {
      return res.status(400).json({ 
        message: 'Insufficient leave balance',
        available: employeeExists.leaveBalance,
        requested: totalDays
      });
    }

    const leave = await Leave.create({
      employee,
      startDate,
      endDate,
      reason,
      leaveType,
      totalDays
    });

    const populatedLeave = await Leave.findById(leave._id)
      .populate('employee', 'name designation');

    res.status(201).json(populatedLeave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update leave status (approve/reject)
// @route   PUT /api/leaves/:id/status
// @access  Private/Admin
exports.updateLeaveStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({ message: 'Leave request already processed' });
    }

    leave.status = status;
    leave.approvedBy = req.user._id;
    leave.approvalDate = Date.now();
    await leave.save();

    // Update employee leave balance if approved
    if (status === 'approved') {
      const employee = await Employee.findById(leave.employee);
      employee.leaveBalance -= leave.totalDays;
      await employee.save();
    }

    const updatedLeave = await Leave.findById(leave._id)
      .populate('employee', 'name designation')
      .populate('approvedBy', 'email');

    res.json(updatedLeave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete leave request
// @route   DELETE /api/leaves/:id
// @access  Private
exports.deleteLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    // Only allow deletion if status is pending
    if (leave.status !== 'pending') {
      return res.status(400).json({ message: 'Cannot delete processed leave request' });
    }

    await leave.deleteOne();
    res.json({ message: 'Leave request deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
