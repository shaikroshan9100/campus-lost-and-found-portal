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
