import React from 'react';
import './VerificationModal.css'; // We will create this CSS file next

const VerificationModal = ({ isOpen, onClose, onConfirm, log }) => {
  // If the modal isn't open, render nothing.
  if (!isOpen) {
    return null;
  }

  return (
    // The dark overlay that covers the page
    <div className="modal-overlay" onClick={onClose}>
      {/* The modal content itself. We stop propagation to prevent clicks inside closing it. */}
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Verify Log Integrity</h3>
          <button onClick={onClose} className="close-btn">&times;</button>
        </div>
        <div className="modal-body">
          <p>Please confirm the details of the log you are about to verify against the blockchain.</p>
          <div className="log-details">
            <p><strong>Log ID:</strong> {log.id}</p>
            <p><strong>Timestamp:</strong> {new Date(log.timestamp).toLocaleString()}</p>
            <p><strong>Event Type:</strong> {log.event_type}</p>
            <p><strong>Description:</strong> {log.description}</p>
            <p><strong>IP Address:</strong> {log.ip_address}</p>
            <p><strong>TX Hash:</strong> <span className="hash-cell-modal">{log.blockchain_tx_hash || 'N/A'}</span></p>
          </div>
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="modal-btn btn-secondary">
            Cancel
          </button>
          <button onClick={onConfirm} className="modal-btn btn-primary">
            Verify on Blockchain
          </button>
        </div>
      </div>
    </div>
  );
};

export default VerificationModal;