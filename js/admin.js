/* ==========================================================================
   HealthBridge — Admin Module logic
   ========================================================================== */

const user = Auth.requireRole('admin');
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
      if (btn.dataset.tab === 'doctors') loadDoctors();
      if (btn.dataset.tab === 'patients') loadPatients();
      if (btn.dataset.tab === 'appointments') loadAppointments();
      if (btn.dataset.tab === 'reports') loadReports();
    });
  });

  function statusBadge(status) {
    return `<span class="badge badge-${status}">${status}</span>`;
  }

  /* ---------------- Overview ---------------- */
  async function loadOverview() {
    const summary = await HealthBridgeAPI.getReportSummary();
    document.getElementById('statGrid').innerHTML = `
      <div class="stat-card"><div class="num">${summary.totalPatients}</div><div class="label">Patients</div></div>
      <div class="stat-card"><div class="num">${summary.totalDoctors}</div><div class="label">Doctors</div></div>
      <div class="stat-card"><div class="num">${summary.totalAppointments}</div><div class="label">Appointments</div></div>
      <div class="stat-card"><div class="num">${summary.pending}</div><div class="label">Pending requests</div></div>
    `;
    const appts = await HealthBridgeAPI.listAppointments();
    const recent = appts.slice(0, 6);
    const list = document.getElementById('recentList');
    if (recent.length === 0) {
      list.innerHTML = `<div class="empty-state"><div class="icon">🗓️</div><p>No appointments booked yet.</p></div>`;
    } else {
      list.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Status</th></tr></thead><tbody>
        ${recent.map(a => `<tr><td>${a.patientName}</td><td>${a.doctorName}</td><td>${a.date}</td><td>${a.time}</td><td>${statusBadge(a.status)}</td></tr>`).join('')}
      </tbody></table></div>`;
    }
  }

  /* ---------------- Manage doctors ---------------- */
  async function loadDoctors() {
    const doctors = await HealthBridgeAPI.listDoctors();
    const body = document.getElementById('doctorsTableBody');
    if (doctors.length === 0) {
      body.innerHTML = `<tr><td colspan="6">No doctors registered yet.</td></tr>`;
      return;
    }
    body.innerHTML = doctors.map((d) => `
      <tr>
        <td>${d.name}</td>
        <td>${d.email}</td>
        <td>${d.specialization || '—'}</td>
        <td>${d.experience || 0} yrs</td>
        <td>${d.availability || '—'}</td>
        <td><button class="btn btn-danger btn-sm" onclick="removeUser('${d.id}', 'doctors')">Remove</button></td>
      </tr>
    `).join('');
  }

  /* ---------------- Manage patients ---------------- */
  async function loadPatients() {
    const patients = await HealthBridgeAPI.listPatients();
    const body = document.getElementById('patientsTableBody');
    if (patients.length === 0) {
      body.innerHTML = `<tr><td colspan="5">No patients registered yet.</td></tr>`;
      return;
    }
    body.innerHTML = patients.map((p) => `
      <tr>
        <td>${p.name}</td>
        <td>${p.email}</td>
        <td>${p.phone || '—'}</td>
        <td>${p.gender || '—'}</td>
        <td><button class="btn btn-danger btn-sm" onclick="removeUser('${p.id}', 'patients')">Remove</button></td>
      </tr>
    `).join('');
  }

  window.removeUser = async function (id, kind) {
    if (!confirm('This will permanently remove the account and related records. Continue?')) return;
    await HealthBridgeAPI.deleteUser(id);
    if (kind === 'doctors') loadDoctors(); else loadPatients();
    loadOverview();
  };

  /* ---------------- Manage appointments ---------------- */
  document.querySelectorAll('#statusFilterTabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#statusFilterTabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentStatusFilter = btn.dataset.status;
      loadAppointments();
    });
  });

  async function loadAppointments() {
    const filter = {};
    if (currentStatusFilter !== 'all') filter.status = currentStatusFilter;
    const appts = await HealthBridgeAPI.listAppointments(filter);
    const body = document.getElementById('apptTableBody');
    if (appts.length === 0) {
      body.innerHTML = `<tr><td colspan="5">No appointments in this category.</td></tr>`;
      return;
    }
    body.innerHTML = appts.map((a) => `
      <tr>
        <td>${a.patientName}</td>
        <td>${a.doctorName}</td>
        <td>${a.date}</td>
        <td>${a.time}</td>
        <td>${statusBadge(a.status)}</td>
      </tr>
    `).join('');
  }

  /* ---------------- Reports ---------------- */
  async function loadReports() {
    const summary = await HealthBridgeAPI.getReportSummary();
    document.getElementById('reportStatGrid').innerHTML = `
      <div class="stat-card"><div class="num">${summary.totalAppointments}</div><div class="label">Total appointments</div></div>
      <div class="stat-card"><div class="num">${summary.totalPatients}</div><div class="label">Registered patients</div></div>
      <div class="stat-card"><div class="num">${summary.totalDoctors}</div><div class="label">Registered doctors</div></div>
    `;
    const rows = [
      ['Pending', summary.pending, 'var(--color-warning)'],
      ['Confirmed', summary.confirmed, 'var(--color-primary)'],
      ['Completed', summary.completed, 'var(--color-success)'],
      ['Cancelled', summary.cancelled, 'var(--color-danger)']
    ];
    const max = Math.max(1, ...rows.map((r) => r[1]));
    document.getElementById('reportBars').innerHTML = rows.map(([label, value, color]) => `
      <div style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:5px;">
          <span>${label}</span><span><b>${value}</b></span>
        </div>
        <div style="background:var(--color-surface-alt); border-radius:20px; overflow:hidden; height:10px;">
          <div style="width:${(value / max) * 100}%; background:${color}; height:100%;"></div>
        </div>
      </div>
    `).join('');
  }

  loadOverview();
}
