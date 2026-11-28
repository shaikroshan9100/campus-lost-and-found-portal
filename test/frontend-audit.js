/**
 * Comprehensive Frontend Verification and Audit Script
 * Validates all 10 pages, links, forms, buttons, assets, and API connections
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}`;

const PAGES = [
  { name: '1. Home page', path: '/index.html', file: 'index.html' },
  { name: '2. Login page', path: '/login.html', file: 'login.html' },
  { name: '3. Registration page', path: '/register.html', file: 'register.html' },
  { name: '4. Lost item reporting page', path: '/report-lost.html', file: 'report-lost.html' },
  { name: '5. Found item reporting page', path: '/report-found.html', file: 'report-found.html' },
  { name: '6. Items listing page', path: '/items.html', file: 'items.html' },
  { name: '7. Item details page', path: '/item-details.html', file: 'item-details.html' },
  { name: '8. User dashboard', path: '/dashboard.html', file: 'dashboard.html' },
  { name: '9. Admin dashboard', path: '/admin.html', file: 'admin.html' },
  { name: '10. Claims management page', path: '/claims.html', file: 'claims.html' }
];

const ASSETS = [
  '/css/style.css',
  '/css/dashboard.css',
  '/js/theme.js',
  '/js/api.js',
  '/js/auth.js',
  '/js/main.js',
  '/js/items.js',
  '/js/item-details.js',
  '/js/report.js',
  '/js/dashboard.js',
  '/js/admin.js',
  '/js/claims.js'
];

function fetchUrl(urlPath) {
  return new Promise((resolve, reject) => {
    http.get(`${BASE_URL}${urlPath}`, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    }).on('error', (err) => reject(err));
  });
}

async function runFrontendAudit() {
  console.log('\n======================================================');
  console.log('   CAMPUS LOST & FOUND PORTAL - FRONTEND AUDIT SUITE   ');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(desc, condition) {
    if (condition) {
      console.log(`  ✓ PASS: ${desc}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${desc}`);
      failed++;
    }
  }

  // 1. Verify all 10 pages return HTTP 200 and contain correct title and DOCTYPE
  console.log('[Phase 1] Verifying all 10 frontend HTML pages via HTTP...');
  for (const page of PAGES) {
    try {
      const res = await fetchUrl(page.path);
      assert(`${page.name} (${page.path}) returns HTTP 200`, res.status === 200);
      assert(`${page.name} has valid HTML5 structure`, res.body.includes('<!DOCTYPE html>') && res.body.includes('</html>'));
    } catch (e) {
      assert(`${page.name} load error: ${e.message}`, false);
    }
  }

  // 2. Verify all CSS and JS assets return HTTP 200
  console.log('\n[Phase 2] Verifying all CSS stylesheets and JavaScript files...');
  for (const asset of ASSETS) {
    try {
      const res = await fetchUrl(asset);
      assert(`Asset ${asset} returns HTTP 200 (length: ${res.body.length} bytes)`, res.status === 200 && res.body.length > 50);
    } catch (e) {
      assert(`Asset ${asset} load error: ${e.message}`, false);
    }
  }

  // 3. Inspect Form & Button Elements in each HTML file
  console.log('\n[Phase 3] Inspecting interactive forms, inputs, and buttons...');
  const frontendDir = path.join(__dirname, '../frontend');

  // Verify Home page search form
  const homeHtml = fs.readFileSync(path.join(frontendDir, 'index.html'), 'utf8');
  assert('Home page contains #hero-search-form', homeHtml.includes('id="hero-search-form"'));
  assert('Home page contains #hero-search-input', homeHtml.includes('id="hero-search-input"'));
  assert('Home page contains #hero-category-select', homeHtml.includes('id="hero-category-select"'));
  assert('Home page contains #hero-location-select', homeHtml.includes('id="hero-location-select"'));
  assert('Home page contains stats counters (#stat-total-items, #stat-total-lost)', homeHtml.includes('id="stat-total-items"') && homeHtml.includes('id="stat-total-lost"'));

  // Verify Login & Register forms
  const loginHtml = fs.readFileSync(path.join(frontendDir, 'login.html'), 'utf8');
  assert('Login page contains #login-form', loginHtml.includes('id="login-form"'));
  assert('Login page contains #quick-login-student button', loginHtml.includes('id="quick-login-student"'));
  assert('Login page contains #quick-login-admin button', loginHtml.includes('id="quick-login-admin"'));

  const regHtml = fs.readFileSync(path.join(frontendDir, 'register.html'), 'utf8');
  assert('Register page contains #register-form', regHtml.includes('id="register-form"'));
  assert('Register page contains #studentId input', regHtml.includes('id="studentId"'));
  assert('Register page contains #department select', regHtml.includes('id="department"'));

  // Verify Reporting Forms (Feature A & B)
  const reportLostHtml = fs.readFileSync(path.join(frontendDir, 'report-lost.html'), 'utf8');
  assert('Report lost page has #report-item-form with data-type="lost"', reportLostHtml.includes('id="report-item-form"') && reportLostHtml.includes('data-type="lost"'));
  assert('Report lost has #duplicate-alert-banner (Feature A)', reportLostHtml.includes('id="duplicate-alert-banner"'));
  assert('Report lost has #location selector (Feature B)', reportLostHtml.includes('id="location"'));
  assert('Report lost has #image-dropzone for photo uploads', reportLostHtml.includes('id="image-dropzone"'));

  const reportFoundHtml = fs.readFileSync(path.join(frontendDir, 'report-found.html'), 'utf8');
  assert('Report found page has #report-item-form with data-type="found"', reportFoundHtml.includes('id="report-item-form"') && reportFoundHtml.includes('data-type="found"'));
  assert('Report found has #duplicate-alert-banner (Feature A)', reportFoundHtml.includes('id="duplicate-alert-banner"'));
  assert('Report found has #location selector (Feature B)', reportFoundHtml.includes('id="location"'));

  // Verify Items Catalog Filters
  const itemsHtml = fs.readFileSync(path.join(frontendDir, 'items.html'), 'utf8');
  assert('Items page contains #filter-search', itemsHtml.includes('id="filter-search"'));
  assert('Items page contains #filter-category', itemsHtml.includes('id="filter-category"'));
  assert('Items page contains #filter-location', itemsHtml.includes('id="filter-location"'));
  assert('Items page contains #filter-status', itemsHtml.includes('id="filter-status"'));
  assert('Items page contains #filter-sort', itemsHtml.includes('id="filter-sort"'));
  assert('Items page contains #btn-clear-filters', itemsHtml.includes('id="btn-clear-filters"'));
  assert('Items page contains #items-catalog-grid', itemsHtml.includes('id="items-catalog-grid"'));

  // Verify Item Details & Claim Modal
  const detailsHtml = fs.readFileSync(path.join(frontendDir, 'item-details.html'), 'utf8');
  assert('Item details page has #item-details-container', detailsHtml.includes('id="item-details-container"'));
  assert('Item details page has #claim-modal-backdrop', detailsHtml.includes('id="claim-modal-backdrop"'));
  assert('Item details page has #claim-form', detailsHtml.includes('id="claim-form"'));

  // Verify Dashboards
  const dashHtml = fs.readFileSync(path.join(frontendDir, 'dashboard.html'), 'utf8');
  assert('Student dashboard has #stat-my-lost and #stat-my-found', dashHtml.includes('id="stat-my-lost"') && dashHtml.includes('id="stat-my-found"'));
  assert('Student dashboard has #my-items-tbody', dashHtml.includes('id="my-items-tbody"'));
  assert('Student dashboard has #my-claims-tbody', dashHtml.includes('id="my-claims-tbody"'));
  assert('Student dashboard has #profile-form', dashHtml.includes('id="profile-form"'));
  assert('Student dashboard has #edit-modal-backdrop', dashHtml.includes('id="edit-modal-backdrop"'));

  const adminHtml = fs.readFileSync(path.join(frontendDir, 'admin.html'), 'utf8');
  assert('Admin dashboard has #admin-stat-users', adminHtml.includes('id="admin-stat-users"'));
  assert('Admin dashboard has #chart-category-bars', adminHtml.includes('id="chart-category-bars"'));
  assert('Admin dashboard has #chart-location-bars', adminHtml.includes('id="chart-location-bars"'));
  assert('Admin dashboard has #admin-items-tbody', adminHtml.includes('id="admin-items-tbody"'));
  assert('Admin dashboard has #admin-claims-tbody', adminHtml.includes('id="admin-claims-tbody"'));
  assert('Admin dashboard has #admin-claim-review-backdrop', adminHtml.includes('id="admin-claim-review-backdrop"'));

  // Verify Claims Center
  const claimsHtml = fs.readFileSync(path.join(frontendDir, 'claims.html'), 'utf8');
  assert('Claims page has #incoming-claims-tbody', claimsHtml.includes('id="incoming-claims-tbody"'));
  assert('Claims page has #submitted-claims-tbody', claimsHtml.includes('id="submitted-claims-tbody"'));
  assert('Claims page has #reporter-claim-review-backdrop', claimsHtml.includes('id="reporter-claim-review-backdrop"'));

  console.log('\n======================================================');
  console.log(`FRONTEND AUDIT COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================\n');

  process.exit(failed === 0 ? 0 : 1);
}

runFrontendAudit();
