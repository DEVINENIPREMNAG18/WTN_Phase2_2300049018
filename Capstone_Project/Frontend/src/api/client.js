import axios from 'axios';

const isHostedStatic =
  typeof window !== 'undefined' &&
  !['localhost', '127.0.0.1'].includes(window.location.hostname) &&
  !import.meta.env.VITE_API_URL;

const STORAGE_KEY = 'lms_demo_db_v2';

function createInitialDb() {
  return {
    users: [
      { id: 1, fullName: 'prem', email: 'prem@lms.edu', password: 'prem123', role: 'STUDENT', department: 'Computer Science' },
      { id: 2, fullName: 'nag', email: 'nag@lms.edu', password: 'nag123', role: 'INSTRUCTOR', department: 'Computer Science' }
    ],
    courses: [
      {
        id: 1,
        title: 'Java Programming',
        category: 'Programming',
        level: 'INTERMEDIATE',
        durationHours: 20,
        instructorId: 2,
        instructorName: 'nag',
        averageRating: 5,
        description:
          'Learn Java programming from scratch and develop strong programming skills covering OOP, collections, exception handling, and file handling.'
      }
    ],
    enrollments: [
      {
        id: 1,
        studentId: 1,
        studentName: 'prem',
        courseId: 1,
        courseTitle: 'Java Programming',
        progressPercentage: 100,
        status: 'COMPLETED'
      }
    ],
    materials: [
      {
        id: 1,
        courseId: 1,
        title: 'Java Programming',
        type: 'VIDEO',
        url: 'https://www.youtube.com/watch?v=eIrMbAQSU34',
        description: 'Course learning resource'
      }
    ],
    assessments: [
      {
        id: 1,
        courseId: 1,
        title: 'java quizz',
        type: 'QUIZ',
        totalMarks: 100,
        passingMarks: 60,
        instructions: 'Complete all core Java OOP & collections questions.'
      }
    ],
    feedback: [
      { id: 1, courseId: 1, studentName: 'prem', rating: 5, comment: 'nice', createdAt: '2026-12-29T12:59:00Z' }
    ],
    certificates: [
      {
        id: 1,
        studentId: 1,
        studentName: 'prem',
        courseId: 1,
        courseTitle: 'Java Programming',
        certificateCode: 'LMS-2026-1B5F4F4D',
        triggerSource: 'KAFKA_ASSESSMENT_PASSED',
        issuedAt: '2026-12-29T12:59:13Z'
      }
    ],
    notifications: [
      {
        id: 4,
        topic: 'course-completed',
        message: '{"enrollmentId":1,"courseTitle":"Java Programming","studentName":"prem"}',
        receivedAt: '2026-12-29T12:59:33Z'
      },
      {
        id: 3,
        topic: 'certificate-issued',
        message: 'Certificate LMS-2026-1B5F4F4D issued to prem for Java Programming (KAFKA_ASSESSMENT_PASSED)',
        receivedAt: '2026-12-29T12:59:13Z'
      },
      {
        id: 2,
        topic: 'assessment-completed',
        message: '{"courseTitle":"Java Programming","score":85,"assessmentTitle":"java quizz","studentName":"prem"}',
        receivedAt: '2026-12-29T12:59:13Z'
      },
      {
        id: 1,
        topic: 'course-enrolled',
        message: '{"enrollmentId":1,"courseTitle":"Java Programming","studentName":"prem"}',
        receivedAt: '2026-12-29T12:58:30Z'
      }
    ]
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

function saveDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage errors
  }
}

function getCurrentUser(db) {
  try {
    const stored = JSON.parse(localStorage.getItem('lms_user') || 'null');
    if (stored) {
      return db.users.find((u) => u.id === stored.userId) || {
        id: stored.userId,
        fullName: stored.fullName,
        email: stored.email,
        role: stored.role
      };
    }
  } catch {
    // ignore
  }
  return null;
}

function issueCertificateIfNeeded(db, student, course, triggerSource) {
  const existing = db.certificates.find((c) => c.studentId === student.id && c.courseId === course.id);
  if (existing) return existing;
  const code = 'LMS-2026-' + Math.random().toString(16).slice(2, 10).toUpperCase();
  const cert = {
    id: db.certificates.length + 1,
    studentId: student.id,
    studentName: student.fullName,
    courseId: course.id,
    courseTitle: course.title,
    certificateCode: code,
    triggerSource,
    issuedAt: new Date().toISOString()
  };
  db.certificates.unshift(cert);
  db.notifications.unshift({
    id: db.notifications.length + 1,
    topic: 'certificate-issued',
    message: `Certificate ${code} issued to ${student.fullName} for ${course.title} (${triggerSource})`,
    receivedAt: new Date().toISOString()
  });
  return cert;
}

function handleDemoRequest(config) {
  const db = loadDb();
  const method = (config.method || 'get').toLowerCase();
  const url = (config.url || '').split('?')[0];
  const body = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : config.data || {};
  const ok = (data) => Promise.resolve({ data, status: 200, statusText: 'OK', headers: {}, config });
  const fail = (status, error) => Promise.reject({ response: { status, data: { error, message: error } }, config });

  // 1. Strict Login Verification (email must exist AND password must match)
  if (url === '/api/auth/login' && method === 'post') {
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const user = db.users.find((u) => u.email.toLowerCase() === email && u.password === password);
    if (!user) {
      return fail(401, 'Invalid email or password. Please register an account first or check your credentials.');
    }
    return ok({
      token: `demo-jwt-${user.id}`,
      userId: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role
    });
  }

  // 2. Strict Unique Registration (each user gets unique ID, email, password, and Welcome name)
  if (url === '/api/auth/register' && method === 'post') {
    const fullName = (body.fullName || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    if (!fullName || !email || password.length < 6) {
      return fail(400, 'Please enter a valid name, email, and password (min 6 characters).');
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return fail(400, 'An account with this email already exists. Please sign in instead.');
    }
    const newUser = {
      id: db.users.reduce((max, u) => Math.max(max, u.id), 0) + 1,
      fullName,
      email,
      password,
      role: body.role || 'STUDENT',
      department: body.department || 'Computer Science'
    };
    db.users.push(newUser);
    saveDb(db);
    return ok({
      token: `demo-jwt-${newUser.id}`,
      userId: newUser.id,
      fullName: newUser.fullName,
      email: newUser.email,
      role: newUser.role
    });
  }

  const currentUser = getCurrentUser(db);

  // 3. Users
  if (url === '/api/users') {
    return ok(db.users.map(({ password, ...safe }) => safe));
  }

  // 4. Courses
  if (url === '/api/courses' && method === 'get') {
    return ok({ content: db.courses, totalElements: db.courses.length });
  }
  if (url === '/api/courses' && method === 'post') {
    const c = {
      id: db.courses.reduce((max, x) => Math.max(max, x.id), 0) + 1,
      averageRating: 0,
      instructorId: currentUser?.id || 2,
      instructorName: currentUser?.fullName || 'Instructor',
      ...body
    };
    db.courses.push(c);
    saveDb(db);
    return ok(c);
  }
  const courseMatch = url.match(/^\/api\/courses\/(\d+)$/);
  if (courseMatch) {
    const cid = Number(courseMatch[1]);
    const found = db.courses.find((c) => c.id === cid) || db.courses[0];
    return ok(found);
  }

  // 5. Course Feedback
  const fbMatch = url.match(/^\/api\/courses\/(\d+)\/feedback$/);
  if (fbMatch) {
    const cid = Number(fbMatch[1]);
    if (method === 'post') {
      const f = {
        id: db.feedback.length + 1,
        courseId: cid,
        studentName: body.studentName || currentUser?.fullName || 'Student',
        rating: Number(body.rating) || 5,
        comment: body.comment || '',
        createdAt: new Date().toISOString()
      };
      db.feedback.unshift(f);
      const courseFbs = db.feedback.filter((x) => x.courseId === cid);
      const course = db.courses.find((c) => c.id === cid);
      if (course && courseFbs.length) {
        course.averageRating = Number(
          (courseFbs.reduce((s, x) => s + Number(x.rating), 0) / courseFbs.length).toFixed(1)
        );
      }
      saveDb(db);
      return ok(f);
    }
    return ok(db.feedback.filter((f) => f.courseId === cid));
  }

  // 6. Enrollments (scoped per unique student!)
  const enrStudentMatch = url.match(/^\/api\/enrollments\/student\/(\d+)$/);
  if (enrStudentMatch && method === 'get') {
    const sid = Number(enrStudentMatch[1]);
    return ok(db.enrollments.filter((e) => e.studentId === sid));
  }
  const enrProgressMatch = url.match(/^\/api\/enrollments\/(\d+)\/progress$/);
  if (enrProgressMatch && (method === 'patch' || method === 'put')) {
    const eid = Number(enrProgressMatch[1]);
    const enr = db.enrollments.find((e) => e.id === eid);
    if (enr) {
      const pct = Number(body.progressPercentage ?? 100);
      enr.progressPercentage = pct;
      enr.status = pct >= 100 ? 'COMPLETED' : 'IN_PROGRESS';
      if (pct >= 100) {
        const stu = db.users.find((u) => u.id === enr.studentId) || { id: enr.studentId, fullName: enr.studentName };
        const crs = db.courses.find((c) => c.id === enr.courseId) || { id: enr.courseId, title: enr.courseTitle };
        db.notifications.unshift({
          id: db.notifications.length + 1,
          topic: 'course-completed',
          message: JSON.stringify({ enrollmentId: enr.id, courseTitle: crs.title, studentName: stu.fullName }),
          receivedAt: new Date().toISOString()
        });
        issueCertificateIfNeeded(db, stu, crs, 'KAFKA_COURSE_COMPLETED');
      }
      saveDb(db);
      return ok(enr);
    }
    return fail(404, 'Enrollment not found');
  }
  if (url === '/api/enrollments' && method === 'post') {
    const sid = Number(body.studentId || currentUser?.id);
    const cid = Number(body.courseId || 1);
    const existing = db.enrollments.find((e) => e.studentId === sid && e.courseId === cid);
    if (existing) return ok(existing);
    const crs = db.courses.find((c) => c.id === cid) || db.courses[0];
    const stuName = body.studentName || currentUser?.fullName || 'Student';
    const enr = {
      id: db.enrollments.reduce((max, x) => Math.max(max, x.id), 0) + 1,
      studentId: sid,
      studentName: stuName,
      courseId: crs.id,
      courseTitle: crs.title,
      progressPercentage: 0,
      status: 'ENROLLED'
    };
    db.enrollments.push(enr);
    db.notifications.unshift({
      id: db.notifications.length + 1,
      topic: 'course-enrolled',
      message: JSON.stringify({ enrollmentId: enr.id, courseTitle: crs.title, studentName: stuName }),
      receivedAt: new Date().toISOString()
    });
    saveDb(db);
    return ok(enr);
  }
  if (url.startsWith('/api/enrollments')) {
    return ok(db.enrollments);
  }

  // 7. Course Materials
  const matCourseMatch = url.match(/^\/api\/content\/course\/(\d+)$/);
  if (matCourseMatch && method === 'get') {
    const cid = Number(matCourseMatch[1]);
    return ok(db.materials.filter((m) => m.courseId === cid));
  }
  if (url.startsWith('/api/content') && method === 'post') {
    const m = {
      id: db.materials.length + 1,
      courseId: Number(body.courseId || 1),
      title: body.title || 'New Material',
      type: body.type || 'VIDEO',
      url: body.url || '#',
      description: body.description || 'Course learning resource'
    };
    db.materials.push(m);
    saveDb(db);
    return ok(m);
  }
  if (url.startsWith('/api/content')) return ok(db.materials);

  // 8. Assessments & Quiz Submission
  const assessCourseMatch = url.match(/^\/api\/assessments\/course\/(\d+)$/);
  if (assessCourseMatch && method === 'get') {
    const cid = Number(assessCourseMatch[1]);
    return ok(db.assessments.filter((a) => a.courseId === cid));
  }
  const submitMatch = url.match(/^\/api\/assessments\/(\d+)\/submit$/);
  if (submitMatch && method === 'post') {
    const aid = Number(submitMatch[1]);
    const assess = db.assessments.find((a) => a.id === aid) || db.assessments[0];
    const score = Number(body.score ?? 85);
    const passed = score >= (assess?.passingMarks || 60);
    const stu = currentUser || { id: Number(body.studentId || 1), fullName: body.studentName || 'Student' };
    const crs = db.courses.find((c) => c.id === (assess?.courseId || 1)) || db.courses[0];
    db.notifications.unshift({
      id: db.notifications.length + 1,
      topic: 'assessment-completed',
      message: JSON.stringify({ courseTitle: crs.title, score, assessmentTitle: assess?.title || 'Quiz', studentName: stu.fullName }),
      receivedAt: new Date().toISOString()
    });
    if (passed) {
      issueCertificateIfNeeded(db, stu, crs, 'KAFKA_ASSESSMENT_PASSED');
    }
    saveDb(db);
    return ok({ score, passed, status: passed ? 'PASSED' : 'FAILED' });
  }
  if (url.startsWith('/api/assessments') && method === 'post') {
    const a = {
      id: db.assessments.length + 1,
      courseId: Number(body.courseId || 1),
      ...body
    };
    db.assessments.push(a);
    saveDb(db);
    return ok(a);
  }
  if (url.startsWith('/api/assessments')) return ok(db.assessments);

  // 9. Certificates (scoped per unique student!) & Kafka Notifications
  if (url === '/api/certificates/notifications') return ok(db.notifications);
  if (url.startsWith('/api/certificates/verify/')) {
    const code = decodeURIComponent(url.split('/').pop() || '');
    const found = db.certificates.find((c) => c.certificateCode.toLowerCase() === code.toLowerCase());
    return found ? ok(found) : fail(404, 'Certificate code not found.');
  }
  const certStudentMatch = url.match(/^\/api\/certificates\/student\/(\d+)$/);
  if (certStudentMatch && method === 'get') {
    const sid = Number(certStudentMatch[1]);
    return ok(db.certificates.filter((c) => c.studentId === sid));
  }
  if (url.startsWith('/api/certificates')) return ok(db.certificates);

  return ok([]);
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json'
  },
  ...(isHostedStatic ? { adapter: handleDemoRequest } : {})
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lms_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401 && !error.config?.url?.includes('/api/auth/login')) {
      localStorage.removeItem('lms_token');
      localStorage.removeItem('lms_user');
      if (!window.location.hash.includes('/login')) {
        window.location.hash = '#/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
