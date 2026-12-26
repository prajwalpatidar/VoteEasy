const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { ensureHistoryTables } = require('../utils/electionArchive');

// GET /api/results - Public: get current election results and vote counts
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

// GET /api/results/history - Public: list all archived previous elections and their results
router.get('/history', async (req, res, next) => {
  try {
    await ensureHistoryTables();

    const [elections] = await pool.query(`
      SELECT id, title, total_votes, total_registered_voters, winner_name, winner_party,
             started_at, ended_at, archived_at
      FROM past_elections
      ORDER BY COALESCE(ended_at, archived_at) DESC, id DESC
    `);

    if (elections.length === 0) {
      return res.status(200).json({
        message: 'No previous election results found',
        history: [],
        data: []
      });
    }

    const electionIds = elections.map((e) => e.id);
    const [resultRows] = await pool.query(
      `SELECT id, election_history_id, candidate_name, candidate_party, vote_count
       FROM past_election_results
       WHERE election_history_id IN (?)
       ORDER BY vote_count DESC, id ASC`,
      [electionIds]
    );

    const [voterRows] = await pool.query(
      `SELECT id, election_history_id, voter_id, voter_name, voted_at
       FROM past_election_voters
       WHERE election_history_id IN (?)
       ORDER BY voted_at ASC, id ASC`,
      [electionIds]
    );

    const resultsByElection = resultRows.reduce((acc, row) => {
      const key = row.election_history_id;
      if (!acc[key]) acc[key] = [];
      acc[key].push({
        id: row.id,
        name: row.candidate_name,
        party: row.candidate_party,
        vote_count: Number(row.vote_count)
      });
      return acc;
    }, {});

    const votersByElection = voterRows.reduce((acc, row) => {
      const key = row.election_history_id;
      if (!acc[key]) acc[key] = [];
      acc[key].push({
        id: row.id,
        voter_id: row.voter_id,
        name: row.voter_name,
        voted_at: row.voted_at
      });
      return acc;
    }, {});

    const formattedHistory = elections.map((item) => ({
      id: item.id,
      title: item.title,
      total_votes: Number(item.total_votes),
      total_registered_voters: Number(item.total_registered_voters),
      winner_name: item.winner_name,
      winner_party: item.winner_party,
      started_at: item.started_at,
      ended_at: item.ended_at,
      archived_at: item.archived_at,
      results: resultsByElection[item.id] || [],
      voters_who_voted: votersByElection[item.id] || []
    }));

    return res.status(200).json({
      message: 'Previous election results retrieved successfully',
      history: formattedHistory,
      data: formattedHistory
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/results/history/:id - Public: get single archived election details
router.get('/history/:id', async (req, res, next) => {
  try {
    await ensureHistoryTables();
    const { id } = req.params;

    const [elections] = await pool.query(
      `SELECT id, title, total_votes, total_registered_voters, winner_name, winner_party,
              started_at, ended_at, archived_at
       FROM past_elections
       WHERE id = ?`,
      [id]
    );

    if (elections.length === 0) {
      return res.status(404).json({
        message: 'Archived election not found',
        data: null
      });
    }

    const [resultRows] = await pool.query(
      `SELECT id, candidate_name, candidate_party, vote_count
       FROM past_election_results
       WHERE election_history_id = ?
       ORDER BY vote_count DESC, id ASC`,
      [id]
    );

    const [voterRows] = await pool.query(
      `SELECT id, voter_id, voter_name, voted_at
       FROM past_election_voters
       WHERE election_history_id = ?
       ORDER BY voted_at ASC, id ASC`,
      [id]
    );

    const item = elections[0];
    const formatted = {
      id: item.id,
      title: item.title,
      total_votes: Number(item.total_votes),
      total_registered_voters: Number(item.total_registered_voters),
      winner_name: item.winner_name,
      winner_party: item.winner_party,
      started_at: item.started_at,
      ended_at: item.ended_at,
      archived_at: item.archived_at,
      results: resultRows.map((row) => ({
        id: row.id,
        name: row.candidate_name,
        party: row.candidate_party,
        vote_count: Number(row.vote_count)
      })),
      voters_who_voted: voterRows.map((row) => ({
        id: row.id,
        voter_id: row.voter_id,
        name: row.voter_name,
        voted_at: row.voted_at
      }))
    };

    return res.status(200).json({
      message: 'Archived election results retrieved successfully',
      data: formatted
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/results/history/:id - Admin only: delete an archived election record
router.delete('/history/:id', authenticateToken, async (req, res, next) => {
  try {
    await ensureHistoryTables();
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM past_elections WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: 'Archived election not found',
        data: null
      });
    }

    return res.status(200).json({
      message: 'Archived election deleted successfully',
      data: { id: Number(id) }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
