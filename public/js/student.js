// Student Portal Script
// Camera QR Scanner, Token parsing, and Proximity Submission

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('student-attendance-form');
  const rollInput = document.getElementById('student-roll');
  const nameInput = document.getElementById('student-name');
  const tokenInput = document.getElementById('student-token');
  const btnAutofill = document.getElementById('btn-autofill-token');
  const btnToggleCamera = document.getElementById('btn-toggle-camera');
  const readerDiv = document.getElementById('reader');
  const resultDiv = document.getElementById('attendance-result');
  const submitBtn = document.getElementById('btn-submit-attendance');

  let html5QrCode = null;
  let isScanning = false;

  // Retrieve saved student info
  if (localStorage.getItem('student_roll')) {
    rollInput.value = localStorage.getItem('student_roll');
  }
  if (localStorage.getItem('student_name')) {
    nameInput.value = localStorage.getItem('student_name');
  }

  // Device Fingerprint
  let deviceFp = localStorage.getItem('device_fp');
  if (!deviceFp) {
    deviceFp = 'fp_' + Math.random().toString(36).substring(2, 9) + '_' + (navigator.hardwareConcurrency || '4');
    localStorage.setItem('device_fp', deviceFp);
  }

  // Auto-fill token from current active session for testing
  if (btnAutofill) {
    btnAutofill.addEventListener('click', async () => {
      try {
        btnAutofill.textContent = 'Fetching...';
        const res = await fetch('/api/session/current');
        const data = await res.json();
        if (data.currentToken) {
          tokenInput.value = data.currentToken;
          btnAutofill.textContent = 'Filled!';
          setTimeout(() => { btnAutofill.textContent = 'Auto-Fill'; }, 1000);
        }
      } catch (err) {
        alert('Could not fetch token: ' + err.message);
        btnAutofill.textContent = 'Auto-Fill';
      }
    });
  }

  // Camera QR Scanner
  if (btnToggleCamera && readerDiv && typeof Html5Qrcode !== 'undefined') {
    btnToggleCamera.addEventListener('click', async () => {
      if (isScanning) {
        stopScanner();
      } else {
        startScanner();
      }
    });
  }

  async function startScanner() {
    try {
      readerDiv.style.display = 'block';
      btnToggleCamera.textContent = 'Stop Camera Scanner';
      isScanning = true;

      html5QrCode = new Html5Qrcode('reader');
      const config = { fps: 10, qrbox: { width: 220, height: 220 } };

      await html5QrCode.start(
        { facingMode: 'environment' },
        config,
        (decodedText) => {
          // Scanned successfully!
          handleScannedData(decodedText);
          stopScanner();
        },
        (errorMessage) => {
          // ignore scan frame errors
        }
      );
    } catch (err) {
      console.warn('Camera scan not started:', err);
      alert('Camera access unavailable or blocked. You can click "Auto-Fill" or enter token manually.');
      stopScanner();
    }
  }

  function stopScanner() {
    if (html5QrCode && isScanning) {
      html5QrCode.stop().then(() => {
        html5QrCode.clear();
        readerDiv.style.display = 'none';
        btnToggleCamera.textContent = 'Start Camera QR Scanner';
        isScanning = false;
      }).catch(err => {
        readerDiv.style.display = 'none';
        btnToggleCamera.textContent = 'Start Camera QR Scanner';
        isScanning = false;
      });
    } else {
      readerDiv.style.display = 'none';
      btnToggleCamera.textContent = 'Start Camera QR Scanner';
      isScanning = false;
    }
  }

  function handleScannedData(text) {
    try {
      if (text.includes('token=')) {
        const url = new URL(text);
        const scannedToken = url.searchParams.get('token');
        if (scannedToken) {
          tokenInput.value = scannedToken;
          alert('QR Token successfully captured!');
        }
      } else {
        tokenInput.value = text;
      }
    } catch (e) {
      tokenInput.value = text;
    }
  }

  // Form Submission
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const roll = rollInput.value.trim().toUpperCase();
      const name = nameInput.value.trim();
      const token = tokenInput.value.trim();

      if (!token) {
        alert('Please scan the QR code or click Auto-Fill');
        return;
      }

      localStorage.setItem('student_roll', roll);
      localStorage.setItem('student_name', name);

      submitBtn.disabled = true;
      submitBtn.textContent = 'Verifying Network & Token...';
      resultDiv.style.display = 'none';

      try {
        const res = await fetch('/api/attendance/mark', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rollNo: roll,
            name: name,
            token: token,
            deviceFingerprint: deviceFp
          })
        });

        const data = await res.json();
        resultDiv.style.display = 'block';

        if (res.ok && data.success) {
          resultDiv.className = 'receipt-box verified';
          resultDiv.innerHTML = `
            <div class="receipt-header">
              <span class="badge verified">Verified In-Class</span>
              <div class="receipt-title" style="margin-top: 8px;">Attendance Recorded</div>
              <div style="font-family: var(--font-mono); font-size: 11px; color: var(--text-muted); margin-top: 2px;">RECEIPT #${data.data.receiptId}</div>
            </div>
            <div class="info-table">
              <div class="info-row">
                <span class="info-label">Roll Number:</span>
                <span class="info-value">${data.data.rollNo}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Student Name:</span>
                <span class="info-value">${data.data.name}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Verified IP:</span>
                <span class="info-value">${data.data.verifiedIp}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Timestamp:</span>
                <span class="info-value">${data.data.timestamp}</span>
              </div>
            </div>
          `;
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Attendance Again';
        } else {
          resultDiv.className = 'receipt-box';
          resultDiv.innerHTML = `
            <div class="receipt-header">
              <span class="badge blocked">Attendance Rejected</span>
              <div class="receipt-title" style="color: var(--accent-blocked-text); margin-top: 8px;">${data.code || 'Proxy Attempt Blocked'}</div>
            </div>
            <p style="font-size: 13px; color: var(--text-secondary); text-align: center; margin-bottom: 12px;">${data.message}</p>
          `;
          submitBtn.disabled = false;
          submitBtn.textContent = 'Retry Attendance';
        }
      } catch (err) {
        alert('Network error connecting to host: ' + err.message);
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Attendance';
      }
    });
  }
});
