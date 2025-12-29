require('dotenv').config(); 
const express = require('express');
const app = express();
const path = require('path');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/dbConn');
const autoLogin = require('./middleware/autoLogin');
// const authRoutes = require('./routes/api/auth');
const sessionConfig = require('./config/session');
const PORT = process.env.PORT || 3500;

connectDB();

app.use(cors());

app.use(express.urlencoded({ extended: false })); 

app.use(express.json()); 

app.use(sessionConfig);

app.use('/', express.static(path.join(__dirname, '/public'))) 

// Auto-Login Middleware
app.use(autoLogin);

// Routes
app.use('/learning', require('./routes/learning')); 
app.use('/ai', require('./routes/ai')); 
app.use('/profile', require('./routes/profile')); 
app.use('/quest', require('./routes/quest')); 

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

// The Connection Object emits the word "open" once the connection between the server and DB is established
mongoose.connection.once('open', () => { 
    console.log('connected to MongoDB');
    app.listen(PORT, () => console.log(`Server is running on port http://localhost:${PORT}`))
});