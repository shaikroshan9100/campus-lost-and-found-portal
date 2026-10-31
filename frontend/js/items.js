/**
 * Campus Lost and Found Portal - Sai University
 * Items Catalog & Advanced Search & Filter Controller
 */

let currentFilters = {
  search: '',
  category: 'All',
  location: 'All',
  type: 'all',
  status: 'All',
  sort: 'newest',
  page: 1
};

document.addEventListener('DOMContentLoaded', () => {
  parseUrlParams();
  bindFilterEvents();
  fetchItems();
});

// Read URL parameters on load (e.g. from hero search or category clicks)
function parseUrlParams() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('search')) currentFilters.search = params.get('search');
  if (params.get('category')) currentFilters.category = params.get('category');
  if (params.get('location')) currentFilters.location = params.get('location');
  if (params.get('type')) currentFilters.type = params.get('type');
  if (params.get('status')) currentFilters.status = params.get('status');
  if (params.get('sort')) currentFilters.sort = params.get('sort');

  // Sync with form controls
  const searchInput = document.getElementById('filter-search');
  const catSelect = document.getElementById('filter-category');
  const locSelect = document.getElementById('filter-location');
  const statusSelect = document.getElementById('filter-status');
  const sortSelect = document.getElementById('filter-sort');

  if (searchInput && currentFilters.search) searchInput.value = currentFilters.search;
  if (catSelect && currentFilters.category) catSelect.value = currentFilters.category;
  if (locSelect && currentFilters.location) locSelect.value = currentFilters.location;
  if (statusSelect && currentFilters.status) statusSelect.value = currentFilters.status;
  if (sortSelect && currentFilters.sort) sortSelect.value = currentFilters.sort;

  // Sync type tabs
  document.querySelectorAll('.filter-type-tab').forEach((tab) => {
    if (tab.getAttribute('data-type') === currentFilters.type) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });
}

// Bind event listeners to filter controls
function bindFilterEvents() {
  const searchInput = document.getElementById('filter-search');
  const catSelect = document.getElementById('filter-category');
  const locSelect = document.getElementById('filter-location');
  const statusSelect = document.getElementById('filter-status');
  const sortSelect = document.getElementById('filter-sort');
  const clearBtn = document.getElementById('btn-clear-filters');

  let searchTimeout = null;
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        currentFilters.search = e.target.value.trim();
        currentFilters.page = 1;
        fetchItems();
      }, 350);
    });
  }

  if (catSelect) {
    catSelect.addEventListener('change', (e) => {
      currentFilters.category = e.target.value;
      currentFilters.page = 1;
      fetchItems();
    });
  }

  if (locSelect) {
    locSelect.addEventListener('change', (e) => {
      currentFilters.location = e.target.value;
      currentFilters.page = 1;
      fetchItems();
    });
  }

  if (statusSelect) {
    statusSelect.addEventListener('change', (e) => {
      currentFilters.status = e.target.value;
      currentFilters.page = 1;
      fetchItems();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      currentFilters.sort = e.target.value;
      currentFilters.page = 1;
      fetchItems();
    });
  }

  // Type tabs (All / Lost / Found)
  document.querySelectorAll('.filter-type-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.filter-type-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilters.type = tab.getAttribute('data-type');
      currentFilters.page = 1;
      fetchItems();
    });
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      currentFilters = {
        search: '',
        category: 'All',
        location: 'All',
        type: 'all',
        status: 'All',
        sort: 'newest',
        page: 1
      };
      if (searchInput) searchInput.value = '';
      if (catSelect) catSelect.value = 'All';
      if (locSelect) locSelect.value = 'All';
      if (statusSelect) statusSelect.value = 'All';
      if (sortSelect) sortSelect.value = 'newest';

      document.querySelectorAll('.filter-type-tab').forEach((t) => {
        if (t.getAttribute('data-type') === 'all') t.classList.add('active');
        else t.classList.remove('active');
      });

      // Update URL without refresh
      window.history.pushState({}, '', window.location.pathname);
      fetchItems();
    });
  }
}

// Fetch items from API based on current filters
async function fetchItems() {
  const container = document.getElementById('items-catalog-grid');
  const countBadge = document.getElementById('results-count-text');

  if (!container) return;

  container.innerHTML = `
    <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
      <span class="loading-spinner"></span>
      <p style="margin-top: 0.5rem; color: var(--text-muted);">Fetching matching items from database...</p>
    </div>
  `;

  const queryParams = new URLSearchParams();
  if (currentFilters.search) queryParams.append('search', currentFilters.search);
  if (currentFilters.category !== 'All') queryParams.append('category', currentFilters.category);
  if (currentFilters.location !== 'All') queryParams.append('location', currentFilters.location);
  if (currentFilters.type !== 'all') queryParams.append('type', currentFilters.type);
  if (currentFilters.status !== 'All') queryParams.append('status', currentFilters.status);
  if (currentFilters.sort) queryParams.append('sort', currentFilters.sort);
  queryParams.append('limit', '30');

  try {
    const data = await apiRequest(`/items?${queryParams.toString()}`);

    if (countBadge) {
      countBadge.textContent = `Showing ${data.items ? data.items.length : 0} of ${data.total || 0} items`;
    }

    if (!data.items || data.items.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1/-1;">
          <div class="empty-state">
            <div class="empty-state-icon">🔍</div>
            <h3 class="empty-state-title">No Matching Items Found</h3>
            <p class="empty-state-desc">Try clearing your filters or searching with different campus keywords.</p>
            <button class="btn btn-outline btn-sm" onclick="document.getElementById('btn-clear-filters').click();">Reset Filters</button>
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
          <h3 class="empty-state-title">Failed to Load Catalog</h3>
          <p class="empty-state-desc">${err.message || 'Error communicating with database.'}</p>
        </div>
      </div>
    `;
  }
}
