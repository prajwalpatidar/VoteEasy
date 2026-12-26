import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FaUserTie,
  FaUsers,
  FaVoteYea,
  FaPlay,
  FaStop,
  FaUndo,
  FaChartBar,
  FaHistory,
  FaExclamationTriangle,
  FaClock,
  FaArrowRight,
  FaSyncAlt
} from 'react-icons/fa';
import api from '../api/axios';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [electionStatus, setElectionStatus] = useState('NOT_STARTED');
  const [electionMeta, setElectionMeta] = useState({ started_at: null, ended_at: null });
  const [stats, setStats] = useState({
    candidatesCount: 0,
    votersCount: 0,
    votesCast: 0
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [electionTitle, setElectionTitle] = useState('');
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    action: null, // 'start' | 'end' | 'reset'
    title: '',
    message: '',
    confirmText: '',
    confirmVariant: 'primary'
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [statusRes, candidatesRes, votersRes, resultsRes] = await Promise.allSettled([
        api.get('/election/status'),
        api.get('/candidates'),
        api.get('/voters'),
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

      let candCount = 0;
      if (candidatesRes.status === 'fulfilled') {
        const cVal = candidatesRes.value.data;
        const cList = Array.isArray(cVal) ? cVal : (Array.isArray(cVal?.data) ? cVal.data : (cVal?.candidates || []));
        candCount = cList.length;
      }

      let votCount = 0;
      if (votersRes.status === 'fulfilled') {
        const vVal = votersRes.value.data;
        const vList = Array.isArray(vVal) ? vVal : (Array.isArray(vVal?.data) ? vVal.data : (vVal?.voters || []));
        votCount = vList.length;
      }

      let votesCount = 0;
      if (resultsRes.status === 'fulfilled') {
        const rVal = resultsRes.value.data;
        const rData = rVal?.data || rVal || {};
        votesCount = rData.total ?? rData.total_votes ?? rVal?.total ?? 0;
      }

      setStats({
        candidatesCount: candCount,
        votersCount: votCount,
        votesCast: votesCount
      });
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      toast.error('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openConfirmation = (actionType) => {
    switch (actionType) {
      case 'start':
        setConfirmModal({
          isOpen: true,
          action: 'start',
          title: 'Start Election',
          message: 'Are you sure you want to start the election? Registered voters will be allowed to cast their ballots immediately.',
          confirmText: 'Start Election Now',
          confirmVariant: 'success'
        });
        break;
      case 'end':
        setElectionTitle('');
        setConfirmModal({
          isOpen: true,
          action: 'end',
          title: 'End Election',
          message: 'Are you sure you want to end the election? No further votes will be accepted once closed, and the final results will be saved to election history.',
          confirmText: 'End Election Now',
          confirmVariant: 'danger'
        });
        break;
      case 'reset':
        setConfirmModal({
          isOpen: true,
          action: 'reset',
          title: 'Reset Election Data',
          message: 'WARNING: This will reset the election state and clear all cast ballots. This operation cannot be undone. Are you sure you wish to proceed?',
          confirmText: 'Yes, Reset Election',
          confirmVariant: 'danger'
        });
        break;
      default:
        break;
    }
  };

  const closeConfirmation = () => {
    if (!actionLoading) {
      setElectionTitle('');
      setConfirmModal({
        isOpen: false,
        action: null,
        title: '',
        message: '',
        confirmText: '',
        confirmVariant: 'primary'
      });
    }
  };

  const handleConfirmedAction = async () => {
    if (!confirmModal.action) return;

    try {
      setActionLoading(true);
      const action = confirmModal.action;
      const payload = action === 'end' && electionTitle.trim() ? { title: electionTitle.trim() } : undefined;
      const res = await api.post(`/election/${action}`, payload);
      toast.success(res.data?.message || `Election ${action}ed successfully!`);
      closeConfirmation();
      await fetchData();
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        `Failed to execute ${confirmModal.action} election action.`;
      toast.error(errorMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const renderStatusBadge = () => {
    switch (electionStatus) {
      case 'ACTIVE':
        return (
          <span className="badge badge-active">
            <span className="dot dot-active"></span>
            ACTIVE
          </span>
        );
      case 'ENDED':
        return (
          <span className="badge badge-ended">
            <span className="dot dot-ended"></span>
            ENDED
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

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        {/* Header Section */}
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Admin Dashboard</h1>
            <p className="dashboard-subtitle">
              Live system overview, ballot statistics, and control terminal.
            </p>
          </div>
          <button
            onClick={fetchData}
            className="btn btn-outline refresh-btn"
            disabled={loading}
            title="Refresh Data"
          >
            <FaSyncAlt className={loading ? 'spin-icon' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Election Status Banner */}
        <div className="status-banner">
          <div className="status-banner-left">
            <div className="status-label">Current Election State:</div>
            {renderStatusBadge()}
          </div>
          <div className="status-timestamps">
            {electionMeta.started_at && (
              <span className="time-entry">
                <FaClock className="time-icon" /> Started: {formatDate(electionMeta.started_at)}
              </span>
            )}
            {electionMeta.ended_at && (
              <span className="time-entry">
                <FaClock className="time-icon" /> Ended: {formatDate(electionMeta.ended_at)}
              </span>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon-wrapper stat-candidates">
              <FaUserTie />
            </div>
            <div className="stat-details">
              <span className="stat-label">Total Candidates</span>
              <h2 className="stat-value">{stats.candidatesCount}</h2>
              <Link to="/admin/candidates" className="stat-link">
                Manage Candidates <FaArrowRight />
              </Link>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper stat-voters">
              <FaUsers />
            </div>
            <div className="stat-details">
              <span className="stat-label">Registered Voters</span>
              <h2 className="stat-value">{stats.votersCount}</h2>
              <Link to="/admin/voters" className="stat-link">
                Manage Voters <FaArrowRight />
              </Link>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper stat-votes">
              <FaVoteYea />
            </div>
            <div className="stat-details">
              <span className="stat-label">Votes Cast</span>
              <h2 className="stat-value">{stats.votesCast}</h2>
              <Link to="/results" className="stat-link">
                Live Results <FaArrowRight />
              </Link>
            </div>
          </div>
        </div>

        {/* Action Controls Section */}
        <div className="controls-card">
          <h2 className="controls-title">Election Operations & Controls</h2>
          <p className="controls-desc">
            Safely initiate, conclude, or reset election states. Ensure candidate and voter registries are verified prior to starting.
          </p>

          <div className="controls-actions">
            {electionStatus === 'NOT_STARTED' && (
              <button
                className="btn btn-success action-button"
                onClick={() => openConfirmation('start')}
              >
                <FaPlay />
                <span>Start Election</span>
              </button>
            )}

            {electionStatus === 'ACTIVE' && (
              <button
                className="btn btn-danger action-button"
                onClick={() => openConfirmation('end')}
              >
                <FaStop />
                <span>End Election</span>
              </button>
            )}

            {electionStatus === 'ENDED' && (
              <button
                className="btn btn-danger action-button reset-btn"
                onClick={() => openConfirmation('reset')}
              >
                <FaUndo />
                <span>Reset Election</span>
              </button>
            )}

            <Link to="/admin/candidates" className="btn btn-outline-primary action-button">
              <FaUserTie />
              <span>Manage Candidates</span>
            </Link>

            <Link to="/admin/voters" className="btn btn-outline-primary action-button">
              <FaUsers />
              <span>Manage Voters</span>
            </Link>

            <Link to="/results" className="btn btn-outline action-button">
              <FaChartBar />
              <span>View Results</span>
            </Link>

            <Link to="/previous-results" className="btn btn-outline action-button">
              <FaHistory />
              <span>Previous Results</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="modal-overlay" onClick={closeConfirmation}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className={`modal-alert-icon alert-${confirmModal.confirmVariant}`}>
                <FaExclamationTriangle />
              </div>
              <h3 className="modal-title">{confirmModal.title}</h3>
            </div>
            <p className="modal-body">{confirmModal.message}</p>
            {confirmModal.action === 'end' && (
              <div className="modal-input-group">
                <label htmlFor="archive-election-title">Election Name / Archive Label (optional)</label>
                <input
                  id="archive-election-title"
                  type="text"
                  placeholder="e.g. 2026 Student Council Election"
                  value={electionTitle}
                  onChange={(e) => setElectionTitle(e.target.value)}
                  disabled={actionLoading}
                  maxLength={150}
                />
              </div>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={closeConfirmation}
                disabled={actionLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`btn btn-${confirmModal.confirmVariant}`}
                onClick={handleConfirmedAction}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <>
                    <div className="spinner spinner-sm"></div>
                    <span>Processing...</span>
                  </>
                ) : (
                  confirmModal.confirmText
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
