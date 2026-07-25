/* ==========================================================================
   HealthBridge — Patient Module logic
   ========================================================================== */

const user = Auth.requireRole('patient');

if (user) {
  document.getElementById('sidebarName').textContent = user.name;
  document.getElementById('welcomeHeading').textContent = `Welcome back, ${user.name.split(' ')[0]}`;

  document.getElementById('logoutBtn').addEventListener('click', Auth.logout);

  /* ---------------- Tab switching ---------------- */
  const navButtons = document.querySelectorAll('.nav-btn');
  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      navButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
      document.getElementById(`tab-${btn.dataset.tab}`).classList.remove('hidden');
      if (btn.dataset.tab === 'overview') loadOverview();
      if (btn.dataset.tab === 'book') loadBookForm();
      if (btn.dataset.tab === 'appointments') loadAppointments();
      if (btn.dataset.tab === 'records') loadRecords();
      if (btn.dataset.tab === 'profile') loadProfile();
    });
  });

  function statusBadge(status) {
    return `<span class="badge badge-${status}">${status}</span>`;
  }

  /* ---------------- Overview ---------------- */
  async function loadOverview() {
    const appts = await HealthBridgeAPI.listAppointments({ patientId: user.id });
    const records = await HealthBridgeAPI.listMedicalRecords({ patientId: user.id });
    const upcoming = appts.filter((a) => a.status === 'pending' || a.status === 'confirmed');

    document.getElementById('statGrid').innerHTML = `
      <div class="stat-card"><div class="num">${appts.length}</div><div class="label">Total appointments</div></div>
      <div class="stat-card"><div class="num">${upcoming.length}</div><div class="label">Upcoming</div></div>
      <div class="stat-card"><div class="num">${appts.filter(a=>a.status==='completed').length}</div><div class="label">Completed visits</div></div>
      <div class="stat-card"><div class="num">${records.length}</div><div class="label">Medical records</div></div>
    `;

    const list = document.getElementById('upcomingList');
    if (upcoming.length === 0) {
      list.innerHTML = `<div class="empty-state"><div class="icon">🗓️</div><p>No upcoming appointments. Book one from the sidebar.</p></div>`;
    } else {
      list.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Doctor</th><th>Date</th><th>Time</th><th>Status</th></tr></thead><tbody>
        ${upcoming.map(a => `<tr><td>${a.doctorName}</td><td>${a.date}</td><td>${a.time}</td><td>${statusBadge(a.status)}</td></tr>`).join('')}
      </tbody></table></div>`;
    }
  }

  /* ---------------- Book appointment ---------------- */
  async function loadBookForm() {
    const doctors = await HealthBridgeAPI.listDoctors();
    const select = document.getElementById('doctorSelect');
    select.innerHTML = doctors.map((d) => `<option value="${d.id}">${d.name} — ${d.specialization}</option>`).join('');
  }

  document.getElementById('bookForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('bookError');
    const successBox = document.getElementById('bookSuccess');
    errorBox.classList.remove('show');
    successBox.classList.remove('show');

    try {
      await HealthBridgeAPI.createAppointment({
        patientId: user.id,
        doctorId: document.getElementById('doctorSelect').value,
        date: document.getElementById('apptDate').value,
        time: document.getElementById('apptTime').value,
        reason: document.getElementById('apptReason').value.trim()
      });
      successBox.textContent = 'Appointment requested! You can track its status under "My Appointments".';
      successBox.classList.add('show');
      document.getElementById('bookForm').reset();
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.classList.add('show');
    }
  });

  /* ---------------- My appointments ---------------- */
  async function loadAppointments() {
    const appts = await HealthBridgeAPI.listAppointments({ patientId: user.id });
    const body = document.getElementById('apptTableBody');
    const empty = document.getElementById('apptEmpty');
    if (appts.length === 0) {
      body.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    body.innerHTML = appts.map((a) => `
      <tr>
        <td>${a.doctorName}</td>
        <td>${a.doctorSpecialization}</td>
        <td>${a.date}</td>
        <td>${a.time}</td>
        <td>${statusBadge(a.status)}</td>
      </tr>
    `).join('');
  }

  /* ---------------- Medical records ---------------- */
  async function loadRecords() {
    const records = await HealthBridgeAPI.listMedicalRecords({ patientId: user.id });
    const list = document.getElementById('recordsList');
    const empty = document.getElementById('recordsEmpty');
    if (records.length === 0) {
      list.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    list.innerHTML = records.map((r) => `
      <div class="card" style="margin-bottom:12px; background:var(--color-surface-alt); border:none;">
        <div class="section-title-row">
          <h3 style="margin-bottom:2px;">${r.diagnosis}</h3>
          <span style="font-size:12.5px; color:var(--color-text-muted);">${r.date}</span>
        </div>
        <p style="margin:0 0 6px 0;"><b style="color:var(--color-primary-dark);">Doctor:</b> ${r.doctorName}</p>
        ${r.prescription ? `<p style="margin:0 0 6px 0;"><b style="color:var(--color-primary-dark);">Prescription:</b> ${r.prescription}</p>` : ''}
        ${r.notes ? `<p style="margin:0;"><b style="color:var(--color-primary-dark);">Notes:</b> ${r.notes}</p>` : ''}
      </div>
    `).join('');
  }

  /* ---------------- Profile ---------------- */
  async function loadProfile() {
    const fresh = await HealthBridgeAPI.getUser(user.id);
    document.getElementById('pName').value = fresh.name || '';
    document.getElementById('pEmail').value = fresh.email || '';
    document.getElementById('pPhone').value = fresh.phone || '';
    document.getElementById('pDob').value = fresh.dob || '';
    document.getElementById('pGender').value = fresh.gender || 'Other';
    document.getElementById('pAddress').value = fresh.address || '';
  }

  document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const updated = await HealthBridgeAPI.updateUser(user.id, {
      name: document.getElementById('pName').value.trim(),
      phone: document.getElementById('pPhone').value.trim(),
      dob: document.getElementById('pDob').value,
      gender: document.getElementById('pGender').value,
      address: document.getElementById('pAddress').value.trim()
    });
    Auth.setSession(updated);
    document.getElementById('sidebarName').textContent = updated.name;
    const successBox = document.getElementById('profileSuccess');
    successBox.textContent = 'Profile updated successfully.';
    successBox.classList.add('show');
    setTimeout(() => successBox.classList.remove('show'), 2500);
  });

  loadOverview();
}
