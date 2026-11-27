// Smart Attendance System - Faculty Portal Controller
// Modern Minimalist Design | Real-Time Live Sync | Strict Security Workflow

document.addEventListener('DOMContentLoaded', () => {
  // DOM References: Auth
  const authOverlay = document.getElementById('auth-overlay');
  const appDashboard = document.getElementById('app-dashboard');
  
  const btnRoleTeacher = document.getElementById('btn-role-teacher');
  const btnRoleStudent = document.getElementById('btn-role-student');
  const teacherLoginForm = document.getElementById('teacher-login-form');
  const studentLoginFormMain = document.getElementById('student-login-form-main');
  
  const teacherEmail = document.getElementById('teacher-email');
  const teacherPassword = document.getElementById('teacher-password');
  const btnFillTeacherCreds = document.getElementById('btn-fill-teacher-creds');
  
  const stuRollMain = document.getElementById('stu-roll-main');
  const stuPassMain = document.getElementById('stu-pass-main');
  const btnFillStudentCreds = document.getElementById('btn-fill-student-creds');

  const btnLogout = document.getElementById('btn-logout');
  const facultyName = document.getElementById('faculty-name');

  // DOM References: Navigation
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');

  // DOM References: Analytics & Metrics
  const metricClassAvg = document.getElementById('metric-class-avg');
  const metricTotalStudents = document.getElementById('metric-total-students');
  const metricDetentionCount = document.getElementById('metric-detention-count');
  const metricSafeCount = document.getElementById('metric-safe-count');
  const metricTotalClasses = document.getElementById('metric-total-classes');
  const detentionTableBody = document.getElementById('detention-table-body');
  const btnExportDetentionCsv = document.getElementById('btn-export-detention-csv');

  // Statistical Distribution Bar
  const distBarDistinction = document.getElementById('dist-bar-distinction');
  const distBarSafe = document.getElementById('dist-bar-safe');
  const distBarWarning = document.getElementById('dist-bar-warning');
  const distBarCritical = document.getElementById('dist-bar-critical');
  const distTotalBadge = document.getElementById('dist-total-badge');
  const legendDistCount = document.getElementById('legend-dist-count');
  const legendDistPct = document.getElementById('legend-dist-pct');
  const legendSafeCount = document.getElementById('legend-safe-count');
  const legendSafePct = document.getElementById('legend-safe-pct');
  const legendWarnCount = document.getElementById('legend-warn-count');
  const legendWarnPct = document.getElementById('legend-warn-pct');
  const legendCritCount = document.getElementById('legend-crit-count');
  const legendCritPct = document.getElementById('legend-crit-pct');
  const trendsTableBody = document.getElementById('trends-table-body');

  // DOM References: Roster
  const rosterTableBody = document.getElementById('roster-table-body');
  const studentSearchInput = document.getElementById('student-search-input');
  const btnOpenAddStudent = document.getElementById('btn-open-add-student');
  const modalAddStudent = document.getElementById('modal-add-student');
  const btnCancelAddStudent = document.getElementById('btn-cancel-add-student');
  const formAddStudent = document.getElementById('form-add-student');
  const newRoll = document.getElementById('new-roll');
  const newName = document.getElementById('new-name');
  const newEmail = document.getElementById('new-email');
  const newSection = document.getElementById('new-section');
  const newSemester = document.getElementById('new-semester');
  const newPass = document.getElementById('new-pass');

  // Bulk Import
  const btnOpenBulkImport = document.getElementById('btn-open-bulk-import');
  const modalBulkImport = document.getElementById('modal-bulk-import');
  const btnCancelBulk = document.getElementById('btn-cancel-bulk');
  const formBulkImport = document.getElementById('form-bulk-import');
  const bulkCsvText = document.getElementById('bulk-csv-text');

  // Leave Requests Queue
  const leaveRequestsTbody = document.getElementById('leave-requests-tbody');
  const pendingLeaveBadge = document.getElementById('pending-leave-badge');

  // History & Override Modals
  const modalHistory = document.getElementById('modal-history');
  const historyModalTitle = document.getElementById('history-modal-title');
  const historyModalSub = document.getElementById('history-modal-sub');
  const modalHistoryTbody = document.getElementById('modal-history-tbody');
  const btnCloseHistory = document.getElementById('btn-close-history');

  const modalOverride = document.getElementById('modal-override');
  const btnOpenOverrideModal = document.getElementById('btn-open-override-modal');
  const btnCancelOverride = document.getElementById('btn-cancel-override');
  const formOverride = document.getElementById('form-override');
  const overrideRoll = document.getElementById('override-roll');
  const overrideReason = document.getElementById('override-reason');

  // Security Audit
  const securityAuditTbody = document.getElementById('security-audit-tbody');

  // DOM References: Live Class Session
  const classLiveBadge = document.getElementById('class-live-badge');
  const classTopicTitle = document.getElementById('class-topic-title');
  const classTimingInfo = document.getElementById('class-timing-info');
  const btnStartClass = document.getElementById('btn-start-class');
  const btnOpenQrModal = document.getElementById('btn-open-qr-modal');
  const btnEndClass = document.getElementById('btn-end-class');
  const liveSessionContainer = document.getElementById('live-session-container');
  
  // QR & Countdown
  const qrFrameBox = document.getElementById('qr-frame-box');
  const qrImage = document.getElementById('qr-image');
  const qrPlaceholder = document.getElementById('qr-placeholder');
  const btnQuickGenerateQr = document.getElementById('btn-quick-generate-qr');
  const countdownWrapper = document.getElementById('countdown-wrapper');
  const liveCountdownSec = document.getElementById('live-countdown-sec');
  const liveProgressFill = document.getElementById('live-progress-fill');
  const btnCancelActiveQr = document.getElementById('btn-cancel-active-qr');
  const qrStatusIndicator = document.getElementById('qr-status-indicator');
  const liveHostIp = document.getElementById('live-host-ip');
  const liveTokenHash = document.getElementById('live-token-hash');

  // Live Attendance Ledger & Counter
  const livePresentCount = document.getElementById('live-present-count');
  const liveLeaveCount = document.getElementById('live-leave-count');
  const liveTotalEnrolled = document.getElementById('live-total-enrolled');
  const livePresentPercent = document.getElementById('live-present-percent');
  const liveRosterTbody = document.getElementById('live-roster-tbody');

  // Modal: QR Duration
  const modalQrDuration = document.getElementById('modal-qr-duration');
  const durationOpts = document.querySelectorAll('.duration-opt');
  const btnCancelQrModal = document.getElementById('btn-cancel-qr-modal');
  const btnConfirmGenerateQr = document.getElementById('btn-confirm-generate-qr');

  // Local State
  let selectedDuration = 20;
  let activeSessionData = null;
  let countdownInterval = null;
  let studentRosterCache = [];

  // ==========================================
  // 1. DUAL ROLE AUTHENTICATION
  // ==========================================
  
  if (btnRoleTeacher && btnRoleStudent) {
    btnRoleTeacher.addEventListener('click', () => {
      btnRoleTeacher.classList.add('active');
      btnRoleTeacher.style.background = 'var(--bg-primary)';
      btnRoleTeacher.style.color = 'var(--text-primary)';
      btnRoleStudent.classList.remove('active');
      btnRoleStudent.style.background = 'none';
      btnRoleStudent.style.color = 'var(--text-muted)';
      teacherLoginForm.style.display = 'block';
      studentLoginFormMain.style.display = 'none';
    });

    btnRoleStudent.addEventListener('click', () => {
      btnRoleStudent.classList.add('active');
      btnRoleStudent.style.background = 'var(--bg-primary)';
      btnRoleStudent.style.color = 'var(--text-primary)';
      btnRoleTeacher.classList.remove('active');
      btnRoleTeacher.style.background = 'none';
      btnRoleTeacher.style.color = 'var(--text-muted)';
      studentLoginFormMain.style.display = 'block';
      teacherLoginForm.style.display = 'none';
    });
  }

  if (btnFillTeacherCreds) {
    btnFillTeacherCreds.addEventListener('click', () => {
      teacherEmail.value = 'aryanrana@niet.co.in';
      teacherPassword.value = 'admin123';
    });
  }

  if (btnFillStudentCreds) {
    btnFillStudentCreds.addEventListener('click', () => {
      stuRollMain.value = '23BCS101';
      stuPassMain.value = 'student123';
    });
  }

  if (teacherLoginForm) {
    teacherLoginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await fetch('/api/auth/teacher/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: teacherEmail.value.trim(),
            password: teacherPassword.value.trim()
          })
        });
        const data = await res.json();
        if (data.success) {
          sessionStorage.setItem('faculty_authenticated', 'true');
          sessionStorage.setItem('faculty_name', data.teacher.name);
          showDashboard();
        } else {
          alert(data.message || 'Login failed');
        }
      } catch (err) {
        alert('Server connection error: ' + err.message);
      }
    });
  }

  if (studentLoginFormMain) {
    studentLoginFormMain.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await fetch('/api/auth/student/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rollNoOrEmail: stuRollMain.value.trim(),
            password: stuPassMain.value.trim()
          })
        });
        const data = await res.json();
        if (data.success) {
          sessionStorage.setItem('student_auth_token', data.studentToken);
          window.location.href = '/student.html';
        } else {
          alert(data.message || 'Student login failed');
        }
      } catch (err) {
        alert('Server error: ' + err.message);
      }
    });
  }

  if (sessionStorage.getItem('faculty_authenticated') === 'true') {
    showDashboard();
  }

  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      sessionStorage.removeItem('faculty_authenticated');
      authOverlay.style.display = 'flex';
      appDashboard.style.display = 'none';
    });
  }

  function showDashboard() {
    authOverlay.style.display = 'none';
    appDashboard.style.display = 'block';
    loadMetricsAndRoster();
    checkActiveSession();
    fetchLeaveRequests();
    fetchSecurityAuditLogs();
  }

  // ==========================================
  // 2. TAB NAVIGATION
  // ==========================================
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      tabBtns.forEach(b => b.classList.remove('active'));
      tabPanes.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const pane = document.getElementById('tab-' + target);
      if (pane) pane.classList.add('active');

      if (target === 'audit') fetchSecurityAuditLogs();
      if (target === 'leavereqs') fetchLeaveRequests();
    });
  });

  // ==========================================
  // 3. STATISTICAL DISTRIBUTION & ANALYTICS
  // ==========================================
  async function loadMetricsAndRoster() {
    try {
      const res = await fetch('/api/students');
      const data = await res.json();
      studentRosterCache = data.students || [];

      metricClassAvg.textContent = `${data.overallAverage}%`;
      metricTotalStudents.textContent = data.totalStudents;
      metricDetentionCount.textContent = data.detentionCount;
      metricSafeCount.textContent = data.safeCount;
      metricTotalClasses.textContent = data.totalClassesHeld;

      // Update 4-Tier Distribution Bar
      if (data.tierPercentages) {
        distBarDistinction.style.width = `${data.tierPercentages.distinction}%`;
        distBarSafe.style.width = `${data.tierPercentages.safe}%`;
        distBarWarning.style.width = `${data.tierPercentages.warning}%`;
        distBarCritical.style.width = `${data.tierPercentages.critical}%`;

        distTotalBadge.textContent = `${data.totalStudents} Students Enrolled`;

        legendDistCount.textContent = data.tiers.distinction;
        legendDistPct.textContent = `${data.tierPercentages.distinction}%`;

        legendSafeCount.textContent = data.tiers.safe;
        legendSafePct.textContent = `${data.tierPercentages.safe}%`;

        legendWarnCount.textContent = data.tiers.warning;
        legendWarnPct.textContent = `${data.tierPercentages.warning}%`;

        legendCritCount.textContent = data.tiers.critical;
        legendCritPct.textContent = `${data.tierPercentages.critical}%`;
      }

      renderDetentionTable(studentRosterCache);
      renderRosterTable(studentRosterCache);
      renderTrendsTable(data.trends || []);
    } catch (err) {
      console.error('Failed to load student metrics:', err);
    }
  }

  function renderDetentionTable(studentsList) {
    const atRiskStudents = studentsList.filter(s => s.isDetentionRisk);

    if (atRiskStudents.length === 0) {
      detentionTableBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 24px; color: var(--text-muted);">
            No students are currently at risk. All students exceed the 75% attendance threshold.
          </td>
        </tr>
      `;
      return;
    }

    detentionTableBody.innerHTML = atRiskStudents.map(s => {
      const statusBadge = s.status === 'CRITICAL'
        ? `<span class="badge danger">Critical (&lt; 65%)</span>`
        : `<span class="badge warn">At Risk (65-74.9%)</span>`;

      return `
        <tr>
          <td class="roll-code">${s.rollNo}</td>
          <td><strong>${s.name}</strong></td>
          <td style="color: var(--text-muted); font-size: 12px;">${s.email}</td>
          <td>
            ${s.attendedClasses} / ${s.effectiveClasses !== undefined ? s.effectiveClasses : s.totalClasses}
            ${s.approvedLeaveClasses > 0 ? `<div style="font-size: 10px; color: var(--accent-warn-text);">(${s.approvedLeaveClasses} leave${s.approvedLeaveClasses > 1 ? 's' : ''} exempted)</div>` : ''}
          </td>
          <td>
            <div class="mini-progress-wrapper">
              <div class="mini-track">
                <div class="mini-fill ${s.status === 'CRITICAL' ? 'danger' : 'warn'}" style="width: ${s.percentage}%;"></div>
              </div>
              <span style="font-family: var(--font-mono); font-weight: 700; font-size: 12px;">${s.percentage}%</span>
            </div>
          </td>
          <td>${statusBadge}</td>
          <td>
            <span style="font-family: var(--font-mono); font-weight: 700; color: var(--accent-blocked-text);">
              Must attend next ${s.classesNeededFor75} classes
            </span>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderTrendsTable(trends) {
    if (!trendsTableBody) return;
    trendsTableBody.innerHTML = trends.map(t => {
      const badge = t.pct >= 85 
        ? `<span class="badge safe">High Turnout</span>` 
        : t.pct >= 75 
        ? `<span class="badge verified">Normal</span>` 
        : `<span class="badge warn">Low Attendance</span>`;

      return `
        <tr>
          <td class="roll-code">LEC #${t.lecNo}</td>
          <td class="ip-tag">${t.date}</td>
          <td><strong>${t.topic}</strong></td>
          <td>${t.presentCount} / ${t.totalEnrolled}</td>
          <td style="font-family: var(--font-mono); font-weight: 700;">${t.pct}%</td>
          <td>${badge}</td>
        </tr>
      `;
    }).join('');
  }

  function renderRosterTable(studentsList) {
    const query = (studentSearchInput?.value || '').trim().toLowerCase();
    const filtered = studentsList.filter(s => 
      s.rollNo.toLowerCase().includes(query) || s.name.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
      rosterTableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 20px; color: var(--text-muted);">No students matching search</td></tr>`;
      return;
    }

    rosterTableBody.innerHTML = filtered.map(s => {
      const isDetention = s.isDetentionRisk;
      const statusBadge = isDetention 
        ? `<span class="badge danger">Detention Risk</span>` 
        : `<span class="badge safe">Exam Eligible</span>`;

      const fillClass = s.percentage < 65 ? 'danger' : s.percentage < 75 ? 'warn' : 'safe';

      return `
        <tr>
          <td class="roll-code">${s.rollNo}</td>
          <td><strong>${s.name}</strong></td>
          <td style="color: var(--text-muted); font-size: 12px;">${s.email}</td>
          <td>${s.section || 'A'}</td>
          <td>
            ${s.attendedClasses} / ${s.effectiveClasses !== undefined ? s.effectiveClasses : s.totalClasses}
            ${s.approvedLeaveClasses > 0 ? `<div style="font-size: 10px; color: var(--accent-warn-text); font-weight: 500;">(${s.approvedLeaveClasses} leave${s.approvedLeaveClasses > 1 ? 's' : ''} exempted)</div>` : ''}
          </td>
          <td>
            <div class="mini-progress-wrapper">
              <div class="mini-track">
                <div class="mini-fill ${fillClass}" style="width: ${s.percentage}%;"></div>
              </div>
              <span style="font-family: var(--font-mono); font-weight: 600; font-size: 12px;">${s.percentage}%</span>
            </div>
          </td>
          <td>${statusBadge}</td>
          <td>
            <div style="display: flex; gap: 4px;">
              <button class="btn btn-sm btn-view-history" data-roll="${s.rollNo}">History</button>
              <button class="btn btn-sm btn-quick-override" data-roll="${s.rollNo}">Override</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    document.querySelectorAll('.btn-view-history').forEach(b => {
      b.addEventListener('click', () => openStudentHistory(b.getAttribute('data-roll')));
    });

    document.querySelectorAll('.btn-quick-override').forEach(b => {
      b.addEventListener('click', () => {
        overrideRoll.value = b.getAttribute('data-roll');
        modalOverride.classList.add('active');
      });
    });
  }

  if (studentSearchInput) {
    studentSearchInput.addEventListener('input', () => {
      renderRosterTable(studentRosterCache);
    });
  }

  // Export CSV
  if (btnExportDetentionCsv) {
    btnExportDetentionCsv.addEventListener('click', () => {
      window.location.href = '/api/attendance/export';
    });
  }

  // ==========================================
  // 4. ADD STUDENT TO CLASS MODAL
  // ==========================================
  if (btnOpenAddStudent) {
    btnOpenAddStudent.addEventListener('click', () => {
      modalAddStudent.classList.add('active');
    });
  }
  if (btnCancelAddStudent) {
    btnCancelAddStudent.addEventListener('click', () => {
      modalAddStudent.classList.remove('active');
    });
  }

  if (formAddStudent) {
    formAddStudent.addEventListener('submit', async (e) => {
      e.preventDefault();
      const roll = newRoll.value.trim().toUpperCase();
      const name = newName.value.trim();
      const email = newEmail.value.trim();
      const section = newSection.value.trim() || 'A';
      const semester = newSemester.value.trim() || 'V';
      const password = newPass.value.trim() || 'student123';

      try {
        const res = await fetch('/api/students', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rollNo: roll, name, email, section, semester, password })
        });
        const data = await res.json();
        if (data.success) {
          modalAddStudent.classList.remove('active');
          formAddStudent.reset();
          loadMetricsAndRoster();
          alert(`Student ${name} (${roll}) enrolled successfully with password: ${password}`);
        } else {
          alert(data.message || 'Failed to add student');
        }
      } catch (err) {
        alert('Error: ' + err.message);
      }
    });
  }

  // Bulk Import
  if (btnOpenBulkImport) {
    btnOpenBulkImport.addEventListener('click', () => {
      modalBulkImport.classList.add('active');
    });
  }
  if (btnCancelBulk) {
    btnCancelBulk.addEventListener('click', () => {
      modalBulkImport.classList.remove('active');
    });
  }
  if (formBulkImport) {
    formBulkImport.addEventListener('submit', async (e) => {
      e.preventDefault();
      const csv = bulkCsvText.value.trim();
      try {
        const res = await fetch('/api/students/bulk-import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ csvData: csv })
        });
        const data = await res.json();
        if (data.success) {
          alert(data.message);
          modalBulkImport.classList.remove('active');
          formBulkImport.reset();
          loadMetricsAndRoster();
        } else {
          alert(data.message || 'Import failed');
        }
      } catch (err) {
        alert('Error: ' + err.message);
      }
    });
  }

  // ==========================================
  // 5. LEAVE REQUEST APPROVAL WORKFLOW
  // ==========================================
  async function fetchLeaveRequests() {
    try {
      const res = await fetch('/api/class/leave-requests');
      const data = await res.json();
      renderLeaveRequests(data.requests || []);
    } catch (err) {
      console.error('Failed to load leave requests:', err);
    }
  }

  function renderLeaveRequests(requests) {
    if (!leaveRequestsTbody) return;
    const pendingCount = requests.filter(r => r.status === 'PENDING').length;
    if (pendingLeaveBadge) {
      if (pendingCount > 0) {
        pendingLeaveBadge.style.display = 'inline-block';
        pendingLeaveBadge.textContent = pendingCount;
      } else {
        pendingLeaveBadge.style.display = 'none';
      }
    }

    if (requests.length === 0) {
      leaveRequestsTbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 24px;">No student leave applications in queue.</td></tr>`;
      return;
    }

    leaveRequestsTbody.innerHTML = requests.map(r => {
      const isPending = r.status === 'PENDING';
      const statusBadge = r.status === 'APPROVED' 
        ? `<span class="badge verified">Approved</span>` 
        : r.status === 'REJECTED' 
        ? `<span class="badge blocked">Rejected</span>` 
        : `<span class="badge warn">Pending Review</span>`;

      const actions = isPending ? `
        <div style="display: flex; gap: 4px;">
          <button class="btn btn-sm btn-primary btn-approve-leave" data-id="${r.id}">Approve</button>
          <button class="btn btn-sm btn-danger btn-reject-leave" data-id="${r.id}">Reject</button>
        </div>
      ` : `<span style="font-size: 11px; color: var(--text-muted);">Reviewed</span>`;

      return `
        <tr>
          <td class="roll-code">${r.id}</td>
          <td class="roll-code">${r.rollNo}</td>
          <td><strong>${r.name}</strong></td>
          <td><span class="badge" style="background: var(--bg-muted); border: 1px solid var(--border);">${r.type}</span></td>
          <td class="ip-tag">${r.date}</td>
          <td style="font-size: 12px; color: var(--text-secondary); max-width: 260px;">${r.reason}</td>
          <td>${statusBadge}</td>
          <td>${actions}</td>
        </tr>
      `;
    }).join('');

    document.querySelectorAll('.btn-approve-leave').forEach(b => {
      b.addEventListener('click', () => reviewLeaveRequest(b.getAttribute('data-id'), 'APPROVE'));
    });
    document.querySelectorAll('.btn-reject-leave').forEach(b => {
      b.addEventListener('click', () => reviewLeaveRequest(b.getAttribute('data-id'), 'REJECT'));
    });
  }

  async function reviewLeaveRequest(id, action) {
    try {
      const res = await fetch(`/api/class/leave-requests/${id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchLeaveRequests();
        loadMetricsAndRoster();
      }
    } catch (err) {
      alert('Error reviewing request: ' + err.message);
    }
  }

  // ==========================================
  // 6. VIEW STUDENT HISTORY & MANUAL OVERRIDE
  // ==========================================
  async function openStudentHistory(rollNo) {
    try {
      const res = await fetch(`/api/students/${rollNo}/history`);
      const data = await res.json();
      historyModalTitle.textContent = `${data.name} (${data.rollNo})`;
      historyModalSub.textContent = `Overall Attendance: ${data.percentage}% (${data.attendedClasses}/${data.totalClasses} classes)`;

      if (data.history && data.history.length > 0) {
        modalHistoryTbody.innerHTML = data.history.map(h => `
          <tr>
            <td class="ip-tag">${h.date}</td>
            <td><strong>${h.topic}</strong></td>
            <td>${h.status === 'VERIFIED' ? '<span class="badge verified">Present</span>' : '<span class="badge blocked">Absent</span>'}</td>
            <td class="ip-tag">${h.time}</td>
          </tr>
        `).join('');
      } else {
        modalHistoryTbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted); padding: 16px;">No recorded history</td></tr>`;
      }

      modalHistory.classList.add('active');
    } catch (err) {
      alert('Failed to load history: ' + err.message);
    }
  }

  if (btnCloseHistory) {
    btnCloseHistory.addEventListener('click', () => {
      modalHistory.classList.remove('active');
    });
  }

  if (btnOpenOverrideModal) {
    btnOpenOverrideModal.addEventListener('click', () => {
      modalOverride.classList.add('active');
    });
  }
  if (btnCancelOverride) {
    btnCancelOverride.addEventListener('click', () => {
      modalOverride.classList.remove('active');
    });
  }

  if (formOverride) {
    formOverride.addEventListener('submit', async (e) => {
      e.preventDefault();
      const roll = overrideRoll.value.trim().toUpperCase();
      const reason = overrideReason.value;

      try {
        const res = await fetch('/api/class/manual-override', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rollNo: roll, reason })
        });
        const data = await res.json();
        if (data.success) {
          modalOverride.classList.remove('active');
          formOverride.reset();
          alert(data.message);
          checkActiveSession();
        } else {
          alert(data.message);
        }
      } catch (err) {
        alert('Override error: ' + err.message);
      }
    });
  }

  // ==========================================
  // 7. LIVE CLASS SESSION WORKFLOW
  // ==========================================
  async function checkActiveSession() {
    try {
      const res = await fetch('/api/class/active');
      const data = await res.json();
      if (data.active && data.session) {
        applyActiveSession(data.session);
      } else {
        resetLiveSessionUI();
      }
    } catch (err) {
      console.error('Failed to check active class:', err);
    }
  }

  function applyActiveSession(session) {
    activeSessionData = session;
    liveSessionContainer.style.display = 'grid';

    classLiveBadge.textContent = 'LECTURE IN PROGRESS';
    classLiveBadge.style.background = 'var(--accent-verified-bg)';
    classLiveBadge.style.borderColor = 'var(--accent-verified-border)';
    classLiveBadge.style.color = 'var(--accent-verified-text)';

    classTopicTitle.textContent = session.topic;
    classTimingInfo.textContent = `Started at ${session.startTime} | Faculty: Mr. Aryan Rana (NIET) | Room Subnet: ${session.hostIp}/24`;

    btnStartClass.style.display = 'none';
    btnOpenQrModal.style.display = 'inline-flex';
    btnOpenOverrideModal.style.display = 'inline-flex';
    btnEndClass.style.display = 'inline-flex';

    if (liveHostIp) liveHostIp.textContent = session.hostIp;

    if (session.isQrStillValid && session.qrState && session.qrState.isActive) {
      displayActiveQr(session.qrState);
    } else {
      hideActiveQr();
    }

    renderLiveRoster(session.roster || []);
  }

  function resetLiveSessionUI() {
    activeSessionData = null;
    liveSessionContainer.style.display = 'none';

    classLiveBadge.textContent = 'NO ACTIVE CLASS';
    classLiveBadge.style.background = 'var(--bg-muted)';
    classLiveBadge.style.borderColor = 'var(--border)';
    classLiveBadge.style.color = 'var(--text-muted)';

    classTopicTitle.textContent = 'No lecture session currently running';
    classTimingInfo.textContent = 'Click "Start Class" to initiate a lecture session and open the dynamic QR attendance window.';

    btnStartClass.style.display = 'inline-flex';
    btnOpenQrModal.style.display = 'none';
    btnOpenOverrideModal.style.display = 'none';
    btnEndClass.style.display = 'none';

    hideActiveQr();
  }

  if (btnStartClass) {
    btnStartClass.addEventListener('click', async () => {
      const topic = prompt('Enter lecture topic for today:', 'Unit 4: Security Design Patterns & Bitwise Subnet Masks');
      if (topic === null) return;

      try {
        const res = await fetch('/api/class/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic: topic.trim() })
        });
        const data = await res.json();
        if (data.success) {
          checkActiveSession();
        } else {
          alert(data.message);
        }
      } catch (err) {
        alert('Error starting class: ' + err.message);
      }
    });
  }

  if (btnEndClass) {
    btnEndClass.addEventListener('click', async () => {
      if (!confirm('Are you sure you want to end this lecture? Attendance will be committed to student records.')) {
        return;
      }

      try {
        const res = await fetch('/api/class/end', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
          alert(data.message);
          resetLiveSessionUI();
          loadMetricsAndRoster();
          document.querySelector('[data-tab="analytics"]').click();
        }
      } catch (err) {
        alert('Error ending class: ' + err.message);
      }
    });
  }

  // ==========================================
  // 8. ONE-TIME DYNAMIC QR GENERATION
  // ==========================================
  if (btnOpenQrModal) btnOpenQrModal.addEventListener('click', openQrModal);
  if (btnQuickGenerateQr) btnQuickGenerateQr.addEventListener('click', openQrModal);

  function openQrModal() {
    modalQrDuration.classList.add('active');
  }

  if (btnCancelQrModal) {
    btnCancelQrModal.addEventListener('click', () => {
      modalQrDuration.classList.remove('active');
    });
  }

  durationOpts.forEach(opt => {
    opt.addEventListener('click', () => {
      durationOpts.forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      selectedDuration = parseInt(opt.getAttribute('data-sec'), 10);
    });
  });

  if (btnConfirmGenerateQr) {
    btnConfirmGenerateQr.addEventListener('click', async () => {
      btnConfirmGenerateQr.disabled = true;
      btnConfirmGenerateQr.textContent = 'Generating...';

      try {
        const res = await fetch('/api/class/generate-qr', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ durationSeconds: selectedDuration })
        });
        const data = await res.json();

        if (res.ok && data.success) {
          modalQrDuration.classList.remove('active');
          displayActiveQr(data.qrState);
        } else {
          alert(data.message || 'Failed to generate QR code');
        }
      } catch (err) {
        alert('Server error: ' + err.message);
      } finally {
        btnConfirmGenerateQr.disabled = false;
        btnConfirmGenerateQr.textContent = 'Start QR Window';
      }
    });
  }

  function displayActiveQr(qrState) {
    if (!qrState || !qrState.qrDataUrl) return;

    qrPlaceholder.style.display = 'none';
    qrFrameBox.style.display = 'block';
    countdownWrapper.style.display = 'block';

    qrImage.src = qrState.qrDataUrl;
    qrStatusIndicator.textContent = `ACTIVE (VALID ${qrState.durationSeconds}s)`;
    qrStatusIndicator.style.color = 'var(--accent-verified-text)';
    if (liveTokenHash) liveTokenHash.textContent = qrState.token;

    startQrCountdown(qrState.expiresAt, qrState.durationSeconds);
  }

  function hideActiveQr() {
    if (countdownInterval) clearInterval(countdownInterval);
    qrPlaceholder.style.display = 'flex';
    qrFrameBox.style.display = 'none';
    countdownWrapper.style.display = 'none';
    qrStatusIndicator.textContent = 'QR INACTIVE';
    qrStatusIndicator.style.color = 'var(--text-muted)';
    if (liveTokenHash) liveTokenHash.textContent = '--------';
  }

  function startQrCountdown(expiresAtEpoch, totalSeconds) {
    if (countdownInterval) clearInterval(countdownInterval);

    const totalMs = totalSeconds * 1000;

    countdownInterval = setInterval(() => {
      const now = Date.now();
      const remainingMs = Math.max(0, expiresAtEpoch - now);
      const remainingSec = Math.ceil(remainingMs / 1000);

      liveCountdownSec.textContent = remainingSec;

      const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
      liveProgressFill.style.width = pct + '%';

      if (remainingMs <= 0) {
        clearInterval(countdownInterval);
        hideActiveQr();
      }
    }, 100);
  }

  if (btnCancelActiveQr) {
    btnCancelActiveQr.addEventListener('click', async () => {
      await fetch('/api/class/cancel-qr', { method: 'POST' });
      hideActiveQr();
    });
  }

  // ==========================================
  // 9. LIVE ATTENDANCE ROSTER RENDERING
  // ==========================================
  function renderLiveRoster(roster) {
    const presentStudents = roster.filter(s => s.isPresent);
    const onLeaveStudents = roster.filter(s => s.isOnLeave);
    const presentCount = presentStudents.length;
    const leaveCount = onLeaveStudents.length;
    const totalCount = roster.length;
    const pct = totalCount > 0 ? ((presentCount / totalCount) * 100).toFixed(1) : 0;

    if (livePresentCount) livePresentCount.textContent = presentCount;
    if (liveLeaveCount) liveLeaveCount.textContent = leaveCount;
    if (liveTotalEnrolled) liveTotalEnrolled.textContent = totalCount;
    if (livePresentPercent) livePresentPercent.textContent = `${pct}% In-Room`;

    liveRosterTbody.innerHTML = roster.map(s => {
      let statusBadge = '';
      let time = '--:--:--';
      let ip = '--';

      if (s.isPresent) {
        statusBadge = `<span class="badge verified">Present</span>`;
        time = s.record ? s.record.time : '--:--:--';
        ip = s.record ? s.record.clientIp : 'VERIFIED';
      } else if (s.isOnLeave) {
        const leaveType = s.leaveInfo ? s.leaveInfo.type : 'Excused';
        statusBadge = `<span class="badge warn" title="${s.leaveInfo ? s.leaveInfo.reason : 'Approved Exemption'}">On Leave: ${leaveType}</span>`;
        time = 'EXCUSED';
        ip = '<span style="color: var(--accent-warn-text); font-size: 11px;">Exempted (Approved)</span>';
      } else {
        statusBadge = `<span class="badge" style="background: var(--bg-muted); border: 1px solid var(--border); color: var(--text-muted);">Absent</span>`;
        time = '--:--:--';
        ip = '--';
      }

      return `
        <tr>
          <td class="roll-code">${s.rollNo}</td>
          <td><strong>${s.name}</strong></td>
          <td>${statusBadge}</td>
          <td class="ip-tag">${time}</td>
          <td class="ip-tag">${ip}</td>
        </tr>
      `;
    }).join('');
  }

  // ==========================================
  // 10. SECURITY AUDIT LOGS
  // ==========================================
  async function fetchSecurityAuditLogs() {
    if (!securityAuditTbody) return;
    try {
      const res = await fetch('/api/security/audit-logs');
      const data = await res.json();
      renderSecurityLogs(data.logs || []);
    } catch (err) {
      console.error('Failed to fetch security logs:', err);
    }
  }

  function renderSecurityLogs(logs) {
    if (!securityAuditTbody) return;
    if (logs.length === 0) {
      securityAuditTbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 24px;">No security breaches or proxy events logged yet.</td></tr>`;
      return;
    }

    securityAuditTbody.innerHTML = logs.map(l => {
      const isVerified = l.status === 'VERIFIED';
      const badge = isVerified 
        ? `<span class="badge verified">Verified Present</span>` 
        : `<span class="badge blocked">Blocked Proxy</span>`;

      return `
        <tr>
          <td class="ip-tag">${l.timestamp}</td>
          <td class="roll-code">${l.rollNo}</td>
          <td>${l.name}</td>
          <td class="ip-tag">${l.clientIp}</td>
          <td>${badge}</td>
          <td class="badge-reason" style="font-size: 12px; font-weight: 500;">${l.reason}</td>
        </tr>
      `;
    }).join('');
  }

  // ==========================================
  // 11. REAL-TIME EVENT STREAM (SSE)
  // ==========================================
  const eventSource = new EventSource('/api/events');

  eventSource.addEventListener('roster_updated', () => {
    loadMetricsAndRoster();
  });

  eventSource.addEventListener('class_started', () => {
    checkActiveSession();
  });

  eventSource.addEventListener('qr_generated', (e) => {
    const qrState = JSON.parse(e.data);
    displayActiveQr(qrState);
  });

  eventSource.addEventListener('qr_cancelled', () => {
    hideActiveQr();
  });

  eventSource.addEventListener('attendance_marked', () => {
    checkActiveSession();
  });

  eventSource.addEventListener('attendance_attempt', () => {
    fetchSecurityAuditLogs();
  });

  eventSource.addEventListener('leave_request_submitted', () => {
    fetchLeaveRequests();
  });

  eventSource.addEventListener('class_ended', () => {
    resetLiveSessionUI();
    loadMetricsAndRoster();
  });

  // ==========================================
  // 12. PROXY SIMULATION EVENT TRIGGERS
  // ==========================================
  const simBtns = document.querySelectorAll('.btn-sim');
  simBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const simType = btn.getAttribute('data-sim');
      btn.disabled = true;
      btn.textContent = 'Simulating...';

      try {
        const res = await fetch('/api/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: simType })
        });
        const data = await res.json();
        
        btn.textContent = data.success ? 'Verified In-Class' : 'Blocked (Proxy Flagged)';
        setTimeout(() => {
          btn.disabled = false;
          btn.textContent = getSimDefaultText(simType);
        }, 1500);

        document.querySelector('[data-tab="liveclass"]').click();
        checkActiveSession();
        fetchSecurityAuditLogs();
      } catch (err) {
        alert('Simulation error: ' + err.message);
        btn.disabled = false;
        btn.textContent = getSimDefaultText(simType);
      }
    });
  });

  function getSimDefaultText(type) {
    switch (type) {
      case 'valid': return 'Simulate Valid Scan';
      case 'no_login': return 'Simulate Unauthenticated Scan';
      case 'ip_mismatch': return 'Simulate Remote IP Attack';
      case 'expired_token': return 'Simulate Expired Token';
      case 'device_duplicate': return 'Simulate Device Proxy';
      default: return 'Simulate';
    }
  }

});
