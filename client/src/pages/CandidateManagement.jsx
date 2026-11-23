import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FaUserTie,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSave,
  FaTimes,
  FaArrowLeft,
  FaExclamationTriangle,
  FaFlag,
  FaFileAlt,
  FaUser
} from 'react-icons/fa';
import api from '../api/axios';
import './CandidateManagement.css';

const CandidateManagement = () => {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);

  // New candidate form state
  const [newCandidate, setNewCandidate] = useState({
    name: '',
    party: '',
    description: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit state (row ID being edited + edit form data)
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    party: '',
    description: ''
  });

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCandidates = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/candidates');
      const list = Array.isArray(res.data)
        ? res.data
        : (Array.isArray(res.data?.data) ? res.data.data : (res.data?.candidates || []));
      setCandidates(list);
    } catch (err) {
      console.error('Error fetching candidates:', err);
      toast.error('Failed to load candidate list');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  // Handle Add Candidate
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!newCandidate.name.trim() || !newCandidate.party.trim()) {
      toast.error('Candidate name and party affiliation are required');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post('/candidates', {
        name: newCandidate.name.trim(),
        party: newCandidate.party.trim(),
        description: newCandidate.description.trim()
      });
      toast.success('Candidate registered successfully!');
      setNewCandidate({ name: '', party: '', description: '' });
      fetchCandidates();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to add candidate';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Start inline editing
  const startEdit = (candidate) => {
    setEditingId(candidate.id);
    setEditForm({
      name: candidate.name || '',
      party: candidate.party || '',
      description: candidate.description || ''
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({ name: '', party: '', description: '' });
  };

  // Save inline edit
  const saveEdit = async (id) => {
    if (!editForm.name.trim() || !editForm.party.trim()) {
      toast.error('Candidate name and party affiliation are required');
      return;
    }

    try {
      await api.put(`/candidates/${id}`, {
        name: editForm.name.trim(),
        party: editForm.party.trim(),
        description: editForm.description.trim()
      });
      toast.success('Candidate details updated!');
      setEditingId(null);
      fetchCandidates();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to update candidate';
      toast.error(msg);
    }
  };

  // Delete flow
  const confirmDelete = (candidate) => {
    setDeleteTarget(candidate);
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      await api.delete(`/candidates/${deleteTarget.id}`);
      toast.success(`Removed "${deleteTarget.name}" from ballot`);
      setDeleteTarget(null);
      fetchCandidates();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to delete candidate';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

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
            <h1 className="page-title">Candidate Management</h1>
            <p className="page-subtitle">
              Register, update, or remove candidates participating in this election.
            </p>
          </div>
          <div className="header-badge">
            <FaUserTie /> {candidates.length} Registered
          </div>
        </div>

        {/* Add Candidate Form Card */}
        <div className="form-card">
          <h2 className="form-card-title">
            <FaPlus className="icon-mr" /> Add New Candidate
          </h2>
          <form onSubmit={handleAddSubmit} className="add-candidate-form">
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="cand-name">Candidate Name *</label>
                <div className="input-group">
                  <FaUser className="field-icon" />
                  <input
                    id="cand-name"
                    type="text"
                    placeholder="e.g. John Doe"
                    value={newCandidate.name}
                    onChange={(e) => setNewCandidate({ ...newCandidate, name: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="cand-party">Party / Affiliation *</label>
                <div className="input-group">
                  <FaFlag className="field-icon" />
                  <input
                    id="cand-party"
                    type="text"
                    placeholder="e.g. Progressive Coalition / Independent"
                    value={newCandidate.party}
                    onChange={(e) => setNewCandidate({ ...newCandidate, party: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-field full-width">
                <label htmlFor="cand-desc">Manifesto / Description</label>
                <div className="input-group">
                  <FaFileAlt className="field-icon textarea-icon" />
                  <textarea
                    id="cand-desc"
                    rows="2"
                    placeholder="Brief description or platform manifesto"
                    value={newCandidate.description}
                    onChange={(e) => setNewCandidate({ ...newCandidate, description: e.target.value })}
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
                    <span>Adding...</span>
                  </>
                ) : (
                  <>
                    <FaPlus />
                    <span>Add Candidate</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Candidates Table List */}
        <div className="table-card">
          <div className="table-header-row">
            <h2 className="table-card-title">Ballot Candidates List</h2>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading candidate registry...</p>
            </div>
          ) : candidates.length === 0 ? (
            <div className="empty-state">
              <FaUserTie className="empty-icon" />
              <h3>No Candidates Registered</h3>
              <p>Use the form above to register candidates for this election.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Candidate</th>
                    <th>Party</th>
                    <th>Description</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((candidate, index) => {
                    const isEditing = editingId === candidate.id;

                    return (
                      <tr key={candidate.id || index} className={isEditing ? 'editing-row' : ''}>
                        <td className="row-number">{index + 1}</td>

                        <td>
                          {isEditing ? (
                            <input
                              type="text"
                              className="inline-input"
                              value={editForm.name}
                              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                              required
                            />
                          ) : (
                            <span className="candidate-name-cell">{candidate.name}</span>
                          )}
                        </td>

                        <td>
                          {isEditing ? (
                            <input
                              type="text"
                              className="inline-input"
                              value={editForm.party}
                              onChange={(e) => setEditForm({ ...editForm, party: e.target.value })}
                              required
                            />
                          ) : (
                            <span className="party-badge">{candidate.party}</span>
                          )}
                        </td>

                        <td>
                          {isEditing ? (
                            <input
                              type="text"
                              className="inline-input"
                              value={editForm.description}
                              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                            />
                          ) : (
                            <span className="desc-cell">{candidate.description || '—'}</span>
                          )}
                        </td>

                        <td className="actions-cell text-right">
                          {isEditing ? (
                            <div className="inline-action-btns">
                              <button
                                className="btn-icon-action btn-save"
                                onClick={() => saveEdit(candidate.id)}
                                title="Save changes"
                              >
                                <FaSave />
                              </button>
                              <button
                                className="btn-icon-action btn-cancel"
                                onClick={cancelEdit}
                                title="Cancel editing"
                              >
                                <FaTimes />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-action-btns">
                              <button
                                className="btn-icon-action btn-edit"
                                onClick={() => startEdit(candidate)}
                                title="Edit candidate"
                              >
                                <FaEdit />
                              </button>
                              <button
                                className="btn-icon-action btn-delete"
                                onClick={() => confirmDelete(candidate)}
                                title="Delete candidate"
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
              <h3 className="modal-title">Remove Candidate</h3>
            </div>
            <p className="modal-body">
              Are you sure you want to remove <strong>{deleteTarget.name}</strong> ({deleteTarget.party}) from the ballot? This action cannot be reversed.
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

export default CandidateManagement;
