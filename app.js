const express = require('express');
const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');
const cookieParser = require('cookie-parser');
const { activityLogger, errorLogger } = require('./utils/logger');
const authRoute = require('./routes/authRoute');
const itemRoute = require('./routes/itemRoute');
const reportRoute = require('./routes/reportRoute');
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

// Error Handling Middleware
app.use((err, req, res, next) => {
  errorLogger.error(err.stack);
  res.status(500).json({ error: err.message });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Join a room based on userId and itemId
  socket.on('joinRoom', ({ userId, itemId }) => {
    const roomId = `item-${itemId}-user-${userId}`;
    socket.join(roomId);
    console.log(`User ${socket.id} joined room ${roomId}`);
  });

  // Handle chat message event and save message to the database
  socket.on('chatMessage', async ({ userId, itemId, message }) => {
    const roomId = `item-${itemId}-user-${userId}`;
    console.log(`Message in room ${roomId} from user ${userId}: ${message}`);

    try {
      // Save the chat message to the database
      const newChat = await Chat.create({
        userId,      // the ID of the user sending the message
        itemId,      // the item the chat is associated with
        message,     // the chat message
      });

      // Emit the chat message to all users in the room
      io.to(roomId).emit('chatMessage', { userId, message });

      // Optionally, return the newly created chat message to the client
      socket.emit('chatMessageResponse', {
        success: true,
        chat: newChat,
      });
    } catch (error) {
      console.error("Error saving message:", error);
      socket.emit('chatMessageResponse', {
        success: false,
        error: "Failed to save message",
      });
    }
  });

  // Handle disconnect event
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
  });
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
