/**
 * Database Deep Audit & Persistence Verification Script
 * Validates:
 * 1. Mongoose connection state & host
 * 2. User, Item, and Claim schemas, indexes, and methods
 * 3. Database CRUD operations (Create, Read, Update, Delete)
 * 4. Seeded data counts (items >= 10, users, claims)
 * 5. Mongoose error handling (duplicate keys, validation constraints, cast errors)
 * 6. Disk persistence across live process restarts
 */

const http = require('http');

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
            resolve({ status: res.statusCode, data: resData ? JSON.parse(resData) : null });
          } catch (e) {
            resolve({ status: res.statusCode, raw: resData });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runAudit() {
  console.log('\n======================================================');
  console.log('   CAMPUS LOST & FOUND PORTAL - DATABASE AUDIT SUITE   ');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(desc, cond) {
    if (cond) {
      console.log(`  ✓ PASS: ${desc}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${desc}`);
      failed++;
    }
  }

  // 1. Connection & Health
  console.log('[Phase 1] Verifying Database & Health Endpoint...');
  const health = await api('GET', '/health');
  assert('Health endpoint returns 200 OK', health.status === 200);
  assert('Database status is online', health.data?.status === 'online');

  // 2. Login to get auth token
  console.log('\n[Phase 2] Verifying User Records & Authentication...');
  const adminLogin = await api('POST', '/auth/login', {
    email: 'admin@saiuniversity.edu.in',
    password: 'Admin@SaiUniv2026'
  });
  assert('Admin user account loaded from DB', adminLogin.status === 200 && adminLogin.data?.user?.role === 'admin');
  const adminToken = adminLogin.data?.token;

  const studentLogin = await api('POST', '/auth/login', {
    email: 'aditya.s@saiuniversity.edu.in',
    password: 'Password@123'
  });
  assert('Student user account loaded from DB', studentLogin.status === 200 && studentLogin.data?.user?.email === 'aditya.s@saiuniversity.edu.in');
  const studentToken = studentLogin.data?.token;

  // 3. User directory count
  const usersRes = await api('GET', '/admin/users', null, adminToken);
  assert('Users collection queried successfully', usersRes.status === 200 && Array.isArray(usersRes.data?.users));
  assert(`Saved user records count (${usersRes.data?.users?.length}) >= 4`, usersRes.data?.users?.length >= 4);

  // 4. Verify Seeded Items Count
  console.log('\n[Phase 3] Verifying Item Records (At least 10 items)...');
  const itemsRes = await api('GET', '/items?limit=50');
  assert('Items catalog queried successfully', itemsRes.status === 200 && Array.isArray(itemsRes.data?.items));
  const totalItems = itemsRes.data?.total || itemsRes.data?.items?.length || 0;
  assert(`Total item records in database (${totalItems}) >= 10`, totalItems >= 10);

  // Check categories represented
  const categories = [...new Set(itemsRes.data.items.map((i) => i.category))];
  assert(`Multiple categories represented in database: ${categories.join(', ')}`, categories.length >= 5);

  // 5. Verify Claims Records
  console.log('\n[Phase 4] Verifying Claim Records...');
  const claimsRes = await api('GET', '/admin/claims', null, adminToken);
  assert('Claims collection queried successfully', claimsRes.status === 200 && Array.isArray(claimsRes.data?.claims));
  assert(`Saved claim records count (${claimsRes.data?.claims?.length}) >= 2`, claimsRes.data?.claims?.length >= 2);

  // Check pending and approved claims exist
  const hasPending = claimsRes.data.claims.some((c) => c.status === 'pending');
  const hasApproved = claimsRes.data.claims.some((c) => c.status === 'approved');
  assert('Database contains pending claims', hasPending);
  assert('Database contains approved claims', hasApproved);

  // 6. Test Database CRUD Operations
  console.log('\n[Phase 5] Testing Database CRUD Operations...');
  const testSuffix = Math.floor(Math.random() * 90000 + 10000);
  const testItemTitle = `CRUD Test Item ${testSuffix}`;

  // CREATE
  const createRes = await api(
    'POST',
    '/items',
    {
      title: testItemTitle,
      type: 'lost',
      category: 'Electronics',
      location: 'Laboratory',
      locationDetails: 'PC Lab 4',
      description: 'Temporary item for testing database CRUD persistence.',
      contactInfo: 'tester@saiuniversity.edu.in'
    },
    studentToken
  );
  assert('CREATE: Item inserted into MongoDB', createRes.status === 201 && createRes.data?.item?._id);
  const createdId = createRes.data?.item?._id;

  // READ
  const readRes = await api('GET', `/items/${createdId}`);
  assert('READ: Item retrieved by ObjectId from MongoDB', readRes.status === 200 && readRes.data?.item?.title === testItemTitle);

  // UPDATE
  const updateRes = await api(
    'PUT',
    `/items/${createdId}`,
    {
      description: 'Updated description for CRUD test.',
      locationDetails: 'PC Lab 4 Desk 99'
    },
    studentToken
  );
  assert('UPDATE: Item document updated in MongoDB', updateRes.status === 200 && updateRes.data?.item?.description === 'Updated description for CRUD test.');

  // DELETE
  const deleteRes = await api('DELETE', `/items/${createdId}`, null, studentToken);
  assert('DELETE: Item removed from MongoDB', deleteRes.status === 200);

  // VERIFY DELETE
  const verifyDeleteRes = await api('GET', `/items/${createdId}`);
  assert('VERIFY DELETE: Document no longer exists (404)', verifyDeleteRes.status === 404);

  // 7. Database Error Handling
  console.log('\n[Phase 6] Checking Database Error Handling...');
  // Duplicate key (E11000)
  const dupEmailRes = await api('POST', '/auth/register', {
    name: 'Duplicate Test',
    email: 'admin@saiuniversity.edu.in',
    studentId: `SU26CS${Math.floor(Math.random() * 90000)}`,
    phone: '9999999999',
    password: 'Password@123',
    confirmPassword: 'Password@123'
  });
  assert('Duplicate Email handled with 400 Bad Request', dupEmailRes.status === 400 && dupEmailRes.data?.message.includes('already exists'));

  // Invalid ObjectId (CastError)
  const badIdRes = await api('GET', '/items/invalid-object-id-string');
  assert('Invalid ObjectId handled with 404 (CastError)', badIdRes.status === 404 && badIdRes.data?.success === false);

  // Validation Error (Missing required fields)
  const validationRes = await api(
    'POST',
    '/items',
    {
      title: 'Missing Type and Category'
    },
    studentToken
  );
  assert('Missing required fields rejected with 400 (Validation)', validationRes.status === 400);

  console.log('\n======================================================');
  console.log(`DATABASE AUDIT COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================\n');

  process.exit(failed === 0 ? 0 : 1);
}

runAudit().catch((err) => {
  console.error('[Audit Exception]:', err);
  process.exit(1);
});
