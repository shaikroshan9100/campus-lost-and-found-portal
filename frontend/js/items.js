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

// Read URL parameters
function parseUrlParams() {
    const params = new URLSearchParams(window.location.search);

    currentFilters.search = params.get('search') || '';
    currentFilters.category = params.get('category') || 'All';
    currentFilters.location = params.get('location') || 'All';
    currentFilters.type = params.get('type') || 'all';
    currentFilters.status = params.get('status') || 'All';
    currentFilters.sort = params.get('sort') || 'newest';

    const searchInput = document.getElementById('filter-search');
    const catSelect = document.getElementById('filter-category');
    const locSelect = document.getElementById('filter-location');
    const statusSelect = document.getElementById('filter-status');
    const sortSelect = document.getElementById('filter-sort');

    if (searchInput) searchInput.value = currentFilters.search;
    if (catSelect) catSelect.value = currentFilters.category;
    if (locSelect) locSelect.value = currentFilters.location;
    if (statusSelect) statusSelect.value = currentFilters.status;
    if (sortSelect) sortSelect.value = currentFilters.sort;

    document.querySelectorAll('.filter-type-tab').forEach(tab => {
        tab.classList.toggle(
            'active',
            tab.getAttribute('data-type') === currentFilters.type
        );
    });
}

// Bind filter events
function bindFilterEvents() {
    const searchInput = document.getElementById('filter-search');
    const catSelect = document.getElementById('filter-category');
    const locSelect = document.getElementById('filter-location');
    const statusSelect = document.getElementById('filter-status');
    const sortSelect = document.getElementById('filter-sort');
    const clearBtn = document.getElementById('btn-clear-filters');

    let searchTimeout;

    if (searchInput) {
        searchInput.addEventListener('input', event => {
            clearTimeout(searchTimeout);

            searchTimeout = setTimeout(() => {
                currentFilters.search = event.target.value.trim();
                currentFilters.page = 1;
                fetchItems();
            }, 350);
        });
    }

    if (catSelect) {
        catSelect.addEventListener('change', event => {
            currentFilters.category = event.target.value || 'All';
            currentFilters.page = 1;
            fetchItems();
        });
    }

    if (locSelect) {
        locSelect.addEventListener('change', event => {
            currentFilters.location = event.target.value || 'All';
            currentFilters.page = 1;
            fetchItems();
        });
    }

    if (statusSelect) {
        statusSelect.addEventListener('change', event => {
            currentFilters.status = event.target.value || 'All';
            currentFilters.page = 1;
            fetchItems();
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', event => {
            currentFilters.sort = event.target.value || 'newest';
            currentFilters.page = 1;
            fetchItems();
        });
    }

    document.querySelectorAll('.filter-type-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-type-tab').forEach(item => {
                item.classList.remove('active');
            });

            tab.classList.add('active');
            currentFilters.type = tab.getAttribute('data-type') || 'all';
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

            document.querySelectorAll('.filter-type-tab').forEach(tab => {
                tab.classList.toggle(
                    'active',
                    tab.getAttribute('data-type') === 'all'
                );
            });

            window.history.pushState({}, '', window.location.pathname);
            fetchItems();
        });
    }
}

// Build API query parameters
function buildQueryParams() {
    const params = new URLSearchParams();

    if (currentFilters.search) {
        params.append('search', currentFilters.search);
    }

    if (currentFilters.category !== 'All') {
        params.append('category', currentFilters.category);
    }

    if (currentFilters.location !== 'All') {
        params.append('location', currentFilters.location);
    }

    if (currentFilters.type !== 'all') {
        params.append('type', currentFilters.type);
    }

    if (currentFilters.status !== 'All') {
        params.append('status', currentFilters.status);
    }

    params.append('sort', currentFilters.sort);
    params.append('page', String(currentFilters.page));
    params.append('limit', '30');

    return params;
}

// Fetch items from backend
async function fetchItems() {
    const container = document.getElementById('items-catalog-grid');
    const countBadge = document.getElementById('results-count-text');

    if (!container) return;

    container.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:3rem;">
            <span class="loading-spinner"></span>
            <p style="margin-top:0.5rem;color:var(--text-muted);">
                Fetching matching items from database...
            </p>
        </div>
    `;

    try {
        const params = buildQueryParams();
        const data = await apiRequest(`/items?${params.toString()}`);

        const items = Array.isArray(data.items) ? data.items : [];

        if (countBadge) {
            countBadge.textContent =
                `Showing ${items.length} of ${data.total || 0} items`;
        }

        if (items.length === 0) {
            container.innerHTML = `
                <div style="grid-column:1/-1;">
                    <div class="empty-state">
                        <div class="empty-state-icon">🔍</div>
                        <h3 class="empty-state-title">No Matching Items Found</h3>
                        <p class="empty-state-desc">
                            Try clearing your filters or searching with different campus keywords.
                        </p>
                        <button
                            class="btn btn-outline btn-sm"
                            id="reset-empty-filters">
                            Reset Filters
                        </button>
                    </div>
                </div>
            `;

            const resetButton = document.getElementById('reset-empty-filters');
            if (resetButton) {
                resetButton.addEventListener('click', () => {
                    const clearButton =
                        document.getElementById('btn-clear-filters');

                    if (clearButton) clearButton.click();
                });
            }

            return;
        }

        container.innerHTML = '';

        items.forEach(item => {
            if (typeof createItemCardElement === 'function') {
                container.appendChild(createItemCardElement(item));
            }
        });

    } catch (error) {
        console.error('Catalog loading error:', error);

        container.innerHTML = `
            <div style="grid-column:1/-1;">
                <div class="empty-state">
                    <div class="empty-state-icon">⚠️</div>
                    <h3 class="empty-state-title">Failed to Load Catalog</h3>
                    <p class="empty-state-desc">
                        ${escapeCatalogText(error.message || 'Error communicating with server.')}
                    </p>
                    <button
                        class="btn btn-outline btn-sm"
                        onclick="fetchItems()">
                        Try Again
                    </button>
                </div>
            </div>
        `;
    }
}

// Safely display error messages
function escapeCatalogText(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}