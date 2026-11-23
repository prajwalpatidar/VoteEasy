const jwt = require('jsonwebtoken');
require('dotenv').config();

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      message: 'Access denied. No token provided.',
      data: null
    });
  }

  const secret = process.env.JWT_SECRET || 'voteeasy_jwt_secret_key_2024';

  jwt.verify(token, secret, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        message: 'Invalid or expired token.',
        data: null
      });
    }

    req.admin = decoded;
    next();
  });
};

// Support both destructured import `const { authenticateToken } = require(...)`
// and default import `const authenticateToken = require(...)`
authenticateToken.authenticateToken = authenticateToken;
module.exports = authenticateToken;
