const mongoose = require('mongoose');
const logger = require('./logger');

const connectDB = async () => {
    await mongoose.connect(process.env.DATABASE_URI, { serverSelectionTimeoutMS: 10000 });

    mongoose.connection.on('disconnected', () => logger.warn('database_disconnected'));
    mongoose.connection.on('reconnected', () => logger.info('database_reconnected'));
    mongoose.connection.on('error', err => logger.error('database_error', err));
};

module.exports = connectDB;
