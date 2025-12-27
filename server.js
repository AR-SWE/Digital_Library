require('dotenv').config(); 
const express = require('express');
const app = express();
const path = require('path');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/dbConn');
const autoLogin = require('./middleware/autoLogin');
const PORT = process.env.PORT || 3500;

connectDB();

// Cors (Cross Origin Resource Sharing)
app.use(cors());

// Middleware to handle URLencoded data
app.use(express.urlencoded({ extended: false })); 

// Built-in middleware for json
app.use(express.json()); 

// Serve static files
app.use('/', express.static(path.join(__dirname, '/public'))) 

// Auto-Login Middleware
app.use(autoLogin);

// Routes
app.use('/learning', require('./routes/learning')); 
app.use('/ai', require('./routes/ai')); 
app.use('/profile', require('./routes/profile')); 
app.use('/quest', require('./routes/quest')); 
app.use('/', require('./routes/root')); 


// Catch all 404 handler, will not work if token is not valid through verifyJWT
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

// The Connection Object emits the word "open" once the connection between the server and db is established
mongoose.connection.once('open', () => { 
    console.log('connected to MongoDB');
    app.listen(PORT, () => console.log(`Server is running on port http://localhost:${PORT}`))
});