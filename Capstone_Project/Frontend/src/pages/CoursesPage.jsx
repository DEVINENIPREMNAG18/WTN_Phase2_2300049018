import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [newCourse, setNewCourse] = useState({
    title: '',
    description: '',
    category: 'Programming',
    level: 'INTERMEDIATE',
    durationHours: 20
  });

  const fetchCourses = async (search = '') => {
    try {
      const url = search ? `/api/courses?keyword=${encodeURIComponent(search)}&size=50` : '/api/courses?size=50';
      const { data } = await api.get(url);
      setCourses(data.content || []);
    } catch (err) {
      setError('Could not load courses.');
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await api.post('/api/courses', {
        ...newCourse,
        instructorId: user.userId,
        instructorName: user.fullName
      });
      setMsg(`Course "${newCourse.title}" created successfully!`);
      setNewCourse({ title: '', description: '', category: 'Programming', level: 'INTERMEDIATE', durationHours: 20 });
      setShowForm(false);
      fetchCourses(keyword);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create course.');
    }
  };

  const handleEnroll = async (courseId) => {
    setMsg('');
    setError('');
    try {
      await api.post('/api/enrollments', {
        studentId: user.userId,
        studentName: user.fullName,
        courseId
      });
      setMsg('Enrolled successfully! A Kafka course-enrolled event has been published.');
    } catch (err) {
      setError(err.response?.data?.error || 'Already enrolled or enrollment failed.');
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Courses Catalog</h1>
          <p style={{ color: '#475569', fontWeight: 600, fontSize: '0.92rem' }}>
            Explore available microservices-backed courses and workspaces
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="search-input"
            placeholder="Search courses..."
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              fetchCourses(e.target.value);
            }}
            style={{ width: '250px' }}
          />
          {(user.role === 'INSTRUCTOR' || user.role === 'ADMIN') && (
            <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
              {showForm ? 'Cancel' : '+ Create Course'}
            </button>
          )}
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {showForm && (
        <div className="card card-accent-top">
          <h2 style={{ marginBottom: '1rem' }}>Create New Course</h2>
          <form onSubmit={handleCreate}>
            <div className="grid-2">
              <div className="form-group">
                <label>Course Title</label>
                <input
                  value={newCourse.title}
                  onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                  placeholder="e.g., Java Programming"
                  required
                />
              </div>
              <div className="form-group">
                <label>Category</label>
                <input
                  value={newCourse.category}
                  onChange={(e) => setNewCourse({ ...newCourse, category: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Level</label>
                <select
                  value={newCourse.level}
                  onChange={(e) => setNewCourse({ ...newCourse, level: e.target.value })}
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
              </div>
              <div className="form-group">
                <label>Duration (Hours)</label>
                <input
                  type="number"
                  min="1"
                  value={newCourse.durationHours}
                  onChange={(e) => setNewCourse({ ...newCourse, durationHours: Number(e.target.value) })}
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                rows="3"
                value={newCourse.description}
                onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
                placeholder="Course syllabus and learning outcomes..."
                required
              />
            </div>
            <button className="btn btn-success">Publish Course</button>
          </form>
        </div>
      )}

      {courses.length === 0 ? (
        <div className="card">
          <p style={{ color: '#475569', fontWeight: 600 }}>
            No courses found. An Instructor or Admin can create the first course above.
          </p>
        </div>
      ) : (
        <div className="grid-2">
          {courses.map((c) => (
            <div key={c.id} className="card card-interactive card-accent-top" style={{ marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.6rem' }}>
                <h2 style={{ fontSize: '1.3rem' }}>{c.title}</h2>
                <span className="role-badge INSTRUCTOR">{c.level}</span>
              </div>
              <div className="meta-row">
                <span className="meta-chip">{c.category}</span>
                <span className="meta-chip">{c.durationHours} hrs</span>
                <span className="meta-chip">Instructor: {c.instructorName || `#${c.instructorId}`}</span>
                <span className="meta-chip rating">★ {c.averageRating || 0} / 5</span>
              </div>
              <p style={{ fontSize: '0.94rem', marginBottom: '1.15rem', color: '#334155', fontWeight: 500 }}>
                {c.description}
              </p>
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <Link to={`/courses/${c.id}`} className="btn btn-outline btn-sm">Open Workspace</Link>
                {user.role === 'STUDENT' && (
                  <button className="btn btn-primary btn-sm" onClick={() => handleEnroll(c.id)}>
                    Enroll Now
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
