const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// POST /api/admin/login
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        message: 'Username and password are required',
        data: null
      });
    }

    const [rows] = await pool.query(
      'SELECT id, username, password FROM admins WHERE username = ?',
      [username.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        message: 'Invalid username or password',
        data: null
      });
    }

    const admin = rows[0];
    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid username or password',
        data: null
      });
    }

    const secret = process.env.JWT_SECRET || 'voteeasy_jwt_secret_key_2024';
    const payload = {
      id: admin.id,
      username: admin.username
    };

    const token = jwt.sign(payload, secret, { expiresIn: '24h' });

    return res.status(200).json({
      message: 'Login successful',
      token,
      admin: {
        id: admin.id,
        username: admin.username
      },
      data: {
        token,
        admin: {
          id: admin.id,
          username: admin.username
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
