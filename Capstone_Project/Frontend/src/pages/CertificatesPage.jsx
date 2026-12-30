import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CertificatesPage() {
  const { user } = useAuth();
  const [certs, setCerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [verifyCode, setVerifyCode] = useState('');
  const [verified, setVerified] = useState(null);
  const [verifyErr, setVerifyErr] = useState('');

  useEffect(() => {
    async function load() {
      const [cRes, nRes] = await Promise.all([
        user.role === 'STUDENT'
          ? api.get(`/api/certificates/student/${user.userId}`)
          : api.get('/api/certificates'),
        api.get('/api/certificates/notifications')
      ]);
      setCerts(cRes.data || []);
      setNotifications(nRes.data || []);
    }
    load();
  }, [user]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setVerified(null);
    setVerifyErr('');
    try {
      const { data } = await api.get(`/api/certificates/verify/${encodeURIComponent(verifyCode.trim())}`);
      setVerified(data);
    } catch {
      setVerifyErr('Certificate code not found.');
    }
  };

  const topicClass = (topic = '') => {
    if (topic.includes('enrolled')) return 'topic-enrolled';
    if (topic.includes('assessment')) return 'topic-assessment';
    if (topic.includes('certificate')) return 'topic-certificate';
    return 'topic-completed';
  };

  const formatDate = (iso) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="container">
      <div className="page-header no-print">
        <div>
          <h1>Certificates & Kafka Event Log</h1>
          <p className="text-muted">
            Real-time Apache Kafka event stream and verified completion credentials
          </p>
        </div>
        {certs.length > 0 && (
          <button className="btn btn-outline btn-sm" onClick={() => window.print()}>
            Print / Save PDF
          </button>
        )}
      </div>

      <div className="card no-print">
        <h3>Verify Certificate Authenticity</h3>
        <form onSubmit={handleVerify} style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
          <input
            className="search-input"
            value={verifyCode}
            onChange={(e) => setVerifyCode(e.target.value)}
            placeholder="Enter code e.g. LMS-2026-XXXXXXXX"
            style={{ flex: 1, minWidth: '240px' }}
            required
          />
          <button className="btn btn-primary">Verify Code</button>
        </form>
        {verified && (
          <div className="alert alert-success" style={{ marginTop: '0.85rem', marginBottom: 0 }}>
            Verified: <strong>{verified.studentName}</strong> completed <strong>{verified.courseTitle}</strong> ({verified.certificateCode})
          </div>
        )}
        {verifyErr && (
          <div className="alert alert-error" style={{ marginTop: '0.85rem', marginBottom: 0 }}>
            {verifyErr}
          </div>
        )}
      </div>

      <h2 className="mb-2 no-print">Earned Certificates ({certs.length})</h2>
      {certs.length === 0 ? (
        <div className="card">
          <p className="text-muted">
            No certificates issued yet. Complete a course (100% progress) or pass an assessment quiz to trigger automatic Kafka certificate generation.
          </p>
        </div>
      ) : (
        <div style={{ marginBottom: '1.75rem' }}>
          {certs.map((c) => (
            <div key={c.id} className="certificate-frame">
              <div className="certificate-inner">
                <div className="cert-top-row">
                  <div className="cert-emblem">
                    <span className="cert-emblem-mark">LMS</span>
                    <span>LMS Portal</span>
                  </div>
                  <div className="cert-top-center">
                    <div className="cert-org-eyebrow">Digital Learning Credential</div>
                    <div className="cert-org-sub">Verified Course Completion</div>
                  </div>
                  <span className="cert-verified-pill">✓ Verified</span>
                </div>

                <div className="cert-display-title">Certificate of Achievement</div>
                <div className="cert-certify-label">This is to certify that</div>
                <div className="cert-recipient">{c.studentName}</div>
                <div className="cert-body-line">
                  has successfully fulfilled all assessment and completion requirements for
                </div>
                <div className="cert-course-title">{c.courseTitle}</div>

                <div className="cert-metrics-bar">
                  <div className="cert-metric-cell">
                    <div className="cert-metric-val passed">PASSED</div>
                    <div className="cert-metric-lbl">Credential Status</div>
                  </div>
                  <div className="cert-metric-cell">
                    <div className="cert-metric-val">{c.triggerSource || 'COURSE_COMPLETED'}</div>
                    <div className="cert-metric-lbl">Verification Event</div>
                  </div>
                  <div className="cert-metric-cell">
                    <div className="cert-metric-val">{formatDate(c.issuedAt)}</div>
                    <div className="cert-metric-lbl">Date Issued</div>
                  </div>
                </div>

                <div className="cert-footer-row">
                  <div className="cert-footer-left">
                    <div className="cert-code-label">Certificate No.</div>
                    <div className="cert-code-value">{c.certificateCode}</div>
                  </div>
                  <div className="cert-gold-seal">
                    <span>OFFICIAL</span>
                    <span>LMS</span>
                    <span>SEAL</span>
                  </div>
                  <div className="cert-footer-right">
                    <div className="cert-sig-line">LMS Certification Desk</div>
                    <div className="cert-sig-role">Automated Credential Authority</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card no-print">
        <h2>Live Apache Kafka Event Feed ({notifications.length})</h2>
        {notifications.length === 0 ? (
          <p className="text-muted">No Kafka events logged yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Topic</th>
                  <th>Event Payload / Message</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((n) => (
                  <tr key={n.id}>
                    <td><span className={`role-badge ${topicClass(n.topic)}`}>{n.topic}</span></td>
                    <td className="mono-payload">{n.message}</td>
                    <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{new Date(n.receivedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
