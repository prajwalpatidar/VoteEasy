const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

// GET /api/election/status - Public: returns current election status
router.get('/status', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, status, started_at, ended_at FROM election WHERE id = 1'
    );

    if (rows.length === 0) {
      return res.status(200).json({
        message: 'Election status retrieved successfully',
        status: 'NOT_STARTED',
        started_at: null,
        ended_at: null,
        data: {
          status: 'NOT_STARTED',
          started_at: null,
          ended_at: null
        }
      });
    }

    return res.status(200).json({
      message: 'Election status retrieved successfully',
      status: rows[0].status,
      started_at: rows[0].started_at,
      ended_at: rows[0].ended_at,
      data: rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/election/start - Admin only: start election (allowed only if NOT_STARTED or ENDED)
router.post('/start', authenticateToken, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT status FROM election WHERE id = 1'
    );

    const currentStatus = rows.length > 0 ? rows[0].status : null;

    if (currentStatus === 'ACTIVE') {
      return res.status(400).json({
        message: 'Election is already active.',
        data: { status: 'ACTIVE' }
      });
    }

    if (rows.length === 0) {
      await pool.query(
        'INSERT INTO election (id, status, started_at, ended_at) VALUES (1, "ACTIVE", NOW(), NULL)'
      );
    } else {
      await pool.query(
        'UPDATE election SET status = "ACTIVE", started_at = NOW(), ended_at = NULL WHERE id = 1'
      );
    }

    const [updatedRows] = await pool.query(
      'SELECT id, status, started_at, ended_at FROM election WHERE id = 1'
    );

    return res.status(200).json({
      message: 'Election started successfully',
      data: updatedRows[0]
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/election/end - Admin only: end election (allowed only if ACTIVE)
router.post('/end', authenticateToken, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT status FROM election WHERE id = 1'
    );

    const currentStatus = rows.length > 0 ? rows[0].status : null;

    if (currentStatus !== 'ACTIVE') {
      return res.status(400).json({
        message: 'Election cannot be ended because it is not currently active.',
        data: { status: currentStatus || 'NOT_STARTED' }
      });
    }

    await pool.query(
      'UPDATE election SET status = "ENDED", ended_at = NOW() WHERE id = 1'
    );

    const [updatedRows] = await pool.query(
      'SELECT id, status, started_at, ended_at FROM election WHERE id = 1'
    );

    return res.status(200).json({
      message: 'Election ended successfully',
      data: updatedRows[0]
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/election/reset - Admin only: reset election
router.post('/reset', authenticateToken, async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      'SELECT id FROM election WHERE id = 1'
    );

    if (rows.length === 0) {
      await connection.query(
        'INSERT INTO election (id, status, started_at, ended_at) VALUES (1, "NOT_STARTED", NULL, NULL)'
      );
    } else {
      await connection.query(
        'UPDATE election SET status = "NOT_STARTED", started_at = NULL, ended_at = NULL WHERE id = 1'
      );
    }

    await connection.query('DELETE FROM votes');
    await connection.query('UPDATE voters SET has_voted = FALSE');

    await connection.commit();

    return res.status(200).json({
      message: 'Election reset successfully. All votes cleared and voters reset.',
      data: {
        status: 'NOT_STARTED',
        started_at: null,
        ended_at: null
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

module.exports = router;
