/**
 * Campus Lost and Found Portal - Sai University
 * Report Lost & Found Item Form Controller with Feature A Duplicate Alerts
 */

document.addEventListener('DOMContentLoaded', () => {
  // Guard: require login
  const token = getAuthToken();
  const user = getCurrentUser();

  if (!token || !user) {
    showToast('Please log in first to report an item.', 'warning');
    setTimeout(() => {
      window.location.href = `login.html?redirect=${encodeURIComponent(window.location.href)}`;
    }, 800);
    return;
  }

  // Pre-fill contact info
  const contactInput = document.getElementById('contactInfo');
  if (contactInput && !contactInput.value) {
    contactInput.value = `${user.name} (${user.email}) | ${user.phone}`;
  }

  initImageUpload();
  initDuplicateCheck();
  initReportFormSubmit();
});

// Drag & Drop Image Handler with preview
function initImageUpload() {
  const dropzone = document.getElementById('image-dropzone');
  const fileInput = document.getElementById('image');
  const previewContainer = document.getElementById('upload-preview-container');
  const previewImg = document.getElementById('upload-preview-img');
  const removeBtn = document.getElementById('btn-remove-preview');

  if (!dropzone || !fileInput) return;

  dropzone.addEventListener('click', () => fileInput.click());

  ['dragenter', 'dragover'].forEach((eventName) => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files && files.length > 0) {
      fileInput.files = files;
      showPreview(files[0]);
    }
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files.length > 0) {
      showPreview(fileInput.files[0]);
    }
  });

  if (removeBtn) {
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.value = '';
      if (previewContainer) previewContainer.style.display = 'none';
      dropzone.style.display = 'block';
    });
  }

  function showPreview(file) {
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, WebP).', 'warning');
      fileInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (previewImg && previewContainer) {
        previewImg.src = e.target.result;
        previewContainer.style.display = 'block';
        dropzone.style.display = 'none';
      }
    };
    reader.readAsDataURL(file);
  }
}

// Feature A: Real-Time Duplicate / Similar Item Alert
function initDuplicateCheck() {
  const titleInput = document.getElementById('title');
  const categorySelect = document.getElementById('category');
  const locationSelect = document.getElementById('location');
  const banner = document.getElementById('duplicate-alert-banner');
  const duplicateList = document.getElementById('duplicate-list');
  const form = document.getElementById('report-item-form');

  if (!titleInput || !banner || !form) return;

  const type = form.getAttribute('data-type') || 'lost';

  let debounceTimer = null;

  const triggerCheck = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      const title = titleInput.value.trim();
      const category = categorySelect ? categorySelect.value : '';
      const location = locationSelect ? locationSelect.value : '';

      if (title.length < 3) {
        banner.classList.remove('show');
        return;
      }

      try {
        const res = await apiRequest('/items/check-duplicates', {
          method: 'POST',
          body: JSON.stringify({ title, category, location, type })
        });

        if (res.success && res.duplicates && res.duplicates.length > 0) {
          duplicateList.innerHTML = res.duplicates
            .map(
              (d) => `
            <div class="duplicate-item-row">
              <div class="duplicate-item-info">
                <strong><a href="item-details.html?id=${encodeURIComponent(d.item._id)}" target="_blank" style="color: var(--primary);">${escapeHtml(d.item.title)}</a></strong>
                <span style="font-size: 0.775rem; color: var(--text-muted);">
                  ${escapeHtml((d.item.type || '').toUpperCase())} &bull; 📍 ${escapeHtml(d.item.location)} &bull; ${escapeHtml((d.matchReasons || []).join(', '))} (${escapeHtml(d.score)}% match)
                </span>
              </div>
              <a href="item-details.html?id=${encodeURIComponent(d.item._id)}" target="_blank" class="btn btn-outline btn-sm">Inspect &rarr;</a>
            </div>
          `
            )
            .join('');

          banner.classList.add('show');
        } else {
          banner.classList.remove('show');
        }
      } catch (e) {
        // Silent duplicate check failure
      }
    }, 450);
  };

  titleInput.addEventListener('input', triggerCheck);
  if (categorySelect) categorySelect.addEventListener('change', triggerCheck);
  if (locationSelect) locationSelect.addEventListener('change', triggerCheck);
}

// Form Submission
function initReportFormSubmit() {
  const form = document.getElementById('report-item-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const submitBtn = form.querySelector('button[type="submit"]');
    const type = form.getAttribute('data-type') || 'lost';

    const formData = new FormData(form);
    formData.append('type', type);

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="loading-spinner" style="width: 18px; height: 18px; border-width: 2px;"></span> Publishing Report...';

      const res = await apiRequest('/items', {
        method: 'POST',
        body: formData
      });

      showToast(`${type.toUpperCase()} item reported successfully!`, 'success');

      setTimeout(() => {
        if (res.item && res.item._id) {
          window.location.href = `item-details.html?id=${res.item._id}`;
        } else {
          window.location.href = 'dashboard.html';
        }
      }, 700);
    } catch (err) {
      showToast(err.message || 'Failed to submit report. Please check fields.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `Submit ${type === 'lost' ? 'Lost' : 'Found'} Report`;
    }
  });
}
