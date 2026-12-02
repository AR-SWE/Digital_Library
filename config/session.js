const session = require('express-session');
let MongoStore = require('connect-mongo');

const mongoose = require('mongoose');

if (MongoStore.default) {
    MongoStore = MongoStore.default;
}

// Resolves with Mongoose's client once server.js has connected to the database.
const mongoClientReady = mongoose.connection.readyState === 1
    ? Promise.resolve(mongoose.connection.getClient())
    : new Promise(resolve => mongoose.connection.once('connected', () => resolve(mongoose.connection.getClient())));

const sessionConfig = session({
    secret: process.env.SESSION_SECRET, 
    resave: false,
    saveUninitialized: false,
    rolling: true,
    
    // Reuse Mongoose's database connection instead of opening a second one just for sessions.
    store: MongoStore.create({ clientPromise: mongoClientReady }),

    cookie: { 
        secure: process.env.NODE_ENV === 'production',
        // The pages and the API are on the same site, so the cookie never needs to be sent from other sites.
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24
    } 
});

module.exports = sessionConfig;