const express = require('express');
const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');
const cookieParser = require('cookie-parser');
const fileUpload = require('express-fileupload'); 
const { activityLogger, errorLogger } = require('./utils/logger');
const authRoute = require('./routes/authRoute');
const chatRoute = require('./routes/chatRoute');
const itemRoute = require('./routes/itemRoute');
const serviceRoute = require('./routes/serviceRoute');
const reportRoute = require('./routes/reportRoute');
const profileRoute = require('./routes/profileRoute');
const { sequelize } = require('./config/db');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { Chat } = require('./models/chatModel');

dotenv.config({ path: './config/config.env' });

const CORS_URL = process.env.CORS_URL || '*';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CORS_URL,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

app.use(cors({
  origin: CORS_URL,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
}));


app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, 
  abortOnLimit: true, 
}));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());


app.use('/uploads', express.static(__dirname + '/uploads'));


app.use('/auth', authRoute);
app.use('/item', itemRoute); 
app.use('/report', reportRoute);
app.use('/chat', chatRoute);
app.use('/service', serviceRoute);
app.use('/profile', profileRoute);


app.use((err, req, res, next) => {

  if (err && err.name === 'Error' && err.message && err.message.includes('limit')) { 
    return res.status(400).json({ error: 'File size exceeds 50MB limit' });
  } else if (err && err.message === 'Only JPEG, JPG, and PNG images are allowed!') {
    return res.status(400).json({ error: err.message });
  }

  errorLogger.error(err.stack);
  
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({ 
    error: err.message || 'Internal Server Error' 
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    activityLogger.info('Database connected and models synchronized.');
    console.log(`Server running on port ${PORT}`);
  } catch (error) {
    errorLogger.error('Error connecting to the database:', error);
    console.error('Error connecting to the database:', error);
  }
});