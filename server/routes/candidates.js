const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

// GET /api/candidates - Public: list all candidates
router.get('/', async (req, res, next) => {
  try {
    const [candidates] = await pool.query(
      'SELECT id, name, party, description, created_at FROM candidates ORDER BY id ASC'
    );

    return res.status(200).json({
      message: 'Candidates retrieved successfully',
      candidates,
      data: candidates
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/candidates - Admin only: add candidate
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { name, party, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: 'Candidate name is required',
        data: null
      });
    }

    if (!party || !party.trim()) {
      return res.status(400).json({
        message: 'Candidate party is required',
        data: null
      });
    }

    const cleanName = name.trim();
    const cleanParty = party.trim();
    const cleanDescription = description ? description.trim() : null;

    const [result] = await pool.query(
      'INSERT INTO candidates (name, party, description) VALUES (?, ?, ?)',
      [cleanName, cleanParty, cleanDescription]
    );

    return res.status(201).json({
      message: 'Candidate added successfully',
      data: {
        id: result.insertId,
        name: cleanName,
        party: cleanParty,
        description: cleanDescription
      }
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/candidates/:id - Admin only: update candidate
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, party, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: 'Candidate name is required',
        data: null
      });
    }

    if (!party || !party.trim()) {
      return res.status(400).json({
        message: 'Candidate party is required',
        data: null
      });
    }

    const cleanName = name.trim();
    const cleanParty = party.trim();
    const cleanDescription = description !== undefined ? (description ? description.trim() : null) : null;

    const [result] = await pool.query(
      'UPDATE candidates SET name = ?, party = ?, description = ? WHERE id = ?',
      [cleanName, cleanParty, cleanDescription, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: 'Candidate not found',
        data: null
      });
    }

    return res.status(200).json({
      message: 'Candidate updated successfully',
      data: {
        id: Number(id),
        name: cleanName,
        party: cleanParty,
        description: cleanDescription
      }
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/candidates/:id - Admin only: delete candidate
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM candidates WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: 'Candidate not found',
        data: null
      });
    }

    return res.status(200).json({
      message: 'Candidate deleted successfully',
      data: { id: Number(id) }
    });
  } catch (error) {
    // Check for foreign key constraint violation (e.g. if candidate has votes)
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
      return res.status(400).json({
        message: 'Cannot delete candidate because votes have already been recorded for them. Reset election first.',
        data: null
      });
    }
    next(error);
  }
});

module.exports = router;
