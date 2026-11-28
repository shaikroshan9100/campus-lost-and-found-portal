/**
 * Comprehensive Authentication & Authorization System Audit Script
 * Tests all 10 scenarios + bcrypt password hashing verification
 */

const http = require('http');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

function api(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api' + path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
          ...(token ? { Authorization: 'Bearer ' + token } : {})
        }
      },
      (res) => {
        let resData = '';
        res.on('data', (c) => (resData += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, headers: res.headers, data: resData ? JSON.parse(resData) : null });
          } catch (e) {
            resolve({ status: res.statusCode, headers: res.headers, raw: resData });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runAuthAudit() {
  console.log('\n======================================================');
  console.log('   CAMPUS LOST & FOUND PORTAL - AUTH AUDIT SUITE       ');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;
  const auditResults = [];

  function assert(scenario, desc, cond, details = '') {
    if (cond) {
      console.log(`  ✓ PASS [${scenario}] ${desc}`);
      passed++;
      auditResults.push({ scenario, desc, status: 'PASS', details });
    } else {
      console.error(`  ✗ FAIL [${scenario}] ${desc}: ${details}`);
      failed++;
      auditResults.push({ scenario, desc, status: 'FAIL', details });
    }
  }

  const rand = Math.floor(Math.random() * 90000 + 10000);
  const testStudent = {
    name: `Deepika Sundaram ${rand}`,
    email: `deepika.${rand}@saiuniversity.edu.in`,
    studentId: `SU26CS${rand}`,
    phone: '+91 98765 67890',
    department: 'School of Computing and Data Science',
    password: 'Password@2026',
    confirmPassword: 'Password@2026'
  };

  let studentToken = '';
  let studentUserId = '';
  let adminToken = '';

  // ---------------------------------------------------------
  // 1. New user registration
  // ---------------------------------------------------------
  console.log('[Scenario 1] New User Registration...');
  const regRes = await api('POST', '/auth/register', testStudent);
  assert('1. New Registration', 'Returns HTTP 201 Created', regRes.status === 201);
  assert('1. New Registration', 'Returns JWT token string in response', typeof regRes.data?.token === 'string' && regRes.data.token.length > 30);
  assert('1. New Registration', 'User object returned without password field', regRes.data?.user && !regRes.data.user.password);
  assert('1. New Registration', 'User department correctly saved', regRes.data?.user?.department === testStudent.department);
  studentToken = regRes.data?.token;
  studentUserId = regRes.data?.user?.id;

  // ---------------------------------------------------------
  // 2. Duplicate email registration
  // ---------------------------------------------------------
  console.log('\n[Scenario 2] Duplicate Email Registration...');
  const dupEmailRes = await api('POST', '/auth/register', {
    ...testStudent,
    studentId: `SU26CS${rand + 1}` // different studentId, same email
  });
  assert('2. Duplicate Email', 'Rejects duplicate email with HTTP 400 Bad Request', dupEmailRes.status === 400);
  assert('2. Duplicate Email', 'Returns informative duplicate error message', dupEmailRes.data?.message?.includes('already exists'));

  // ---------------------------------------------------------
  // 3. Valid login
  // ---------------------------------------------------------
  console.log('\n[Scenario 3] Valid Login...');
  const loginRes = await api('POST', '/auth/login', {
    email: testStudent.email,
    password: testStudent.password
  });
  assert('3. Valid Login', 'Returns HTTP 200 OK', loginRes.status === 200);
  assert('3. Valid Login', 'Issues new valid JWT token', typeof loginRes.data?.token === 'string');
  assert('3. Valid Login', 'Returns authenticated user metadata matching account', loginRes.data?.user?.email === testStudent.email);
  studentToken = loginRes.data?.token;

  // Also obtain admin token for scenario 10
  const adminLogin = await api('POST', '/auth/login', {
    email: 'admin@saiuniversity.edu.in',
    password: 'Admin@SaiUniv2026'
  });
  adminToken = adminLogin.data?.token;

  // ---------------------------------------------------------
  // 4. Invalid password
  // ---------------------------------------------------------
  console.log('\n[Scenario 4] Invalid Password Rejection...');
  const badPassRes = await api('POST', '/auth/login', {
    email: testStudent.email,
    password: 'WrongPassword@123'
  });
  assert('4. Invalid Password', 'Rejects bad password with HTTP 401 Unauthorized', badPassRes.status === 401);
  assert('4. Invalid Password', 'Provides secure error message ("Invalid email or password.")', badPassRes.data?.message === 'Invalid email or password.');

  // ---------------------------------------------------------
  // 5. Logout
  // ---------------------------------------------------------
  console.log('\n[Scenario 5] Logout...');
  const logoutRes = await api('POST', '/auth/logout');
  assert('5. Logout', 'POST /auth/logout returns HTTP 200 OK', logoutRes.status === 200);
  assert('5. Logout', 'Returns successful logout message', logoutRes.data?.success === true);

  // ---------------------------------------------------------
  // 6. JWT token generation
  // ---------------------------------------------------------
  console.log('\n[Scenario 6] JWT Token Generation...');
  const decodedHeader = jwt.decode(studentToken, { complete: true })?.header;
  const decodedPayload = jwt.decode(studentToken, { complete: true })?.payload;

  assert('6. JWT Generation', 'Token has standard HS256 header', decodedHeader?.alg === 'HS256' && decodedHeader?.typ === 'JWT');
  assert('6. JWT Generation', 'Token payload contains user ID claim', decodedPayload?.id === studentUserId);
  assert('6. JWT Generation', 'Token payload contains iat (issued at) and exp (expiration)', typeof decodedPayload?.iat === 'number' && typeof decodedPayload?.exp === 'number');

  // ---------------------------------------------------------
  // 7. JWT token verification
  // ---------------------------------------------------------
  console.log('\n[Scenario 7] JWT Token Verification...');
  // Valid token verifies successfully
  const verifyValidRes = await api('GET', '/auth/me', null, studentToken);
  assert('7. JWT Verification', 'Valid token grants access to /auth/me (200 OK)', verifyValidRes.status === 200);

  // Tampered token fails verification
  const tamperedToken = studentToken.slice(0, -6) + 'xyz123';
  const verifyTamperedRes = await api('GET', '/auth/me', null, tamperedToken);
  assert('7. JWT Verification', 'Tampered signature rejected with HTTP 401 Unauthorized', verifyTamperedRes.status === 401);

  // Malformed token format
  const malformedToken = 'not_a_valid_jwt_token_string';
  const verifyMalformedRes = await api('GET', '/auth/me', null, malformedToken);
  assert('7. JWT Verification', 'Malformed token format rejected with HTTP 401', verifyMalformedRes.status === 401);

  // ---------------------------------------------------------
  // 8. Protected dashboard access
  // ---------------------------------------------------------
  console.log('\n[Scenario 8] Protected Dashboard Access...');
  const dashItemsRes = await api('GET', '/items/user/my-items', null, studentToken);
  assert('8. Protected Dashboard', 'Authenticated student accesses my-items (200 OK)', dashItemsRes.status === 200 && Array.isArray(dashItemsRes.data?.items));

  const dashClaimsRes = await api('GET', '/claims/my/submitted', null, studentToken);
  assert('8. Protected Dashboard', 'Authenticated student accesses my-claims (200 OK)', dashClaimsRes.status === 200 && Array.isArray(dashClaimsRes.data?.claims));

  // ---------------------------------------------------------
  // 9. Unauthorized access
  // ---------------------------------------------------------
  console.log('\n[Scenario 9] Unauthorized Access Rejection...');
  const noTokenMe = await api('GET', '/auth/me');
  assert('9. Unauthorized Access', 'Accessing /auth/me without token returns 401', noTokenMe.status === 401);

  const noTokenMyItems = await api('GET', '/items/user/my-items');
  assert('9. Unauthorized Access', 'Accessing /items/user/my-items without token returns 401', noTokenMyItems.status === 401);

  const noTokenClaims = await api('GET', '/claims');
  assert('9. Unauthorized Access', 'Accessing /claims without token returns 401', noTokenClaims.status === 401);

  // ---------------------------------------------------------
  // 10. Student attempting admin access
  // ---------------------------------------------------------
  console.log('\n[Scenario 10] Student Attempting Admin Access (RBAC)...');
  const studentOnAdminDash = await api('GET', '/admin/dashboard', null, studentToken);
  assert('10. Admin Guard', 'Student blocked from GET /admin/dashboard with HTTP 403 Forbidden', studentOnAdminDash.status === 403);
  assert('10. Admin Guard', 'Returns Forbidden error message specifying role', studentOnAdminDash.data?.message?.includes("Forbidden: role 'student'"));

  const studentOnAdminUsers = await api('GET', '/admin/users', null, studentToken);
  assert('10. Admin Guard', 'Student blocked from GET /admin/users with HTTP 403 Forbidden', studentOnAdminUsers.status === 403);

  const studentOnAdminRoleUpdate = await api('PUT', `/admin/users/${studentUserId}/role`, { role: 'admin' }, studentToken);
  assert('10. Admin Guard', 'Student blocked from promoting roles with HTTP 403 Forbidden', studentOnAdminRoleUpdate.status === 403);

  // Admin granted access to same endpoints
  const adminOnDash = await api('GET', '/admin/dashboard', null, adminToken);
  assert('10. Admin Guard', 'Admin granted access to GET /admin/dashboard with HTTP 200 OK', adminOnDash.status === 200);

  // ---------------------------------------------------------
  // 11. Bcrypt Password Hashing Verification
  // ---------------------------------------------------------
  console.log('\n[Phase 11] Verifying Bcrypt Password Hashing...');
  const User = require('../backend/models/User');
  const { connectDB, disconnectDB } = require('../backend/config/db');

  const mongoose = require('mongoose');
  if (mongoose.connection.readyState !== 1) {
    await connectDB();
  }

  const userDoc = await User.findById(studentUserId).select('+password');
  assert('Bcrypt Verification', 'User document retrieved with +password selector', userDoc && userDoc.password);

  const hash = userDoc.password;
  assert('Bcrypt Verification', 'Stored password is NOT plaintext', hash !== testStudent.password);
  assert('Bcrypt Verification', 'Hash starts with $2a$ or $2b$ (bcrypt algorithm identifier)', hash.startsWith('$2a$') || hash.startsWith('$2b$'));
  assert('Bcrypt Verification', 'Hash length is exactly 60 characters', hash.length === 60);

  const isBcryptMatch = await bcrypt.compare(testStudent.password, hash);
  assert('Bcrypt Verification', 'bcrypt.compare returns true for correct plaintext password', isBcryptMatch === true);

  const isBcryptMismatch = await bcrypt.compare('WrongPassword@123', hash);
  assert('Bcrypt Verification', 'bcrypt.compare returns false for incorrect plaintext password', isBcryptMismatch === false);

  console.log('\n======================================================');
  console.log(`AUTH AUDIT COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================\n');

  process.exit(failed === 0 ? 0 : 1);
}

runAuthAudit().catch((err) => {
  console.error('[Audit Exception]:', err);
  process.exit(1);
});
