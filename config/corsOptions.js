const allowedOrigins = require('./allowedOrigins');

// Same-origin requests are always allowed, so the app works under whatever domain it is deployed to.
const corsOptions = (req, callback) => {
    const origin = req.header('Origin');
    const ownOrigin = `${req.protocol}://${req.get('host')}`;

    if (!origin || origin === ownOrigin || allowedOrigins.includes(origin)) {
        callback(null, { origin: true, credentials: true, optionsSuccessStatus: 200 });
    } else {
        callback(new Error('Not allowed by CORS'));
    }
};

module.exports = corsOptions;
