const session = require('express-session');
let MongoStore = require('connect-mongo');

if (MongoStore.default) {
    MongoStore = MongoStore.default;
}

const sessionConfig = session({
    secret: process.env.SESSION_SECRET, 
    resave: false,
    saveUninitialized: false,
    rolling: true,
    
    store: MongoStore.create 
        ? MongoStore.create({ mongoUrl: process.env.DATABASE_URI }) 
        : new MongoStore({ url: process.env.DATABASE_URI }),

    cookie: { 
        secure: process.env.NODE_ENV === 'production',
        // The pages and the API are on the same site, so the cookie never needs to be sent from other sites.
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24
    } 
});

module.exports = sessionConfig;