const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const seedUser = async () => {
    try {
        const userExists = await User.findOne({ email: 'worker@example.com' });

        if (userExists) {
            console.log('User already exists');
            process.exit();
        }

        await User.create({
            name: 'Test Worker',
            email: 'worker@example.com',
            password: 'password123' // Will be hashed by pre-save hook
        });

        console.log('User created successfully');
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

seedUser();
