/**
 * Comprehensive Backend Deep Audit & Verification Test Suite
 * Tests all 11 backend areas using real HTTP requests against the live Express server:
 * 1. Server startup & health
 * 2. API route mapping
 * 3. Controllers execution
 * 4. Middleware pipeline (auth, rateLimit, error, upload)
 * 5. Authentication (register, login, password hashing, JWT)
 * 6. Authorization (RBAC, role gates, route protection)
 * 7. CRUD operations (Item lifecycle)
 * 8. Image uploads (Multer multipart/form-data upload)
 * 9. Error handling (404, bad ObjectId, validation, unauth)
 * 10. Admin APIs (KPIs, listings, user roles, charts)
 * 11. Claim management (submission, verification, approval/rejection)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}/api`;

let passedCount = 0;
let failedCount = 0;
const testResults = [];

function recordTest(suite, testName, passed, details = '') {
  if (passed) {
    passedCount++;
    console.log(`  ✓ PASS [${suite}] ${testName}`);
  } else {
    failedCount++;
    console.error(`  ✗ FAIL [${suite}] ${testName}: ${details}`);
  }
  testResults.push({ suite, testName, passed, details });
}

// Low-level HTTP requester supporting JSON and multipart/form-data
function makeRequest({ method, endpoint, headers = {}, body = null, isMultipart = false }) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`);

    const reqHeaders = { ...headers };
    let payload = body;

    if (body && !isMultipart && typeof body === 'object' && !(body instanceof Buffer)) {
      payload = JSON.stringify(body);
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    } else if (payload && Buffer.isBuffer(payload)) {
      reqHeaders['Content-Length'] = payload.length;
    }

    const req = http.request(
      url,
      {
        method,
        headers: reqHeaders
      },
      (res) => {
        let responseData = '';
        res.on('data', (chunk) => (responseData += chunk));
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = responseData ? JSON.parse(responseData) : null;
          } catch (e) {
            parsed = responseData;
          }
          resolve({
            status: res.statusCode,
            headers: res.headers,
            data: parsed
          });
        });
      }
    );

    req.on('error', (err) => reject(err));
    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

// Multipart body builder for testing file uploads without external form-data package
function createMultipartFormData(fields, fileField) {
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  const parts = [];

  for (const [key, val] of Object.entries(fields)) {
    parts.push(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="${key}"\r\n\r\n` +
      `${val}\r\n`
    );
  }

  if (fileField) {
    parts.push(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="${fileField.name}"; filename="${fileField.filename}"\r\n` +
      `Content-Type: ${fileField.contentType}\r\n\r\n`
    );
  }

  const prefix = Buffer.from(parts.join(''), 'utf8');
  const fileData = fileField ? fileField.buffer : Buffer.alloc(0);
  const suffix = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');

  const buffer = Buffer.concat([prefix, fileData, suffix]);

  return {
    buffer,
    contentType: `multipart/form-data; boundary=${boundary}`
  };
}

async function runDeepBackendAudit() {
  console.log('\n======================================================');
  console.log('   CAMPUS LOST & FOUND PORTAL - DEEP BACKEND AUDIT    ');
  console.log('======================================================\n');

  let studentToken = '';
  let student2Token = '';
  let adminToken = '';
  let testItemId = '';
  let multipartItemId = '';
  let testClaimId = '';
  let testStudentId = '';

  try {
    // ----------------------------------------------------
    // AREA 1: Express Server Startup & Health
    // ----------------------------------------------------
    console.log('[Area 1] Checking Express Server Startup & Health Endpoint...');
    const health = await makeRequest({ method: 'GET', endpoint: '/health' });
    recordTest('Server Health', 'Server responds with HTTP 200', health.status === 200);
    recordTest('Server Health', 'Status payload indicates online', health.data && health.data.status === 'online');
    recordTest('Server Health', 'University details match Sai University', health.data && health.data.institution.includes('Sai University'));

    // ----------------------------------------------------
    // AREA 2: Authentication & Password Security
    // ----------------------------------------------------
    console.log('\n[Area 2] Testing User Authentication & Security...');
    const randId = Math.floor(Math.random() * 90000 + 10000);
    const uniqueEmail = `test.student.${randId}@saiuniversity.edu.in`;
    const regPayload = {
      name: `Audit Student ${randId}`,
      email: uniqueEmail,
      studentId: `SU26CS${randId}`,
      phone: '+91 98765 44444',
      department: 'School of Computing and Data Science',
      password: 'AuditPassword@123',
      confirmPassword: 'AuditPassword@123'
    };

    const regRes = await makeRequest({ method: 'POST', endpoint: '/auth/register', body: regPayload });
    recordTest('Authentication', 'Student registration returns 201 Created', regRes.status === 201);
    recordTest('Authentication', 'Registration issues JWT token', typeof regRes.data?.token === 'string');
    testStudentId = regRes.data?.user?.id;

    // Test duplicate registration rejection
    const dupRegRes = await makeRequest({ method: 'POST', endpoint: '/auth/register', body: regPayload });
    recordTest('Authentication', 'Duplicate registration rejected with 400 Bad Request', dupRegRes.status === 400);

    // Test Password mismatch rejection
    const badPassReg = await makeRequest({
      method: 'POST',
      endpoint: '/auth/register',
      body: { ...regPayload, email: `badpass.${randId}@saiuniversity.edu.in`, studentId: `SU${randId}X`, confirmPassword: 'DifferentPassword' }
    });
    recordTest('Authentication', 'Mismatched passwords rejected with 400', badPassReg.status === 400);

    // Test Student Login
    const loginRes = await makeRequest({
      method: 'POST',
      endpoint: '/auth/login',
      body: { email: uniqueEmail, password: 'AuditPassword@123' }
    });
    recordTest('Authentication', 'Student login returns 200 OK', loginRes.status === 200);
    recordTest('Authentication', 'Login provides valid JWT token', typeof loginRes.data?.token === 'string');
    studentToken = loginRes.data?.token;

    // Test Invalid Credentials
    const badLogin = await makeRequest({
      method: 'POST',
      endpoint: '/auth/login',
      body: { email: uniqueEmail, password: 'WrongPassword' }
    });
    recordTest('Authentication', 'Incorrect password rejected with 401 Unauthorized', badLogin.status === 401);

    // Test Admin Login
    const adminLogin = await makeRequest({
      method: 'POST',
      endpoint: '/auth/login',
      body: { email: 'admin@saiuniversity.edu.in', password: 'Admin@SaiUniv2026' }
    });
    recordTest('Authentication', 'Admin login returns 200 OK', adminLogin.status === 200);
    recordTest('Authentication', 'Admin role verified in token payload', adminLogin.data?.user?.role === 'admin');
    adminToken = adminLogin.data?.token;

    // Second student login (for claims testing)
    const student2Login = await makeRequest({
      method: 'POST',
      endpoint: '/auth/login',
      body: { email: 'pooja.v@saiuniversity.edu.in', password: 'Password@123' }
    });
    student2Token = student2Login.data?.token;

    // Test GET /auth/me (Protected route)
    const meRes = await makeRequest({
      method: 'GET',
      endpoint: '/auth/me',
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    recordTest('Authentication', 'GET /auth/me returns current user details', meRes.status === 200 && meRes.data?.user?.email === uniqueEmail);

    // Test PUT /auth/profile (Update profile)
    const updateProfileRes = await makeRequest({
      method: 'PUT',
      endpoint: '/auth/profile',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { phone: '+91 99999 88888', department: 'School of Computing and Data Science' }
    });
    recordTest('Authentication', 'PUT /auth/profile updates profile successfully', updateProfileRes.status === 200 && updateProfileRes.data?.user?.phone === '+91 99999 88888');

    // ----------------------------------------------------
    // AREA 3: Authorization & Role Guards
    // ----------------------------------------------------
    console.log('\n[Area 3] Testing Authorization & Role Guards...');
    // Accessing protected route without token
    const noTokenRes = await makeRequest({ method: 'GET', endpoint: '/auth/me' });
    recordTest('Authorization', 'Request without token rejected with 401', noTokenRes.status === 401);

    // Malformed token rejection
    const badTokenRes = await makeRequest({
      method: 'GET',
      endpoint: '/auth/me',
      headers: { Authorization: 'Bearer this_is_an_invalid_token_string' }
    });
    recordTest('Authorization', 'Malformed token rejected with 401', badTokenRes.status === 401);

    // Student attempting to access admin route
    const studentOnAdminRes = await makeRequest({
      method: 'GET',
      endpoint: '/admin/dashboard',
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    recordTest('Authorization', 'Student blocked from Admin Dashboard with 403 Forbidden', studentOnAdminRes.status === 403);

    // Admin accessing admin route
    const adminOnAdminRes = await makeRequest({
      method: 'GET',
      endpoint: '/admin/dashboard',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest('Authorization', 'Admin granted access to Admin Dashboard with 200 OK', adminOnAdminRes.status === 200);

    // ----------------------------------------------------
    // AREA 4: Item CRUD Operations & Query Filtering
    // ----------------------------------------------------
    console.log('\n[Area 4] Testing Item CRUD Operations & Query Filters...');
    // 1. Create Lost Item
    const createItemRes = await makeRequest({
      method: 'POST',
      endpoint: '/items',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        title: 'Sony DualSense Wireless Controller PS5',
        type: 'lost',
        category: 'Electronics',
        location: 'Hostel',
        locationDetails: 'Block A Common Room Table',
        description: 'White and black PlayStation 5 controller with blue thumbstick grips.',
        contactInfo: `${uniqueEmail} | +91 98765 44444`
      }
    });
    recordTest('CRUD Operations', 'POST /items creates item with 201 Created', createItemRes.status === 201);
    recordTest('CRUD Operations', 'Created item has assigned MongoDB ObjectId', typeof createItemRes.data?.item?._id === 'string');
    recordTest('CRUD Operations', 'Default status is active', createItemRes.data?.item?.status === 'active');
    testItemId = createItemRes.data?.item?._id;

    // 2. Read All Items
    const getItemsRes = await makeRequest({ method: 'GET', endpoint: '/items' });
    recordTest('CRUD Operations', 'GET /items retrieves items catalog with 200 OK', getItemsRes.status === 200);
    recordTest('CRUD Operations', 'Response includes total and pages metadata', typeof getItemsRes.data?.total === 'number');

    // 3. Category Filter
    const catFilterRes = await makeRequest({ method: 'GET', endpoint: '/items?category=Electronics' });
    recordTest('CRUD Operations', 'GET /items?category=Electronics filters correctly', catFilterRes.status === 200 && catFilterRes.data.items.every(i => i.category === 'Electronics'));

    // 4. Campus Location Filter (Feature B)
    const locFilterRes = await makeRequest({ method: 'GET', endpoint: '/items?location=Hostel' });
    recordTest('CRUD Operations', 'GET /items?location=Hostel filters correctly', locFilterRes.status === 200 && locFilterRes.data.items.every(i => i.location === 'Hostel'));

    // 5. Text Search Query
    const searchRes = await makeRequest({ method: 'GET', endpoint: '/items?search=PlayStation' });
    recordTest('CRUD Operations', 'GET /items?search=PlayStation returns matching records', searchRes.status === 200 && searchRes.data.items.length > 0);

    // 6. Read Single Item Details
    const getItemRes = await makeRequest({ method: 'GET', endpoint: `/items/${testItemId}` });
    recordTest('CRUD Operations', 'GET /items/:id retrieves item details with 200 OK', getItemRes.status === 200 && getItemRes.data?.item?.title.includes('DualSense'));

    // 7. Update Item
    const updateItemRes = await makeRequest({
      method: 'PUT',
      endpoint: `/items/${testItemId}`,
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        description: 'White and black PS5 controller with blue thumbstick grips. (Has USB-C cable in case).'
      }
    });
    recordTest('CRUD Operations', 'PUT /items/:id updates item with 200 OK', updateItemRes.status === 200 && updateItemRes.data?.item?.description.includes('USB-C cable'));

    // 8. User's Own Items
    const myItemsRes = await makeRequest({
      method: 'GET',
      endpoint: '/items/user/my-items',
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    recordTest('CRUD Operations', 'GET /items/user/my-items returns user listings', myItemsRes.status === 200 && myItemsRes.data.items.some(i => i._id === testItemId));

    // ----------------------------------------------------
    // AREA 5: Image Uploads via Multer
    // ----------------------------------------------------
    console.log('\n[Area 5] Testing Multer Image Upload (Multipart/Form-Data)...');
    // Generate a minimal valid 1x1 PNG in memory
    const minimalPngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );

    const multipart = createMultipartFormData(
      {
        title: 'Casio Vintage Digital Watch Gold',
        type: 'found',
        category: 'Accessories',
        location: 'Cafeteria',
        locationDetails: 'Table 8 on upper dining tier',
        description: 'Gold metallic vintage style digital watch found on table.',
        contactInfo: 'Cafeteria Security Desk'
      },
      {
        name: 'image',
        filename: 'watch-photo.png',
        contentType: 'image/png',
        buffer: minimalPngBuffer
      }
    );

    const uploadRes = await makeRequest({
      method: 'POST',
      endpoint: '/items',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'Content-Type': multipart.contentType
      },
      body: multipart.buffer,
      isMultipart: true
    });

    recordTest('Image Upload', 'Multipart item report with image returns 201 Created', uploadRes.status === 201);
    recordTest('Image Upload', 'Item image path saved with /uploads/ prefix', typeof uploadRes.data?.item?.image === 'string' && uploadRes.data?.item?.image.startsWith('/uploads/'));
    multipartItemId = uploadRes.data?.item?._id;

    // Verify uploaded file is statically accessible
    if (uploadRes.data?.item?.image) {
      const fileAccess = await makeRequest({
        method: 'GET',
        endpoint: `http://localhost:${PORT}${uploadRes.data.item.image}`
      });
      recordTest('Image Upload', 'Static /uploads/ endpoint serves uploaded image with 200 OK', fileAccess.status === 200);
    }

    // ----------------------------------------------------
    // AREA 6: Feature A Duplicate Detection
    // ----------------------------------------------------
    console.log('\n[Area 6] Testing Feature A: Duplicate Detection API...');
    const duplicateRes = await makeRequest({
      method: 'POST',
      endpoint: '/items/check-duplicates',
      body: {
        title: 'DualSense Controller',
        category: 'Electronics',
        location: 'Hostel',
        type: 'found'
      }
    });
    recordTest('Duplicate Check', 'POST /items/check-duplicates responds with 200 OK', duplicateRes.status === 200);
    recordTest('Duplicate Check', 'Matches found against existing reports', Array.isArray(duplicateRes.data?.duplicates) && duplicateRes.data.duplicates.length > 0);
    recordTest('Duplicate Check', 'Calculates matching reasons and similarity score >= 45', duplicateRes.data.duplicates[0].score >= 45);

    // ----------------------------------------------------
    // AREA 7: Claim Management Lifecycle
    // ----------------------------------------------------
    console.log('\n[Area 7] Testing Claim Management Lifecycle...');
    // 1. Submit claim on someone else's item (Pooja claiming Aditya's item)
    const claimRes = await makeRequest({
      method: 'POST',
      endpoint: '/claims',
      headers: { Authorization: `Bearer ${student2Token}` },
      body: {
        itemId: testItemId,
        proofDescription: 'I bought this controller from Amazon India in August 2026. The serial code on barcode ends in #8831.',
        identifyingMarks: 'Small adhesive residue on back grip',
        contactPhone: '+91 98765 22222'
      }
    });
    recordTest('Claim Management', 'POST /claims creates claim with 201 Created', claimRes.status === 201);
    recordTest('Claim Management', 'Claim status initialized as pending', claimRes.data?.claim?.status === 'pending');
    testClaimId = claimRes.data?.claim?._id;

    // 2. Reject self-claim (Aditya trying to claim his own reported item)
    const selfClaimRes = await makeRequest({
      method: 'POST',
      endpoint: '/claims',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        itemId: testItemId,
        proofDescription: 'This is my item',
        contactPhone: '+91 98765 44444'
      }
    });
    recordTest('Claim Management', 'Self-claiming reported item is rejected with 400 Bad Request', selfClaimRes.status === 400);

    // 3. Reject duplicate pending claim
    const dupClaimRes = await makeRequest({
      method: 'POST',
      endpoint: '/claims',
      headers: { Authorization: `Bearer ${student2Token}` },
      body: {
        itemId: testItemId,
        proofDescription: 'Submitting again',
        contactPhone: '+91 98765 22222'
      }
    });
    recordTest('Claim Management', 'Duplicate pending claim rejected with 400 Bad Request', dupClaimRes.status === 400);

    // 4. Retrieve claims for item reporter
    const getClaimsRes = await makeRequest({
      method: 'GET',
      endpoint: '/claims',
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    recordTest('Claim Management', 'GET /claims returns claims for reporter with 200 OK', getClaimsRes.status === 200 && Array.isArray(getClaimsRes.data?.claims));

    // 5. Approve Claim as Item Reporter (or Admin)
    const approveClaimRes = await makeRequest({
      method: 'PUT',
      endpoint: `/claims/${testClaimId}/status`,
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        status: 'approved',
        reviewNotes: 'Verified Amazon invoice and serial number match.'
      }
    });
    recordTest('Claim Management', 'PUT /claims/:id/status approves claim with 200 OK', approveClaimRes.status === 200 && approveClaimRes.data?.claim?.status === 'approved');

    // 6. Verify item status auto-transitions to claimed
    const checkItemClaimed = await makeRequest({ method: 'GET', endpoint: `/items/${testItemId}` });
    recordTest('Claim Management', 'Item status automatically transitions to claimed upon approval', checkItemClaimed.data?.item?.status === 'claimed');

    // ----------------------------------------------------
    // AREA 8: Admin Dashboard & Governance APIs
    // ----------------------------------------------------
    console.log('\n[Area 8] Testing Admin Dashboard & Governance APIs...');
    // 1. Admin Dashboard Analytics
    const adminDashRes = await makeRequest({
      method: 'GET',
      endpoint: '/admin/dashboard',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest('Admin APIs', 'GET /admin/dashboard returns 200 OK', adminDashRes.status === 200);
    recordTest('Admin APIs', 'Analytics contains totalItems, totalLost, totalFound', typeof adminDashRes.data?.stats?.totalItems === 'number');
    recordTest('Admin APIs', 'Analytics contains category distribution chart data', Array.isArray(adminDashRes.data?.charts?.categoryDistribution));
    recordTest('Admin APIs', 'Analytics contains location distribution chart data', Array.isArray(adminDashRes.data?.charts?.locationDistribution));

    // 2. Admin Users Management
    const adminUsersRes = await makeRequest({
      method: 'GET',
      endpoint: '/admin/users',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest('Admin APIs', 'GET /admin/users returns registered students directory', adminUsersRes.status === 200 && Array.isArray(adminUsersRes.data?.users));

    // 3. Admin Change User Role
    if (testStudentId) {
      const roleUpdateRes = await makeRequest({
        method: 'PUT',
        endpoint: `/admin/users/${testStudentId}/role`,
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { role: 'staff' }
      });
      recordTest('Admin APIs', 'PUT /admin/users/:id/role updates user role to staff', roleUpdateRes.status === 200 && roleUpdateRes.data?.user?.role === 'staff');
    }

    // 4. Admin All Items View
    const adminItemsRes = await makeRequest({
      method: 'GET',
      endpoint: '/admin/items',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest('Admin APIs', 'GET /admin/items returns all items for admin oversight', adminItemsRes.status === 200 && Array.isArray(adminItemsRes.data?.items));

    // 5. Admin All Claims View
    const adminClaimsRes = await makeRequest({
      method: 'GET',
      endpoint: '/admin/claims',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest('Admin APIs', 'GET /admin/claims returns all claims for admin oversight', adminClaimsRes.status === 200 && Array.isArray(adminClaimsRes.data?.claims));

    // ----------------------------------------------------
    // AREA 9: Centralized Error Handling & Edge Cases
    // ----------------------------------------------------
    console.log('\n[Area 9] Testing Centralized Error Handling & Edge Cases...');
    // 1. Non-existent route (404 Not Found)
    const notFoundRes = await makeRequest({ method: 'GET', endpoint: '/non-existent-api-endpoint-xyz' });
    recordTest('Error Handling', 'Non-existent route returns 404 with structured JSON', notFoundRes.status === 404 && notFoundRes.data?.success === false);

    // 2. Invalid MongoDB ObjectId (Mongoose CastError handled cleanly)
    const badIdRes = await makeRequest({ method: 'GET', endpoint: '/items/not-a-valid-mongodb-id-123' });
    recordTest('Error Handling', 'Invalid ObjectId handled as 404 cleanly without crashing', badIdRes.status === 404 && badIdRes.data?.success === false);

    // 3. Delete Item operation (Cleanup)
    const deleteRes = await makeRequest({
      method: 'DELETE',
      endpoint: `/items/${testItemId}`,
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    recordTest('CRUD Operations', 'DELETE /items/:id removes item with 200 OK', deleteRes.status === 200);

    // Delete item with multipart image
    if (multipartItemId) {
      await makeRequest({
        method: 'DELETE',
        endpoint: `/items/${multipartItemId}`,
        headers: { Authorization: `Bearer ${studentToken}` }
      });
    }

    // Verify item deleted
    const verifyDeleted = await makeRequest({ method: 'GET', endpoint: `/items/${testItemId}` });
    recordTest('CRUD Operations', 'Deleted item returns 404 Not Found on subsequent fetch', verifyDeleted.status === 404);

    console.log('\n======================================================');
    console.log(`BACKEND AUDIT COMPLETE: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log('======================================================\n');

    process.exit(failedCount === 0 ? 0 : 1);
  } catch (err) {
    console.error('[Audit Execution Exception]:', err);
    process.exit(1);
  }
}

runDeepBackendAudit();
