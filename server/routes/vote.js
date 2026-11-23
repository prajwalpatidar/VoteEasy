const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// POST /api/vote/verify - Verify if a voter is eligible to vote
router.post('/verify', async (req, res, next) => {
  try {
    const { voter_id } = req.body;

    if (!voter_id || !voter_id.trim()) {
      return res.status(400).json({
        message: 'Voter ID is required',
        data: null
      });
    }

    const cleanVoterId = voter_id.trim();

    // 1. Check election is ACTIVE
    const [electionRows] = await pool.query(
      'SELECT status FROM election WHERE id = 1'
    );

    if (electionRows.length === 0 || electionRows[0].status !== 'ACTIVE') {
      return res.status(400).json({
        message: 'Election is not currently active. Voting is closed.',
        data: null
      });
    }

    // 2. Check voter exists
    const [voterRows] = await pool.query(
      'SELECT id, voter_id, name, has_voted FROM voters WHERE voter_id = ?',
      [cleanVoterId]
    );

    if (voterRows.length === 0) {
      return res.status(404).json({
        message: 'Voter ID not registered in the system.',
        data: null
      });
    }

    const voter = voterRows[0];

    // 3. Check voter hasn't voted
    if (Boolean(voter.has_voted)) {
      return res.status(400).json({
        message: 'You have already cast your vote. Multiple voting is not allowed.',
        data: null
      });
    }

    return res.status(200).json({
      message: 'Voter verified successfully. You may proceed to vote.',
      voter_id: voter.voter_id,
      name: voter.name,
      has_voted: Boolean(voter.has_voted),
      data: {
        voter_id: voter.voter_id,
        name: voter.name,
        has_voted: Boolean(voter.has_voted)
      }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/vote - Cast a vote
router.post('/', async (req, res, next) => {
  const { voter_id, candidate_id } = req.body;

  if (!voter_id || !voter_id.toString().trim()) {
    return res.status(400).json({
      message: 'Voter ID is required',
      data: null
    });
  }

  if (!candidate_id) {
    return res.status(400).json({
      message: 'Candidate ID is required',
      data: null
    });
  }

  const cleanVoterId = voter_id.toString().trim();
  const candidateIdNum = Number(candidate_id);

  try {
    // Step 1: Is election ACTIVE? If not, return 400.
    const [electionRows] = await pool.query(
      'SELECT status FROM election WHERE id = 1'
    );

    if (electionRows.length === 0 || electionRows[0].status !== 'ACTIVE') {
      return res.status(400).json({
        message: 'Election is not currently active. Voting is closed.',
        data: null
      });
    }

    // Step 2: Does voter exist in voters table? If not, return 404.
    const [voterRows] = await pool.query(
      'SELECT id, voter_id, name, has_voted FROM voters WHERE voter_id = ?',
      [cleanVoterId]
    );

    if (voterRows.length === 0) {
      return res.status(404).json({
        message: 'Voter ID not found in voters registry.',
        data: null
      });
    }

    const voter = voterRows[0];

    // Step 3: Has voter already voted (has_voted = TRUE)? If so, return 400.
    if (Boolean(voter.has_voted)) {
      return res.status(400).json({
        message: 'You have already cast your vote.',
        data: null
      });
    }

    // Step 4: Does candidate exist? If not, return 404.
    const [candidateRows] = await pool.query(
      'SELECT id, name FROM candidates WHERE id = ?',
      [candidateIdNum]
    );

    if (candidateRows.length === 0) {
      return res.status(404).json({
        message: 'Candidate not found.',
        data: null
      });
    }

    // Steps 5 & 6 executed in a Transaction
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Step 5: INSERT INTO votes (voter_id, candidate_id, voted_at) VALUES (?, ?, NOW())
      const [voteResult] = await connection.query(
        'INSERT INTO votes (voter_id, candidate_id, voted_at) VALUES (?, ?, NOW())',
        [cleanVoterId, candidateIdNum]
      );

      // Step 6: UPDATE voters SET has_voted = TRUE WHERE voter_id = ?
      await connection.query(
        'UPDATE voters SET has_voted = TRUE WHERE voter_id = ?',
        [cleanVoterId]
      );

      await connection.commit();

      // Step 7: Return success.
      return res.status(200).json({
        message: 'Your vote has been cast successfully!',
        data: {
          vote_id: voteResult.insertId,
          voter_id: cleanVoterId,
          candidate_id: candidateIdNum
        }
      });
    } catch (txError) {
      await connection.rollback();
      throw txError;
    } finally {
      connection.release();
    }
  } catch (error) {
    next(error);
  }
});

module.exports = router;
