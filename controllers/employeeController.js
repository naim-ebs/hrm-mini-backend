const Employee = require('../models/Employee');
const User = require('../models/User');

// @desc    Get all employees
// @route   GET /api/employees
// @access  Private/Admin
exports.getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find({ isActive: true }).sort('-createdAt');
    res.json(employees);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get employee by ID
// @route   GET /api/employees/:id
// @access  Private
exports.getEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.json(employee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create new employee
// @route   POST /api/employees
// @access  Private/Admin
exports.createEmployee = async (req, res) => {
  try {
    const { name, email, designation, contactNumber, salary, department, address, password } = req.body;

    // Check if employee with email exists
    const employeeExists = await Employee.findOne({ email });
    if (employeeExists) {
      return res.status(400).json({ message: 'Employee with this email already exists' });
    }

    // Create employee
    const employee = await Employee.create({
      name,
      email,
      designation,
      contactNumber,
      salary,
      department,
      address
    });

    // Create user account for employee
    await User.create({
      email,
      password: password || 'password123',
      role: 'employee',
      employee: employee._id
    });

    res.status(201).json(employee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Private/Admin
exports.updateEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const updatedEmployee = await Employee.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json(updatedEmployee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update own profile
// @route   PUT /api/employees/profile
// @access  Private (Employee)
exports.updateOwnProfile = async (req, res) => {
  try {
    const employee = await Employee.findById(req.user.employee);

    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Allow updating only specific fields
    const { name, contactNumber, address, currentLocation } = req.body;
    
    if (name) employee.name = name;
    if (contactNumber) employee.contactNumber = contactNumber;
    if (address) employee.address = address;
    if (currentLocation) employee.currentLocation = currentLocation;

    await employee.save();

    res.json(employee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete employee (soft delete)
// @route   DELETE /api/employees/:id
// @access  Private/Admin
exports.deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    employee.isActive = false;
    await employee.save();

    // Also deactivate user account
    await User.findOneAndUpdate(
      { employee: employee._id },
      { isActive: false }
    );

    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
