/**
 * Campus Lost and Found Portal - Sai University
 * Claims Management Page Controller
 */

let currentClaimToReview = null;

document.addEventListener('DOMContentLoaded', () => {
  const token = getAuthToken();
  const user = getCurrentUser();

  if (!token || !user) {
    showToast('Please sign in to view your claims.', 'warning');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 700);
    return;
  }

  initClaimsTabs();
  loadIncomingClaims();
  loadMySubmittedClaims();
  initReporterReviewModal();
});

function initClaimsTabs() {
  const tabs = document.querySelectorAll('.claims-tab');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');

      const targetId = tab.getAttribute('data-target');
      document.querySelectorAll('.claims-tab-content').forEach((c) => c.classList.remove('active'));
      const targetContent = document.getElementById(targetId);
      if (targetContent) targetContent.classList.add('active');
    });
  });
}

// Load claims received on items reported by current user
async function loadIncomingClaims() {
  const tbody = document.getElementById('incoming-claims-tbody');
  if (!tbody) return;

  try {
    const data = await apiRequest('/claims');
    const user = getCurrentUser();

    // Filter to claims where the item was reported by this user and claimant is not this user
    const currentUserId = user ? (user.id || user._id) : null;
    const incoming = (data.claims || []).filter((c) => {
      if (!c.item || !c.claimant) return false;
      const reporterId = c.item.reportedBy ? (c.item.reportedBy._id || c.item.reportedBy).toString() : '';
      const claimantId = (c.claimant._id || c.claimant).toString();
      return reporterId === currentUserId && claimantId !== currentUserId;
    });

    if (incoming.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center" style="padding: 2.5rem; color: var(--text-muted);">
            <div style="font-size: 2rem;">📬</div>
            <p style="margin-top: 0.5rem;">No claims have been submitted on your reported items yet.</p>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = incoming
      .map((c) => {
        const itemTitle = c.item ? c.item.title : 'Item Removed';
        const claimantName = c.claimant ? c.claimant.name : 'Unknown Student';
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
          <td>${escapeHtml(claimantName)} (${escapeHtml(claimantId)})</td>
          <td>${escapeHtml(c.contactPhone)}</td>
          <td>${escapeHtml(formatDate(c.createdAt))}</td>
          <td><span class="badge ${statusBadge}">${escapeHtml((c.status || '').toUpperCase())}</span></td>
          <td>
            ${
              c.status === 'pending'
                ? `<button class="btn btn-primary btn-sm btn-review-incoming" data-id="${escapeHtml(c._id)}" data-item="${escapeHtml(itemTitle)}" data-claimant="${escapeHtml(claimantName)}" data-phone="${escapeHtml(c.contactPhone)}" data-proof="${escapeHtml(c.proofDescription)}" data-marks="${escapeHtml(c.identifyingMarks || 'None')}">Review Proof</button>`
                : `<span style="font-size: 0.8rem; color: var(--text-muted);">${escapeHtml(c.reviewNotes || 'Decision finalized')}</span>`
            }
          </td>
        </tr>
      `;
      })
      .join('');

    tbody.querySelectorAll('.btn-review-incoming').forEach((btn) => {
      btn.addEventListener('click', () => {
        openReporterReviewModal(btn);
      });
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center" style="color: var(--danger);">Failed to load incoming claims: ${escapeHtml(err.message)}</td></tr>`;
  }
}

// Load claims submitted by this user
async function loadMySubmittedClaims() {
  const tbody = document.getElementById('submitted-claims-tbody');
  if (!tbody) return;

  try {
    const data = await apiRequest('/claims/my/submitted');
    const claims = data.claims || [];

    if (claims.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center" style="padding: 2.5rem; color: var(--text-muted);">
            <div style="font-size: 2rem;">📭</div>
            <p style="margin-top: 0.5rem;">You haven't submitted any claims yet.</p>
            <a href="items.html" class="btn btn-outline btn-sm" style="margin-top: 0.75rem;">Browse Found Items</a>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = claims
      .map((c) => {
        const itemTitle = c.item ? c.item.title : 'Item Removed';
        const itemId = c.item ? c.item._id : '';
        const statusBadge =
          c.status === 'approved'
            ? 'badge-resolved'
            : c.status === 'rejected'
            ? 'badge-rejected'
            : 'badge-pending';

        const proofPreview = c.proofDescription
          ? c.proofDescription.substring(0, 70) + (c.proofDescription.length > 70 ? '...' : '')
          : '';

        return `
        <tr>
          <td>
            ${itemId ? `<a href="item-details.html?id=${encodeURIComponent(itemId)}" style="color: var(--primary); font-weight: 600;">${escapeHtml(itemTitle)}</a>` : escapeHtml(itemTitle)}
          </td>
          <td>${escapeHtml(formatDate(c.createdAt))}</td>
          <td>${escapeHtml(proofPreview)}</td>
          <td><span class="badge ${statusBadge}">${escapeHtml((c.status || '').toUpperCase())}</span></td>
          <td><span style="font-size: 0.825rem; color: var(--text-muted);">${escapeHtml(c.reviewNotes || 'Pending verification with finder/admin')}</span></td>
        </tr>
      `;
      })
      .join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center" style="color: var(--danger);">Failed to load submitted claims: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function initReporterReviewModal() {
  const backdrop = document.getElementById('reporter-claim-review-backdrop');
  const closeBtn = document.getElementById('reporter-claim-review-close');
  const approveBtn = document.getElementById('btn-reporter-approve');
  const rejectBtn = document.getElementById('btn-reporter-reject');

  if (closeBtn && backdrop) closeBtn.onclick = () => backdrop.classList.remove('show');

  if (approveBtn) {
    approveBtn.addEventListener('click', async () => {
      if (!currentClaimToReview) return;
      const notes = document.getElementById('reporter-review-notes').value.trim();
      await submitDecision('approved', notes);
    });
  }

  if (rejectBtn) {
    rejectBtn.addEventListener('click', async () => {
      if (!currentClaimToReview) return;
      const notes = document.getElementById('reporter-review-notes').value.trim();
      await submitDecision('rejected', notes);
    });
  }

  async function submitDecision(status, reviewNotes) {
    try {
      await apiRequest(`/claims/${currentClaimToReview}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, reviewNotes })
      });
      backdrop.classList.remove('show');
      showToast(`Claim marked as ${status.toUpperCase()}!`, 'success');
      loadIncomingClaims();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
}

function openReporterReviewModal(btn) {
  const backdrop = document.getElementById('reporter-claim-review-backdrop');
  if (!backdrop) return;

  currentClaimToReview = btn.getAttribute('data-id');
  document.getElementById('rep-review-item').textContent = btn.getAttribute('data-item');
  document.getElementById('rep-review-claimant').textContent = btn.getAttribute('data-claimant');
  document.getElementById('rep-review-phone').textContent = btn.getAttribute('data-phone');
  document.getElementById('rep-review-proof').textContent = btn.getAttribute('data-proof');
  document.getElementById('rep-review-marks').textContent = btn.getAttribute('data-marks');
  document.getElementById('reporter-review-notes').value = '';

  backdrop.classList.add('show');
}
