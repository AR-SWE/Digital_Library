const session = require('express-session');

const sessionConfig = session({
    secret: '156csddv541cvbg451d5', 
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } 
});

module.exports = sessionConfig;