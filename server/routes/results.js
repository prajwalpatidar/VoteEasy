const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// GET /api/results - Public: get election results and vote counts
router.get('/', async (req, res, next) => {
  try {
    const candidateQuery = `
      SELECT c.id, c.name, c.party, COUNT(v.id) as vote_count
      FROM candidates c
      LEFT JOIN votes v ON c.id = v.candidate_id
      GROUP BY c.id, c.name, c.party
      ORDER BY vote_count DESC
    `;

    const totalVotesQuery = 'SELECT COUNT(*) as total FROM votes';

    const [candidateResults] = await pool.query(candidateQuery);
    const [totalRows] = await pool.query(totalVotesQuery);

    const totalVotes = totalRows.length > 0 ? Number(totalRows[0].total) : 0;

    const formattedCandidates = candidateResults.map((c) => ({
      id: c.id,
      name: c.name,
      party: c.party,
      vote_count: Number(c.vote_count)
    }));

    return res.status(200).json({
      message: 'Election results retrieved successfully',
      total_votes: totalVotes,
      total: totalVotes,
      candidates: formattedCandidates,
      results: formattedCandidates,
      data: {
        total_votes: totalVotes,
        total: totalVotes,
        candidates: formattedCandidates,
        results: formattedCandidates
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
