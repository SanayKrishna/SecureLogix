import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import VerificationModal from './VerificationModal';
import './LogTable.css';

const LogTable = ({ refreshTrigger }) => {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState('');
  const [verificationStatus, setVerificationStatus] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [isNextPageAvailable, setIsNextPageAvailable] = useState(false);
  const LOGS_PER_PAGE = 10;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const { token, logout } = useAuth();
  const isInitialMount = useRef(true);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setCurrentPage(1);
  }, [refreshTrigger]);

  useEffect(() => {
    const fetchLogs = async () => {
      if (!token) {
        setLogs([]);
        return;
      }
      try {
        const skip = (currentPage - 1) * LOGS_PER_PAGE;
        const limit = LOGS_PER_PAGE + 1;
        const response = await axios.get('http://127.0.0.1:8000/logs/', {
          headers: { Authorization: `Bearer ${token}` },
          params: { skip, limit }
        });
        if (response.data.length > LOGS_PER_PAGE) {
          setIsNextPageAvailable(true);
          setLogs(response.data.slice(0, LOGS_PER_PAGE));
        } else {
          setIsNextPageAvailable(false);
          setLogs(response.data);
        }
        setError('');
      } catch (err) {
        console.error("Error fetching logs:", err);
        if (err.response && err.response.status === 401) {
          setError('Session expired. Please log in again.');
          logout();
        } else {
          setError('Failed to fetch logs.');
        }
      }
    };
    fetchLogs();
  }, [currentPage, token, logout]);

  const handleVerify = async (logId) => {
    if (!token) return;
    setVerificationStatus(prev => ({ ...prev, [logId]: 'Verifying...' }));
    try {
      const response = await axios.get(`http://127.0.0.1:8000/logs/${logId}/verify`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.verified) {
        setVerificationStatus(prev => ({ ...prev, [logId]: '✔ Verified' }));
      } else {
        // Tampered logs now have 🛑 emoji for visual distinction
        setVerificationStatus(prev => ({ ...prev, [logId]: response.data.reason ? `🛑 ${response.data.reason}` : '🛑 Tampered' }));
      }
    } catch (err) {
      console.error("Verification error:", err);
      if (err.response && err.response.status === 401) {
        logout();
      } else {
        setVerificationStatus(prev => ({ ...prev, [logId]: '🛑 Error' }));
      }
    }
  };

  const handleOpenModal = (log) => {
    setSelectedLog(log);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedLog(null);
  };

  const renderStatus = (log) => {
    const status = verificationStatus[log.id] || '';
    if (!log.blockchain_tx_hash) {
      return <div className="status-cell status-unanchored" title="This log was not anchored to the blockchain.">🚫 Not Anchored</div>;
    }
    if (status === 'Verifying...') {
      return <div className="status-cell status-verifying">⏳ Verifying...</div>;
    }
    if (status === '✔ Verified') {
      return <div className="status-cell status-verified">✅ Verified</div>;
    }
    if (status.includes('🛑')) {
      return <div className="status-cell status-failed" title={status}>🛑 Tampered</div>;
    }
    return (
      <div
        className="status-cell status-unverified"
        onClick={() => handleOpenModal(log)}
        onKeyPress={(e) => e.key === 'Enter' && handleOpenModal(log)}
        role="button"
        tabIndex={0}
        title="Click to verify this log against the blockchain"
      >
        🛡️ Unverified
      </div>
    );
  };

  return (
    <div className="log-container">
      <h2>Log History</h2>
      {error && <p className="error-message">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Timestamp</th>
            <th>Event Type</th>
            <th>Description</th>
            <th>IP Address</th>
            <th>Blockchain TX Hash</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => {
            const status = verificationStatus[log.id] || '';
            const isTampered = status.includes('🛑');
            const rowClass = log.anomaly_reason
              ? 'anomalous-row'
              : isTampered
              ? 'tampered-row'
              : '';
            return (
              <tr key={log.id} className={rowClass}>
                <td>
                  {log.anomaly_reason && <span className="anomaly-icon" title={log.anomaly_reason}>⚠️</span>}
                  {log.id}
                </td>
                <td>{new Date(log.timestamp).toLocaleString()}</td>
                <td>{log.event_type}</td>
                <td>{log.description}</td>
                <td>{log.ip_address}</td>
                <td className="hash-cell" title={log.blockchain_tx_hash}>
                  {log.blockchain_tx_hash ? `${log.blockchain_tx_hash.substring(0, 6)}...${log.blockchain_tx_hash.substring(log.blockchain_tx_hash.length - 4)}` : 'N/A'}
                </td>
                <td>{renderStatus(log)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="pagination-controls">
        <button
          className="btn"
          onClick={() => setCurrentPage(prev => prev - 1)}
          disabled={currentPage === 1}
        >
          &larr; Previous
        </button>
        <span>Page {currentPage}</span>
        <button
          className="btn"
          onClick={() => setCurrentPage(prev => prev + 1)}
          disabled={!isNextPageAvailable}
        >
          Next &rarr;
        </button>
      </div>

      <VerificationModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onConfirm={() => {
          if (selectedLog) handleVerify(selectedLog.id);
          handleCloseModal();
        }}
        log={selectedLog}
      />
    </div>
  );
};

export default LogTable;
