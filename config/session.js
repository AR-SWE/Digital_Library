const session = require('express-session');
let MongoStore = require('connect-mongo');

if (MongoStore.default) {
    MongoStore = MongoStore.default;
}

const sessionConfig = session({
    secret: process.env.SESSION_SECRET, 
    resave: false,
    saveUninitialized: false,
    
    store: MongoStore.create 
        ? MongoStore.create({ mongoUrl: process.env.DATABASE_URI }) 
        : new MongoStore({ url: process.env.DATABASE_URI }),

    cookie: { 
        secure: false, 
        maxAge: 1000 * 60 * 60 * 24
    } 
});

module.exports = sessionConfig;