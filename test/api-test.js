/**
 * Campus Lost and Found Portal - Automated REST API Verification Script
 * Tests all core university requirements and Postman test scenarios
 */

const http = require('http');
const path = require('path');

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}/api`;

let studentToken = '';
let adminToken = '';
let createdItemId = '';
let claimId = '';

let passedCount = 0;
let failedCount = 0;

function runHttpRequest(method, endpoint, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`);

    const headers = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const payload = body ? JSON.stringify(body) : null;
    if (payload) {
      headers['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      url,
      {
        method,
        headers
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = data ? JSON.parse(data) : {};
            resolve({ status: res.statusCode, data: parsed });
          } catch (e) {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      }
    );

    req.on('error', (err) => reject(err));
    if (payload) req.write(payload);
    req.end();
  });
}

function assert(description, condition) {
  if (condition) {
    console.log(`  ✓ PASS: ${description}`);
    passedCount++;
  } else {
    console.error(`  ✗ FAIL: ${description}`);
    failedCount++;
  }
}

async function runTestSuite() {
  console.log('\n======================================================');
  console.log('   CAMPUS LOST AND FOUND PORTAL - REST API TEST SUITE  ');
  console.log('   Sai University - School of Computing & Data Science ');
  console.log('======================================================\n');

  try {
    // 0. Health check
    console.log('[Test 0] Checking Backend Health...');
    const health = await runHttpRequest('GET', '/health');
    assert('Server is online and healthy', health.status === 200 && health.data.status === 'online');

    // 1. User Registration
    console.log('\n[Test 1] User Registration...');
    const randSuffix = Math.floor(Math.random() * 10000);
    const regRes = await runHttpRequest('POST', '/auth/register', {
      name: `Test Student ${randSuffix}`,
      email: `student.${randSuffix}@saiuniversity.edu.in`,
      studentId: `SU26CS${randSuffix}`,
      phone: '+91 98765 00000',
      password: 'Password@123',
      confirmPassword: 'Password@123'
    });
    assert('User registration succeeds with status 201', regRes.status === 201);
    assert('Registration returns JWT token', typeof regRes.data.token === 'string');

    // 2. Student Login
    console.log('\n[Test 2] Student Login...');
    const loginRes = await runHttpRequest('POST', '/auth/login', {
      email: 'aditya.s@saiuniversity.edu.in',
      password: 'Password@123'
    });
    assert('Valid student login returns status 200', loginRes.status === 200);
    assert('JWT authentication token issued', typeof loginRes.data.token === 'string');
    studentToken = loginRes.data.token;

    // 3. Invalid Credentials Test
    console.log('\n[Test 3] Invalid Login Attempt (Security)...');
    const badLogin = await runHttpRequest('POST', '/auth/login', {
      email: 'aditya.s@saiuniversity.edu.in',
      password: 'WrongPassword999'
    });
    assert('Invalid credentials rejected with status 401', badLogin.status === 401);
    assert('Error message returned', badLogin.data.success === false);

    // 4. Admin Login
    console.log('\n[Test 4] Administrator Login...');
    const adminLoginRes = await runHttpRequest('POST', '/auth/login', {
      email: 'admin@saiuniversity.edu.in',
      password: 'Admin@SaiUniv2026'
    });
    assert('Admin login returns status 200', adminLoginRes.status === 200);
    assert('Admin role confirmed', adminLoginRes.data.user.role === 'admin');
    adminToken = adminLoginRes.data.token;

    // 5. Create a Lost Item
    console.log('\n[Test 5] Create a Lost Item Report...');
    const createItemRes = await runHttpRequest(
      'POST',
      '/items',
      {
        title: 'Sony WF-1000XM4 Wireless Earbuds Black',
        type: 'lost',
        category: 'Electronics',
        location: 'Library',
        locationDetails: 'First floor quiet study carrel #6',
        description: 'Black charging case with gold logo on top. One earbud is slightly scuffed.',
        contactInfo: 'aditya.s@saiuniversity.edu.in | +91 98765 11111'
      },
      studentToken
    );
    assert('Item creation returns status 201', createItemRes.status === 201);
    assert('Item saved with generated ObjectId', typeof createItemRes.data.item._id === 'string');
    assert('Duplicate check evaluated during report', Array.isArray(createItemRes.data.potentialDuplicates));
    createdItemId = createItemRes.data.item._id;

    // 6. Retrieve All Items with Filters
    console.log('\n[Test 6] Retrieve Catalog with Campus Location & Category Filters...');
    const filterRes = await runHttpRequest('GET', '/items?category=Electronics&location=Library');
    assert('Filter query returns status 200', filterRes.status === 200);
    assert('Items list is an array', Array.isArray(filterRes.data.items));
    assert('Filtered count > 0', filterRes.data.items.length > 0);

    // 7. Update Item Details
    console.log('\n[Test 7] Update Item Record...');
    const updateRes = await runHttpRequest(
      'PUT',
      `/items/${createdItemId}`,
      {
        description: 'Black charging case with gold logo. Extra note: USB cable left in pouch.'
      },
      studentToken
    );
    assert('Item updated with status 200', updateRes.status === 200);
    assert('Updated description persisted', updateRes.data.item.description.includes('USB cable'));

    // 8. Feature A: Duplicate Item Alert API
    console.log('\n[Test 8] Duplicate Item Scorer (Feature A)...');
    const duplicateRes = await runHttpRequest('POST', '/items/check-duplicates', {
      title: 'Sony Earbuds',
      category: 'Electronics',
      location: 'Library',
      type: 'found'
    });
    assert('Duplicate API returns status 200', duplicateRes.status === 200);
    assert('Finds matching candidates', duplicateRes.data.duplicates.length > 0);
    assert('Calculates similarity match percentage', duplicateRes.data.duplicates[0].score >= 40);

    // 9. Unauthorized Route Access (Security)
    console.log('\n[Test 9] Unauthorized Access Blocked (No Token)...');
    const unauthRes = await runHttpRequest('POST', '/items', { title: 'Unauthorized' });
    assert('Route blocked with status 401', unauthRes.status === 401);

    // 10. Role-based Authorization: Student blocked from Admin API
    console.log('\n[Test 10] Student Blocked from Admin Dashboard (Forbidden 403)...');
    const forbiddenRes = await runHttpRequest('GET', '/admin/dashboard', null, studentToken);
    assert('Non-admin student receives 403 Forbidden', forbiddenRes.status === 403);

    // 11. Admin Access Dashboard Analytics & Charts
    console.log('\n[Test 11] Admin Dashboard & KPI Charts...');
    const adminDashRes = await runHttpRequest('GET', '/admin/dashboard', null, adminToken);
    assert('Admin dashboard responds with status 200', adminDashRes.status === 200);
    assert('Statistics contains totalUsers and totalItems', typeof adminDashRes.data.stats.totalItems === 'number');
    assert('Category distribution chart data present', Array.isArray(adminDashRes.data.charts.categoryDistribution));
    assert('Location distribution chart data present', Array.isArray(adminDashRes.data.charts.locationDistribution));

    // 12. Submit an Ownership Claim
    console.log('\n[Test 12] Submit Ownership Claim...');
    // Login as second student (Pooja) to claim the item
    const student2Login = await runHttpRequest('POST', '/auth/login', {
      email: 'pooja.v@saiuniversity.edu.in',
      password: 'Password@123'
    });
    const student2Token = student2Login.data.token;

    const claimRes = await runHttpRequest(
      'POST',
      '/claims',
      {
        itemId: createdItemId,
        proofDescription: 'I purchased these earbuds at Chennai Croma store. The right earbud serial ends in #7102.',
        identifyingMarks: 'Small dent on bottom left hinge',
        contactPhone: '+91 98765 22222'
      },
      student2Token
    );
    assert('Claim submitted with status 201', claimRes.status === 201);
    assert('Claim record created with pending status', claimRes.data.claim.status === 'pending');
    claimId = claimRes.data.claim._id;

    // 13. Admin Review & Approve Claim
    console.log('\n[Test 13] Admin Claim Approval...');
    const approveRes = await runHttpRequest(
      'PUT',
      `/claims/${claimId}/status`,
      {
        status: 'approved',
        reviewNotes: 'Verified proof of purchase and serial number match.'
      },
      adminToken
    );
    assert('Claim approved with status 200', approveRes.status === 200);
    assert('Claim status set to approved', approveRes.data.claim.status === 'approved');

    // 14. Verify Item Status updated to Claimed
    console.log('\n[Test 14] Item Status Auto-Update on Claim Approval...');
    const itemStatusCheck = await runHttpRequest('GET', `/items/${createdItemId}`);
    assert('Item status automatically transitioned to claimed', itemStatusCheck.data.item.status === 'claimed');

    console.log('\n======================================================');
    console.log(`TEST SUITE COMPLETE: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log('======================================================\n');

    process.exit(failedCount === 0 ? 0 : 1);
  } catch (err) {
    console.error('[Test Execution Error]:', err);
    process.exit(1);
  }
}

runTestSuite();
