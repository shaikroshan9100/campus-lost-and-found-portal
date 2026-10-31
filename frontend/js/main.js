/**
 * Campus Lost and Found Portal - Sai University
 * Landing Page (Home) Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  loadPortalStats();
  loadRecentItems();
  initSearchHandler();
  initCategoryCards();
});

// Load dynamic stats from backend
async function loadPortalStats() {
  try {
    const data = await apiRequest('/items/portal-stats');
    if (data.success && data.stats) {
      animateCounter('stat-total-items', data.stats.totalItems || 0);
      animateCounter('stat-total-lost', data.stats.totalLost || 0);
      animateCounter('stat-total-found', data.stats.totalFound || 0);
      animateCounter('stat-total-resolved', data.stats.totalResolved || 0);
    }
  } catch (err) {
    console.warn('Could not fetch portal stats:', err);
  }
}

function animateCounter(id, targetValue) {
  const el = document.getElementById(id);
  if (!el) return;

  let current = 0;
  const increment = Math.ceil(targetValue / 25) || 1;
  const timer = setInterval(() => {
    current += increment;
    if (current >= targetValue) {
      el.textContent = targetValue;
      clearInterval(timer);
    } else {
      el.textContent = current;
    }
  }, 30);
}

// Load recently reported items
async function loadRecentItems() {
  const container = document.getElementById('recent-items-container');
  if (!container) return;

  try {
    container.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 2rem;">
        <span class="loading-spinner"></span>
        <p style="margin-top: 0.5rem; color: var(--text-muted);">Retrieving verified campus listings...</p>
      </div>
    `;

    const data = await apiRequest('/items?limit=6&sort=newest');

    if (!data.items || data.items.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1/-1;">
          <div class="empty-state">
            <div class="empty-state-icon">📦</div>
            <h3 class="empty-state-title">No Recent Reports</h3>
            <p class="empty-state-desc">There are no recently reported lost or found items on campus right now.</p>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = '';
    data.items.forEach((item) => {
      container.appendChild(createItemCardElement(item));
    });
  } catch (err) {
    container.innerHTML = `
      <div style="grid-column: 1/-1;">
        <div class="empty-state">
          <div class="empty-state-icon">⚠️</div>
          <h3 class="empty-state-title">Unable to Load Items</h3>
          <p class="empty-state-desc">${err.message || 'Please ensure the backend server is running.'}</p>
        </div>
      </div>
    `;
  }
}

// Helper to construct modern item card
function createItemCardElement(item) {
  const card = document.createElement('div');
  card.className = 'item-card';

  const typeBadgeClass = item.type === 'lost' ? 'badge-lost' : 'badge-found';
  const typeText = item.type.toUpperCase();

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

  const imageHtml = item.image
    ? `<img src="${item.image}" alt="${item.title}" class="card-img" onerror="this.onerror=null; this.src=''; this.parentElement.innerHTML='<span class=\\'card-img-placeholder\\'>${catIcon}</span>';">`
    : `<span class="card-img-placeholder">${catIcon}</span>`;

  card.innerHTML = `
    <div class="card-img-container">
      ${imageHtml}
      <span class="badge ${typeBadgeClass} card-type-badge">${typeText}</span>
      <span class="badge ${statusBadgeClass} card-status-badge">${item.status}</span>
    </div>
    <div class="card-body">
      <div class="card-meta">
        <span class="badge badge-category">${item.category}</span>
        <span>${timeAgo(item.createdAt)}</span>
      </div>
      <h3 class="card-title">${item.title}</h3>
      <p class="card-description">${item.description}</p>
      <div class="card-details">
        <div class="card-detail-item">
          <span>📍</span> <strong>${item.location}</strong>
          ${item.locationDetails ? `&bull; <span style="color: var(--text-dim);">${item.locationDetails}</span>` : ''}
        </div>
        <div class="card-detail-item">
          <span>📅</span> <span>${formatDate(item.date)}</span>
        </div>
      </div>
      <div class="card-actions">
        <a href="item-details.html?id=${item._id}" class="btn btn-outline btn-sm btn-block">
          View Details &rarr;
        </a>
      </div>
    </div>
  `;

  return card;
}

// Search bar handler on Hero section
function initSearchHandler() {
  const searchForm = document.getElementById('hero-search-form');
  const searchInput = document.getElementById('hero-search-input');
  const categorySelect = document.getElementById('hero-category-select');
  const locationSelect = document.getElementById('hero-location-select');

  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = searchInput ? searchInput.value.trim() : '';
      const category = categorySelect ? categorySelect.value : '';
      const location = locationSelect ? locationSelect.value : '';

      const params = new URLSearchParams();
      if (query) params.append('search', query);
      if (category && category !== 'All') params.append('category', category);
      if (location && location !== 'All') params.append('location', location);

      window.location.href = `items.html?${params.toString()}`;
    });
  }
}

// Category filter card click
function initCategoryCards() {
  const cards = document.querySelectorAll('.category-card');
  cards.forEach((card) => {
    card.addEventListener('click', () => {
      const cat = card.getAttribute('data-category');
      if (cat) {
        window.location.href = `items.html?category=${encodeURIComponent(cat)}`;
      }
    });
  });
}
