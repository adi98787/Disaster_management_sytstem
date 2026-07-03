require('dotenv').config();

const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { Server } = require('socket.io');

const { connectDB } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const sosRoutes = require('./routes/sosRoutes');
const volunteerRoutes = require('./routes/volunteerRoutes');
const shelterRoutes = require('./routes/shelterRoutes');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || '*';
const SERVE_FRONTEND = process.env.SERVE_FRONTEND === 'true';

const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST', 'PATCH']
  }
});

app.set('io', io);

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Disaster Management API is running with MySQL database Aditya' });
});

app.use('/api/auth', authRoutes);
app.use('/api/sos', sosRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/shelters', shelterRoutes);

if (SERVE_FRONTEND) {
  const frontendPath = path.join(__dirname, '../../frontend');
  app.use(express.static(frontendPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
  });
}

io.on('connection', socket => {
  console.log('Socket connected:', socket.id);

  socket.on('join-emergency-room', room => {
    socket.join(room || 'public-emergency');
  });

  socket.on('send-message', data => {
    io.to(data.room || 'public-emergency').emit('receive-message', {
      name: data.name || 'Anonymous',
      message: data.message,
      time: new Date().toLocaleTimeString()
    });
  });

  socket.on('live-location', data => {
    socket.broadcast.emit('location-updated', data);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

connectDB()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
    });
  })
  .catch(error => {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  });
