import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FaUsers,
  FaUserPlus,
  FaEdit,
  FaTrash,
  FaSave,
  FaTimes,
  FaArrowLeft,
  FaIdCard,
  FaUser,
  FaCheckCircle,
  FaTimesCircle,
  FaExclamationTriangle,
  FaSearch
} from 'react-icons/fa';
import api from '../api/axios';
import './VoterManagement.css';

const VoterManagement = () => {
  const [voters, setVoters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Add voter form state
  const [newVoter, setNewVoter] = useState({
    voter_id: '',
    name: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit state (row ID being edited + edit form data)
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    voter_id: '',
    name: ''
  });
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchVoters = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/voters');
      const list = Array.isArray(res.data)
        ? res.data
        : (Array.isArray(res.data?.data) ? res.data.data : (res.data?.voters || []));
      setVoters(list);
    } catch (err) {
      console.error('Error fetching voters:', err);
      toast.error('Failed to load voter registry');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVoters();
  }, [fetchVoters]);

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!newVoter.voter_id.trim() || !newVoter.name.trim()) {
      toast.error('Both Voter ID and Full Name are required');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post('/voters', {
        voter_id: newVoter.voter_id.trim(),
        name: newVoter.name.trim()
      });
      toast.success(`Voter ${newVoter.name} registered successfully!`);
      setNewVoter({ voter_id: '', name: '' });
      fetchVoters();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to add voter';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Start inline editing
  const startEdit = (voter) => {
    setEditingId(voter.id);
    setEditForm({
      voter_id: voter.voter_id || '',
      name: voter.name || ''
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({ voter_id: '', name: '' });
  };

  // Save inline edit
  const saveEdit = async (id) => {
    if (!editForm.voter_id.trim() || !editForm.name.trim()) {
      toast.error('Both Voter ID and Full Name are required');
      return;
    }

    try {
      setIsUpdating(true);
      await api.put(`/voters/${id}`, {
        voter_id: editForm.voter_id.trim(),
        name: editForm.name.trim()
      });
      toast.success('Voter details updated successfully!');
      setEditingId(null);
      setEditForm({ voter_id: '', name: '' });
      fetchVoters();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to update voter';
      toast.error(msg);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEditKeyDown = (e, id) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveEdit(id);
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  };

  const confirmDelete = (voter) => {
    setDeleteTarget(voter);
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      // Use voter.id if present, otherwise voter_id
      const idToDelete = deleteTarget.id || deleteTarget.voter_id;
      await api.delete(`/voters/${idToDelete}`);
      toast.success(`Removed voter ${deleteTarget.name} (${deleteTarget.voter_id})`);
      setDeleteTarget(null);
      fetchVoters();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to remove voter';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredVoters = voters.filter((voter) => {
    const search = searchTerm.toLowerCase();
    const id = (voter.voter_id || '').toLowerCase();
    const name = (voter.name || '').toLowerCase();
    return id.includes(search) || name.includes(search);
  });

  const votedCount = voters.filter((v) => v.has_voted || v.voted || v.status === 'VOTED').length;

  return (
    <div className="management-page">
      <div className="management-container">
        {/* Navigation Breadcrumb */}
        <div className="page-nav">
          <Link to="/admin/dashboard" className="back-link">
            <FaArrowLeft /> Back to Dashboard
          </Link>
        </div>

        <div className="page-header">
          <div>
            <h1 className="page-title">Voter Registry Management</h1>
            <p className="page-subtitle">
              Register verified citizens and monitor individual ballot participation.
            </p>
          </div>
          <div className="voter-summary-badges">
            <span className="summary-badge total-badge">
              <FaUsers /> Total: {voters.length}
            </span>
            <span className="summary-badge voted-badge">
              <FaCheckCircle /> Voted: {votedCount}
            </span>
          </div>
        </div>

        {/* Add Voter Form Card */}
        <div className="form-card">
          <h2 className="form-card-title">
            <FaUserPlus className="icon-mr" /> Register New Voter
          </h2>
          <form onSubmit={handleAddSubmit} className="add-voter-form">
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="voter-id-input">Voter ID / Document Number *</label>
                <div className="input-group">
                  <FaIdCard className="field-icon" />
                  <input
                    id="voter-id-input"
                    type="text"
                    placeholder="e.g. VOTE-10024"
                    value={newVoter.voter_id}
                    onChange={(e) => setNewVoter({ ...newVoter, voter_id: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="voter-name-input">Full Citizen Name *</label>
                <div className="input-group">
                  <FaUser className="field-icon" />
                  <input
                    id="voter-name-input"
                    type="text"
                    placeholder="e.g. Jane Smith"
                    value={newVoter.name}
                    onChange={(e) => setNewVoter({ ...newVoter, name: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="form-actions-bar">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <div className="spinner spinner-sm"></div>
                    <span>Registering...</span>
                  </>
                ) : (
                  <>
                    <FaUserPlus />
                    <span>Register Voter</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Voter Table Card */}
        <div className="table-card">
          <div className="table-header-row search-header-row">
            <h2 className="table-card-title">Registered Voters ({filteredVoters.length})</h2>
            <div className="table-search-box">
              <FaSearch className="search-icon" />
              <input
                type="text"
                placeholder="Search by ID or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading voter registry...</p>
            </div>
          ) : filteredVoters.length === 0 ? (
            <div className="empty-state">
              <FaUsers className="empty-icon" />
              <h3>{searchTerm ? 'No matching voters found' : 'No Voters Registered Yet'}</h3>
              <p>
                {searchTerm
                  ? 'Try clearing your search query'
                  : 'Add authorized voters using the registration form above.'}
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Voter ID</th>
                    <th>Full Name</th>
                    <th>Voting Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVoters.map((voter, index) => {
                    const hasVoted = Boolean(voter.has_voted || voter.voted || voter.status === 'VOTED');
                    const isEditing = editingId === voter.id;

                    return (
                      <tr key={voter.id || voter.voter_id || index} className={isEditing ? 'editing-row' : ''}>
                        <td className="row-number">{index + 1}</td>
                        <td className="voter-id-cell">
                          {isEditing ? (
                            <input
                              type="text"
                              className="inline-input"
                              value={editForm.voter_id}
                              onChange={(e) => setEditForm({ ...editForm, voter_id: e.target.value })}
                              onKeyDown={(e) => handleEditKeyDown(e, voter.id)}
                              placeholder="Voter ID"
                              aria-label="Edit Voter ID"
                              disabled={isUpdating}
                              required
                            />
                          ) : (
                            <code>{voter.voter_id}</code>
                          )}
                        </td>
                        <td className="voter-name-cell">
                          {isEditing ? (
                            <input
                              type="text"
                              className="inline-input"
                              value={editForm.name}
                              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                              onKeyDown={(e) => handleEditKeyDown(e, voter.id)}
                              placeholder="Full Name"
                              aria-label="Edit Full Name"
                              disabled={isUpdating}
                              required
                            />
                          ) : (
                            voter.name
                          )}
                        </td>
                        <td>
                          {hasVoted ? (
                            <span className="voter-status-badge status-voted">
                              <FaCheckCircle className="status-badge-icon" /> Voted
                            </span>
                          ) : (
                            <span className="voter-status-badge status-not-voted">
                              <FaTimesCircle className="status-badge-icon" /> Not Voted
                            </span>
                          )}
                        </td>
                        <td className="actions-cell text-right">
                          {isEditing ? (
                            <div className="inline-action-btns">
                              <button
                                type="button"
                                className="btn-icon-action btn-save"
                                onClick={() => saveEdit(voter.id)}
                                disabled={isUpdating}
                                title="Save changes"
                              >
                                <FaSave />
                              </button>
                              <button
                                type="button"
                                className="btn-icon-action btn-cancel"
                                onClick={cancelEdit}
                                disabled={isUpdating}
                                title="Cancel editing"
                              >
                                <FaTimes />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-action-btns">
                              <button
                                type="button"
                                className="btn-icon-action btn-edit"
                                onClick={() => startEdit(voter)}
                                title="Edit voter"
                              >
                                <FaEdit />
                              </button>
                              <button
                                type="button"
                                className="btn-icon-action btn-delete"
                                onClick={() => confirmDelete(voter)}
                                title="Delete voter"
                              >
                                <FaTrash />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => !isDeleting && setDeleteTarget(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-alert-icon alert-danger">
                <FaExclamationTriangle />
              </div>
              <h3 className="modal-title">Delete Voter</h3>
            </div>
            <p className="modal-body">
              Are you sure you want to remove voter <strong>{deleteTarget.name}</strong> (ID: <code>{deleteTarget.voter_id}</code>)?
              Their voting eligibility record will be removed.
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

export default VoterManagement;
