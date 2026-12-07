require('dotenv').config();

const logger = require('./config/logger');

const missingVars = ['DATABASE_URI', 'SESSION_SECRET'].filter(name => !process.env[name]);
if (missingVars.length > 0) {
    console.error(`Missing environment variable(s): ${missingVars.join(', ')}. Add them to .env locally, or to the host's environment settings.`);
    process.exit(1);
}

// A short secret can be brute-forced, which would let anyone forge session cookies.
if (process.env.SESSION_SECRET.length < 32) {
    const message = 'SESSION_SECRET must be at least 32 characters. Generate one with: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"';
    if (process.env.NODE_ENV === 'production') {
        console.error(message);
        process.exit(1);
    }
    console.warn(message);
}

// OWASP Node.js: after an unexpected error the process state can't be trusted, so log it and exit.
// The host restarts the app.
process.on('uncaughtException', err => {
    logger.error('uncaught_exception', err);
    process.exit(1);
});
process.on('unhandledRejection', reason => {
    logger.error('unhandled_rejection', reason);
    process.exit(1);
});

const express = require('express');
const app = express();
const path = require('path');
const cors = require('cors');
const connectDB = require('./config/dbConn');
const autoLogin = require('./middleware/autoLogin');
const { sessionMiddleware } = require('./config/session');
const corsOptions = require('./config/corsOptions');
const { securityHeaders, permissionsPolicy, noStore, requireJsonBody, apiLimiter } = require('./config/security');
const PORT = process.env.PORT || 3500;

// One proxy hop (the host's load balancer), so req.ip is the real client IP for rate limiting.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(securityHeaders);
app.use(permissionsPolicy);

app.use(cors(corsOptions));

// Only JSON bodies, capped at 10 KB: every form in the app sends a few short fields.
app.use(express.json({ limit: '10kb' }));
app.use(requireJsonBody);

app.use('/', express.static(path.join(__dirname, '/public')));

// Everything below is dynamic and personal.
app.use(noStore);
app.use(apiLimiter);

app.use(sessionMiddleware);

app.use(autoLogin);

app.use('/learning', require('./routes/learning'));
app.use('/quest', require('./routes/quest'));
app.use('/ai', require('./routes/ai'));
app.use('/profile', require('./routes/profile'));

app.use('/auth', require('./routes/api/auth'));

app.use('/', require('./routes/root'));


app.all(/\/*/, (req, res) => {
    res.status(404);
    if(req.accepts('html')){
        res.sendFile(path.join(__dirname, 'views', '404.html'));
    } else if(req.accepts('json')){
        res.json({ error: '404 Not Found' });
    } else{
        res.type('text').send('404 Not Found');
    }
})

// Final error handler: details are logged on the server, never sent to the browser.
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Invalid request body' });
    }
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Request body too large' });
    }
    if (err.message === 'Not allowed by CORS') {
        logger.warn('cors_rejected', { origin: req.get('origin'), path: req.originalUrl });
        return res.status(403).json({ error: 'Not allowed by CORS' });
    }

    logger.error('request_error', err, { path: req.originalUrl });
    res.status(err.status || 500).json({ error: 'Server error' });
});

const startServer = async () => {
    try {
        await connectDB();
        logger.info('database_connected');
    } catch (err) {
        logger.error('database_connection_failed', err);
        process.exit(1);
    }

    app.listen(PORT, () => console.log(`Server is running on port http://localhost:${PORT}`));
};

startServer();
