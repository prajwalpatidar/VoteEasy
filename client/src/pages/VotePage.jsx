import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FaIdCard,
  FaVoteYea,
  FaCheckCircle,
  FaExclamationTriangle,
  FaShieldAlt,
  FaLock,
  FaUserTie,
  FaFlag,
  FaChartBar,
  FaArrowRight,
  FaTimesCircle,
  FaInfoCircle
} from 'react-icons/fa';
import api from '../api/axios';
import './VotePage.css';

const VotePage = () => {
  // Election Status: 'CHECKING' | 'NOT_STARTED' | 'ACTIVE' | 'ENDED'
  const [electionStatus, setElectionStatus] = useState('CHECKING');
  const [statusMessage, setStatusMessage] = useState('');

  // Flow Step: 1 = Verification, 2 = Candidate Selection, 3 = Vote Cast Success
  const [step, setStep] = useState(1);

  // Step 1: Voter verification
  const [voterIdInput, setVoterIdInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [verifiedVoter, setVerifiedVoter] = useState(null);

  // Step 2: Candidates & Voting
  const [candidates, setCandidates] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSubmittingVote, setIsSubmittingVote] = useState(false);

  // Step 3: Success state details
  const [voteReceipt, setVoteReceipt] = useState(null);

  // Fetch election status on mount
  useEffect(() => {
    checkElectionStatus();
  }, []);

  const checkElectionStatus = async () => {
    try {
      setElectionStatus('CHECKING');
      const res = await api.get('/election/status');
      const sData = res.data?.data || res.data || {};
      const status = sData.status || res.data?.status || 'NOT_STARTED';
      setElectionStatus(status);

      if (status === 'NOT_STARTED') {
        setStatusMessage('Polls are currently closed. The election has not started yet.');
      } else if (status === 'ENDED') {
        setStatusMessage('The election has officially ended. Ballot submission is closed.');
      }
    } catch (err) {
      console.error('Error fetching election status:', err);
      // Default to NOT_STARTED if error
      setElectionStatus('NOT_STARTED');
      setStatusMessage('Unable to connect to election server. Please try again later.');
    }
  };

  // Step 1: Handle Voter ID verification
  const handleVerify = async (e) => {
    e.preventDefault();
    const id = voterIdInput.trim();

    if (!id) {
      setVerificationError('Please enter your Voter ID');
      return;
    }

    try {
      setIsVerifying(true);
      setVerificationError('');

      const res = await api.post('/vote/verify', { voter_id: id });
      const vData = res.data?.data || res.data || {};

      // Check if response indicates already voted or invalid
      if (vData.has_voted || vData.voted || res.data?.has_voted) {
        setVerificationError('This Voter ID has already cast a ballot in this election.');
        toast.error('You have already voted!');
        return;
      }

      setVerifiedVoter({
        voter_id: id,
        name: vData.name || res.data?.name || res.data?.voter?.name || 'Registered Voter'
      });

      toast.success('Identity verified! Please select your candidate.');

      // Fetch candidates for step 2
      await loadCandidates();
      setStep(2);
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Verification failed. Please check your Voter ID and try again.';

      setVerificationError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsVerifying(false);
    }
  };

  const loadCandidates = async () => {
    try {
      setLoadingCandidates(true);
      const res = await api.get('/candidates');
      const candidateList = Array.isArray(res.data)
        ? res.data
        : (Array.isArray(res.data?.data) ? res.data.data : (res.data?.candidates || []));
      setCandidates(candidateList);
    } catch (err) {
      console.error('Failed to load candidates:', err);
      toast.error('Failed to load candidate list.');
    } finally {
      setLoadingCandidates(false);
    }
  };

  // Open confirmation modal for a candidate
  const handleSelectCandidate = (candidate) => {
    setSelectedCandidate(candidate);
    setShowConfirmModal(true);
  };

  // Confirm and submit vote
  const handleConfirmVote = async () => {
    if (!verifiedVoter || !selectedCandidate) return;

    try {
      setIsSubmittingVote(true);
      const res = await api.post('/vote', {
        voter_id: verifiedVoter.voter_id,
        candidate_id: selectedCandidate.id
      });

      setShowConfirmModal(false);
      setVoteReceipt({
        candidateName: selectedCandidate.name,
        party: selectedCandidate.party,
        timestamp: new Date().toLocaleTimeString(),
        message: res.data?.message || 'Vote cast successfully'
      });
      setStep(3);
      toast.success('Your vote has been securely recorded!');
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to record ballot. Please try again.';
      toast.error(errorMsg);
    } finally {
      setIsSubmittingVote(false);
    }
  };

  // Render election not active state
  if (electionStatus === 'NOT_STARTED' || electionStatus === 'ENDED') {
    return (
      <div className="vote-page">
        <div className="vote-container">
          <div className="inactive-election-card">
            <div className={`status-icon-circle circle-${electionStatus.toLowerCase()}`}>
              {electionStatus === 'ENDED' ? <FaTimesCircle /> : <FaInfoCircle />}
            </div>
            <h2>{electionStatus === 'ENDED' ? 'Voting is Closed' : 'Polls Not Open'}</h2>
            <p className="status-explanation">{statusMessage}</p>

            <div className="inactive-actions">
              <Link to="/results" className="btn btn-primary">
                <FaChartBar /> View Election Results
              </Link>
              <Link to="/" className="btn btn-outline">
                Return to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="vote-page">
      <div className="vote-container">
        {/* Step indicator */}
        <div className="stepper-bar">
          <div className={`step-item ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
            <div className="step-circle">{step > 1 ? <FaCheckCircle /> : '1'}</div>
            <span className="step-label">Voter Verification</span>
          </div>
          <div className="step-connector"></div>
          <div className={`step-item ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
            <div className="step-circle">{step > 2 ? <FaCheckCircle /> : '2'}</div>
            <span className="step-label">Cast Ballot</span>
          </div>
          <div className="step-connector"></div>
          <div className={`step-item ${step === 3 ? 'active completed' : ''}`}>
            <div className="step-circle">{step === 3 ? <FaCheckCircle /> : '3'}</div>
            <span className="step-label">Confirmed</span>
          </div>
        </div>

        {/* STEP 1: VERIFICATION */}
        {step === 1 && (
          <div className="vote-card verify-card">
            <div className="card-header">
              <div className="card-header-icon">
                <FaShieldAlt />
              </div>
              <h2 className="card-title">Voter Verification</h2>
              <p className="card-subtitle">
                Enter your official Voter ID to verify your eligibility on the electoral roll.
              </p>
            </div>

            {verificationError && (
              <div className="alert-box alert-error">
                <FaExclamationTriangle className="alert-icon" />
                <span>{verificationError}</span>
              </div>
            )}

            <form onSubmit={handleVerify} className="verify-form">
              <div className="form-group">
                <label htmlFor="voter-id">Registered Voter ID</label>
                <div className="input-wrapper">
                  <FaIdCard className="input-icon" />
                  <input
                    id="voter-id"
                    type="text"
                    placeholder="Enter your Voter ID (e.g. VOTE-10024)"
                    value={voterIdInput}
                    onChange={(e) => {
                      setVoterIdInput(e.target.value);
                      if (verificationError) setVerificationError('');
                    }}
                    autoComplete="off"
                    autoFocus
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary verify-btn"
                disabled={isVerifying}
              >
                {isVerifying ? (
                  <>
                    <div className="spinner spinner-sm"></div>
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <FaLock />
                    <span>Verify & Continue</span>
                    <FaArrowRight />
                  </>
                )}
              </button>
            </form>

            <div className="verification-notes">
              <div className="note-item">
                <FaLock className="note-icon" />
                <span>One person, one vote. Ballot integrity is encrypted and immutable.</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: CAST BALLOT */}
        {step === 2 && (
          <div className="ballot-section">
            <div className="ballot-banner">
              <div>
                <span className="voter-welcome">Verified Voter:</span>
                <h2 className="voter-welcome-name">
                  {verifiedVoter?.name} <code>({verifiedVoter?.voter_id})</code>
                </h2>
              </div>
              <div className="ballot-badge">
                <FaLock /> Secure Ballot Mode
              </div>
            </div>

            <div className="ballot-instructions">
              <h3>Official Ballot</h3>
              <p>Review candidate manifestos below and click "Vote" next to your chosen candidate.</p>
            </div>

            {loadingCandidates ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading candidate choices...</p>
              </div>
            ) : candidates.length === 0 ? (
              <div className="empty-state">
                <FaUserTie className="empty-icon" />
                <h3>No Candidates Available</h3>
                <p>There are no registered candidates configured on this ballot.</p>
              </div>
            ) : (
              <div className="candidates-grid">
                {candidates.map((cand) => (
                  <div key={cand.id} className="candidate-card">
                    <div className="candidate-card-header">
                      <div className="candidate-avatar">
                        <FaUserTie />
                      </div>
                      <div className="candidate-meta">
                        <h4 className="candidate-name">{cand.name}</h4>
                        <span className="candidate-party">
                          <FaFlag className="party-flag-icon" /> {cand.party}
                        </span>
                      </div>
                    </div>

                    <p className="candidate-desc">
                      {cand.description || 'No platform statement provided.'}
                    </p>

                    <div className="candidate-card-actions">
                      <button
                        type="button"
                        className="btn btn-primary vote-cand-btn"
                        onClick={() => handleSelectCandidate(cand)}
                      >
                        <FaVoteYea /> Vote for {cand.name}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 3: VOTE CONFIRMED / SUCCESS */}
        {step === 3 && (
          <div className="vote-card success-card">
            <div className="success-icon-wrapper">
              <FaCheckCircle className="success-check-icon" />
            </div>
            <h2 className="success-title">Ballot Successfully Cast!</h2>
            <p className="success-subtitle">
              Thank you for participating. Your vote has been securely recorded and verified.
            </p>

            {voteReceipt && (
              <div className="receipt-box">
                <div className="receipt-row">
                  <span className="receipt-label">Candidate Voted:</span>
                  <span className="receipt-value">{voteReceipt.candidateName}</span>
                </div>
                <div className="receipt-row">
                  <span className="receipt-label">Affiliation:</span>
                  <span className="receipt-value">{voteReceipt.party}</span>
                </div>
                <div className="receipt-row">
                  <span className="receipt-label">Time Recorded:</span>
                  <span className="receipt-value">{voteReceipt.timestamp}</span>
                </div>
                <div className="receipt-row">
                  <span className="receipt-label">Verification ID:</span>
                  <span className="receipt-value"><code>{verifiedVoter?.voter_id}</code></span>
                </div>
              </div>
            )}

            <div className="success-actions">
              <Link to="/results" className="btn btn-primary">
                <FaChartBar /> View Live Election Results
              </Link>
              <Link to="/" className="btn btn-outline">
                Return to Home
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Vote Confirmation Modal */}
      {showConfirmModal && selectedCandidate && (
        <div className="modal-overlay" onClick={() => !isSubmittingVote && setShowConfirmModal(false)}>
          <div className="modal-content vote-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-alert-icon alert-primary">
                <FaVoteYea />
              </div>
              <h3 className="modal-title">Confirm Your Vote</h3>
            </div>

            <div className="modal-body">
              <p>
                Are you sure you want to cast your ballot for:
              </p>
              <div className="candidate-choice-preview">
                <h4>{selectedCandidate.name}</h4>
                <span className="preview-party">{selectedCandidate.party}</span>
              </div>
              <p className="vote-warning">
                <strong>Important:</strong> Votes cannot be changed or withdrawn once submitted.
              </p>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowConfirmModal(false)}
                disabled={isSubmittingVote}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmVote}
                disabled={isSubmittingVote}
              >
                {isSubmittingVote ? (
                  <>
                    <div className="spinner spinner-sm"></div>
                    <span>Submitting Vote...</span>
                  </>
                ) : (
                  'Confirm & Cast Vote'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VotePage;
