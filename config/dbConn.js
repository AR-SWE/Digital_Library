const mongoose = require('mongoose');

const connectDB = async () => {
    await mongoose.connect(process.env.DATABASE_URI, { serverSelectionTimeoutMS: 10000 });

    mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected, trying to reconnect...'));
    mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));
    mongoose.connection.on('error', err => console.error('MongoDB error:', err.message));
};

module.exports = connectDB;
