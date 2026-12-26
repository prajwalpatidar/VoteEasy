import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FaChartBar,
  FaVoteYea,
  FaSyncAlt,
  FaTrophy,
  FaHistory,
  FaFlag
} from 'react-icons/fa';
import api from '../api/axios';
import './Results.css';

const Results = () => {
  const [resultsData, setResultsData] = useState([]);
  const [totalVotes, setTotalVotes] = useState(0);
  const [electionStatus, setElectionStatus] = useState('NOT_STARTED');
  const [electionMeta, setElectionMeta] = useState({ started_at: null, ended_at: null });
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [countdown, setCountdown] = useState(30);

  const countdownIntervalRef = useRef(null);

  const fetchResults = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);

      const [statusRes, resultsRes] = await Promise.allSettled([
        api.get('/election/status'),
        api.get('/results')
      ]);

      if (statusRes.status === 'fulfilled') {
        const sData = statusRes.value.data?.data || statusRes.value.data || {};
        setElectionStatus(sData.status || statusRes.value.data?.status || 'NOT_STARTED');
        setElectionMeta({
          started_at: sData.started_at ?? statusRes.value.data?.started_at,
          ended_at: sData.ended_at ?? statusRes.value.data?.ended_at
        });
      }

      if (resultsRes.status === 'fulfilled') {
        const rVal = resultsRes.value.data;
        const rData = rVal?.data || rVal || {};
        const rawResults = rData.results || rData.candidates || rVal.results || [];
        const total = rData.total ?? rData.total_votes ?? rVal.total ?? 0;

        // Sort candidates by vote_count descending
        const sorted = [...rawResults].sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0));

        setResultsData(sorted);
        setTotalVotes(total);
      }

      setLastUpdated(new Date().toLocaleTimeString());
      setCountdown(30);
    } catch (err) {
      console.error('Failed to fetch election results:', err);
      if (!isSilent) {
        toast.error('Failed to fetch live election results');
      }
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Auto-refresh interval if election is ACTIVE
  useEffect(() => {
    if (electionStatus === 'ACTIVE') {
      const interval = setInterval(() => {
        fetchResults(true);
      }, 30000);

      countdownIntervalRef.current = setInterval(() => {
        setCountdown((prev) => (prev > 1 ? prev - 1 : 30));
      }, 1000);

      return () => {
        clearInterval(interval);
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      };
    } else {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    }
  }, [electionStatus, fetchResults]);

  const getStatusBadge = () => {
    switch (electionStatus) {
      case 'ACTIVE':
        return (
          <span className="badge badge-active">
            <span className="dot dot-active"></span>
            ACTIVE (LIVE TALLY)
          </span>
        );
      case 'ENDED':
        return (
          <span className="badge badge-ended">
            <span className="dot dot-ended"></span>
            OFFICIAL FINAL RESULTS
          </span>
        );
      case 'NOT_STARTED':
      default:
        return (
          <span className="badge badge-not-started">
            <span className="dot dot-not-started"></span>
            NOT STARTED
          </span>
        );
    }
  };

  // Color generator for candidate bars
  const barColors = [
    'linear-gradient(90deg, #2563eb, #3b82f6)',
    'linear-gradient(90deg, #10b981, #34d399)',
    'linear-gradient(90deg, #8b5cf6, #a78bfa)',
    'linear-gradient(90deg, #f59e0b, #fbbf24)',
    'linear-gradient(90deg, #ec4899, #f472b6)',
    'linear-gradient(90deg, #06b6d4, #22d3ee)'
  ];

  const highestVote = resultsData.length > 0 ? (resultsData[0].vote_count || 0) : 0;
  const isLeader = (candidate) => {
    return highestVote > 0 && candidate.vote_count === highestVote;
  };

  return (
    <div className="results-page">
      <div className="results-container">
        {/* Results Header */}
        <div className="results-header">
          <div>
            <h1 className="results-title">Election Results & Standings</h1>
            <p className="results-subtitle">
              Live automated ballot count and vote distribution analytics.
            </p>
          </div>

          <div className="header-controls">
            <Link
              to="/previous-results"
              className="btn btn-outline-primary history-nav-btn"
              title="View past election results"
            >
              <FaHistory />
              <span>Previous Elections</span>
            </Link>
            <button
              onClick={() => fetchResults(false)}
              className="btn btn-outline refresh-btn"
              disabled={loading}
              title="Refresh results now"
            >
              <FaSyncAlt className={loading ? 'spin-icon' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Status & Total Banner */}
        <div className="results-banner">
          <div className="banner-item">
            <span className="banner-label">Election Status</span>
            <div className="banner-badge-wrapper">{getStatusBadge()}</div>
          </div>

          <div className="banner-item">
            <span className="banner-label">Total Valid Ballots</span>
            <div className="banner-value">
              <FaVoteYea className="vote-icon-banner" />
              <span>{totalVotes.toLocaleString()}</span>
            </div>
          </div>

          <div className="banner-item meta-item">
            <span className="banner-label">Last Updated</span>
            <span className="banner-meta-text">
              {lastUpdated || 'Connecting...'}
              {electionStatus === 'ACTIVE' && (
                <span className="auto-refresh-pill">
                  Auto-refresh: {countdown}s
                </span>
              )}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="loading-state-card">
            <div className="spinner"></div>
            <p>Aggregating verified ballot tallies...</p>
          </div>
        ) : resultsData.length === 0 ? (
          <div className="empty-results-card">
            <FaChartBar className="empty-icon" />
            <h3>No Results Recorded</h3>
            <p>
              No candidate votes have been recorded for this election yet.
            </p>
          </div>
        ) : (
          <>
            {/* Visual Bar Chart Section */}
            <div className="chart-card">
              <div className="chart-header">
                <h2 className="card-section-title">Vote Distribution Bar Chart</h2>
                <span className="chart-subtitle">Percentages of total votes cast</span>
              </div>

              <div className="chart-bars-list">
                {resultsData.map((cand, index) => {
                  const votes = cand.vote_count || 0;
                  const percentage = totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(1) : 0;
                  const hasWon = isLeader(cand);
                  const gradient = barColors[index % barColors.length];

                  return (
                    <div key={cand.id || index} className="chart-row">
                      <div className="chart-row-meta">
                        <div className="candidate-name-wrap">
                          <span className="chart-candidate-name">{cand.name}</span>
                          <span className="chart-party-tag">{cand.party}</span>
                          {hasWon && (
                            <span className="leader-badge">
                              <FaTrophy /> {electionStatus === 'ENDED' ? 'Winner' : 'Leader'}
                            </span>
                          )}
                        </div>
                        <div className="chart-numbers">
                          <span className="chart-votes-count">{votes.toLocaleString()} votes</span>
                          <span className="chart-percentage-text">{percentage}%</span>
                        </div>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${Math.max(percentage, votes > 0 ? 3 : 0)}%`,
                            background: gradient
                          }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detailed Table Section */}
            <div className="table-card results-table-card">
              <div className="table-header-row">
                <h2 className="table-card-title">Ballot Summary Table</h2>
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
                    {resultsData.map((cand, index) => {
                      const votes = cand.vote_count || 0;
                      const percentage = totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(1) : '0.0';
                      const hasWon = isLeader(cand);

                      return (
                        <tr key={cand.id || index} className={hasWon ? 'winner-row' : ''}>
                          <td className="rank-cell">
                            {index === 0 && votes > 0 ? (
                              <span className="rank-medal rank-1">
                                <FaTrophy /> 1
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
                        <strong>100.0%</strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Results;
