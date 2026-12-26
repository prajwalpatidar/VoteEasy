import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FaHistory,
  FaTrophy,
  FaVoteYea,
  FaUsers,
  FaCalendarAlt,
  FaChartBar,
  FaSyncAlt,
  FaFlag,
  FaArrowLeft,
  FaTrash,
  FaExclamationTriangle,
  FaSearch,
  FaCheckCircle,
  FaClock
} from 'react-icons/fa';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './PreviousResults.css';

const BAR_COLORS = [
  'linear-gradient(90deg, #2563eb, #3b82f6)',
  'linear-gradient(90deg, #10b981, #34d399)',
  'linear-gradient(90deg, #8b5cf6, #a78bfa)',
  'linear-gradient(90deg, #f59e0b, #fbbf24)',
  'linear-gradient(90deg, #ec4899, #f472b6)',
  'linear-gradient(90deg, #06b6d4, #22d3ee)'
];

const PreviousResults = () => {
  const { isAuthenticated } = useAuth();
  const [historyList, setHistoryList] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [voterSearchTerm, setVoterSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/results/history');
      const list = Array.isArray(res.data?.data)
        ? res.data.data
        : (res.data?.history || []);
      setHistoryList(list);
      setSelectedId((prev) => {
        if (prev && list.some((item) => item.id === prev)) {
          return prev;
        }
        return list.length > 0 ? list[0].id : null;
      });
    } catch (err) {
      console.error('Failed to fetch previous election results:', err);
      toast.error('Failed to load previous election results');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const executeDelete = async () => {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      await api.delete(`/results/history/${deleteTarget.id}`);
      toast.success(`Deleted archive "${deleteTarget.title}"`);
      setDeleteTarget(null);
      fetchHistory();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete archived election';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDateTime = (dateValue) => {
    if (!dateValue) return 'N/A';
    try {
      return new Date(dateValue).toLocaleString();
    } catch {
      return dateValue;
    }
  };

  const formatShortDate = (dateValue) => {
    if (!dateValue) return 'Date unavailable';
    try {
      return new Date(dateValue).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateValue;
    }
  };

  const filteredHistory = historyList.filter((item) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.title || '').toLowerCase().includes(q) ||
      (item.winner_name || '').toLowerCase().includes(q) ||
      (item.winner_party || '').toLowerCase().includes(q)
    );
  });

  const selectedElection =
    historyList.find((item) => item.id === selectedId) ||
    filteredHistory[0] ||
    null;

  const selectedResults = selectedElection?.results || [];
  const selectedVoters = selectedElection?.voters_who_voted || [];
  const filteredVoters = selectedVoters.filter((voter) => {
    const q = voterSearchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (voter.voter_id || '').toLowerCase().includes(q) ||
      (voter.name || '').toLowerCase().includes(q)
    );
  });
  const totalVotes = Number(selectedElection?.total_votes || 0);
  const totalRegistered = Number(selectedElection?.total_registered_voters || 0);
  const turnoutPercent =
    totalRegistered > 0 ? ((totalVotes / totalRegistered) * 100).toFixed(1) : null;

  const highestVote =
    selectedResults.length > 0 ? Number(selectedResults[0].vote_count || 0) : 0;

  return (
    <div className="previous-results-page">
      <div className="previous-results-container">
        <div className="history-header">
          <div>
            <Link to="/results" className="back-link history-back-link">
              <FaArrowLeft /> Back to Current Results
            </Link>
            <h1 className="history-title">Previous Election Results</h1>
            <p className="history-subtitle">
              Browse verified tallies, winners, and turnout statistics from completed elections.
            </p>
          </div>

          <div className="header-controls">
            <button
              type="button"
              onClick={fetchHistory}
              className="btn btn-outline refresh-btn"
              disabled={loading}
              title="Refresh archive"
            >
              <FaSyncAlt className={loading ? 'spin-icon' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-state-card">
            <div className="spinner"></div>
            <p>Loading archived election records...</p>
          </div>
        ) : historyList.length === 0 ? (
          <div className="empty-results-card">
            <FaHistory className="empty-icon" />
            <h3>No Previous Elections Archived</h3>
            <p>
              Completed elections are automatically saved here when an administrator ends an election.
            </p>
            <Link to="/results" className="btn btn-primary">
              View Current Election
            </Link>
          </div>
        ) : (
          <div className="history-layout">
            {/* Left Sidebar: Election Selector */}
            <aside className="history-sidebar">
              <div className="sidebar-card">
                <div className="sidebar-header">
                  <h2 className="sidebar-title">
                    <FaHistory className="sidebar-icon" />
                    <span>Past Elections ({historyList.length})</span>
                  </h2>
                  <div className="history-search-box">
                    <FaSearch className="history-search-icon" />
                    <input
                      type="text"
                      placeholder="Filter by title or winner..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>

                {filteredHistory.length === 0 ? (
                  <div className="sidebar-empty">
                    No archived elections match "{searchTerm}".
                  </div>
                ) : (
                  <div className="history-list">
                    {filteredHistory.map((item) => {
                      const isActive = selectedElection && selectedElection.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`history-item-btn ${isActive ? 'selected' : ''}`}
                          onClick={() => {
                            setSelectedId(item.id);
                            setVoterSearchTerm('');
                          }}
                        >
                          <div className="history-item-top">
                            <span className="history-item-title">{item.title}</span>
                            <span className="history-item-date">
                              {formatShortDate(item.ended_at || item.archived_at)}
                            </span>
                          </div>
                          <div className="history-item-meta">
                            <span className="history-meta-chip">
                              <FaVoteYea /> {Number(item.total_votes || 0).toLocaleString()} votes
                            </span>
                            {item.winner_name && (
                              <span className="history-meta-winner">
                                <FaTrophy /> {item.winner_name}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </aside>

            {/* Right Main Panel: Selected Election Details */}
            {selectedElection && (
              <section className="history-detail">
                <div className="history-detail-banner">
                  <div className="detail-banner-top">
                    <div>
                      <span className="archived-pill">ARCHIVED OFFICIAL RECORD</span>
                      <h2 className="detail-title">{selectedElection.title}</h2>
                    </div>

                    {isAuthenticated && (
                      <button
                        type="button"
                        className="btn btn-outline delete-archive-btn"
                        onClick={() => setDeleteTarget(selectedElection)}
                        title="Delete archived record"
                      >
                        <FaTrash />
                        <span>Delete Archive</span>
                      </button>
                    )}
                  </div>

                  <div className="detail-stats-row">
                    <div className="detail-stat-box">
                      <span className="detail-stat-label">Winner</span>
                      <div className="detail-stat-value winner-highlight">
                        <FaTrophy className="trophy-icon" />
                        <span>
                          {selectedElection.winner_name
                            ? `${selectedElection.winner_name}${
                                selectedElection.winner_party
                                  ? ` (${selectedElection.winner_party})`
                                  : ''
                              }`
                            : 'No votes cast'}
                        </span>
                      </div>
                    </div>

                    <div className="detail-stat-box">
                      <span className="detail-stat-label">Total Votes Cast</span>
                      <div className="detail-stat-value">
                        <FaVoteYea className="blue-icon" />
                        <span>{totalVotes.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="detail-stat-box">
                      <span className="detail-stat-label">Voter Turnout</span>
                      <div className="detail-stat-value">
                        <FaUsers className="green-icon" />
                        <span>
                          {turnoutPercent !== null
                            ? `${turnoutPercent}% (${totalVotes}/${totalRegistered})`
                            : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="detail-timestamps">
                    <span>
                      <FaCalendarAlt /> Started: {formatDateTime(selectedElection.started_at)}
                    </span>
                    <span>
                      <FaCalendarAlt /> Ended: {formatDateTime(selectedElection.ended_at || selectedElection.archived_at)}
                    </span>
                  </div>
                </div>

                {selectedResults.length === 0 ? (
                  <div className="empty-results-card">
                    <FaChartBar className="empty-icon" />
                    <h3>No Candidate Standings Recorded</h3>
                    <p>No candidates were recorded in this archived election.</p>
                  </div>
                ) : (
                  <>
                    {/* Bar Chart */}
                    <div className="chart-card">
                      <div className="chart-header">
                        <h3 className="card-section-title">Vote Distribution</h3>
                        <span className="chart-subtitle">Percentage of total ballots cast</span>
                      </div>

                      <div className="chart-bars-list">
                        {selectedResults.map((cand, index) => {
                          const votes = Number(cand.vote_count || 0);
                          const percentage =
                            totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(1) : '0.0';
                          const isWinner = highestVote > 0 && votes === highestVote;
                          const gradient = BAR_COLORS[index % BAR_COLORS.length];

                          return (
                            <div key={cand.id || index} className="chart-row">
                              <div className="chart-row-meta">
                                <div className="candidate-name-wrap">
                                  <span className="chart-candidate-name">{cand.name}</span>
                                  <span className="chart-party-tag">{cand.party}</span>
                                  {isWinner && (
                                    <span className="leader-badge">
                                      <FaTrophy /> Winner
                                    </span>
                                  )}
                                </div>
                                <div className="chart-numbers">
                                  <span className="chart-votes-count">
                                    {votes.toLocaleString()} votes
                                  </span>
                                  <span className="chart-percentage-text">{percentage}%</span>
                                </div>
                              </div>

                              <div className="progress-track">
                                <div
                                  className="progress-fill"
                                  style={{
                                    width: `${Math.max(Number(percentage), votes > 0 ? 3 : 0)}%`,
                                    background: gradient
                                  }}
                                ></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Standings Table */}
                    <div className="table-card results-table-card">
                      <div className="table-header-row">
                        <h3 className="table-card-title">Final Ballot Breakdown</h3>
                      </div>

                      <div className="table-responsive">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Rank</th>
                              <th>Candidate</th>
                              <th>Party Affiliation</th>
                              <th className="text-right">Votes</th>
                              <th className="text-right">Share (%)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedResults.map((cand, index) => {
                              const votes = Number(cand.vote_count || 0);
                              const percentage =
                                totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(1) : '0.0';
                              const isWinner = highestVote > 0 && votes === highestVote;

                              return (
                                <tr key={cand.id || index} className={isWinner ? 'winner-row' : ''}>
                                  <td className="rank-cell">
                                    {isWinner ? (
                                      <span className="rank-medal rank-1">
                                        <FaTrophy /> {index + 1}
                                      </span>
                                    ) : (
                                      <span className="rank-num">#{index + 1}</span>
                                    )}
                                  </td>
                                  <td className="cand-cell">
                                    <strong>{cand.name}</strong>
                                  </td>
                                  <td>
                                    <span className="party-badge">
                                      <FaFlag className="party-icon" /> {cand.party}
                                    </span>
                                  </td>
                                  <td className="text-right votes-cell">
                                    <strong>{votes.toLocaleString()}</strong>
                                  </td>
                                  <td className="text-right percent-cell">
                                    <span className="percent-badge">{percentage}%</span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot>
                            <tr className="table-total-row">
                              <td colSpan="3">
                                <strong>Total Ballots Cast</strong>
                              </td>
                              <td className="text-right">
                                <strong>{totalVotes.toLocaleString()}</strong>
                              </td>
                              <td className="text-right">
                                <strong>{totalVotes > 0 ? '100.0%' : '0.0%'}</strong>
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  </>
                )}

                {/* Voters Who Cast Votes Section */}
                <div className="table-card voters-history-card">
                  <div className="table-header-row voters-history-header">
                    <div className="voters-history-title-wrap">
                      <h3 className="table-card-title">
                        <FaUsers className="voters-title-icon" />
                        <span>Voters Who Cast Votes</span>
                      </h3>
                      <span className="voters-count-pill">
                        <FaCheckCircle /> {selectedVoters.length} Voted
                      </span>
                    </div>

                    {selectedVoters.length > 0 && (
                      <div className="history-voter-search">
                        <FaSearch className="history-search-icon" />
                        <input
                          type="text"
                          placeholder="Search voter ID or name..."
                          value={voterSearchTerm}
                          onChange={(e) => setVoterSearchTerm(e.target.value)}
                        />
                      </div>
                    )}
                  </div>

                  {selectedVoters.length === 0 ? (
                    <div className="voters-history-empty">
                      <FaUsers className="empty-icon" />
                      <p>No voter participation records were recorded for this election.</p>
                    </div>
                  ) : filteredVoters.length === 0 ? (
                    <div className="voters-history-empty">
                      <p>No voters match "{voterSearchTerm}".</p>
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Voter ID</th>
                            <th>Full Name</th>
                            <th>Voted At</th>
                            <th className="text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredVoters.map((voter, index) => (
                            <tr key={voter.id || `${voter.voter_id}-${index}`}>
                              <td className="row-number">{index + 1}</td>
                              <td className="voter-id-cell">
                                <code>{voter.voter_id}</code>
                              </td>
                              <td className="voter-name-cell">{voter.name}</td>
                              <td className="voted-at-cell">
                                <span className="voted-time-wrap">
                                  <FaClock className="voted-clock-icon" />
                                  {formatDateTime(voter.voted_at)}
                                </span>
                              </td>
                              <td className="text-right">
                                <span className="voter-status-badge status-voted">
                                  <FaCheckCircle className="status-badge-icon" /> Voted
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Delete Archive Confirmation Modal */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => !isDeleting && setDeleteTarget(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-alert-icon alert-danger">
                <FaExclamationTriangle />
              </div>
              <h3 className="modal-title">Delete Archived Election</h3>
            </div>
            <p className="modal-body">
              Are you sure you want to permanently remove <strong>{deleteTarget.title}</strong> from
              election history? This cannot be undone.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={executeDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <>
                    <div className="spinner spinner-sm"></div>
                    <span>Deleting...</span>
                  </>
                ) : (
                  'Confirm Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PreviousResults;
