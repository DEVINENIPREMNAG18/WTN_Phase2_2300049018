import axios from 'axios';

const isHostedStatic =
  typeof window !== 'undefined' &&
  !['localhost', '127.0.0.1'].includes(window.location.hostname) &&
  !import.meta.env.VITE_API_URL;

// Interactive Demo State (used only on GitHub Pages when no live backend API URL is configured)
const demoState = {
  users: [
    { id: 1, fullName: 'prem', email: 'prem@lms.edu', role: 'STUDENT', department: 'Computer Science' },
    { id: 2, fullName: 'nag', email: 'nag@lms.edu', role: 'INSTRUCTOR', department: 'Computer Science' }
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

function handleDemoRequest(config) {
  const method = (config.method || 'get').toLowerCase();
  const url = (config.url || '').split('?')[0];
  const body = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : config.data || {};
  const ok = (data) => Promise.resolve({ data, status: 200, statusText: 'OK', headers: {}, config });

  if (url === '/api/auth/login' && method === 'post') {
    const email = (body.email || '').toLowerCase();
    const isInst = email.includes('nag') || email.includes('inst');
    const u = isInst ? demoState.users[1] : demoState.users[0];
    return ok({ token: 'demo-jwt-token', userId: u.id, fullName: u.fullName, email: body.email || u.email, role: u.role });
  }
  if (url === '/api/auth/register' && method === 'post') {
    const newUser = {
      id: demoState.users.length + 1,
      fullName: body.fullName || 'Demo User',
      email: body.email || 'demo@lms.edu',
      role: body.role || 'STUDENT',
      department: body.department || 'Computer Science'
    };
    demoState.users.push(newUser);
    return ok({ token: 'demo-jwt-token', userId: newUser.id, fullName: newUser.fullName, email: newUser.email, role: newUser.role });
  }
  if (url === '/api/users') return ok(demoState.users);
  if (url === '/api/courses' && method === 'get') return ok({ content: demoState.courses, totalElements: demoState.courses.length });
  if (url === '/api/courses' && method === 'post') {
    const c = { id: demoState.courses.length + 1, averageRating: 5, instructorName: 'nag', ...body };
    demoState.courses.push(c);
    return ok(c);
  }
  if (/^\/api\/courses\/\d+$/.test(url)) return ok(demoState.courses[0]);
  if (/^\/api\/courses\/\d+\/feedback$/.test(url)) {
    if (method === 'post') {
      const f = { id: demoState.feedback.length + 1, createdAt: new Date().toISOString(), ...body };
      demoState.feedback.unshift(f);
      return ok(f);
    }
    return ok(demoState.feedback);
  }
  if (url.startsWith('/api/enrollments')) {
    if (method === 'post') return ok(demoState.enrollments[0]);
    if (method === 'patch') {
      demoState.enrollments[0].progressPercentage = body.progressPercentage ?? 100;
      return ok(demoState.enrollments[0]);
    }
    return ok(demoState.enrollments);
  }
  if (url.startsWith('/api/content')) {
    if (method === 'post') {
      const m = { id: demoState.materials.length + 1, ...body };
      demoState.materials.push(m);
      return ok(m);
    }
    return ok(demoState.materials);
  }
  if (url.startsWith('/api/assessments')) {
    if (url.endsWith('/submit')) {
      return ok({ score: body.score ?? 85, passed: true, status: 'PASSED' });
    }
    if (method === 'post') {
      const a = { id: demoState.assessments.length + 1, ...body };
      demoState.assessments.push(a);
      return ok(a);
    }
    return ok(demoState.assessments);
  }
  if (url === '/api/certificates/notifications') return ok(demoState.notifications);
  if (url.startsWith('/api/certificates/verify/')) {
    const code = decodeURIComponent(url.split('/').pop() || '');
    const found = demoState.certificates.find((c) => c.certificateCode.toLowerCase() === code.toLowerCase());
    return found ? ok(found) : Promise.reject({ response: { status: 404, data: { error: 'Not found' } } });
  }
  if (url.startsWith('/api/certificates')) return ok(demoState.certificates);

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
    if (error.response && error.response.status === 401) {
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
