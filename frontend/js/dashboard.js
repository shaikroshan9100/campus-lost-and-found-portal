/**
 * Campus Lost and Found Portal - Sai University
 * User Dashboard Controller (My Reports, My Claims, Profile)
 */

document.addEventListener('DOMContentLoaded', () => {
  const token = getAuthToken();
  const user = getCurrentUser();

  if (!token || !user) {
    showToast('Please sign in to access your dashboard.', 'warning');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 700);
    return;
  }

  // Populate user profile info in sidebar
  renderUserInfo(user);
  initTabNavigation();
  loadUserDashboardData();
  initProfileForm(user);
  initEditItemModal();
});

function renderUserInfo(user) {
  const nameEl = document.getElementById('dash-user-name');
  const roleEl = document.getElementById('dash-user-role');
  const avatarEl = document.getElementById('dash-user-avatar');

  if (nameEl) nameEl.textContent = user.name;
  if (roleEl) roleEl.textContent = `${user.studentId || user.email} \u2022 ${user.role.toUpperCase()}`;
  if (avatarEl) {
    const initials = user.name
      ? user.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
      : 'U';
    avatarEl.textContent = initials;
  }
}

function initTabNavigation() {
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

async function loadUserDashboardData() {
  try {
    // 1. Fetch user's reported items
    const itemsRes = await apiRequest('/items/user/my-items');
    const items = itemsRes.items || [];

    // 2. Fetch user's submitted claims
    const claimsRes = await apiRequest('/claims/my/submitted');
    const claims = claimsRes.claims || [];

    // Compute stats
    const lostCount = items.filter((i) => i.type === 'lost').length;
    const foundCount = items.filter((i) => i.type === 'found').length;
    const pendingClaims = claims.filter((c) => c.status === 'pending').length;
    const approvedClaims = claims.filter((c) => c.status === 'approved').length;

    // Update Counter Badges
    document.getElementById('stat-my-lost').textContent = lostCount;
    document.getElementById('stat-my-found').textContent = foundCount;
    document.getElementById('stat-my-pending-claims').textContent = pendingClaims;
    document.getElementById('stat-my-approved-claims').textContent = approvedClaims;

    renderMyItemsTable(items);
    renderMyClaimsTable(claims);
  } catch (err) {
    showToast(err.message || 'Error loading dashboard data.', 'error');
  }
}

function renderMyItemsTable(items) {
  const tbody = document.getElementById('my-items-tbody');
  if (!tbody) return;

  if (items.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center" style="padding: 2.5rem;">
          <div style="font-size: 2rem;">📭</div>
          <p style="margin-top: 0.5rem; color: var(--text-muted);">You have not reported any lost or found items yet.</p>
          <div style="margin-top: 1rem; display: flex; justify-content: center; gap: 0.5rem;">
            <a href="report-lost.html" class="btn btn-primary btn-sm">Report Lost Item</a>
            <a href="report-found.html" class="btn btn-outline btn-sm">Report Found Item</a>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = items
    .map((item) => {
      const typeBadge = item.type === 'lost' ? 'badge-lost' : 'badge-found';
      const statusBadge =
        item.status === 'resolved'
          ? 'badge-resolved'
          : item.status === 'claimed'
          ? 'badge-claimed'
          : 'badge-active';

      return `
      <tr>
        <td>
          <strong><a href="item-details.html?id=${encodeURIComponent(item._id)}" style="color: var(--primary);">${escapeHtml(item.title)}</a></strong>
        </td>
        <td><span class="badge ${typeBadge}">${escapeHtml((item.type || '').toUpperCase())}</span></td>
        <td>${escapeHtml(item.category)}</td>
        <td>📍 ${escapeHtml(item.location)}</td>
        <td><span class="badge ${statusBadge}">${escapeHtml(item.status)}</span></td>
        <td>
          <div class="table-actions">
            <a href="item-details.html?id=${encodeURIComponent(item._id)}" class="btn btn-outline btn-sm" title="View Details">👁️</a>
            <button class="btn btn-outline btn-sm btn-edit-item" data-id="${escapeHtml(item._id)}" title="Edit Item">✏️</button>
            <button class="btn btn-danger btn-sm btn-delete-item" data-id="${escapeHtml(item._id)}" title="Delete Item">🗑️</button>
          </div>
        </td>
      </tr>
    `;
    })
    .join('');

  // Attach delete handlers
  tbody.querySelectorAll('.btn-delete-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      showConfirmDialog({
        title: 'Delete Item Report?',
        message: 'Are you sure you want to delete this listing?',
        confirmText: 'Delete',
        isDanger: true,
        onConfirm: async () => {
          try {
            await apiRequest(`/items/${id}`, { method: 'DELETE' });
            showToast('Item deleted successfully.', 'success');
            loadUserDashboardData();
          } catch (e) {
            showToast(e.message, 'error');
          }
        }
      });
    });
  });

  // Attach edit handlers
  tbody.querySelectorAll('.btn-edit-item').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      try {
        const data = await apiRequest(`/items/${id}`);
        openEditModal(data.item);
      } catch (e) {
        showToast(e.message, 'error');
      }
    });
  });
}

function renderMyClaimsTable(claims) {
  const tbody = document.getElementById('my-claims-tbody');
  if (!tbody) return;

  if (claims.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center" style="padding: 2.5rem;">
          <div style="font-size: 2rem;">📂</div>
          <p style="margin-top: 0.5rem; color: var(--text-muted);">You have not submitted any ownership claims yet.</p>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = claims
    .map((c) => {
      const statusBadge =
        c.status === 'approved'
          ? 'badge-resolved'
          : c.status === 'rejected'
          ? 'badge-rejected'
          : 'badge-pending';

      const itemTitle = c.item ? c.item.title : 'Item Removed';
      const itemId = c.item ? c.item._id : '';
      const proofPreview = c.proofDescription
        ? c.proofDescription.substring(0, 60) + (c.proofDescription.length > 60 ? '...' : '')
        : '';

      return `
      <tr>
        <td>
          ${itemId ? `<a href="item-details.html?id=${encodeURIComponent(itemId)}" style="color: var(--primary); font-weight: 600;">${escapeHtml(itemTitle)}</a>` : escapeHtml(itemTitle)}
        </td>
        <td>${escapeHtml(formatDate(c.createdAt))}</td>
        <td>${escapeHtml(proofPreview)}</td>
        <td><span class="badge ${statusBadge}">${escapeHtml((c.status || '').toUpperCase())}</span></td>
        <td>
          <span style="font-size: 0.8rem; color: var(--text-muted);">${escapeHtml(c.reviewNotes || 'Under campus security review')}</span>
        </td>
      </tr>
    `;
    })
    .join('');
}

// Edit Item Modal
function initEditItemModal() {
  const form = document.getElementById('edit-item-form');
  const backdrop = document.getElementById('edit-modal-backdrop');
  const closeBtn = document.getElementById('edit-modal-close');
  const cancelBtn = document.getElementById('edit-modal-cancel');

  if (closeBtn && backdrop) closeBtn.onclick = () => backdrop.classList.remove('show');
  if (cancelBtn && backdrop) cancelBtn.onclick = () => backdrop.classList.remove('show');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('edit-item-id').value;
      const title = document.getElementById('edit-title').value.trim();
      const category = document.getElementById('edit-category').value;
      const location = document.getElementById('edit-location').value;
      const locationDetails = document.getElementById('edit-location-details').value.trim();
      const description = document.getElementById('edit-description').value.trim();
      const status = document.getElementById('edit-status').value;

      try {
        await apiRequest(`/items/${id}`, {
          method: 'PUT',
          body: JSON.stringify({
            title,
            category,
            location,
            locationDetails,
            description,
            status
          })
        });

        backdrop.classList.remove('show');
        showToast('Item updated successfully!', 'success');
        loadUserDashboardData();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
}

function openEditModal(item) {
  const backdrop = document.getElementById('edit-modal-backdrop');
  if (!backdrop) return;

  document.getElementById('edit-item-id').value = item._id;
  document.getElementById('edit-title').value = item.title;
  document.getElementById('edit-category').value = item.category;
  document.getElementById('edit-location').value = item.location;
  document.getElementById('edit-location-details').value = item.locationDetails || '';
  document.getElementById('edit-description').value = item.description;
  document.getElementById('edit-status').value = item.status;

  backdrop.classList.add('show');
}

// Profile update form
function initProfileForm(user) {
  const form = document.getElementById('profile-form');
  if (!form) return;

  document.getElementById('profile-name').value = user.name || '';
  document.getElementById('profile-email').value = user.email || '';
  document.getElementById('profile-studentId').value = user.studentId || '';
  document.getElementById('profile-phone').value = user.phone || '';
  if (document.getElementById('profile-dept')) {
    document.getElementById('profile-dept').value = user.department || '';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('profile-name').value.trim();
    const phone = document.getElementById('profile-phone').value.trim();
    const department = document.getElementById('profile-dept') ? document.getElementById('profile-dept').value.trim() : '';
    const currentPassword = document.getElementById('profile-curr-password').value;
    const newPassword = document.getElementById('profile-new-password').value;

    const payload = { name, phone, department };
    if (newPassword) {
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }

    try {
      const res = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });

      setCurrentUser(res.user);
      renderUserInfo(res.user);
      showToast('Profile updated successfully!', 'success');

      document.getElementById('profile-curr-password').value = '';
      document.getElementById('profile-new-password').value = '';
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    }
  });
}
