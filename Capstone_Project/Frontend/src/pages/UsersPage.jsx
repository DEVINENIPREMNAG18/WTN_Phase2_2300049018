import React, { useEffect, useState } from 'react';
import api from '../api/client';

export default function UsersPage() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    api.get('/api/users').then((res) => setUsers(res.data || [])).catch(() => {});
  }, []);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Registered Users Directory</h1>
          <p style={{ color: '#475569', fontWeight: 600, fontSize: '0.92rem' }}>
            All active Student, Instructor, and Admin profiles synced via User Service
          </p>
        </div>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 800 }}>#{u.id}</td>
                  <td style={{ fontWeight: 700 }}>{u.fullName}</td>
                  <td style={{ fontWeight: 600, color: '#334155' }}>{u.email}</td>
                  <td><span className={`role-badge ${u.role}`}>{u.role}</span></td>
                  <td style={{ fontWeight: 600 }}>{u.department || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
