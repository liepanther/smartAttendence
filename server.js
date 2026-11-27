const express = require('express');
const qrcode = require('qrcode');
const cors = require('cors');
const crypto = require('crypto');
const os = require('os');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Retrieve local IPv4 address (Prioritizing Wi-Fi/LAN for local development)
function getLocalIp() {
  const interfaces = os.networkInterfaces();
  
  for (const name of Object.keys(interfaces)) {
    const lower = name.toLowerCase();
    if (lower.includes('wi-fi') || lower.includes('wireless') || lower.includes('wlan')) {
      for (const iface of interfaces[name]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
  }

  for (const name of Object.keys(interfaces)) {
    const lower = name.toLowerCase();
    if (!lower.includes('vethernet') && !lower.includes('hyper-v') && !lower.includes('virtual') && !lower.includes('wsl')) {
      for (const iface of interfaces[name]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
  }

  return '127.0.0.1';
}

const SERVER_HOST_IP = getLocalIp();

// ========================================================
// 1. IN-MEMORY DATABASE: TEACHER (MR. ARYAN RANA) & ROSTER
// ========================================================

const TEACHER = {
  id: 'NIET-FAC-2024',
  name: 'Mr. Aryan Rana',
  email: 'aryanrana@niet.co.in',
  password: 'admin123',
  institution: 'NIET (Noida Institute of Engineering and Technology)',
  department: 'Computer Science & Engineering',
  designation: 'Assistant Professor / Course Instructor',
  courseCode: 'CS302',
  courseName: 'Object Oriented Technologies (Java)'
};

// Clean Student Database (Empty - Faculty will add after deployment)
const studentsDatabase = [];

// Historical Lectures Log (Grows as lectures are conducted)
const historicalLectures = [];

// Student Leave & Excuse Requests Database
const leaveRequests = [];

// Active Authenticated Sessions & Registries
const activeStudentSessions = new Map();
let facultyAuthToken = 'faculty_session_active';
let activeClassSession = null;
const deviceRegistry = new Map();
const markedRollsThisSession = new Set();
const securityAuditLogs = [];
let sseClients = [];

// Helper: Extract real client IP (works locally and behind Cloud reverse proxies like Render / Cloudflare / Nginx)
function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    const firstIp = forwarded.split(',')[0].trim();
    return normalizeIp(firstIp);
  }
  return normalizeIp(req.socket.remoteAddress);
}

// Helper: Normalize IPv4 / IPv6 addresses
function normalizeIp(ip) {
  if (!ip) return '127.0.0.1';
  if (ip === '::1') return '127.0.0.1';
  if (ip.startsWith('::ffff:')) return ip.replace('::ffff:', '');
  return ip;
}

// Helper: Check Subnet Match (supports private subnets AND public NAT gateway matching)
function isSameSubnet(ipA, ipB, maskStr = '255.255.255.0') {
  const normA = normalizeIp(ipA);
  const normB = normalizeIp(ipB);

  // If identical public IP (e.g. students and teacher on same college Wi-Fi / Hotspot on Render)
  if (normA === normB) return true;

  // If local loopback
  if ((normA === '127.0.0.1' || normA === 'localhost') && (normB === '127.0.0.1' || normB === 'localhost')) {
    return true;
  }

  const partsA = normA.split('.').map(Number);
  const partsB = normB.split('.').map(Number);
  const maskParts = maskStr.split('.').map(Number);

  if (partsA.length !== 4 || partsB.length !== 4 || maskParts.length !== 4) return false;

  for (let i = 0; i < 4; i++) {
    if ((partsA[i] & maskParts[i]) !== (partsB[i] & maskParts[i])) {
      return false;
    }
  }
  return true;
}

// Statistical Analytics Engine (Safely handles empty database)
function computeDetailedAnalytics() {
  const total = studentsDatabase.length;
  if (total === 0) {
    return {
      overallAverage: 0,
      totalStudents: 0,
      detentionCount: 0,
      safeCount: 0,
      totalClassesHeld: 0,
      tiers: { distinction: 0, safe: 0, warning: 0, critical: 0 },
      tierPercentages: { distinction: 0, safe: 0, warning: 0, critical: 0 },
      students: [],
      trends: historicalLectures
    };
  }

  let sumPct = 0;
  let detentionCount = 0;
  let totalClassesHeld = studentsDatabase[0]?.totalClasses || 0;

  let tierDistinction = 0; // >= 85%
  let tierSafe = 0;        // 75% - 84.9%
  let tierWarning = 0;     // 65% - 74.9%
  let tierCritical = 0;    // < 65%

  const listWithPct = studentsDatabase.map(s => {
    const approvedLeaves = s.approvedLeaveClasses || 0;
    // CRITICAL EXEMPTION RULE: Approved leaves are deducted from total classes
    // so an approved leave does NOT penalize or lower the student's attendance percentage!
    const effectiveClasses = Math.max(0, s.totalClasses - approvedLeaves);
    let pct = 0;
    if (s.totalClasses > 0) {
      pct = effectiveClasses > 0 ? ((s.attendedClasses / effectiveClasses) * 100) : 100.0;
    }
    pct = Math.min(100.0, pct);
    sumPct += pct;
    const isDetention = pct < 75.0;
    if (isDetention) detentionCount++;

    if (pct >= 85.0) tierDistinction++;
    else if (pct >= 75.0) tierSafe++;
    else if (pct >= 65.0) tierWarning++;
    else tierCritical++;

    let classesNeededFor75 = 0;
    if (pct < 75.0) {
      classesNeededFor75 = Math.ceil(Math.max(0, (0.75 * effectiveClasses - s.attendedClasses) / 0.25));
    }

    let safeBunksAvailable = 0;
    if (pct >= 75.0 && effectiveClasses > 0) {
      safeBunksAvailable = Math.floor(Math.max(0, (s.attendedClasses - 0.75 * effectiveClasses) / 0.75));
    }

    return {
      rollNo: s.rollNo,
      name: s.name,
      email: s.email,
      department: s.department,
      semester: s.semester,
      section: s.section,
      attendedClasses: s.attendedClasses,
      totalClasses: s.totalClasses,
      approvedLeaveClasses: approvedLeaves,
      effectiveClasses: effectiveClasses,
      percentage: Number(pct.toFixed(1)),
      isDetentionRisk: isDetention,
      status: pct < 65 ? 'CRITICAL' : pct < 75 ? 'AT_RISK' : pct >= 85 ? 'DISTINCTION' : 'SAFE',
      classesNeededFor75,
      safeBunksAvailable,
      attendanceHistoryCount: s.attendanceHistory.length
    };
  });

  return {
    students: listWithPct,
    totalStudents: total,
    overallAverage: Number((sumPct / total).toFixed(1)),
    detentionCount,
    safeCount: total - detentionCount,
    totalClassesHeld,
    tiers: {
      distinction: tierDistinction,
      safe: tierSafe,
      warning: tierWarning,
      critical: tierCritical
    },
    tierPercentages: {
      distinction: Number(((tierDistinction / total) * 100).toFixed(1)),
      safe: Number(((tierSafe / total) * 100).toFixed(1)),
      warning: Number(((tierWarning / total) * 100).toFixed(1)),
      critical: Number(((tierCritical / total) * 100).toFixed(1))
    },
    trends: historicalLectures
  };
}

// Broadcast SSE event
function broadcastSse(eventType, data) {
  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach(client => {
    try { client.res.write(payload); } catch (e) {}
  });
}

// Extract Authenticated Student
function getAuthenticatedStudent(req) {
  const authHeader = req.headers['authorization'];
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else if (req.headers['x-student-token']) {
    token = req.headers['x-student-token'].trim();
  } else if (req.body && req.body.studentToken) {
    token = req.body.studentToken.trim();
  } else if (req.query && req.query.studentToken) {
    token = req.query.studentToken.trim();
  }

  if (token && activeStudentSessions.has(token)) {
    return activeStudentSessions.get(token);
  }
  return null;
}

// ========================================================
// 2. AUTHENTICATION & CREDENTIALS
// ========================================================

// POST Teacher Login (Mr. Aryan Rana)
app.post('/api/auth/teacher/login', (req, res) => {
  const { email, password } = req.body;
  if (email === TEACHER.email && password === TEACHER.password) {
    facultyAuthToken = 'faculty_' + crypto.randomBytes(16).toString('hex');
    return res.json({
      success: true,
      token: facultyAuthToken,
      teacher: { ...TEACHER }
    });
  }
  return res.status(401).json({ success: false, message: 'Invalid faculty credentials. Please check email and password.' });
});

// GET Teacher Profile
app.get('/api/auth/teacher/me', (req, res) => {
  const detectedIp = getClientIp(req);
  return res.json({ authenticated: true, teacher: { ...TEACHER, hostIp: SERVER_HOST_IP, clientIp: detectedIp } });
});

// POST Student Login (Roll No or Email + Password)
app.post('/api/auth/student/login', (req, res) => {
  const { rollNoOrEmail, password, deviceFingerprint } = req.body;

  if (!rollNoOrEmail || !password) {
    return res.status(400).json({ success: false, message: 'Roll Number/Email and Password are required.' });
  }

  const query = rollNoOrEmail.trim().toUpperCase();
  const student = studentsDatabase.find(s => 
    s.rollNo.toUpperCase() === query || s.email.toUpperCase() === query
  );

  if (!student || student.password !== password) {
    return res.status(401).json({
      success: false,
      message: 'Invalid Student Roll Number or Password.'
    });
  }

  if (deviceFingerprint && !student.boundDeviceId) {
    student.boundDeviceId = deviceFingerprint;
  }

  const sessionToken = 'stu_session_' + crypto.randomBytes(16).toString('hex');
  activeStudentSessions.set(sessionToken, student);

  const leaves = student.approvedLeaveClasses || 0;
  const effectiveClasses = Math.max(0, student.totalClasses - leaves);
  const pct = student.totalClasses > 0 ? (effectiveClasses > 0 ? Number(((student.attendedClasses / effectiveClasses) * 100).toFixed(1)) : 100.0) : 0;

  const todayStr = new Date().toISOString().split('T')[0];
  const todayApprovedLeave = leaveRequests.find(r => r.rollNo === student.rollNo && r.status === 'APPROVED' && r.date === todayStr);

  return res.json({
    success: true,
    message: `Welcome, ${student.name}`,
    studentToken: sessionToken,
    student: {
      rollNo: student.rollNo,
      name: student.name,
      email: student.email,
      department: student.department,
      semester: student.semester,
      section: student.section,
      attendedClasses: student.attendedClasses,
      totalClasses: student.totalClasses,
      approvedLeaveClasses: leaves,
      effectiveClasses: effectiveClasses,
      percentage: pct,
      isDetentionRisk: pct < 75.0,
      onLeaveToday: !!todayApprovedLeave,
      todayLeaveDetails: todayApprovedLeave ? { type: todayApprovedLeave.type, reason: todayApprovedLeave.reason } : null,
      recentHistory: student.attendanceHistory.slice(-5)
    }
  });
});

// GET Student Profile & Personal History
app.get('/api/auth/student/me', (req, res) => {
  const student = getAuthenticatedStudent(req);
  if (!student) {
    return res.status(401).json({ success: false, message: 'Not authenticated as student.' });
  }

  const leaves = student.approvedLeaveClasses || 0;
  const effectiveClasses = Math.max(0, student.totalClasses - leaves);
  const pct = student.totalClasses > 0 ? (effectiveClasses > 0 ? Number(((student.attendedClasses / effectiveClasses) * 100).toFixed(1)) : 100.0) : 0;

  const todayStr = new Date().toISOString().split('T')[0];
  const todayApprovedLeave = leaveRequests.find(r => r.rollNo === student.rollNo && r.status === 'APPROVED' && r.date === todayStr);

  return res.json({
    authenticated: true,
    student: {
      rollNo: student.rollNo,
      name: student.name,
      email: student.email,
      department: student.department,
      semester: student.semester,
      section: student.section,
      attendedClasses: student.attendedClasses,
      totalClasses: student.totalClasses,
      approvedLeaveClasses: leaves,
      effectiveClasses: effectiveClasses,
      percentage: pct,
      isDetentionRisk: pct < 75.0,
      onLeaveToday: !!todayApprovedLeave,
      todayLeaveDetails: todayApprovedLeave ? { type: todayApprovedLeave.type, reason: todayApprovedLeave.reason } : null,
      attendanceHistory: student.attendanceHistory
    }
  });
});

// POST Student Logout
app.post('/api/auth/student/logout', (req, res) => {
  const authHeader = req.headers['authorization'];
  let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : req.body.studentToken;
  if (token && activeStudentSessions.has(token)) {
    activeStudentSessions.delete(token);
  }
  res.json({ success: true, message: 'Student logged out successfully.' });
});

// ========================================================
// 3. STATISTICAL ANALYTICS & STUDENT DATABASE
// ========================================================

// GET All Students & Analytics
app.get('/api/students', (req, res) => {
  res.json(computeDetailedAnalytics());
});

// POST Add New Student (Faculty Roster Management)
app.post('/api/students', (req, res) => {
  const { rollNo, name, email, password, section, semester, initialAttended, initialTotal } = req.body;
  if (!rollNo || !name) {
    return res.status(400).json({ success: false, message: 'Roll Number and Full Name are required.' });
  }

  const cleanRoll = rollNo.trim().toUpperCase();
  if (studentsDatabase.some(s => s.rollNo === cleanRoll)) {
    return res.status(409).json({ success: false, message: `Student with Roll No ${cleanRoll} already exists in class.` });
  }

  const baselineClasses = Number(initialTotal) >= 0 ? Number(initialTotal) : (studentsDatabase.length > 0 ? studentsDatabase[0].totalClasses : 0);
  const attendedCount = Number(initialAttended) >= 0 ? Number(initialAttended) : baselineClasses;

  const newStudent = {
    rollNo: cleanRoll,
    name: name.trim(),
    email: (email || `${cleanRoll.toLowerCase()}@niet.co.in`).trim(),
    password: (password || 'student123').trim(),
    department: 'CSE',
    semester: semester || 'V',
    section: section || 'A',
    attendedClasses: attendedCount,
    totalClasses: baselineClasses,
    approvedLeaveClasses: 0,
    boundDeviceId: null,
    attendanceHistory: []
  };

  studentsDatabase.push(newStudent);
  const metrics = computeDetailedAnalytics();
  broadcastSse('roster_updated', metrics);

  res.status(201).json({ success: true, student: newStudent, metrics });
});

// POST Bulk Import Students
app.post('/api/students/bulk-import', (req, res) => {
  const { csvData, studentsList } = req.body;
  let importedCount = 0;

  if (Array.isArray(studentsList)) {
    studentsList.forEach(s => {
      const cleanRoll = s.rollNo.trim().toUpperCase();
      if (!studentsDatabase.some(existing => existing.rollNo === cleanRoll)) {
        studentsDatabase.push({
          rollNo: cleanRoll,
          name: s.name.trim(),
          email: s.email || `${cleanRoll.toLowerCase()}@niet.co.in`,
          password: s.password || 'student123',
          department: 'CSE',
          semester: 'V',
          section: s.section || 'A',
          attendedClasses: s.attendedClasses || 0,
          totalClasses: s.totalClasses || 0,
          approvedLeaveClasses: 0,
          boundDeviceId: null,
          attendanceHistory: []
        });
        importedCount++;
      }
    });
  } else if (csvData && typeof csvData === 'string') {
    const lines = csvData.split('\n');
    lines.forEach(line => {
      const parts = line.split(',').map(p => p.trim());
      if (parts.length >= 2 && parts[0] && parts[1] && !parts[0].toLowerCase().includes('roll')) {
        const cleanRoll = parts[0].toUpperCase();
        if (!studentsDatabase.some(existing => existing.rollNo === cleanRoll)) {
          studentsDatabase.push({
            rollNo: cleanRoll,
            name: parts[1],
            email: parts[2] || `${cleanRoll.toLowerCase()}@niet.co.in`,
            password: 'student123',
            department: 'CSE',
            semester: 'V',
            section: 'A',
            attendedClasses: 0,
            totalClasses: 0,
            approvedLeaveClasses: 0,
            boundDeviceId: null,
            attendanceHistory: []
          });
          importedCount++;
        }
      }
    });
  }

  const metrics = computeDetailedAnalytics();
  broadcastSse('roster_updated', metrics);
  res.json({ success: true, message: `Successfully imported ${importedCount} students into course roster.`, metrics });
});

// GET Individual Student History Card
app.get('/api/students/:rollNo/history', (req, res) => {
  const cleanRoll = req.params.rollNo.trim().toUpperCase();
  const student = studentsDatabase.find(s => s.rollNo === cleanRoll);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found.' });
  }

  const leaves = student.approvedLeaveClasses || 0;
  const effective = Math.max(0, student.totalClasses - leaves);
  const pct = student.totalClasses > 0 ? (effective > 0 ? Number(((student.attendedClasses / effective) * 100).toFixed(1)) : 100.0) : 0;
  res.json({
    rollNo: student.rollNo,
    name: student.name,
    email: student.email,
    percentage: pct,
    attendedClasses: student.attendedClasses,
    totalClasses: student.totalClasses,
    approvedLeaveClasses: leaves,
    effectiveClasses: effective,
    history: student.attendanceHistory
  });
});

// ========================================================
// 4. STUDENT LEAVE & EXCUSE REQUESTS
// ========================================================

// GET All Leave Requests
app.get('/api/class/leave-requests', (req, res) => {
  res.json({ requests: leaveRequests });
});

// POST Student Submit Leave Request
app.post('/api/student/leave-request', (req, res) => {
  const student = getAuthenticatedStudent(req);
  if (!student) {
    return res.status(401).json({ success: false, message: 'Student login required to submit leave request.' });
  }

  const { type, date, reason } = req.body;
  if (!type || !reason) {
    return res.status(400).json({ success: false, message: 'Leave type and reason are required.' });
  }

  const newReq = {
    id: 'REQ-' + Math.floor(100 + Math.random() * 900),
    rollNo: student.rollNo,
    name: student.name,
    type: type.trim(),
    date: date || new Date().toISOString().split('T')[0],
    reason: reason.trim(),
    status: 'PENDING',
    submittedAt: new Date().toLocaleString()
  };

  leaveRequests.unshift(newReq);
  broadcastSse('leave_request_submitted', newReq);
  res.status(201).json({ success: true, message: 'Leave application submitted to Mr. Aryan Rana for academic review.', request: newReq });
});

// POST Faculty Review Leave Request (Approve / Reject)
app.post('/api/class/leave-requests/:id/review', (req, res) => {
  const reqId = req.params.id;
  const { action } = req.body;
  const request = leaveRequests.find(r => r.id === reqId);

  if (!request) {
    return res.status(404).json({ success: false, message: 'Leave request not found.' });
  }

  const todayStr = new Date().toISOString().split('T')[0];

  if (action === 'APPROVE') {
    request.status = 'APPROVED';
    request.reviewedAt = new Date().toLocaleString();

    const student = studentsDatabase.find(s => s.rollNo === request.rollNo);
    if (student) {
      // If a class session is currently active and today matches the request date:
      if (activeClassSession && activeClassSession.status === 'IN_PROGRESS' && request.date === todayStr) {
        if (!activeClassSession.onLeaveStudents) activeClassSession.onLeaveStudents = [];
        if (!activeClassSession.onLeaveStudents.some(l => l.rollNo === student.rollNo)) {
          activeClassSession.onLeaveStudents.push({
            rollNo: student.rollNo,
            name: student.name,
            type: request.type,
            reason: request.reason,
            leaveId: request.id
          });
          markedRollsThisSession.add(student.rollNo);
        }
      }

      // If student has an ABSENT entry in attendanceHistory for this date, convert it to EXCUSED and exempt it:
      const existingHistoryIndex = student.attendanceHistory.findIndex(h => h.date === request.date && h.status === 'ABSENT');
      if (existingHistoryIndex !== -1) {
        student.attendanceHistory[existingHistoryIndex].status = 'EXCUSED';
        student.attendanceHistory[existingHistoryIndex].topic += ` [Exempted Leave: ${request.type}]`;
        student.attendanceHistory[existingHistoryIndex].time = 'ON_LEAVE';
        student.approvedLeaveClasses = (student.approvedLeaveClasses || 0) + 1;
      }
    }
  } else {
    request.status = 'REJECTED';
    request.reviewedAt = new Date().toLocaleString();
  }

  const metrics = computeDetailedAnalytics();
  broadcastSse('roster_updated', metrics);
  if (activeClassSession && activeClassSession.status === 'IN_PROGRESS') {
    broadcastSse('class_roster_updated', {
      onLeaveCount: (activeClassSession.onLeaveStudents || []).length,
      presentCount: activeClassSession.presentStudents.length,
      onLeaveStudents: activeClassSession.onLeaveStudents
    });
  }
  res.json({ success: true, message: `Leave request ${request.id} marked as ${request.status}`, request });
});

// ========================================================
// 5. CLASS SESSION & SECURE ONE-TIME QR ATTENDANCE
// ========================================================

// POST Start Class Session
app.post('/api/class/start', (req, res) => {
  const { topic } = req.body;
  const teacherClientIp = getClientIp(req);

  if (activeClassSession && activeClassSession.status === 'IN_PROGRESS') {
    return res.status(400).json({
      success: false,
      message: `A class session is already in progress: "${activeClassSession.topic}"`
    });
  }

  markedRollsThisSession.clear();
  deviceRegistry.clear();

  const todayStr = new Date().toISOString().split('T')[0];

  // LEAVE EXEMPTION MECHANISM:
  // Pre-load all students who have approved leave for today's date!
  const approvedLeavesToday = leaveRequests.filter(r => r.status === 'APPROVED' && r.date === todayStr);
  const onLeaveStudents = [];

  approvedLeavesToday.forEach(r => {
    const st = studentsDatabase.find(s => s.rollNo === r.rollNo);
    if (st && !onLeaveStudents.some(item => item.rollNo === st.rollNo)) {
      onLeaveStudents.push({
        rollNo: st.rollNo,
        name: st.name,
        type: r.type,
        reason: r.reason,
        leaveId: r.id
      });
      // Pre-mark roll number so they are automatically recorded as ON_LEAVE and not absent
      markedRollsThisSession.add(st.rollNo);
    }
  });

  const sessionId = 'LEC-' + Date.now().toString(36).toUpperCase();
  activeClassSession = {
    id: sessionId,
    topic: topic ? topic.trim() : 'Unit 3: Object-Oriented Polymorphism & Strategy Patterns',
    status: 'IN_PROGRESS',
    startTime: new Date().toLocaleTimeString('en-US', { hour12: false }),
    startTimeEpoch: Date.now(),
    hostIp: SERVER_HOST_IP,
    teacherClientIp: teacherClientIp, // The real detected client IP of the teacher
    subnetMask: '255.255.255.0',
    strictIpCheck: true,
    singleDeviceLock: true,
    requireStudentAuth: true,
    qrState: {
      isActive: false,
      token: null,
      durationSeconds: 20,
      issuedAt: 0,
      expiresAt: 0,
      qrDataUrl: '',
      studentUrl: ''
    },
    presentStudents: [],
    onLeaveStudents: onLeaveStudents,
    blockedAttempts: []
  };

  broadcastSse('class_started', activeClassSession);
  res.json({
    success: true,
    message: `Class session started. ${onLeaveStudents.length} student(s) on approved leave pre-marked as excused.`,
    session: activeClassSession
  });
});

// POST Toggle Security Strictness (IP Check, Device Lock)
app.post('/api/class/config-security', (req, res) => {
  if (!activeClassSession) {
    return res.status(400).json({ success: false, message: 'No active class session.' });
  }

  const { strictIpCheck, singleDeviceLock } = req.body;
  if (typeof strictIpCheck === 'boolean') activeClassSession.strictIpCheck = strictIpCheck;
  if (typeof singleDeviceLock === 'boolean') activeClassSession.singleDeviceLock = singleDeviceLock;

  res.json({ success: true, activeClassSession });
});

// POST Generate Dynamic QR Code (Strict ONE-TIME, NO simultaneous generation)
app.post('/api/class/generate-qr', async (req, res) => {
  if (!activeClassSession || activeClassSession.status !== 'IN_PROGRESS') {
    return res.status(400).json({
      success: false,
      message: 'No active class session. Please click "Start Class" before taking attendance.'
    });
  }

  const now = Date.now();

  // Enforce single active QR code (No simultaneous generation)
  if (activeClassSession.qrState.isActive && now < activeClassSession.qrState.expiresAt) {
    const remaining = Math.ceil((activeClassSession.qrState.expiresAt - now) / 1000);
    return res.status(409).json({
      success: false,
      code: 'SIMULTANEOUS_GENERATION_BLOCKED',
      message: `A QR code is already actively ticking down (${remaining}s remaining). Simultaneous QR generation is strictly blocked to prevent race conditions and proxy loopholes.`
    });
  }

  const { durationSeconds } = req.body;
  const duration = [10, 20, 30].includes(Number(durationSeconds)) ? Number(durationSeconds) : 20;

  // Update teacher client IP on QR generation
  activeClassSession.teacherClientIp = getClientIp(req);

  const nonce = crypto.randomBytes(8).toString('hex');
  const secret = crypto.randomBytes(16).toString('hex');
  const token = crypto.createHmac('sha256', secret)
    .update(`${activeClassSession.id}:${now}:${nonce}`)
    .digest('hex')
    .substring(0, 16);

  const expiresAt = now + (duration * 1000);

  // RENDER COMPATIBLE URL: Automatically detects if on Render (https) or Local (http)
  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers.host || `${SERVER_HOST_IP}:${PORT}`;
  const studentUrl = `${protocol}://${host}/student.html?session=${activeClassSession.id}&token=${token}&exp=${expiresAt}&sec=${duration}`;

  let qrDataUrl = '';
  try {
    qrDataUrl = await qrcode.toDataURL(studentUrl, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 320,
      color: { dark: '#09090b', light: '#ffffff' }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to generate QR: ' + err.message });
  }

  activeClassSession.qrState = {
    isActive: true,
    token: token,
    durationSeconds: duration,
    issuedAt: now,
    expiresAt: expiresAt,
    qrDataUrl: qrDataUrl,
    studentUrl: studentUrl
  };

  broadcastSse('qr_generated', {
    sessionId: activeClassSession.id,
    ...activeClassSession.qrState
  });

  res.json({
    success: true,
    message: `Dynamic attendance QR code generated (valid for ${duration}s)`,
    qrState: activeClassSession.qrState
  });
});

// POST Cancel Active QR
app.post('/api/class/cancel-qr', (req, res) => {
  if (activeClassSession && activeClassSession.qrState) {
    activeClassSession.qrState.isActive = false;
    activeClassSession.qrState.expiresAt = Date.now();
    broadcastSse('qr_cancelled', { sessionId: activeClassSession.id });
  }
  res.json({ success: true, message: 'Active QR code expired.' });
});

// POST Manual Attendance Override
app.post('/api/class/manual-override', (req, res) => {
  if (!activeClassSession || activeClassSession.status !== 'IN_PROGRESS') {
    return res.status(400).json({ success: false, message: 'No active lecture session to override.' });
  }

  const { rollNo, reason } = req.body;
  const cleanRoll = rollNo ? rollNo.trim().toUpperCase() : '';
  const student = studentsDatabase.find(s => s.rollNo === cleanRoll);

  if (!student) {
    return res.status(404).json({ success: false, message: 'Student roll number not found in course roster.' });
  }

  if (markedRollsThisSession.has(cleanRoll)) {
    return res.status(409).json({ success: false, message: 'Student is already marked present for this session.' });
  }

  markedRollsThisSession.add(cleanRoll);

  const entry = {
    receiptId: 'OVR-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
    rollNo: cleanRoll,
    name: student.name,
    time: new Date().toLocaleTimeString('en-US', { hour12: false }),
    clientIp: 'FACULTY_OVERRIDE',
    deviceFingerprint: 'faculty_auth',
    overrideReason: reason || 'Approved Medical / OD'
  };

  activeClassSession.presentStudents.push(entry);

  broadcastSse('attendance_marked', {
    entry,
    presentCount: activeClassSession.presentStudents.length,
    totalEnrolled: studentsDatabase.length
  });

  res.json({ success: true, message: `Manual attendance marked for ${student.name} (${cleanRoll})`, entry });
});

// POST End Class Session
app.post('/api/class/end', (req, res) => {
  if (!activeClassSession || activeClassSession.status !== 'IN_PROGRESS') {
    return res.status(400).json({ success: false, message: 'No active class session to end' });
  }

  activeClassSession.status = 'COMPLETED';
  activeClassSession.endTime = new Date().toLocaleTimeString('en-US', { hour12: false });
  if (activeClassSession.qrState) {
    activeClassSession.qrState.isActive = false;
  }

  const presentRolls = new Set(activeClassSession.presentStudents.map(p => p.rollNo));
  const leaveMap = new Map((activeClassSession.onLeaveStudents || []).map(l => [l.rollNo, l]));
  const todayStr = new Date().toISOString().split('T')[0];

  studentsDatabase.forEach(s => {
    s.totalClasses += 1;
    const wasPresent = presentRolls.has(s.rollNo);
    const wasOnLeave = leaveMap.has(s.rollNo);

    if (wasPresent) {
      s.attendedClasses += 1;
      s.attendanceHistory.unshift({
        date: todayStr,
        topic: activeClassSession.topic,
        status: 'VERIFIED',
        time: activeClassSession.presentStudents.find(p => p.rollNo === s.rollNo)?.time || '10:00:00',
        clientIp: activeClassSession.presentStudents.find(p => p.rollNo === s.rollNo)?.clientIp || '127.0.0.1'
      });
    } else if (wasOnLeave) {
      // CRITICAL LEAVE EXEMPTION:
      // An approved leave increments approvedLeaveClasses alongside totalClasses,
      // so effectiveClasses (totalClasses - approvedLeaveClasses) remains identical.
      // Therefore, the student's attendance percentage does NOT decrease!
      s.approvedLeaveClasses = (s.approvedLeaveClasses || 0) + 1;
      const leaveData = leaveMap.get(s.rollNo);
      s.attendanceHistory.unshift({
        date: todayStr,
        topic: `${activeClassSession.topic} [Exempted: ${leaveData ? leaveData.type : 'Approved Leave'}]`,
        status: 'EXCUSED',
        time: 'ON_LEAVE',
        clientIp: 'EXEMPTED_APPROVED_LEAVE'
      });
    } else {
      s.attendanceHistory.unshift({
        date: todayStr,
        topic: activeClassSession.topic,
        status: 'ABSENT',
        time: '--',
        clientIp: '--'
      });
    }
  });

  historicalLectures.push({
    lecNo: historicalLectures.length + 1,
    date: todayStr,
    topic: activeClassSession.topic,
    presentCount: presentRolls.size,
    onLeaveCount: leaveMap.size,
    totalEnrolled: studentsDatabase.length,
    pct: studentsDatabase.length > 0 ? Number(((presentRolls.size / studentsDatabase.length) * 100).toFixed(1)) : 0
  });

  const updatedMetrics = computeDetailedAnalytics();
  broadcastSse('class_ended', {
    session: activeClassSession,
    metrics: updatedMetrics
  });

  res.json({
    success: true,
    message: `Lecture completed. Attendance finalized: ${presentRolls.size} present, ${leaveMap.size} on approved leave, ${studentsDatabase.length - presentRolls.size - leaveMap.size} absent out of ${studentsDatabase.length} students.`,
    session: activeClassSession,
    metrics: updatedMetrics
  });
});

// GET Active Class Session Details
app.get('/api/class/active', (req, res) => {
  if (!activeClassSession) {
    return res.json({ active: false, session: null });
  }

  const presentSet = new Set(activeClassSession.presentStudents.map(p => p.rollNo));
  const leaveMap = new Map((activeClassSession.onLeaveStudents || []).map(l => [l.rollNo, l]));

  const fullRosterStatus = studentsDatabase.map(s => {
    const isPres = presentSet.has(s.rollNo);
    const isLeave = leaveMap.has(s.rollNo);
    return {
      rollNo: s.rollNo,
      name: s.name,
      isPresent: isPres,
      isOnLeave: isLeave,
      status: isPres ? 'PRESENT' : (isLeave ? 'ON_LEAVE' : 'ABSENT'),
      leaveInfo: isLeave ? leaveMap.get(s.rollNo) : null,
      record: activeClassSession.presentStudents.find(p => p.rollNo === s.rollNo) || null
    };
  });

  const now = Date.now();
  const isQrStillValid = activeClassSession.qrState.isActive && (now < activeClassSession.qrState.expiresAt);
  const remainingSeconds = isQrStillValid ? Math.ceil((activeClassSession.qrState.expiresAt - now) / 1000) : 0;

  res.json({
    active: true,
    session: {
      ...activeClassSession,
      isQrStillValid,
      remainingSeconds,
      presentCount: activeClassSession.presentStudents.length,
      onLeaveCount: (activeClassSession.onLeaveStudents || []).length,
      totalEnrolled: studentsDatabase.length,
      onLeaveStudents: activeClassSession.onLeaveStudents || [],
      roster: fullRosterStatus
    }
  });
});

// ========================================================
// 6. CORE ATTENDANCE MARKING (STRICT STUDENT AUTH REQUIRED)
// ========================================================

app.post('/api/attendance/mark', (req, res) => {
  const now = Date.now();
  const { token, clientIpOverride, deviceFingerprint } = req.body;

  if (!activeClassSession || activeClassSession.status !== 'IN_PROGRESS') {
    return res.status(400).json({
      success: false,
      code: 'NO_ACTIVE_CLASS',
      message: 'No lecture class is currently in session. Please wait for Mr. Aryan Rana to start the class.'
    });
  }

  const detectedIp = clientIpOverride ? normalizeIp(clientIpOverride) : getClientIp(req);

  // CRITICAL CHECK: STUDENT AUTHENTICATION
  const authenticatedStudent = getAuthenticatedStudent(req);
  if (!authenticatedStudent) {
    const blockedLog = logSecurityAudit('ANONYMOUS', 'GUEST', detectedIp, deviceFingerprint, 'BLOCKED', 'STUDENT_LOGIN_REQUIRED');
    broadcastSse('attendance_attempt', blockedLog);
    return res.status(401).json({
      success: false,
      code: 'STUDENT_LOGIN_REQUIRED',
      message: 'Authentication Required: You must log into your registered student account to scan the QR code and submit attendance.'
    });
  }

  const cleanRoll = authenticatedStudent.rollNo;
  const studentDisplayName = authenticatedStudent.name;
  const fp = deviceFingerprint || 'fp_device_' + detectedIp;

  // LEAVE CHECK & DUPLICATE CHECK:
  if (markedRollsThisSession.has(cleanRoll)) {
    // Check if pre-marked because student is on approved leave
    if (activeClassSession.onLeaveStudents && activeClassSession.onLeaveStudents.some(l => l.rollNo === cleanRoll)) {
      const leaveInfo = activeClassSession.onLeaveStudents.find(l => l.rollNo === cleanRoll);
      return res.json({
        success: true,
        code: 'STUDENT_ON_APPROVED_LEAVE',
        message: `You are on approved leave (${leaveInfo.type}) for today's lecture. This session is officially exempted and will not count against your attendance.`,
        data: {
          receiptId: 'EXEMPT-' + cleanRoll,
          rollNo: cleanRoll,
          name: studentDisplayName,
          status: 'EXCUSED_LEAVE',
          sessionTopic: activeClassSession.topic,
          timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
          verifiedIp: detectedIp
        }
      });
    }

    const blockedLog = logSecurityAudit(cleanRoll, studentDisplayName, detectedIp, fp, 'BLOCKED', 'DUPLICATE_ROLL_NUMBER');
    broadcastSse('attendance_attempt', blockedLog);
    return res.status(409).json({
      success: false,
      code: 'DUPLICATE_ROLL_NUMBER',
      message: `Roll number ${cleanRoll} is already marked present for today's lecture.`
    });
  }

  // SECURITY CHECK 2: Token Validity (10s, 20s, 30s)
  if (!activeClassSession.qrState.isActive || !token || token !== activeClassSession.qrState.token) {
    const blockedLog = logSecurityAudit(cleanRoll, studentDisplayName, detectedIp, fp, 'BLOCKED', 'TOKEN_EXPIRED_OR_INVALID');
    broadcastSse('attendance_attempt', blockedLog);
    return res.status(400).json({
      success: false,
      code: 'TOKEN_EXPIRED_OR_INVALID',
      message: 'Scanned QR token has expired or is invalid. Please scan the current live QR on the projector screen.'
    });
  }

  if (now > activeClassSession.qrState.expiresAt) {
    activeClassSession.qrState.isActive = false;
    const blockedLog = logSecurityAudit(cleanRoll, studentDisplayName, detectedIp, fp, 'BLOCKED', 'TOKEN_LIFETIME_EXCEEDED');
    broadcastSse('attendance_attempt', blockedLog);
    return res.status(400).json({
      success: false,
      code: 'TOKEN_LIFETIME_EXCEEDED',
      message: `QR code validity window (${activeClassSession.qrState.durationSeconds}s) expired before submission.`
    });
  }

  // SECURITY CHECK 3: IP Match (Works in cloud deployment on Render AND locally)
  if (activeClassSession.strictIpCheck) {
    const teacherIp = activeClassSession.teacherClientIp || activeClassSession.hostIp;
    const inSameSubnetOrIp = isSameSubnet(detectedIp, teacherIp, activeClassSession.subnetMask);
    if (!inSameSubnetOrIp) {
      const blockedLog = logSecurityAudit(cleanRoll, studentDisplayName, detectedIp, fp, 'BLOCKED', 'IP_SUBNET_MISMATCH');
      broadcastSse('attendance_attempt', blockedLog);
      return res.status(403).json({
        success: false,
        code: 'IP_SUBNET_MISMATCH',
        message: `Proxy detected: Your device IP (${detectedIp}) does not match the teacher's classroom network (${teacherIp}). Please connect to classroom Wi-Fi/Hotspot.`
      });
    }
  }

  // SECURITY CHECK 4: Single Device Lock
  if (activeClassSession.singleDeviceLock && deviceRegistry.has(fp)) {
    const previousRoll = deviceRegistry.get(fp);
    if (previousRoll !== cleanRoll) {
      const blockedLog = logSecurityAudit(cleanRoll, studentDisplayName, detectedIp, fp, 'BLOCKED', 'DEVICE_ALREADY_USED_FOR_ANOTHER_STUDENT');
      broadcastSse('attendance_attempt', blockedLog);
      return res.status(403).json({
        success: false,
        code: 'DEVICE_ALREADY_USED_FOR_ANOTHER_STUDENT',
        message: `Device proxy blocked: This physical phone/browser has already submitted attendance for Roll No: ${previousRoll}.`
      });
    }
  }

  // ALL CHECKS PASSED: Mark Present!
  markedRollsThisSession.add(cleanRoll);
  deviceRegistry.set(fp, cleanRoll);

  const receiptId = 'ATT-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const timeStr = new Date().toLocaleTimeString('en-US', { hour12: false });

  const presentEntry = {
    receiptId,
    rollNo: cleanRoll,
    name: studentDisplayName,
    time: timeStr,
    clientIp: detectedIp,
    deviceFingerprint: fp.substring(0, 10) + '...'
  };

  activeClassSession.presentStudents.push(presentEntry);

  const verifiedLog = logSecurityAudit(cleanRoll, studentDisplayName, detectedIp, fp, 'VERIFIED', 'OK');
  broadcastSse('attendance_marked', {
    entry: presentEntry,
    presentCount: activeClassSession.presentStudents.length,
    totalEnrolled: studentsDatabase.length
  });

  return res.json({
    success: true,
    code: 'ATTENDANCE_CONFIRMED',
    message: 'Attendance verified and recorded successfully.',
    data: {
      receiptId,
      rollNo: cleanRoll,
      name: studentDisplayName,
      timestamp: timeStr,
      verifiedIp: detectedIp,
      course: `${TEACHER.courseCode} - ${TEACHER.courseName}`,
      sessionTopic: activeClassSession.topic
    }
  });
});

function logSecurityAudit(rollNo, name, ip, fingerprint, status, reason) {
  const record = {
    id: 'SEC-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
    rollNo,
    name,
    clientIp: ip,
    deviceFingerprint: fingerprint ? fingerprint.substring(0, 10) + '...' : 'none',
    status,
    reason,
    timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
    epoch: Date.now()
  };
  securityAuditLogs.unshift(record);
  if (securityAuditLogs.length > 100) securityAuditLogs.pop();
  return record;
}

// GET Security Audit Logs
app.get('/api/security/audit-logs', (req, res) => {
  res.json({ logs: securityAuditLogs });
});

// GET Digital Exam Hall Ticket
app.get('/api/student/:rollNo/hall-ticket', (req, res) => {
  const cleanRoll = req.params.rollNo.trim().toUpperCase();
  const student = studentsDatabase.find(s => s.rollNo === cleanRoll);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student record not found.' });
  }

  const leaves = student.approvedLeaveClasses || 0;
  const effective = Math.max(0, student.totalClasses - leaves);
  const pct = student.totalClasses > 0 ? (effective > 0 ? Number(((student.attendedClasses / effective) * 100).toFixed(1)) : 100.0) : 0;
  const isEligible = pct >= 75.0;

  res.json({
    university: 'NIET (Noida Institute of Engineering and Technology)',
    faculty: TEACHER.name,
    course: `${TEACHER.courseCode} - ${TEACHER.courseName}`,
    student: {
      rollNo: student.rollNo,
      name: student.name,
      department: student.department,
      semester: student.semester,
      section: student.section,
      attended: student.attendedClasses,
      total: student.totalClasses,
      approvedLeaves: leaves,
      effectiveTotal: effective,
      percentage: pct,
      isEligible,
      clearanceStatus: isEligible ? 'CLEARED FOR FINAL PRACTICAL EXAM' : 'DETAINED - SHORTAGE OF ATTENDANCE',
      generatedOn: new Date().toLocaleString()
    }
  });
});

// SIMULATOR ENDPOINT (For Practical Viva Evaluation)
app.post('/api/simulate', async (req, res) => {
  const { type } = req.body;

  if (!activeClassSession || activeClassSession.status !== 'IN_PROGRESS') {
    activeClassSession = {
      id: 'LEC-SIM-' + Date.now().toString(36).toUpperCase(),
      topic: 'Unit 3: Object-Oriented Polymorphism & Strategy Patterns',
      status: 'IN_PROGRESS',
      startTime: new Date().toLocaleTimeString('en-US', { hour12: false }),
      startTimeEpoch: Date.now(),
      hostIp: SERVER_HOST_IP,
      teacherClientIp: SERVER_HOST_IP,
      subnetMask: '255.255.255.0',
      strictIpCheck: true,
      singleDeviceLock: true,
      requireStudentAuth: true,
      qrState: { isActive: false, token: null, durationSeconds: 20, issuedAt: 0, expiresAt: 0, qrDataUrl: '', studentUrl: '' },
      presentStudents: [],
      blockedAttempts: []
    };
  }

  if (!activeClassSession.qrState.isActive || Date.now() > activeClassSession.qrState.expiresAt) {
    const token = crypto.randomBytes(8).toString('hex');
    activeClassSession.qrState = {
      isActive: true,
      token: token,
      durationSeconds: 20,
      issuedAt: Date.now(),
      expiresAt: Date.now() + 20000,
      qrDataUrl: '',
      studentUrl: ''
    };
  }

  const tokenToUse = activeClassSession.qrState.token;
  let testRoll = '23BCS101';
  let simStudent = studentsDatabase.find(s => !markedRollsThisSession.has(s.rollNo));

  if (!simStudent) {
    // If database is empty, create a temporary simulation student
    simStudent = {
      rollNo: '23BCS101',
      name: 'Sample Student',
      email: 'student@niet.co.in',
      department: 'CSE',
      semester: 'V',
      section: 'A',
      attendedClasses: 22,
      totalClasses: 25,
      boundDeviceId: null,
      attendanceHistory: []
    };
  }

  testRoll = simStudent.rollNo;
  const simToken = 'stu_sim_' + crypto.randomBytes(8).toString('hex');
  activeStudentSessions.set(simToken, simStudent);

  if (type === 'valid') {
    const fakeReq = {
      body: {
        studentToken: simToken,
        token: tokenToUse,
        clientIpOverride: SERVER_HOST_IP,
        deviceFingerprint: 'sim_device_' + testRoll
      },
      headers: { authorization: 'Bearer ' + simToken },
      socket: { remoteAddress: SERVER_HOST_IP }
    };
    return handleSimMark(fakeReq, res);
  } else if (type === 'no_login') {
    const fakeReq = {
      body: {
        token: tokenToUse,
        clientIpOverride: SERVER_HOST_IP,
        deviceFingerprint: 'sim_device_unauth'
      },
      headers: {},
      socket: { remoteAddress: SERVER_HOST_IP }
    };
    return handleSimMark(fakeReq, res);
  } else if (type === 'ip_mismatch') {
    const fakeReq = {
      body: {
        studentToken: simToken,
        token: tokenToUse,
        clientIpOverride: '49.36.142.88',
        deviceFingerprint: 'sim_device_remote'
      },
      headers: { authorization: 'Bearer ' + simToken },
      socket: { remoteAddress: '49.36.142.88' }
    };
    return handleSimMark(fakeReq, res);
  } else if (type === 'expired_token') {
    const fakeReq = {
      body: {
        studentToken: simToken,
        token: 'expired_token_hash_old',
        clientIpOverride: SERVER_HOST_IP,
        deviceFingerprint: 'sim_device_expired'
      },
      headers: { authorization: 'Bearer ' + simToken },
      socket: { remoteAddress: SERVER_HOST_IP }
    };
    return handleSimMark(fakeReq, res);
  } else if (type === 'device_duplicate') {
    const firstRoll = testRoll;
    markedRollsThisSession.add(firstRoll);
    deviceRegistry.set('phone_device_shared', firstRoll);

    const secondStudent = {
      rollNo: '23BCS999',
      name: 'Friend Student',
      email: 'friend@niet.co.in',
      department: 'CSE',
      semester: 'V',
      section: 'A',
      attendedClasses: 18,
      totalClasses: 25,
      boundDeviceId: null,
      attendanceHistory: []
    };
    const secondToken = 'stu_sim_friend_' + crypto.randomBytes(6).toString('hex');
    activeStudentSessions.set(secondToken, secondStudent);

    const fakeReq = {
      body: {
        studentToken: secondToken,
        token: tokenToUse,
        clientIpOverride: SERVER_HOST_IP,
        deviceFingerprint: 'phone_device_shared'
      },
      headers: { authorization: 'Bearer ' + secondToken },
      socket: { remoteAddress: SERVER_HOST_IP }
    };
    return handleSimMark(fakeReq, res);
  }

  res.status(400).json({ success: false, message: 'Unknown simulation type' });
});

function handleSimMark(req, res) {
  const fakeRes = {
    status: (code) => ({
      json: (data) => res.status(code).json(data)
    }),
    json: (data) => res.json(data)
  };
  app._router.handle({ method: 'POST', url: '/api/attendance/mark', ...req }, fakeRes);
}

// SSE Event Stream
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const clientId = Date.now() + Math.random().toString(36).substring(2);
  const client = { id: clientId, res };
  sseClients.push(client);

  res.write(`event: init\ndata: ${JSON.stringify({
    teacher: TEACHER,
    hostIp: SERVER_HOST_IP,
    activeSession: activeClassSession,
    metrics: computeDetailedAnalytics(),
    securityAudit: securityAuditLogs.slice(0, 10),
    leaveRequests: leaveRequests.slice(0, 5)
  })}\n\n`);

  req.on('close', () => {
    sseClients = sseClients.filter(c => c.id !== clientId);
  });
});

// CSV Export Endpoint
app.get('/api/attendance/export', (req, res) => {
  let csv = 'Roll Number,Student Name,Email,Department,Semester,Section,Attended Classes,Total Classes,Attendance %,Detention Status,Classes Needed for 75%,Safe Bunks Left\n';
  const metrics = computeDetailedAnalytics();
  metrics.students.forEach(s => {
    csv += `"${s.rollNo}","${s.name}","${s.email}","${s.department}","${s.semester}","${s.section}",${s.attendedClasses},${s.totalClasses},${s.percentage}%,${s.isDetentionRisk ? 'DETENTION RISK (<75%)' : 'SAFE'},${s.classesNeededFor75},${s.safeBunksAvailable}\n`;
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=Official_NIET_Attendance_Report_${TEACHER.courseCode}.csv`);
  res.send(csv);
});

// Current Token Helper
app.get('/api/session/current', (req, res) => {
  const now = Date.now();
  const isQrStillValid = activeClassSession && activeClassSession.qrState && activeClassSession.qrState.isActive && (now < activeClassSession.qrState.expiresAt);
  res.json({
    active: !!activeClassSession,
    topic: activeClassSession ? activeClassSession.topic : null,
    currentToken: isQrStillValid ? activeClassSession.qrState.token : null,
    hostIp: SERVER_HOST_IP,
    expiresAt: isQrStillValid ? activeClassSession.qrState.expiresAt : 0
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`====================================================`);
  console.log(`SMART ATTENDANCE SYSTEM - NIET FACULTY & STUDENT PORTAL`);
  console.log(`Main Web Portal: http://localhost:${PORT}`);
  console.log(`Local Network:   http://${SERVER_HOST_IP}:${PORT}`);
  console.log(`Student Portal:  http://${SERVER_HOST_IP}:${PORT}/student.html`);
  console.log(`Faculty Login:   ${TEACHER.email} / ${TEACHER.password}`);
  console.log(`Faculty Name:    ${TEACHER.name} (${TEACHER.institution})`);
  console.log(`Students Status: Initialized with clean empty database`);
  console.log(`====================================================`);
});
