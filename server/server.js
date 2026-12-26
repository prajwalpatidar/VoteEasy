const express = require('express');
const cors = require('cors');
require('dotenv').config();

const adminRoutes = require('./routes/admin');
const candidatesRoutes = require('./routes/candidates');
const votersRoutes = require('./routes/voters');
const electionRoutes = require('./routes/election');
const voteRoutes = require('./routes/vote');
const resultsRoutes = require('./routes/results');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend origin (http://localhost:5173)
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));

// Body parser
app.use(express.json());

// API Routes
app.use('/api/admin', adminRoutes);
app.use('/api/candidates', candidatesRoutes);
app.use('/api/voters', votersRoutes);
app.use('/api/election', electionRoutes);
app.use('/api/vote', voteRoutes);
app.use('/api/results', resultsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'VoteEasy API is running',
    timestamp: new Date().toISOString()
  });
});

// 404 Route Handler
app.use((req, res, next) => {
  res.status(404).json({
    message: `Cannot ${req.method} ${req.originalUrl}`,
    data: null
  });
});

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);

  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
    data: null
  });
});

// Start Server locally (Vercel invokes the exported app as a serverless function)
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`VoteEasy server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;
