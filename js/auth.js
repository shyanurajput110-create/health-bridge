/* ==========================================================================
   HealthBridge — Authentication Module
   Handles session storage and role-based access control (RBAC).
   ========================================================================== */

const SESSION_KEY = 'healthbridge_session_v1';

const Auth = {
  setSession(user) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  },

  getSession() {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  },

  clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
  },

  logout() {
    Auth.clearSession();
    window.location.href = 'index.html';
  },

  dashboardFor(role) {
    if (role === 'patient') return 'patient-dashboard.html';
    if (role === 'doctor') return 'doctor-dashboard.html';
    if (role === 'admin') return 'admin-dashboard.html';
    return 'index.html';
  },

  // Call at the top of every protected page. Redirects to login if not
  // authenticated, or to the correct dashboard if role doesn't match.
  requireRole(role) {
    const user = Auth.getSession();
    if (!user) {
      window.location.href = 'index.html';
      return null;
    }
    if (user.role !== role) {
      window.location.href = Auth.dashboardFor(user.role);
      return null;
    }
    return user;
  }
};
