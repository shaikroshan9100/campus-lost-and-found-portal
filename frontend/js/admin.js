/**
 * Campus Lost and Found Portal - Sai University
 * Admin Dashboard Controller (KPIs, Charts, Claims Review, Listings, Users)
 */

document.addEventListener('DOMContentLoaded', () => {
  const token = getAuthToken();
  const user = getCurrentUser();

  if (!token || !user) {
    showToast('Administrator authentication required.', 'warning');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 700);
    return;
  }

  if (user.role !== 'admin') {
    showToast('Access denied: You do not have administrator permissions.', 'error');
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 900);
    return;
  }

  initAdminNavigation();
  initAdminSearchHandlers();
  loadAdminStats();
  loadAdminItems();
  loadAdminClaims();
  loadAdminUsers();
  initClaimReviewModal();
});

function initAdminSearchHandlers() {
  const itemSearch = document.getElementById('admin-item-search');
  const itemType = document.getElementById('admin-item-type-filter');
  const itemStatus = document.getElementById('admin-item-status-filter');
  const claimStatus = document.getElementById('admin-claim-status-filter');
  const userSearch = document.getElementById('admin-user-search');

  let itemSearchTimer = null;
  if (itemSearch) {
    itemSearch.addEventListener('input', () => {
      clearTimeout(itemSearchTimer);
      itemSearchTimer = setTimeout(() => {
        loadAdminItems();
      }, 300);
    });
  }

  if (itemType) itemType.addEventListener('change', loadAdminItems);
  if (itemStatus) itemStatus.addEventListener('change', loadAdminItems);
  if (claimStatus) claimStatus.addEventListener('change', loadAdminClaims);

  let userSearchTimer = null;
  if (userSearch) {
    userSearch.addEventListener('input', () => {
      clearTimeout(userSearchTimer);
      userSearchTimer = setTimeout(() => {
        loadAdminUsers();
      }, 300);
    });
  }
}

function initAdminNavigation() {
  const links = document.querySelectorAll('.dashboard-sidebar .sidebar-link[data-tab]');
  links.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tabName = link.getAttribute('data-tab');

      links.forEach((l) => l.classList.remove('active'));
      link.classList.add('active');

      document.querySelectorAll('.dashboard-section').forEach((sec) => {
        sec.classList.remove('active');
      });

      const target = document.getElementById(`section-${tabName}`);
      if (target) target.classList.add('active');
    });
  });
}

// 1. Load Admin Overview & KPI Charts
async function loadAdminStats() {
  try {
    const data = await apiRequest('/admin/dashboard');
    if (!data.success) return;

    const s = data.stats;
    document.getElementById('admin-stat-users').textContent = s.totalUsers;
    document.getElementById('admin-stat-lost').textContent = s.totalLost;
    document.getElementById('admin-stat-found').textContent = s.totalFound;
    document.getElementById('admin-stat-claims').textContent = s.totalClaims;
    document.getElementById('admin-stat-recovered').textContent = s.recoveredItems;
    document.getElementById('admin-stat-rate').textContent = `${s.recoveryRate}%`;

    // Render Charts
    renderCategoryChart(data.charts.categoryDistribution || []);
    renderLocationChart(data.charts.locationDistribution || []);
  } catch (err) {
    showToast('Failed to load administrative analytics: ' + err.message, 'error');
  }
}

function renderCategoryChart(data) {
  const container = document.getElementById('chart-category-bars');
  if (!container) return;

  if (data.length === 0) {
    container.innerHTML = '<p class="text-muted" style="padding: 2rem;">No category data yet.</p>';
    return;
  }

  const maxVal = Math.max(...data.map((d) => d.count), 1);

  container.innerHTML = data
    .map((item) => {
      const heightPercent = Math.round((item.count / maxVal) * 85) + 10;
      return `
      <div class="bar-column">
        <span class="bar-value">${escapeHtml(item.count)}</span>
        <div class="bar-fill" style="height: ${heightPercent}%;"></div>
        <span class="bar-label" title="${escapeHtml(item._id)}">${escapeHtml(item._id)}</span>
      </div>
    `;
    })
    .join('');
}

function renderLocationChart(data) {
  const container = document.getElementById('chart-location-bars');
  if (!container) return;

  if (data.length === 0) {
    container.innerHTML = '<p class="text-muted" style="padding: 2rem;">No location data yet.</p>';
    return;
  }

  const maxVal = Math.max(...data.map((d) => d.count), 1);

  container.innerHTML = data
    .map((item) => {
      const heightPercent = Math.round((item.count / maxVal) * 85) + 10;
      return `
      <div class="bar-column">
        <span class="bar-value">${escapeHtml(item.count)}</span>
        <div class="bar-fill" style="height: ${heightPercent}%; background: linear-gradient(180deg, var(--secondary), #0284c7);"></div>
        <span class="bar-label" title="${escapeHtml(item._id)}">${escapeHtml(item._id)}</span>
      </div>
    `;
    })
    .join('');
}

// 2. All Listings Management
async function loadAdminItems() {
  const tbody = document.getElementById('admin-items-tbody');
  const typeFilter = document.getElementById('admin-item-type-filter');
  const statusFilter = document.getElementById('admin-item-status-filter');
  const searchInput = document.getElementById('admin-item-search');

  if (!tbody) return;

  const type = typeFilter ? typeFilter.value : 'All';
  const status = statusFilter ? statusFilter.value : 'All';
  const search = searchInput ? searchInput.value.trim() : '';

  const params = new URLSearchParams();
  if (type !== 'All') params.append('type', type);
  if (status !== 'All') params.append('status', status);
  if (search) params.append('search', search);

  try {
    const data = await apiRequest(`/admin/items?${params.toString()}`);
    const items = data.items || [];

    if (items.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding: 2rem; color: var(--text-muted);">No listings found matching criteria.</td></tr>`;
      return;
    }

    tbody.innerHTML = items
      .map((item) => {
        const typeBadge = item.type === 'lost' ? 'badge-lost' : 'badge-found';
        const reporterName = item.reportedBy ? item.reportedBy.name : 'Unknown';

        return `
        <tr>
          <td>
            <strong><a href="item-details.html?id=${encodeURIComponent(item._id)}" target="_blank" style="color: var(--primary);">${escapeHtml(item.title)}</a></strong>
          </td>
          <td><span class="badge ${typeBadge}">${escapeHtml((item.type || '').toUpperCase())}</span></td>
          <td>${escapeHtml(item.category)}</td>
          <td>📍 ${escapeHtml(item.location)}</td>
          <td>${escapeHtml(reporterName)}</td>
          <td>
            <select class="form-control admin-status-select" data-id="${escapeHtml(item._id)}" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; width: auto;">
              <option value="active" ${item.status === 'active' ? 'selected' : ''}>Active</option>
              <option value="claimed" ${item.status === 'claimed' ? 'selected' : ''}>Claimed</option>
              <option value="resolved" ${item.status === 'resolved' ? 'selected' : ''}>Resolved</option>
            </select>
          </td>
          <td>
            <div class="table-actions">
              <a href="item-details.html?id=${encodeURIComponent(item._id)}" target="_blank" class="btn btn-outline btn-sm">👁️</a>
              <button class="btn btn-danger btn-sm btn-admin-delete-item" data-id="${escapeHtml(item._id)}">🗑️</button>
            </div>
          </td>
        </tr>
      `;
      })
      .join('');

    // Status change listener
    tbody.querySelectorAll('.admin-status-select').forEach((sel) => {
      sel.addEventListener('change', async (e) => {
        const id = sel.getAttribute('data-id');
        const newStatus = e.target.value;
        try {
          await apiRequest(`/items/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ status: newStatus })
          });
          showToast(`Status updated to ${newStatus}`, 'success');
          loadAdminStats();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Delete listing listener
    tbody.querySelectorAll('.btn-admin-delete-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        showConfirmDialog({
          title: 'Admin: Delete Inappropriate Listing?',
          message: 'Permanently remove this listing and all related records from the database?',
          confirmText: 'Delete',
          isDanger: true,
          onConfirm: async () => {
            try {
              await apiRequest(`/items/${id}`, { method: 'DELETE' });
              showToast('Listing removed by administrator.', 'success');
              loadAdminItems();
              loadAdminStats();
            } catch (err) {
              showToast(err.message, 'error');
            }
          }
        });
      });
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="color: var(--danger);">Failed to load items: ${escapeHtml(err.message)}</td></tr>`;
  }
}

// 3. Claims Review Management
let currentReviewClaimId = null;

async function loadAdminClaims() {
  const tbody = document.getElementById('admin-claims-tbody');
  const statusFilter = document.getElementById('admin-claim-status-filter');
  if (!tbody) return;

  const status = statusFilter ? statusFilter.value : 'All';
  const params = status !== 'All' ? `?status=${status}` : '';

  try {
    const data = await apiRequest(`/admin/claims${params}`);
    const claims = data.claims || [];

    if (claims.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding: 2rem; color: var(--text-muted);">No claims found for this filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = claims
      .map((c) => {
        const itemTitle = c.item ? c.item.title : 'Deleted Item';
        const claimantName = c.claimant ? c.claimant.name : 'Unknown';
        const claimantId = c.claimant ? c.claimant.studentId : '';
        const statusBadge =
          c.status === 'approved'
            ? 'badge-resolved'
            : c.status === 'rejected'
            ? 'badge-rejected'
            : 'badge-pending';

        return `
        <tr>
          <td><strong>${escapeHtml(itemTitle)}</strong></td>
          <td>${escapeHtml(claimantName)} <br><span style="font-size: 0.75rem; color: var(--text-muted);">${escapeHtml(claimantId)}</span></td>
          <td>${escapeHtml(c.contactPhone)}</td>
          <td>${escapeHtml(formatDate(c.createdAt))}</td>
          <td><span class="badge ${statusBadge}">${escapeHtml((c.status || '').toUpperCase())}</span></td>
          <td><span style="font-size: 0.8rem; color: var(--text-muted);">${escapeHtml(c.reviewNotes || '—')}</span></td>
          <td>
            <button class="btn btn-primary btn-sm btn-review-claim" data-id="${escapeHtml(c._id)}" data-item="${escapeHtml(itemTitle)}" data-claimant="${escapeHtml(claimantName)}" data-proof="${escapeHtml(c.proofDescription)}" data-marks="${escapeHtml(c.identifyingMarks || 'None')}" data-phone="${escapeHtml(c.contactPhone)}" data-status="${escapeHtml(c.status)}">
              Review
            </button>
          </td>
        </tr>
      `;
      })
      .join('');

    tbody.querySelectorAll('.btn-review-claim').forEach((btn) => {
      btn.addEventListener('click', () => {
        openClaimReviewModal(btn);
      });
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="color: var(--danger);">Failed to load claims: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function initClaimReviewModal() {
  const backdrop = document.getElementById('admin-claim-review-backdrop');
  const closeBtn = document.getElementById('admin-claim-review-close');
  const approveBtn = document.getElementById('btn-approve-claim');
  const rejectBtn = document.getElementById('btn-reject-claim');

  if (closeBtn && backdrop) closeBtn.onclick = () => backdrop.classList.remove('show');

  if (approveBtn) {
    approveBtn.addEventListener('click', async () => {
      if (!currentReviewClaimId) return;
      const notes = document.getElementById('admin-review-notes').value.trim();
      await submitClaimDecision('approved', notes);
    });
  }

  if (rejectBtn) {
    rejectBtn.addEventListener('click', async () => {
      if (!currentReviewClaimId) return;
      const notes = document.getElementById('admin-review-notes').value.trim();
      await submitClaimDecision('rejected', notes);
    });
  }

  async function submitClaimDecision(status, reviewNotes) {
    try {
      await apiRequest(`/claims/${currentReviewClaimId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, reviewNotes })
      });
      backdrop.classList.remove('show');
      showToast(`Claim successfully marked as ${status.toUpperCase()}!`, 'success');
      loadAdminClaims();
      loadAdminStats();
      loadAdminItems();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
}

function openClaimReviewModal(btn) {
  const backdrop = document.getElementById('admin-claim-review-backdrop');
  if (!backdrop) return;

  currentReviewClaimId = btn.getAttribute('data-id');
  document.getElementById('review-item-name').textContent = btn.getAttribute('data-item');
  document.getElementById('review-claimant-name').textContent = btn.getAttribute('data-claimant');
  document.getElementById('review-claimant-phone').textContent = btn.getAttribute('data-phone');
  document.getElementById('review-proof-text').textContent = btn.getAttribute('data-proof');
  document.getElementById('review-marks-text').textContent = btn.getAttribute('data-marks');
  document.getElementById('admin-review-notes').value = '';

  backdrop.classList.add('show');
}

// 4. Registered Users Management
async function loadAdminUsers() {
  const tbody = document.getElementById('admin-users-tbody');
  const searchInput = document.getElementById('admin-user-search');
  if (!tbody) return;

  const search = searchInput ? searchInput.value.trim() : '';
  const params = search ? `?search=${encodeURIComponent(search)}` : '';

  try {
    const data = await apiRequest(`/admin/users${params}`);
    const users = data.users || [];

    if (users.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center" style="padding: 2rem; color: var(--text-muted);">No users found.</td></tr>`;
      return;
    }

    tbody.innerHTML = users
      .map((u) => {
        return `
        <tr>
          <td><strong>${escapeHtml(u.name)}</strong></td>
          <td>${escapeHtml(u.email)}</td>
          <td><span class="badge badge-category">${escapeHtml(u.studentId)}</span></td>
          <td>${escapeHtml(u.phone)}</td>
          <td>
            <select class="form-control admin-role-select" data-id="${escapeHtml(u._id)}" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; width: auto;">
              <option value="student" ${u.role === 'student' ? 'selected' : ''}>Student</option>
              <option value="staff" ${u.role === 'staff' ? 'selected' : ''}>Staff</option>
              <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
            </select>
          </td>
          <td>${escapeHtml(formatDate(u.createdAt))}</td>
        </tr>
      `;
      })
      .join('');

    tbody.querySelectorAll('.admin-role-select').forEach((sel) => {
      sel.addEventListener('change', async (e) => {
        const id = sel.getAttribute('data-id');
        const role = e.target.value;
        try {
          await apiRequest(`/admin/users/${id}/role`, {
            method: 'PUT',
            body: JSON.stringify({ role })
          });
          showToast(`Role updated to ${role}`, 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center" style="color: var(--danger);">Failed to load users: ${escapeHtml(err.message)}</td></tr>`;
  }
}

// Expose loader functions to window for HTML event handlers
window.loadAdminItems = loadAdminItems;
window.loadAdminClaims = loadAdminClaims;
window.loadAdminUsers = loadAdminUsers;
window.loadAdminStats = loadAdminStats;
