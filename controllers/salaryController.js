const Salary = require('../models/Salary');
const Employee = require('../models/Employee');
const PDFDocument = require('pdfkit');

// @desc    Get all salary records
// @route   GET /api/salary
// @access  Private/Admin
exports.getSalaries = async (req, res) => {
  try {
    const { month, year, employeeId } = req.query;
    
    let query = {};
    
    if (month) query.month = parseInt(month);
    if (year) query.year = parseInt(year);
    if (employeeId) query.employee = employeeId;

    const salaries = await Salary.find(query)
      .populate('employee', 'name designation email')
      .sort('-year -month');
    
    res.json(salaries);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get salary by ID
// @route   GET /api/salary/:id
// @access  Private
exports.getSalaryById = async (req, res) => {
  try {
    const salary = await Salary.findById(req.params.id)
      .populate('employee', 'name designation email contactNumber');

    if (!salary) {
      return res.status(404).json({ message: 'Salary record not found' });
    }

    res.json(salary);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get salaries by employee
// @route   GET /api/salary/employee/:id
// @access  Private
exports.getSalariesByEmployee = async (req, res) => {
  try {
    const salaries = await Salary.find({ employee: req.params.id })
      .sort('-year -month');
    
    res.json(salaries);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create salary record
// @route   POST /api/salary
// @access  Private/Admin
exports.createSalary = async (req, res) => {
  try {
    const { employee, month, year, basicSalary, allowances, deductions } = req.body;

    // Check if employee exists
    const employeeExists = await Employee.findById(employee);
    if (!employeeExists) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Check if salary record already exists for this month
    const existingSalary = await Salary.findOne({ employee, month, year });
    if (existingSalary) {
      return res.status(400).json({ message: 'Salary record already exists for this month' });
    }

    const salary = await Salary.create({
      employee,
      month,
      year,
      basicSalary: basicSalary || employeeExists.salary,
      allowances: allowances || 0,
      deductions: deductions || 0
    });

    const populatedSalary = await Salary.findById(salary._id)
      .populate('employee', 'name designation email');

    res.status(201).json(populatedSalary);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update salary record
// @route   PUT /api/salary/:id
// @access  Private/Admin
exports.updateSalary = async (req, res) => {
  try {
    const salary = await Salary.findById(req.params.id);

    if (!salary) {
      return res.status(404).json({ message: 'Salary record not found' });
    }

    const updatedSalary = await Salary.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('employee', 'name designation email');

    res.json(updatedSalary);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark salary as paid
// @route   PUT /api/salary/:id/pay
// @access  Private/Admin
exports.markSalaryAsPaid = async (req, res) => {
  try {
    const salary = await Salary.findById(req.params.id);

    if (!salary) {
      return res.status(404).json({ message: 'Salary record not found' });
    }

    salary.status = 'paid';
    salary.paymentDate = Date.now();
    await salary.save();

    const updatedSalary = await Salary.findById(salary._id)
      .populate('employee', 'name designation email');

    res.json(updatedSalary);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Generate payslip PDF
// @route   GET /api/salary/:id/payslip
// @access  Private
exports.generatePayslip = async (req, res) => {
  try {
    const salary = await Salary.findById(req.params.id)
      .populate('employee', 'name designation email contactNumber');

    if (!salary) {
      return res.status(404).json({ message: 'Salary record not found' });
    }

    const doc = new PDFDocument();
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=payslip-${salary.employee.name}-${salary.month}-${salary.year}.pdf`);
    
    doc.pipe(res);

    // Header
    doc.fontSize(20).text('PAYSLIP', { align: 'center' });
    doc.moveDown();
    
    // Employee Details
    doc.fontSize(12).text(`Employee Name: ${salary.employee.name}`);
    doc.text(`Designation: ${salary.employee.designation}`);
    doc.text(`Email: ${salary.employee.email}`);
    doc.text(`Month: ${salary.month}/${salary.year}`);
    doc.moveDown();
    
    // Salary Breakdown
    doc.fontSize(14).text('Salary Breakdown:', { underline: true });
    doc.moveDown();
    doc.fontSize(12).text(`Basic Salary: $${salary.basicSalary.toFixed(2)}`);
    doc.text(`Allowances: $${salary.allowances.toFixed(2)}`);
    doc.text(`Deductions: $${salary.deductions.toFixed(2)}`);
    doc.moveDown();
    doc.fontSize(14).text(`Net Salary: $${salary.netSalary.toFixed(2)}`, { underline: true });
    
    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete salary record
// @route   DELETE /api/salary/:id
// @access  Private/Admin
exports.deleteSalary = async (req, res) => {
  try {
    const salary = await Salary.findById(req.params.id);

    if (!salary) {
      return res.status(404).json({ message: 'Salary record not found' });
    }

    await salary.deleteOne();
    res.json({ message: 'Salary record deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
