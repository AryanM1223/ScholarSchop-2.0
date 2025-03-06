const express = require('express');
const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');
const cookieParser = require('cookie-parser');
const { activityLogger, errorLogger } = require('./utils/logger');
const authRoute = require('./routes/authRoute');
const chatRoute = require('./routes/chatRoute');
const itemRoute = require('./routes/itemRoute');

const serviceRoute = require('./routes/serviceRoute');

//const verificationRoute = require('./routes/verificationRoute');

const reportRoute = require('./routes/reportRoute');
const profileRoute = require("./routes/profileRoute");
const { sequelize } = require('./config/db');
const cors = require("cors");
const http = require('http');
const { Server } = require('socket.io');
const { Chat } = require('./models/chatModel'); 

dotenv.config({ path: './config/config.env' });

const CORS_URL = process.env.CORS_URL || "http://localhost:3000";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CORS_URL,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", CORS_URL);
  res.header("Access-Control-Allow-Methods", "GET,PUT,POST,DELETE");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  res.header("Access-Control-Allow-Credentials", true);
  next();
});

app.use('/auth', authRoute);

app.use('/item', itemRoute);
app.use('/report', reportRoute);
app.use('/chat', chatRoute);
app.use('/service',serviceRoute);
app.use('/profile',profileRoute);


// Error Handling Middleware
app.use((err, req, res, next) => {
  errorLogger.error(err.stack);
  res.status(500).json({ error: err.message });
});


// Start the server and database connection
const PORT = process.env.PORT || 5000;

server.listen(PORT, async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // Ensure that models are synchronized with the database
    activityLogger.info('Database connected and models synchronized.');
    console.log(`Server running on port ${PORT}`);
  } catch (error) {
    errorLogger.error('Error connecting to the database or synchronizing models:', error);
    console.error('Error connecting to the database or synchronizing models:', error);
  }
});
