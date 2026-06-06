require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Employee = require('./models/Employee');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected');
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
};

const seedData = async () => {
  try {
    await connectDB();

    // Clear existing data
    await User.deleteMany({});
    await Employee.deleteMany({});

    console.log('Cleared existing data');

    // Create admin user
    const adminUser = await User.create({
      email: 'admin@hrm.com',
      password: 'password123',
      role: 'admin'
    });

    console.log('Admin user created:', adminUser.email);

    // Create sample employees
    const employee1 = await Employee.create({
      name: 'John Doe',
      email: 'john@hrm.com',
      designation: 'Software Engineer',
      contactNumber: '+1234567890',
      salary: 5000,
      department: 'Engineering',
      address: '123 Main St, City',
      leaveBalance: 20
    });

    const employee2 = await Employee.create({
      name: 'Jane Smith',
      email: 'jane@hrm.com',
      designation: 'Product Manager',
      contactNumber: '+1234567891',
      salary: 6000,
      department: 'Product',
      address: '456 Oak Ave, City',
      leaveBalance: 20
    });

    const employee3 = await Employee.create({
      name: 'Bob Johnson',
      email: 'bob@hrm.com',
      designation: 'UI/UX Designer',
      contactNumber: '+1234567892',
      salary: 4500,
      department: 'Design',
      address: '789 Pine Rd, City',
      leaveBalance: 20
    });

    // Create user accounts for employees
    await User.create({
      email: 'john@hrm.com',
      password: 'password123',
      role: 'employee',
      employee: employee1._id
    });

    await User.create({
      email: 'jane@hrm.com',
      password: 'password123',
      role: 'employee',
      employee: employee2._id
    });

    await User.create({
      email: 'bob@hrm.com',
      password: 'password123',
      role: 'employee',
      employee: employee3._id
    });

    console.log('Sample employees created');
    console.log('\n=================================');
    console.log('Seed Data Created Successfully!');
    console.log('=================================');
    console.log('\nLogin Credentials:');
    console.log('Admin - Email: admin@hrm.com, Password: password123');
    console.log('Employee 1 - Email: john@hrm.com, Password: password123');
    console.log('Employee 2 - Email: jane@hrm.com, Password: password123');
    console.log('Employee 3 - Email: bob@hrm.com, Password: password123');
    console.log('=================================\n');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedData();
