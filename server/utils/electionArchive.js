const pool = require('../config/db');

let tablesEnsured = false;

/**
 * Ensures the archive tables exist for existing MySQL databases
 * created before previous-election history support was added.
 */
async function ensureHistoryTables(executor = pool) {
  if (tablesEnsured && executor === pool) {
    return;
  }

  await executor.query(`
    CREATE TABLE IF NOT EXISTS past_elections (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(150) NOT NULL,
      total_votes INT NOT NULL DEFAULT 0,
      total_registered_voters INT NOT NULL DEFAULT 0,
      winner_name VARCHAR(100) NULL,
      winner_party VARCHAR(100) NULL,
      started_at TIMESTAMP NULL,
      ended_at TIMESTAMP NULL,
      archived_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await executor.query(`
    CREATE TABLE IF NOT EXISTS past_election_results (
      id INT AUTO_INCREMENT PRIMARY KEY,
      election_history_id INT NOT NULL,
      candidate_name VARCHAR(100) NOT NULL,
      candidate_party VARCHAR(100) NOT NULL,
      vote_count INT NOT NULL DEFAULT 0,
      FOREIGN KEY (election_history_id) REFERENCES past_elections(id) ON DELETE CASCADE
    )
  `);

  await executor.query(`
    CREATE TABLE IF NOT EXISTS past_election_voters (
      id INT AUTO_INCREMENT PRIMARY KEY,
      election_history_id INT NOT NULL,
      voter_id VARCHAR(50) NOT NULL,
      voter_name VARCHAR(100) NOT NULL,
      voted_at TIMESTAMP NULL,
      FOREIGN KEY (election_history_id) REFERENCES past_elections(id) ON DELETE CASCADE
    )
  `);

  if (executor === pool) {
    tablesEnsured = true;
  }
}

/**
 * Archives the current election snapshot (candidates, vote counts, totals, timestamps)
 * into past_elections and past_election_results within the given DB connection/transaction.
 */
async function archiveCurrentElection(connection, { title, startedAt, endedAt } = {}) {
  // Prevent duplicate archive if this ended election window was already archived
  if (startedAt && endedAt) {
    const [existing] = await connection.query(
      'SELECT id FROM past_elections WHERE started_at = ? AND ended_at = ? LIMIT 1',
      [startedAt, endedAt]
    );
    if (existing.length > 0) {
      return existing[0].id;
    }
  }

  const [candidateRows] = await connection.query(`
    SELECT c.id, c.name, c.party, COUNT(v.id) AS vote_count
    FROM candidates c
    LEFT JOIN votes v ON c.id = v.candidate_id
    GROUP BY c.id, c.name, c.party
    ORDER BY vote_count DESC, c.id ASC
  `);

  const [voteCountRows] = await connection.query('SELECT COUNT(*) AS total FROM votes');
  const [voterCountRows] = await connection.query('SELECT COUNT(*) AS total FROM voters');
  const [archiveCountRows] = await connection.query('SELECT COUNT(*) AS total FROM past_elections');

  const totalVotes = Number(voteCountRows[0]?.total || 0);
  const totalRegisteredVoters = Number(voterCountRows[0]?.total || 0);
  const archiveNumber = Number(archiveCountRows[0]?.total || 0) + 1;

  const formattedTitle = title && title.trim()
    ? title.trim().slice(0, 150)
    : `Election #${archiveNumber} (${new Date(endedAt || Date.now()).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })})`;

  let winnerName = null;
  let winnerParty = null;
  if (totalVotes > 0 && candidateRows.length > 0) {
    const topVotes = Number(candidateRows[0].vote_count);
    if (topVotes > 0) {
      const leaders = candidateRows.filter((c) => Number(c.vote_count) === topVotes);
      if (leaders.length === 1) {
        winnerName = leaders[0].name;
        winnerParty = leaders[0].party;
      } else {
        winnerName = `Tie (${leaders.map((l) => l.name).join(' & ')})`.slice(0, 100);
        winnerParty = 'Tied';
      }
    }
  }

  const [insertElection] = await connection.query(
    `INSERT INTO past_elections
      (title, total_votes, total_registered_voters, winner_name, winner_party, started_at, ended_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      formattedTitle,
      totalVotes,
      totalRegisteredVoters,
      winnerName,
      winnerParty,
      startedAt || null,
      endedAt || null
    ]
  );

  const historyId = insertElection.insertId;

  if (candidateRows.length > 0) {
    const values = candidateRows.map((c) => [
      historyId,
      c.name,
      c.party,
      Number(c.vote_count)
    ]);
    await connection.query(
      'INSERT INTO past_election_results (election_history_id, candidate_name, candidate_party, vote_count) VALUES ?',
      [values]
    );
  }

  // Snapshot all voters who cast a ballot in this election
  const [voterRows] = await connection.query(`
    SELECT v.voter_id, COALESCE(vr.name, 'Unknown Voter') AS voter_name, v.voted_at
    FROM votes v
    LEFT JOIN voters vr ON v.voter_id = vr.voter_id
    ORDER BY v.voted_at ASC, v.id ASC
  `);

  if (voterRows.length > 0) {
    const voterValues = voterRows.map((row) => [
      historyId,
      row.voter_id,
      row.voter_name,
      row.voted_at || null
    ]);
    await connection.query(
      'INSERT INTO past_election_voters (election_history_id, voter_id, voter_name, voted_at) VALUES ?',
      [voterValues]
    );
  }

  return historyId;
}

module.exports = {
  ensureHistoryTables,
  archiveCurrentElection
};
