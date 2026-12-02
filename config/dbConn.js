const mongoose = require('mongoose');

// Throws if the database can't be reached, so the server can stop with a clear message instead of hanging.
const connectDB = async () => {
    await mongoose.connect(process.env.DATABASE_URI, { serverSelectionTimeoutMS: 10000 });

    // Mongoose reconnects by itself after a drop; these just make it visible in the logs.
    mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected, trying to reconnect...'));
    mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));
    mongoose.connection.on('error', err => console.error('MongoDB error:', err.message));
};

module.exports = connectDB;
