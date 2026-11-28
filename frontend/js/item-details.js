/**
 * Campus Lost and Found Portal - Sai University
 * Item Details & Claim Submission Controller
 */

let currentItem = null;

document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const itemId = urlParams.get('id');

  if (!itemId) {
    showToast('Invalid item ID requested.', 'error');
    setTimeout(() => {
      window.location.href = 'items.html';
    }, 1000);
    return;
  }

  fetchItemDetails(itemId);
  initClaimModal();
});

async function fetchItemDetails(itemId) {
  const container = document.getElementById('item-details-container');
  if (!container) return;

  try {
    const data = await apiRequest(`/items/${itemId}`);
    currentItem = data.item;
    const duplicates = data.potentialDuplicates || [];

    renderItemDetails(currentItem, duplicates);
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <h3 class="empty-state-title">Item Not Found</h3>
        <p class="empty-state-desc">${escapeHtml(err.message || 'This item listing may have been removed or does not exist.')}</p>
        <a href="items.html" class="btn btn-primary btn-sm">Return to Catalog</a>
      </div>
    `;
  }
}

function renderItemDetails(item, duplicates) {
  const container = document.getElementById('item-details-container');
  if (!container) return;

  const user = getCurrentUser();
  const isReporter = user && item.reportedBy && (user.id === item.reportedBy._id || user.id === item.reportedBy);
  const isAdmin = user && user.role === 'admin';

  const typeBadgeClass = item.type === 'lost' ? 'badge-lost' : 'badge-found';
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

  const imageUrl = typeof getAssetUrl === 'function' ? getAssetUrl(item.image) : (item.image || '');
  const imageHtml = imageUrl
    ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(item.title)}" style="width: 100%; height: 100%; object-fit: contain; border-radius: var(--radius-md);">`
    : `<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; font-size:4.5rem; opacity:0.6;">
        ${catIcon}
        <span style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.5rem;">No photograph provided</span>
       </div>`;

  // Duplicates alert HTML (Feature A)
  let duplicatesHtml = '';
  if (duplicates.length > 0) {
    duplicatesHtml = `
      <div class="duplicate-alert-banner show" style="margin-top: 2rem;">
        <div class="duplicate-banner-header">
          <span>⚡ Feature A: Similar Campus Listings Found (${duplicates.length})</span>
        </div>
        <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.75rem;">
          Our system detected matching reports based on item keywords, category and campus location:
        </p>
        <div class="duplicate-list">
          ${duplicates
            .map(
              (d) => `
            <div class="duplicate-item-row">
              <div class="duplicate-item-info">
                <strong><a href="item-details.html?id=${encodeURIComponent(d.item._id)}" style="color: var(--primary); text-decoration: underline;">${escapeHtml(d.item.title)}</a></strong>
                <span style="font-size: 0.775rem; color: var(--text-muted);">
                  ${escapeHtml((d.item.type || '').toUpperCase())} &bull; 📍 ${escapeHtml(d.item.location)} &bull; ${escapeHtml((d.matchReasons || []).join(', '))} (${escapeHtml(d.score)}% match)
                </span>
              </div>
              <a href="item-details.html?id=${encodeURIComponent(d.item._id)}" class="btn btn-outline btn-sm">Inspect &rarr;</a>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  // Claim or Action button
  let actionButtonHtml = '';
  if (item.status === 'resolved') {
    actionButtonHtml = `
      <div style="background: var(--success-bg); border: 1px solid var(--success-border); border-radius: var(--radius-md); padding: 1rem; color: var(--success); font-weight: 600;">
        ✓ This item has been verified and returned to its rightful owner.
      </div>
    `;
  } else if (item.status === 'claimed') {
    if (isReporter || isAdmin) {
      actionButtonHtml = `
        <div style="background: var(--warning-bg); border: 1px solid var(--warning-border); border-radius: var(--radius-md); padding: 0.85rem 1rem; color: var(--warning); font-weight: 600; margin-bottom: 1rem;">
          ⏳ A claim has been approved for this item. Mark as resolved once handover is complete.
        </div>
        <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
          <button class="btn btn-success" id="btn-mark-resolved">Mark as Resolved</button>
          <button class="btn btn-danger btn-outline" id="btn-delete-item">Delete Listing</button>
        </div>
      `;
    } else {
      actionButtonHtml = `
        <div style="background: var(--warning-bg); border: 1px solid var(--warning-border); border-radius: var(--radius-md); padding: 1rem; color: var(--warning); font-weight: 600; margin-bottom: 0.75rem;">
          ⏳ This item currently has an approved claim and is no longer available for new claims.
        </div>
        <button class="btn btn-outline btn-lg" disabled style="opacity: 0.6; cursor: not-allowed;">
          Item Unavailable (Claimed)
        </button>
      `;
    }
  } else if (item.status !== 'active') {
    actionButtonHtml = `
      <div style="background: var(--bg-card-subtle); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 1rem; color: var(--text-muted); font-weight: 600;">
        This listing is currently inactive and cannot be claimed.
      </div>
    `;
  } else if (isReporter) {
    actionButtonHtml = `
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
        <button class="btn btn-success" id="btn-mark-resolved">Mark as Resolved</button>
        <button class="btn btn-danger btn-outline" id="btn-delete-item">Delete Listing</button>
      </div>
    `;
  } else if (isAdmin) {
    actionButtonHtml = `
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
        <button class="btn btn-primary" id="btn-open-claim-modal">Submit Claim on Behalf of Student</button>
        <button class="btn btn-success" id="btn-mark-resolved">Mark Resolved</button>
        <button class="btn btn-danger btn-outline" id="btn-delete-item">Delete Inappropriate Listing</button>
      </div>
    `;
  } else {
    // Normal student viewer
    actionButtonHtml = `
      <button class="btn btn-primary btn-lg" id="btn-open-claim-modal">
        🙋 Claim This Item
      </button>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.5rem;">
        You will be required to provide verifying proof of ownership (identifying marks, serial number, receipts).
      </p>
    `;
  }

  container.innerHTML = `
    <div style="display: grid; grid-template-columns: 1fr 1.25fr; gap: 2.5rem; align-items: start;" class="item-details-layout">
      <!-- Left Column: Image -->
      <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 1.5rem; box-shadow: var(--shadow-md);">
        <div style="height: 340px; background: var(--bg-card-subtle); border-radius: var(--radius-md); overflow: hidden; display: flex; align-items: center; justify-content: center;">
          ${imageHtml}
        </div>
        <div style="margin-top: 1.25rem; display: flex; gap: 0.5rem; justify-content: space-between; align-items: center;">
          <span class="badge ${typeBadgeClass}" style="font-size: 0.85rem; padding: 0.35rem 0.85rem;">${escapeHtml((item.type || '').toUpperCase())}</span>
          <span class="badge ${statusBadgeClass}" style="font-size: 0.85rem; padding: 0.35rem 0.85rem;">${escapeHtml(item.status)}</span>
        </div>
      </div>

      <!-- Right Column: Info & Actions -->
      <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 2rem; box-shadow: var(--shadow-md);">
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
          <span class="badge badge-category" style="font-size: 0.85rem;">${escapeHtml(item.category)}</span>
          <span style="font-size: 0.8rem; color: var(--text-muted);">&bull; Reported ${escapeHtml(timeAgo(item.createdAt))}</span>
        </div>

        <h1 style="font-size: 2rem; margin-bottom: 1rem; color: var(--text-main);">${escapeHtml(item.title)}</h1>

        <div style="background: var(--bg-card-subtle); border-radius: var(--radius-md); padding: 1.25rem; margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem; font-size: 0.925rem;">
            <span>📍 Campus Location:</span>
            <strong>${escapeHtml(item.location)}</strong>
            ${item.locationDetails ? `<span style="color: var(--text-muted);">(${escapeHtml(item.locationDetails)})</span>` : ''}
          </div>
          <div style="display: flex; align-items: center; gap: 0.75rem; font-size: 0.925rem;">
            <span>📅 Incident Date:</span>
            <strong>${escapeHtml(formatDate(item.date))}</strong>
          </div>
          <div style="display: flex; align-items: center; gap: 0.75rem; font-size: 0.925rem;">
            <span>👤 Reported By:</span>
            <strong>${escapeHtml(item.reportedBy && item.reportedBy.name ? item.reportedBy.name : 'University Member')}</strong>
            ${item.reportedBy && item.reportedBy.studentId ? `<span class="badge badge-category">${escapeHtml(item.reportedBy.studentId)}</span>` : ''}
          </div>
        </div>

        <div style="margin-bottom: 1.75rem;">
          <h3 style="font-size: 1.1rem; margin-bottom: 0.5rem;">Item Description</h3>
          <p style="font-size: 0.95rem; line-height: 1.6; color: var(--text-main); white-space: pre-wrap;">${escapeHtml(item.description)}</p>
        </div>

        <div style="margin-bottom: 2rem;">
          <h3 style="font-size: 1.1rem; margin-bottom: 0.5rem;">Contact Information</h3>
          <p style="font-size: 0.9rem; color: var(--text-muted);">${escapeHtml(item.contactInfo || 'Protected — visible to the reporter, campus administrators, or approved claimants via the claims workflow.')}</p>
        </div>

        <div class="item-action-area">
          ${actionButtonHtml}
        </div>
      </div>
    </div>

    ${duplicatesHtml}
  `;

  // Attach dynamic button listeners
  const openClaimBtn = document.getElementById('btn-open-claim-modal');
  if (openClaimBtn) {
    openClaimBtn.addEventListener('click', () => {
      if (!user) {
        showToast('Please log in to submit a claim for this item.', 'warning');
        setTimeout(() => {
          window.location.href = `login.html?redirect=${encodeURIComponent(window.location.href)}`;
        }, 800);
        return;
      }
      openClaimModal();
    });
  }

  const markResolvedBtn = document.getElementById('btn-mark-resolved');
  if (markResolvedBtn) {
    markResolvedBtn.addEventListener('click', () => {
      showConfirmDialog({
        title: 'Mark Item as Resolved?',
        message: 'Are you sure this item has been reunited with its rightful owner?',
        confirmText: 'Yes, Mark Resolved',
        onConfirm: async () => {
          try {
            await apiRequest(`/items/${item._id}`, {
              method: 'PUT',
              body: JSON.stringify({ status: 'resolved' })
            });
            showToast('Item successfully marked as resolved!', 'success');
            setTimeout(() => location.reload(), 600);
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    });
  }

  const deleteItemBtn = document.getElementById('btn-delete-item');
  if (deleteItemBtn) {
    deleteItemBtn.addEventListener('click', () => {
      showConfirmDialog({
        title: 'Delete Item Listing?',
        message: 'This action cannot be undone. All claims associated with this item will be affected.',
        confirmText: 'Delete Permanently',
        isDanger: true,
        onConfirm: async () => {
          try {
            await apiRequest(`/items/${item._id}`, { method: 'DELETE' });
            showToast('Item listing has been removed.', 'info');
            setTimeout(() => {
              window.location.href = 'items.html';
            }, 600);
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    });
  }
}

// Modal handling
function initClaimModal() {
  const form = document.getElementById('claim-form');
  const closeBtn = document.getElementById('claim-modal-close');
  const cancelBtn = document.getElementById('claim-modal-cancel');
  const backdrop = document.getElementById('claim-modal-backdrop');

  if (closeBtn && backdrop) {
    closeBtn.addEventListener('click', () => backdrop.classList.remove('show'));
  }
  if (cancelBtn && backdrop) {
    cancelBtn.addEventListener('click', () => backdrop.classList.remove('show'));
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentItem) return;

      const proofDescription = document.getElementById('claim-proof').value.trim();
      const identifyingMarks = document.getElementById('claim-marks').value.trim();
      const contactPhone = document.getElementById('claim-phone').value.trim();
      const submitBtn = form.querySelector('button[type="submit"]');

      if (!proofDescription || !contactPhone) {
        showToast('Please provide proof description and phone number.', 'error');
        return;
      }

      try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="loading-spinner" style="width: 16px; height: 16px;"></span> Submitting...';

        await apiRequest('/claims', {
          method: 'POST',
          body: JSON.stringify({
            itemId: currentItem._id,
            proofDescription,
            identifyingMarks,
            contactPhone
          })
        });

        backdrop.classList.remove('show');
        showToast('Your claim has been submitted for review!', 'success');
        setTimeout(() => {
          window.location.href = 'claims.html';
        }, 900);
      } catch (err) {
        showToast(err.message || 'Failed to submit claim.', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Submit Ownership Claim';
      }
    });
  }
}

function openClaimModal() {
  const backdrop = document.getElementById('claim-modal-backdrop');
  const user = getCurrentUser();
  if (backdrop) {
    if (user && user.phone) {
      const phoneInput = document.getElementById('claim-phone');
      if (phoneInput && !phoneInput.value) {
        phoneInput.value = user.phone;
      }
    }
    backdrop.classList.add('show');
  }
}
