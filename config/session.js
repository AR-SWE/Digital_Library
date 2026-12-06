const session = require('express-session');
let MongoStore = require('connect-mongo');

const mongoose = require('mongoose');

if (MongoStore.default) {
    MongoStore = MongoStore.default;
}

const mongoClientReady = mongoose.connection.readyState === 1
    ? Promise.resolve(mongoose.connection.getClient())
    : new Promise(resolve => mongoose.connection.once('connected', () => resolve(mongoose.connection.getClient())));

const sessionConfig = session({
    secret: process.env.SESSION_SECRET, 
    resave: false,
    saveUninitialized: false,
    rolling: true,
    
    store: MongoStore.create({ clientPromise: mongoClientReady }),

    cookie: { 
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24
    } 
});

module.exports = sessionConfig;