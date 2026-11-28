/**
 * Campus Lost and Found Portal - Sai University
 * Central API Client and UI Utilities
 */

// Central API and Backend Host Configuration
// - Uses optional window.__APP_CONFIG__.BACKEND_ORIGIN if explicitly provided.
// - If opened via file:// or a local frontend-only dev server (e.g. Live Server 5500/5501/3000/5173/8080),
//   direct API requests to the local Express backend on port 5000.
// - Otherwise (Express on port 5000 or deployed production origins on ports 80/443/10000/etc.), use same-origin ('').
const BACKEND_ORIGIN = (() => {
  if (typeof window === 'undefined' || !window.location) return '';
  if (window.__APP_CONFIG__ && typeof window.__APP_CONFIG__.BACKEND_ORIGIN === 'string') {
    return window.__APP_CONFIG__.BACKEND_ORIGIN.replace(/\/+$/, '');
  }
  if (window.location.protocol === 'file:') {
    return 'http://localhost:5000';
  }
  const localDevPorts = ['5500', '5501', '5502', '3000', '5173', '8080'];
  const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isLocalHost && localDevPorts.includes(window.location.port)) {
    return `http://${window.location.hostname}:5000`;
  }
  return '';
})();

const API_BASE = `${BACKEND_ORIGIN}/api`;

// Safely escape HTML special characters to prevent Stored XSS
function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[ch]);
}

// Resolve static assets safely (such as uploaded item images)
function getAssetUrl(path) {
  if (!path || typeof path !== 'string') return '';
  const trimmed = path.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  if (trimmed.startsWith('/') || !trimmed.includes(':')) {
    return `${BACKEND_ORIGIN}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
  }
  return '';
}

// Authentication Storage Keys
const TOKEN_KEY = 'sai_campus_token';
const USER_KEY = 'sai_campus_user';

// Token Management
function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function getCurrentUser() {
  const data = localStorage.getItem(USER_KEY);
  try {
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
}

function setCurrentUser(user) {
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  showToast('You have been logged out successfully.', 'info');
  setTimeout(() => {
    window.location.href = 'login.html';
  }, 600);
}

// Central API Request Handler
async function apiRequest(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;
  const token = getAuthToken();

  const headers = options.headers || {};

  // If payload is not FormData, default to application/json
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers
  };

  try {
    let response;
    try {
      response = await fetch(url, config);
    } catch (networkErr) {
      console.error(`[API Network Error] ${endpoint}:`, networkErr);
      const targetOrigin = BACKEND_ORIGIN || (typeof window !== 'undefined' ? window.location.origin : '');
      throw new Error(
        `Unable to connect to backend server${targetOrigin ? ` at ${targetOrigin}` : ''}. Please ensure the backend service is running.`
      );
    }

    const text = await response.text();
    let data = {};
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (parseErr) {
        if (!response.ok) {
          throw new Error(
            `Server returned HTTP ${response.status} (${response.statusText || 'Error'}). Response: ${text.slice(0, 120)}`
          );
        }
        throw new Error('Received non-JSON response from server.');
      }
    } else if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status} (${response.statusText || 'Empty response'})`);
    }

    if (!response.ok) {
      if (response.status === 401) {
        // Token invalid or expired
        if (token) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          showToast('Session expired. Please log in again.', 'warning');
        }
      }
      const error = new Error(data.message || `Request failed with status ${response.status}`);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (err) {
    console.error(`[API Error] ${endpoint}:`, err);
    throw err;
  }
}

// Toast Notifications
function showToast(message, type = 'info', duration = 4000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const iconSpan = document.createElement('span');
  iconSpan.className = 'toast-icon';
  iconSpan.textContent = icons[type] || 'ℹ';
  const msgDiv = document.createElement('div');
  msgDiv.className = 'toast-message';
  msgDiv.textContent = message;
  toast.appendChild(iconSpan);
  toast.appendChild(msgDiv);

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 250);
  }, duration);
}

// Global Confirmation Dialog
function showConfirmDialog({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', onConfirm, isDanger = false }) {
  let modalBackdrop = document.getElementById('confirm-modal-backdrop');
  if (!modalBackdrop) {
    modalBackdrop = document.createElement('div');
    modalBackdrop.id = 'confirm-modal-backdrop';
    modalBackdrop.className = 'modal-backdrop';
    document.body.appendChild(modalBackdrop);
  }

  modalBackdrop.innerHTML = `
    <div class="modal-content" style="max-width: 440px;">
      <div class="modal-header">
        <h3 class="modal-title">${escapeHtml(title)}</h3>
        <button class="modal-close-btn" id="confirm-modal-close">&times;</button>
      </div>
      <div class="modal-body">
        <p style="color: var(--text-muted); font-size: 0.95rem;">${escapeHtml(message)}</p>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline btn-sm" id="confirm-btn-cancel">${escapeHtml(cancelText)}</button>
        <button class="btn ${isDanger ? 'btn-danger' : 'btn-primary'} btn-sm" id="confirm-btn-action">${escapeHtml(confirmText)}</button>
      </div>
    </div>
  `;

  modalBackdrop.classList.add('show');

  const closeDialog = () => {
    modalBackdrop.classList.remove('show');
  };

  document.getElementById('confirm-modal-close').onclick = closeDialog;
  document.getElementById('confirm-btn-cancel').onclick = closeDialog;
  document.getElementById('confirm-btn-action').onclick = () => {
    closeDialog();
    if (typeof onConfirm === 'function') {
      onConfirm();
    }
  };
}

// Format Date
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// Relative Time
function timeAgo(dateStr) {
  if (!dateStr) return '';
  const now = new Date();
  const past = new Date(dateStr);
  const diffMs = now - past;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHrs = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHrs / 24);

  if (diffDays > 30) return formatDate(dateStr);
  if (diffDays > 0) return `${diffDays}d ago`;
  if (diffHrs > 0) return `${diffHrs}h ago`;
  if (diffMin > 0) return `${diffMin}m ago`;
  return 'Just now';
}

// Global reusable item card component
function createItemCardElement(item) {
  const card = document.createElement('div');
  card.className = 'item-card';

  const typeBadgeClass = item.type === 'lost' ? 'badge-lost' : 'badge-found';
  const typeText = (item.type || 'lost').toUpperCase();

  const statusBadgeClass =
    item.status === 'resolved'
      ? 'badge-resolved'
      : item.status === 'claimed'
      ? 'badge-claimed'
      : 'badge-active';

  const categoryIcons = {
    Electronics: '💻',
    Books: '📚',
    'ID Cards': '🪪',
    Wallets: '👛',
    Bags: '🎒',
    Clothing: '👕',
    Accessories: '⌚',
    Keys: '🔑',
    Other: '📦'
  };

  const catIcon = categoryIcons[item.category] || '📦';

  const imageUrl = getAssetUrl(item.image);
  const imageHtml = imageUrl
    ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(item.title)}" class="card-img">`
    : `<span class="card-img-placeholder">${catIcon}</span>`;

  card.innerHTML = `
    <div class="card-img-container">
      ${imageHtml}
      <span class="badge ${typeBadgeClass} card-type-badge">${escapeHtml(typeText)}</span>
      <span class="badge ${statusBadgeClass} card-status-badge">${escapeHtml(item.status)}</span>
    </div>
    <div class="card-body">
      <div class="card-meta">
        <span class="badge badge-category">${escapeHtml(item.category)}</span>
        <span>${escapeHtml(timeAgo(item.createdAt))}</span>
      </div>
      <h3 class="card-title">${escapeHtml(item.title)}</h3>
      <p class="card-description">${escapeHtml(item.description)}</p>
      <div class="card-details">
        <div class="card-detail-item">
          <span>📍</span> <strong>${escapeHtml(item.location)}</strong>
          ${item.locationDetails ? `&bull; <span style="color: var(--text-dim);">${escapeHtml(item.locationDetails)}</span>` : ''}
        </div>
        <div class="card-detail-item">
          <span>📅</span> <span>${escapeHtml(formatDate(item.date))}</span>
        </div>
      </div>
      <div class="card-actions">
        <a href="item-details.html?id=${encodeURIComponent(item._id)}" class="btn btn-outline btn-sm btn-block">
          View Details &rarr;
        </a>
      </div>
    </div>
  `;

  const imgEl = card.querySelector('.card-img');
  if (imgEl) {
    imgEl.addEventListener('error', () => {
      const container = imgEl.parentElement;
      imgEl.remove();
      const placeholder = document.createElement('span');
      placeholder.className = 'card-img-placeholder';
      placeholder.textContent = catIcon;
      container.insertBefore(placeholder, container.firstChild);
    });
  }

  return card;
}

// Render Header Navigation User Details
function initNavbarAuth() {
  const user = getCurrentUser();
  const token = getAuthToken();
  const authContainer = document.getElementById('navbar-auth-actions');

  if (!authContainer) return;

  if (user && token) {
    const initials = user.name
      ? user.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
      : 'U';

    const isAdmin = user.role === 'admin';

    authContainer.innerHTML = `
      <div class="user-menu">
        <button class="user-btn" id="navbar-user-dropdown-btn">
          <div class="user-avatar-circle">${escapeHtml(initials)}</div>
          <span>${escapeHtml(user.name ? user.name.split(' ')[0] : 'User')}</span>
          ${isAdmin ? '<span class="badge badge-category" style="font-size: 0.65rem; background: #e0e7ff; color: #4338ca;">ADMIN</span>' : ''}
          <span style="font-size: 0.75rem;">▼</span>
        </button>
        <div class="user-dropdown" id="navbar-user-dropdown">
          <div class="dropdown-header">
            <strong style="color: var(--text-main);">${escapeHtml(user.name)}</strong><br>
            <span style="font-size: 0.75rem;">${escapeHtml(user.studentId || user.email)}</span>
          </div>
          <a href="dashboard.html" class="dropdown-item">
            <span>📊</span> Dashboard
          </a>
          <a href="claims.html" class="dropdown-item">
            <span>📑</span> My Claims
          </a>
          ${isAdmin ? `
            <a href="admin.html" class="dropdown-item" style="color: var(--primary); font-weight: 600;">
              <span>🛡️</span> Admin Console
            </a>
          ` : ''}
          <div class="dropdown-divider"></div>
          <div class="dropdown-item" id="navbar-logout-btn" style="color: var(--danger);">
            <span>🚪</span> Logout
          </div>
        </div>
      </div>
    `;

    const dropdownBtn = document.getElementById('navbar-user-dropdown-btn');
    const dropdown = document.getElementById('navbar-user-dropdown');
    const logoutBtn = document.getElementById('navbar-logout-btn');

    if (dropdownBtn && dropdown) {
      dropdownBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('show');
      });

      document.addEventListener('click', () => {
        dropdown.classList.remove('show');
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', logout);
    }
  } else {
    authContainer.innerHTML = `
      <a href="login.html" class="btn btn-outline btn-sm">Login</a>
      <a href="register.html" class="btn btn-primary btn-sm">Register</a>
    `;
  }
}

// Mobile navigation toggle
function initMobileNav() {
  const toggleBtn = document.getElementById('mobile-nav-toggle');
  const navLinks = document.getElementById('nav-links');
  if (toggleBtn && navLinks) {
    toggleBtn.addEventListener('click', () => {
      navLinks.classList.toggle('mobile-open');
      if (navLinks.classList.contains('mobile-open')) {
        navLinks.style.display = 'flex';
        navLinks.style.flexDirection = 'column';
        navLinks.style.position = 'absolute';
        navLinks.style.top = '72px';
        navLinks.style.left = '0';
        navLinks.style.right = '0';
        navLinks.style.backgroundColor = 'var(--bg-card)';
        navLinks.style.padding = '1.5rem';
        navLinks.style.boxShadow = 'var(--shadow-lg)';
        navLinks.style.borderBottom = '1px solid var(--border-color)';
      } else {
        navLinks.style.display = '';
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initNavbarAuth();
  initMobileNav();
});
