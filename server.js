require('dotenv').config();

// Stop right away if a required setting is missing, instead of failing on every request later.
const missingVars = ['DATABASE_URI', 'SESSION_SECRET'].filter(name => !process.env[name]);
if (missingVars.length > 0) {
    console.error(`Missing environment variable(s): ${missingVars.join(', ')}. Add them to .env locally, or to the host's environment settings.`);
    process.exit(1);
}

const express = require('express');
const app = express();
const path = require('path');
const cors = require('cors');
const connectDB = require('./config/dbConn');
const autoLogin = require('./middleware/autoLogin');
const sessionConfig = require('./config/session');
const corsOptions = require('./config/corsOptions');
const PORT = process.env.PORT || 3500;

app.set('trust proxy', 1);

app.use(cors(corsOptions));

app.use(express.urlencoded({ extended: false })); 

app.use(express.json()); 

app.use('/', express.static(path.join(__dirname, '/public'))) 

app.use(sessionConfig);

app.use(autoLogin);

app.use('/learning', require('./routes/learning')); 
app.use('/quest', require('./routes/quest')); 
app.use('/ai', require('./routes/ai')); 
app.use('/profile', require('./routes/profile')); 

app.use('/auth', require('./routes/api/auth'));

app.use('/', require('./routes/root')); 


// Catch all 404 handler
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
    if (err.message === 'Not allowed by CORS') {
        return res.status(403).json({ error: 'Not allowed by CORS' });
    }

    console.error(err);
    res.status(err.status || 500).json({ error: 'Server error' });
});

// Connect to the database first, then accept visitors. If the database can't be reached, exit with an error
// so the host (e.g. Render) reports the failure and restarts the app, instead of it hanging silently.
const startServer = async () => {
    try {
        await connectDB();
        console.log('connected to MongoDB');
    } catch (err) {
        console.error(`Could not connect to MongoDB: ${err.message}`);
        process.exit(1);
    }

    app.listen(PORT, () => console.log(`Server is running on port http://localhost:${PORT}`));
};

startServer();