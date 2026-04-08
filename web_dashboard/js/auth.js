/* ═══════════════════════════════════════════════════════════════
   Auth Guard — MedTelemetry
   Import on every protected page to enforce login.
   Redirects to index.html (login) if not authenticated.
   ═══════════════════════════════════════════════════════════════ */

import { auth, onAuthStateChanged, signOut } from './firebase-config.js';

/**
 * Require authentication on the current page.
 * If not logged in, redirects to login page.
 * Returns a promise that resolves with the user object.
 */
export function requireAuth() {
  return new Promise((resolve, reject) => {
    onAuthStateChanged(auth, (user) => {
      if (user) {
        // User is signed in — populate navbar
        populateNavUser(user);
        resolve(user);
      } else {
        // Not signed in — redirect to login
        window.location.href = 'index.html';
        reject(new Error('Not authenticated'));
      }
    });
  });
}

/**
 * Populate the navbar user info (avatar, name, logout button)
 */
function populateNavUser(user) {
  const nameEl = document.getElementById('nav-user-name');
  const avatarEl = document.getElementById('nav-user-avatar');
  const logoutBtn = document.getElementById('btn-logout');

  if (nameEl) {
    nameEl.textContent = user.displayName || user.email.split('@')[0];
  }
  if (avatarEl) {
    const initials = (user.displayName || user.email)
      .split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
    avatarEl.textContent = initials;
  }
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await signOut(auth);
        window.location.href = 'index.html';
      } catch (e) {
        console.error('Logout error:', e);
      }
    });
  }
}

/**
 * Show a toast notification
 */
export function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

/**
 * Get current active page name from URL
 */
export function getActivePage() {
  const path = window.location.pathname;
  if (path.includes('dashboard')) return 'dashboard';
  if (path.includes('contacts')) return 'contacts';
  if (path.includes('history')) return 'history';
  return 'dashboard';
}

// Auto-highlight active nav link
document.addEventListener('DOMContentLoaded', () => {
  const activePage = getActivePage();
  document.querySelectorAll('.nav-link').forEach(link => {
    if (link.dataset.page === activePage) {
      link.classList.add('active');
    }
  });
});
