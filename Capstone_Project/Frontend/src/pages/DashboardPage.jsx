import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ courses: 0, enrollments: 0, certificates: 0, notifications: 0 });
  const [myEnrollments, setMyEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [coursesRes, enrollRes, certRes, notifRes] = await Promise.all([
          api.get('/api/courses?size=50'),
          user.role === 'STUDENT'
            ? api.get(`/api/enrollments/student/${user.userId}`)
            : api.get('/api/enrollments'),
          user.role === 'STUDENT'
            ? api.get(`/api/certificates/student/${user.userId}`)
            : api.get('/api/certificates'),
          api.get('/api/certificates/notifications')
        ]);

        const courseList = coursesRes.data?.content || [];
        setMyEnrollments(enrollRes.data || []);
        setStats({
          courses: courseList.length,
          enrollments: (enrollRes.data || []).length,
          certificates: (certRes.data || []).length,
          notifications: (notifRes.data || []).length
        });
      } catch (err) {
        console.error('Dashboard load error:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  return (
    <div className="container">
      <div className="hero-banner">
        <div>
          <h1>Welcome, {user.fullName}</h1>
          <div className="hero-sub">
            <span className="status-dot" />
            <span>Role: <strong style={{ color: '#ffffff' }}>{user.role}</strong></span>
            <span>•</span>
            <span>Connected via Spring Cloud API Gateway</span>
          </div>
        </div>
        <Link to="/courses" className="btn btn-gold">
          {user.role === 'STUDENT' ? 'Browse Courses →' : 'Manage Courses →'}
        </Link>
      </div>

      <div className="grid-4">
        <div className="stat-card accent-blue">
          <div className="stat-label">Total Courses</div>
          <div className="stat-value">{loading ? '—' : stats.courses}</div>
        </div>
        <div className="stat-card accent-violet">
          <div className="stat-label">{user.role === 'STUDENT' ? 'My Enrollments' : 'Total Enrollments'}</div>
          <div className="stat-value">{loading ? '—' : stats.enrollments}</div>
        </div>
        <div className="stat-card accent-gold">
          <div className="stat-label">Certificates Issued</div>
          <div className="stat-value">{loading ? '—' : stats.certificates}</div>
        </div>
        <div className="stat-card accent-emerald">
          <div className="stat-label">Kafka Events Logged</div>
          <div className="stat-value">{loading ? '—' : stats.notifications}</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>
          {user.role === 'STUDENT' ? 'My Learning Progress' : 'Recent Student Enrollments'}
        </h2>
        {myEnrollments.length === 0 ? (
          <p style={{ color: '#475569', fontWeight: 600 }}>
            No enrollments yet. Head to{' '}
            <Link to="/courses" style={{ color: '#2563eb', fontWeight: 800 }}>Courses</Link> to get started.
          </p>
        ) : (
          <div className="grid-2">
            {myEnrollments.map((enr) => (
              <div key={enr.id} className="card card-interactive card-accent-top" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <h3>{enr.courseTitle}</h3>
                  <span className="role-badge COMPLETED">{enr.status}</span>
                </div>
                <p style={{ fontSize: '0.88rem', color: '#475569', fontWeight: 700, marginTop: '0.4rem' }}>
                  Student: {enr.studentName} • Progress: {enr.progressPercentage}%
                </p>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${enr.progressPercentage}%` }} />
                </div>
                <Link to={`/courses/${enr.courseId}`} className="btn btn-primary btn-sm" style={{ marginTop: '0.65rem' }}>
                  Open Course →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
