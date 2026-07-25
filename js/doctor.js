/* ==========================================================================
   HealthBridge — Doctor Module logic
   ========================================================================== */

const user = Auth.requireRole('doctor');
let currentStatusFilter = 'all';

if (user) {
  document.getElementById('sidebarName').textContent = user.name;
  document.getElementById('welcomeHeading').textContent = `Welcome back, ${user.name.split(' ')[0]}`;
  document.getElementById('logoutBtn').addEventListener('click', Auth.logout);

  const navButtons = document.querySelectorAll('.nav-btn');
  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      navButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
      document.getElementById(`tab-${btn.dataset.tab}`).classList.remove('hidden');
      if (btn.dataset.tab === 'overview') loadOverview();
      if (btn.dataset.tab === 'appointments') loadAppointments();
      if (btn.dataset.tab === 'records') { loadPatientSelect(); loadRecords(); }
      if (btn.dataset.tab === 'profile') loadProfile();
    });
  });

  function statusBadge(status) {
    return `<span class="badge badge-${status}">${status}</span>`;
  }

  /* ---------------- Overview ---------------- */
  async function loadOverview() {
    const appts = await HealthBridgeAPI.listAppointments({ doctorId: user.id });
    const pending = appts.filter((a) => a.status === 'pending');
    const confirmed = appts.filter((a) => a.status === 'confirmed');
    const completed = appts.filter((a) => a.status === 'completed');

    document.getElementById('statGrid').innerHTML = `
      <div class="stat-card"><div class="num">${appts.length}</div><div class="label">Total appointments</div></div>
      <div class="stat-card"><div class="num">${pending.length}</div><div class="label">Pending requests</div></div>
      <div class="stat-card"><div class="num">${confirmed.length}</div><div class="label">Confirmed</div></div>
      <div class="stat-card"><div class="num">${completed.length}</div><div class="label">Completed</div></div>
    `;

    const list = document.getElementById('pendingList');
    if (pending.length === 0) {
      list.innerHTML = `<div class="empty-state"><div class="icon">✅</div><p>No pending requests right now.</p></div>`;
    } else {
      list.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Patient</th><th>Date</th><th>Time</th><th>Reason</th><th>Actions</th></tr></thead><tbody>
        ${pending.map(a => `
          <tr>
            <td>${a.patientName}</td><td>${a.date}</td><td>${a.time}</td><td>${a.reason || '—'}</td>
            <td>
              <button class="btn btn-primary btn-sm" onclick="setStatus('${a.id}','confirmed')">Confirm</button>
              <button class="btn btn-danger btn-sm" onclick="setStatus('${a.id}','cancelled')">Cancel</button>
            </td>
          </tr>`).join('')}
      </tbody></table></div>`;
    }
  }

  /* ---------------- Appointments tab ---------------- */
  document.querySelectorAll('#statusFilterTabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#statusFilterTabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentStatusFilter = btn.dataset.status;
      loadAppointments();
    });
  });

  async function loadAppointments() {
    const filter = { doctorId: user.id };
    if (currentStatusFilter !== 'all') filter.status = currentStatusFilter;
    const appts = await HealthBridgeAPI.listAppointments(filter);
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
        <td>${a.patientName}</td>
        <td>${a.date}</td>
        <td>${a.time}</td>
        <td>${a.reason || '—'}</td>
        <td>${statusBadge(a.status)}</td>
        <td>${actionsFor(a)}</td>
      </tr>
    `).join('');
  }

  function actionsFor(a) {
    if (a.status === 'pending') {
      return `<button class="btn btn-primary btn-sm" onclick="setStatus('${a.id}','confirmed')">Confirm</button>
              <button class="btn btn-danger btn-sm" onclick="setStatus('${a.id}','cancelled')">Cancel</button>`;
    }
    if (a.status === 'confirmed') {
      return `<button class="btn btn-accent btn-sm" onclick="setStatus('${a.id}','completed')">Mark completed</button>
              <button class="btn btn-danger btn-sm" onclick="setStatus('${a.id}','cancelled')">Cancel</button>`;
    }
    return '—';
  }

  window.setStatus = async function (id, status) {
    await HealthBridgeAPI.updateAppointmentStatus(id, status);
    loadAppointments();
    loadOverview();
  };

  /* ---------------- Patient records ---------------- */
  async function loadPatientSelect() {
    const patients = await HealthBridgeAPI.listPatients();
    const select = document.getElementById('recordPatient');
    select.innerHTML = patients.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
  }

  document.getElementById('recordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('recordError');
    const successBox = document.getElementById('recordSuccess');
    errorBox.classList.remove('show');
    successBox.classList.remove('show');
    try {
      await HealthBridgeAPI.addMedicalRecord({
        patientId: document.getElementById('recordPatient').value,
        doctorId: user.id,
        date: document.getElementById('recordDate').value,
        diagnosis: document.getElementById('recordDiagnosis').value.trim(),
        prescription: document.getElementById('recordPrescription').value.trim(),
        notes: document.getElementById('recordNotes').value.trim()
      });
      successBox.textContent = 'Medical record saved.';
      successBox.classList.add('show');
      document.getElementById('recordForm').reset();
      loadRecords();
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.classList.add('show');
    }
  });

  async function loadRecords() {
    const records = await HealthBridgeAPI.listMedicalRecords({ doctorId: user.id });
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
        <p style="margin:0 0 6px 0;"><b style="color:var(--color-primary-dark);">Patient:</b> ${r.patientName}</p>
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
    document.getElementById('pSpecialization').value = fresh.specialization || '';
    document.getElementById('pExperience').value = fresh.experience || 0;
    document.getElementById('pAvailability').value = fresh.availability || '';
  }

  document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const updated = await HealthBridgeAPI.updateUser(user.id, {
      name: document.getElementById('pName').value.trim(),
      phone: document.getElementById('pPhone').value.trim(),
      specialization: document.getElementById('pSpecialization').value.trim(),
      experience: Number(document.getElementById('pExperience').value || 0),
      availability: document.getElementById('pAvailability').value.trim()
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
