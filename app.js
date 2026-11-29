const express = require('express');
const { Sequelize } = require('sequelize');
require('./models/associations');
const dotenv = require('dotenv');
const cookieParser = require('cookie-parser');
// const fileUpload = require('express-fileupload'); 
const { activityLogger, errorLogger } = require('./utils/logger');
const authRoute = require('./routes/authRoute');
const chatRoute = require('./routes/chatRoute');
const itemRoute = require('./routes/itemRoute');
const serviceRoute = require('./routes/serviceRoute');
const reportRoute = require('./routes/reportRoute');
const profileRoute = require('./routes/profileRoute');
const userReportRoute = require('./routes/userReportRoute');
const { sequelize } = require('./config/db');
const cors = require('cors');
const adminRoute = require('./routes/adminRoute');
const passport = require('passport');
const session = require('express-session');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const http = require('http');
const { Server } = require('socket.io');
const { Chat } = require('./models/chatModel');
const { googleAuthCallback } = require('./controllers/authController');
const feedbackRoute = require('./routes/feedbackRoute');

dotenv.config({ path: './config/config.env' });

// Allowed browser origins: CORS_URL (comma-separated) plus FRONTEND_URL.
// Normalised so "https://site.vercel.app/", quotes or spaces still match the browser's Origin header.
const normaliseOrigin = (s) => s.trim().replace(/^['"]|['"]$/g, '').replace(/\/+$/, '').toLowerCase();
const CORS_URL = [
  ...new Set(
    [process.env.CORS_URL, process.env.FRONTEND_URL, 'http://localhost:5173']
      .filter(Boolean)
      .join(',')
      .split(',')
      .map(normaliseOrigin)
      .filter((s) => /^https?:\/\//.test(s))
  ),
];
console.log('CORS allowed origins:', CORS_URL.join(', '));

const app = express();
app.set('trust proxy', 1); // behind Render/Azure proxy
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CORS_URL,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true,
  },
});

app.use(cors({
  origin: CORS_URL,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  credentials: true,
}));



app.use(express.urlencoded({limit:'10mb' ,extended: true }));
app.use(express.json({limit:'10mb'}));
app.use(cookieParser());

app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false } 
}));


app.use(passport.initialize());
app.use(passport.session());


passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_SECRET,
  callbackURL: `${process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5000'}/auth/google/callback`,
  scope: ['profile', 'email'],
}, async (accessToken, refreshToken, profile, done) => {
  console.log('Google Strategy - Profile received:', profile.id, profile.emails[0]?.value);
  console.log('Google Strategy - Access Token exists:', !!accessToken);
  
  try {
    const user = await googleAuthCallback(accessToken, refreshToken, profile);
    console.log('Google Strategy - User created/found:', user.id);
    return done(null, user);
  } catch (error) {
    console.error('Google Strategy Error:', error.message);
    return done(error, null);
  }
}));


passport.serializeUser((user, done) => {
  done(null, user);
});
passport.deserializeUser((user, done) => {
  done(null, user);
});


const REQUIRED_ENV = ['DATABASE_URL', 'JWT_SECRET', 'REFRESH_SECRET', 'FRONTEND_URL', 'GOOGLE_CLIENT_ID', 'GOOGLE_SECRET', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
const missingEnv = () => REQUIRED_ENV.filter((k) => !process.env[k]);
if (missingEnv().length) console.warn('Missing environment variables:', missingEnv().join(', '));

app.get('/health', (req, res) => res.json({
  status: 'ok',
  missingEnv: missingEnv(),
  commit: (process.env.RENDER_GIT_COMMIT || 'local').slice(0, 7),
  corsAllowedOrigins: CORS_URL,
  frontendUrlSet: !!process.env.FRONTEND_URL,
  corsUrlSet: !!process.env.CORS_URL,
}));

app.use('/auth', authRoute);
app.use('/item', itemRoute); 
app.use('/report', reportRoute);
app.use('/chat', chatRoute);
app.use('/service', serviceRoute);
app.use('/profile', profileRoute);
app.use('/admin',adminRoute);
app.use('/feedback', feedbackRoute);
app.use('/user-report', userReportRoute);


app.use((err, req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res
      .status(413)
      .json({ message: "File too large. Max 10MB allowed." });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Internal Server Error" });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true }); // Ensure models are synchronized properly
    activityLogger.info('Database connected and models synchronized.');
    console.log(`Server running on port ${PORT}`);
  } catch (error) {
    errorLogger.error(`Error connecting to the database: ${error.message}`);
    console.error(`Error connecting to the database: ${error.message}`);
    process.exit(1); // Exit the process if the database connection fails
  }
});
