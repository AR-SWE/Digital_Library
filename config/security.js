const helmet = require('helmet');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const logger = require('./logger');

const isProduction = process.env.NODE_ENV === 'production';
const minutes = (n) => n * 60 * 1000;

// Security headers (OWASP, Express production guide). The CSP only allows scripts from this site and the
// pinned, integrity-checked TensorFlow files on jsDelivr; inline scripts, inline handlers and plugins are blocked.
const securityHeaders = helmet({
    contentSecurityPolicy: {
        useDefaults: false,
        directives: {
            defaultSrc: ["'self'"],
            baseUri: ["'self'"],
            scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
            scriptSrcAttr: ["'none'"],
            styleSrc: ["'self'"],
            imgSrc: ["'self'", "data:"],
            fontSrc: ["'self'"],
            connectSrc: ["'self'"],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
            formAction: ["'self'"],
            upgradeInsecureRequests: isProduction ? [] : null
        }
    },
    xFrameOptions: { action: 'deny' },
    // HSTS only makes sense over HTTPS, so it's sent in production only.
    strictTransportSecurity: isProduction ? { maxAge: 31536000, includeSubDomains: true } : false
});

// Turns off browser features the app never uses. The microphone stays available to this site for the AI quiz.
const permissionsPolicy = (req, res, next) => {
    res.set('Permissions-Policy', 'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)');
    next();
};

// Account and API responses are personal, so browsers and proxies must not store them.
const noStore = (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
};

// CSRF defence: state-changing requests must be JSON. A form on another site can't send JSON,
// and a cross-site fetch with JSON triggers a CORS preflight that corsOptions rejects.
const requireJsonBody = (req, res, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !req.is('application/json')) {
        return res.status(415).json({ error: 'Requests must be sent as JSON.', message: 'Requests must be sent as JSON.' });
    }
    next();
};

// Both `message` and `error` are set because the front end reads one or the other depending on the form.
const limitReached = (message) => (req, res, next, options) => {
    logger.warn('rate_limited', { ip: req.ip, path: req.originalUrl, userId: req.session?.userId });
    res.status(options.statusCode).json({ message, error: message });
};

const limiter = (options) => rateLimit({ standardHeaders: 'draft-8', legacyHeaders: false, ...options });

// A loose ceiling on all dynamic requests, so one client can't flood the server.
const apiLimiter = limiter({
    windowMs: minutes(15),
    limit: 600,
    handler: limitReached('Too many requests. Please wait a few minutes and try again.')
});

// Login: failed attempts are limited per IP and per account (Express guide, OWASP Authentication).
// Successful logins don't count.
const loginIpLimiter = limiter({
    windowMs: minutes(15),
    limit: 20,
    skipSuccessfulRequests: true,
    handler: limitReached('Too many failed login attempts. Please wait 15 minutes and try again.')
});

const loginAccountLimiter = limiter({
    windowMs: minutes(15),
    limit: 5,
    skipSuccessfulRequests: true,
    skip: (req) => typeof req.body?.identifier !== 'string',
    keyGenerator: (req) => `login:${req.body.identifier.trim().toLowerCase()}`,
    handler: limitReached('Too many failed login attempts. Please wait 15 minutes and try again.')
});

const registerLimiter = limiter({
    windowMs: minutes(60),
    limit: 10,
    handler: limitReached('Too many accounts created from this network. Please try again later.')
});

// Every route that checks the current password (password change, reset, delete): failed attempts
// are counted per logged-in user, or per IP if there is no session.
const passwordCheckLimiter = limiter({
    windowMs: minutes(15),
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => req.session?.userId ? `user:${req.session.userId}` : ipKeyGenerator(req.ip),
    handler: limitReached('Too many attempts. Please wait 15 minutes and try again.')
});

// Guest accounts: at most 30 per hour per IP (generous, since a whole school can share one IP).
// When the limit is hit the page still loads, just without creating a new guest.
const guestCreationLimiter = limiter({
    windowMs: minutes(60),
    limit: 30,
    handler: (req, res, next) => {
        req.guestCreationBlocked = true;
        logger.warn('guest_creation_limited', { ip: req.ip });
        next();
    }
});

const isGuestCreationBlocked = (req, res) => new Promise(resolve => {
    guestCreationLimiter(req, res, () => resolve(Boolean(req.guestCreationBlocked)));
});

module.exports = {
    securityHeaders,
    permissionsPolicy,
    noStore,
    requireJsonBody,
    apiLimiter,
    loginIpLimiter,
    loginAccountLimiter,
    registerLimiter,
    passwordCheckLimiter,
    isGuestCreationBlocked
};
