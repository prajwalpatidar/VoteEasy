const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

// GET /api/voters - Admin only: returns all voters with their has_voted status
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const [voters] = await pool.query(
      'SELECT id, voter_id, name, has_voted, created_at FROM voters ORDER BY id ASC'
    );

    return res.status(200).json({
      message: 'Voters retrieved successfully',
      voters,
      data: voters
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/voters - Admin only: register voter (check if voter_id already exists)
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { voter_id, name } = req.body;

    if (!voter_id || !voter_id.trim()) {
      return res.status(400).json({
        message: 'Voter ID is required',
        data: null
      });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: 'Voter name is required',
        data: null
      });
    }

    const cleanVoterId = voter_id.trim();
    const cleanName = name.trim();

    // Check if voter_id already exists
    const [existing] = await pool.query(
      'SELECT id, voter_id FROM voters WHERE voter_id = ?',
      [cleanVoterId]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        message: `Voter ID '${cleanVoterId}' already exists`,
        data: null
      });
    }

    const [result] = await pool.query(
      'INSERT INTO voters (voter_id, name, has_voted) VALUES (?, ?, FALSE)',
      [cleanVoterId, cleanName]
    );

    return res.status(201).json({
      message: 'Voter registered successfully',
      data: {
        id: result.insertId,
        voter_id: cleanVoterId,
        name: cleanName,
        has_voted: 0
      }
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/voters/:id - Admin only: update voter_id and name
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { voter_id, name } = req.body;

    if (!voter_id || !voter_id.toString().trim()) {
      return res.status(400).json({
        message: 'Voter ID is required',
        data: null
      });
    }

    if (!name || !name.toString().trim()) {
      return res.status(400).json({
        message: 'Voter name is required',
        data: null
      });
    }

    const cleanVoterId = voter_id.toString().trim();
    const cleanName = name.toString().trim();

    const [existingRows] = await pool.query(
      'SELECT id, voter_id, name, has_voted FROM voters WHERE id = ?',
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        message: 'Voter not found',
        data: null
      });
    }

    const currentVoter = existingRows[0];

    // Ensure the new voter_id is not used by another voter
    const [duplicateRows] = await pool.query(
      'SELECT id FROM voters WHERE voter_id = ? AND id != ?',
      [cleanVoterId, id]
    );

    if (duplicateRows.length > 0) {
      return res.status(400).json({
        message: `Voter ID '${cleanVoterId}' already exists`,
        data: null
      });
    }

    try {
      await pool.query(
        'UPDATE voters SET voter_id = ?, name = ? WHERE id = ?',
        [cleanVoterId, cleanName, id]
      );
    } catch (updateError) {
      // Fallback if an older DB schema lacks ON UPDATE CASCADE on votes.voter_id
      if (
        (updateError.code === 'ER_ROW_IS_REFERENCED_2' || updateError.errno === 1451) &&
        currentVoter.voter_id !== cleanVoterId
      ) {
        const connection = await pool.getConnection();
        try {
          await connection.beginTransaction();
          await connection.query('SET FOREIGN_KEY_CHECKS = 0');
          await connection.query(
            'UPDATE voters SET voter_id = ?, name = ? WHERE id = ?',
            [cleanVoterId, cleanName, id]
          );
          await connection.query(
            'UPDATE votes SET voter_id = ? WHERE voter_id = ?',
            [cleanVoterId, currentVoter.voter_id]
          );
          await connection.query('SET FOREIGN_KEY_CHECKS = 1');
          await connection.commit();
        } catch (txError) {
          await connection.rollback();
          throw txError;
        } finally {
          await connection.query('SET FOREIGN_KEY_CHECKS = 1').catch(() => {});
          connection.release();
        }
      } else {
        throw updateError;
      }
    }

    return res.status(200).json({
      message: 'Voter updated successfully',
      data: {
        id: Number(id),
        voter_id: cleanVoterId,
        name: cleanName,
        has_voted: currentVoter.has_voted
      }
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/voters/:id - Admin only: delete voter
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM voters WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: 'Voter not found',
        data: null
      });
    }

    return res.status(200).json({
      message: 'Voter deleted successfully',
      data: { id: Number(id) }
    });
  } catch (error) {
    // Check for foreign key constraint violation (if voter has already cast a vote)
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
      return res.status(400).json({
        message: 'Cannot delete voter because a vote record exists for this voter. Reset election first.',
        data: null
      });
    }
    next(error);
  }
});

module.exports = router;
