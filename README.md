# Campus Lost and Found Portal
### Sai University, Chennai — School of Computing and Data Science
**B.Tech Computer Science &bull; Academic Year 2026–2027**  
**Individual Full-Stack Web Development Project (Maximum Marks: 20)**

---

## 📌 Project Overview

The **Campus Lost and Found Portal** is an institutional-grade, full-stack web application developed for **Sai University, Chennai**. It provides a modern, centralized platform for students, faculty, and campus administrative staff to report lost and found belongings, track recovery statuses, match duplicate reports, and verify ownership claims across all campus facilities.

The system is built without heavy frontend frameworks (pure **HTML5, CSS3, Vanilla ES6+ JavaScript**) as specified by university course guidelines, paired with a robust **Node.js, Express.js, and MongoDB / Mongoose** REST API backend.

---

## ✨ Key Features

### 1. Modern University-Level UI/UX
- **Design Inspiration**: Apple-inspired clean typography, modern SaaS aesthetics, smooth transitions, subtle drop shadows, rounded corners, and interactive micro-animations.
- **Color Theme**: University Navy Blue (`#1e3a8a`), Secondary Purple (`#6366f1`), Accent Cyan (`#0284c7`), and clean light/dark surfaces.
- **Theme Modes**: Seamless **Light Mode** and **Dark Mode** toggle with instant `localStorage` persistence.
- **Feedback Systems**: Dynamic toast notifications, custom confirmation dialogs, inline form validation, empty states, and loading spinners.

### 2. User Authentication & Role-Based Authorization
- **Security**: Password hashing using `bcryptjs` with salt rounds.
- **Token Handling**: Stateless `JSON Web Tokens (JWT)` issued on login and registration with 7-day expiration.
- **Role Hierarchy**:
  - `student`: Can report lost/found items, claim found items, review claims made on items they reported, manage own profile.
  - `admin`: Faculty/Security access to approve/reject claims, delete inappropriate listings, promote user roles, and monitor analytics.
- **Quick Demo Login**: Embedded evaluation buttons for instant 1-click login as Student or Faculty Administrator.

### 3. Reporting System
- **Lost Item Reporting**: Item name, category, campus location, room/desk details, incident date, detailed description, contact information, and optional photograph upload via `Multer`.
- **Found Item Reporting**: Publicly displays found items without exposing sensitive personal information to prevent fraudulent claims.

### 4. Advanced Search & Filtering
- **Live Search**: Debounced real-time keyword search across title, description, and location notes.
- **Category Filters**: Electronics, Books, ID Cards, Wallets, Bags, Clothing, Accessories, Keys, Other.
- **Status Filters**: Active, Claimed, Resolved.
- **Sorting**: Newest First, Oldest First, Incident Date.

### 5. Verified Claim Management
- **Claim Submission**: Claimants must provide verifiable proof of ownership (invoice details, specific marks, passcodes, serial suffixes) and phone number.
- **Two-Tier Verification**: Only the item finder/reporter or an authorized administrator can review, approve, or reject claims.
- **Automatic Status Transition**: Approving a claim automatically updates item status to `claimed` and resolves conflicting pending claims.

### 6. User & Admin Dashboards
- **Student Dashboard**: Real-time KPI counters (Reports Filed, Pending Claims, Approved Claims), listings table with inline edit and delete capabilities, and personal profile settings.
- **Admin Console**: Executive KPI metrics, custom CSS animated distribution charts (Category distribution & Campus Location breakdown), comprehensive listing management, and claim review modal.

---

## 🌟 Custom University Features

### ⚡ Feature A: Duplicate Item Alert
When reporting a lost or found item, the portal automatically triggers an intelligent background similarity scorer (`backend/utils/duplicateChecker.js`).
- Computes matching scores based on:
  - Exact category matching (+35 points)
  - Exact campus location matching (+25 points)
  - Opposing report type matching (+20 points)
  - Keyword tokenization and overlap (+15 points per matching word)
- Displays an interactive **Real-Time Duplicate Banner** allowing the user to view potential matches before filing redundant reports.

### 📍 Feature B: Campus Location Filtering
Tailored specifically to Sai University campus geography:
- **Library**
- **Cafeteria**
- **Classroom**
- **Laboratory**
- **Auditorium**
- **Sports Ground**
- **Hostel**
- **Parking Area**
- **Other**

---

## 🛠️ Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | HTML5 (Semantic), CSS3 (Custom Design System, Flexbox, CSS Grid), Vanilla JavaScript (ES6+ Modules, Fetch API) |
| **Backend** | Node.js (v24 LTS), Express.js (v4 REST API), CORS, Express Rate Limit |
| **Database** | MongoDB, Mongoose ODM (Schemas, Compound Text Indexes, Aggregation Pipeline) |
| **Authentication**| JSON Web Tokens (`jsonwebtoken`), Password Hashing (`bcryptjs`) |
| **File Uploads** | `Multer` (Disk storage with MIME validation & 5MB file-size limits) |
| **API Testing** | Postman Collection v2.1.0, Automated Node.js HTTP Test Suite (31 unit tests) |

---

## 📂 Project Structure

```text
Campus-Lost-and-Found-Portal/
│
├── frontend/
│   ├── index.html               # Main landing page with hero, search, stats & recent items
│   ├── login.html               # Student & Admin sign-in with quick-eval buttons
│   ├── register.html            # Student registration form
│   ├── items.html               # Browse catalog with campus location & category filters
│   ├── item-details.html        # Detailed item view + Claim submission modal
│   ├── report-lost.html         # Report lost item form with Feature A duplicate alert
│   ├── report-found.html        # Report found item form with Feature A duplicate alert
│   ├── dashboard.html           # Student dashboard (My Reports, My Claims, Profile)
│   ├── admin.html               # Administrator console (KPIs, Charts, Listings, Users)
│   ├── claims.html              # Claims management center (Incoming & Submitted)
│   ├── css/
│   │   ├── style.css            # Global design tokens, light/dark mode, cards, badges, toasts
│   │   └── dashboard.css        # Dashboard sidebar, metrics, tables, and CSS charts
│   ├── js/
│   │   ├── api.js               # Central API client, token handling, toast alerts, modals
│   │   ├── auth.js              # Auth controller (login/register)
│   │   ├── main.js              # Landing page counters & recent items loader
│   │   ├── items.js             # Catalog search, filter pills, sorting controller
│   │   ├── item-details.js      # Item details view & claim modal submission
│   │   ├── report.js            # Image upload drag-and-drop & live duplicate check
│   │   ├── dashboard.js         # User dashboard reports, claims & profile management
│   │   ├── admin.js             # Admin analytics, charts, listings & claims approvals
│   │   ├── claims.js            # Claims center incoming/submitted tabs
│   │   └── theme.js             # Light/Dark mode switcher with localStorage persistence
│   └── assets/                  # Static assets and icons
│
├── backend/
│   ├── config/
│   │   └── db.js                # Resilient MongoDB connection with embedded fallback
│   ├── controllers/
│   │   ├── authController.js    # Registration, login, profile updates
│   │   ├── itemController.js    # Item CRUD, duplicate scoring, statistics
│   │   ├── claimController.js   # Claim lifecycle (submit, review, approve, reject)
│   │   └── adminController.js   # Analytics KPI aggregation, users, listings
│   ├── middleware/
│   │   ├── authMiddleware.js    # JWT verification & role authorization guards
│   │   ├── uploadMiddleware.js  # Multer image storage with MIME type checks
│   │   ├── errorMiddleware.js   # Centralized error handler & 404 response
│   │   └── rateLimiter.js       # Express rate limiter for brute-force protection
│   ├── models/
│   │   ├── User.js              # Mongoose user schema with bcrypt pre-save hook
│   │   ├── Item.js              # Item schema with categories, locations, text index
│   │   └── Claim.js             # Claim schema with status, proof, review audit
│   ├── routes/
│   │   ├── authRoutes.js        # /api/auth endpoints
│   │   ├── itemRoutes.js        # /api/items endpoints
│   │   ├── claimRoutes.js       # /api/claims endpoints
│   │   └── adminRoutes.js       # /api/admin endpoints
│   ├── utils/
│   │   └── duplicateChecker.js  # Feature A similarity scoring algorithm
│   ├── seed/
│   │   └── seed.js              # Seed script with 12 real campus items & 4 users
│   ├── uploads/                 # Storage for uploaded item photos
│   ├── server.js                # Express app initialization, static frontend serving
│   └── package.json             # Backend dependencies & npm scripts
│
├── postman/
│   └── Campus-Lost-and-Found.postman_collection.json  # Comprehensive Postman test suite
│
├── test/
│   └── api-test.js              # Automated Node.js test script (31 tests)
│
├── README.md                    # Project documentation
├── .gitignore                   # Git exclusion rules
├── .env.example                 # Environment configuration template
├── PROJECT_REPORT.md            # Official University Project Report Draft
└── VIVA_QUESTIONS.md            # 30 Comprehensive Viva Questions & Answers
```

---

## 🚀 Installation & Local Setup

### Prerequisites
- **Node.js**: v18.0.0 or later ([Download Node.js](https://nodejs.org/))
- **MongoDB**: Local MongoDB Community Server running on `mongodb://127.0.0.1:27017` OR MongoDB Atlas connection URI.  
  *(Note: The application includes an automatic fallback embedded MongoDB instance (`mongodb-memory-server`), ensuring the project works out of the box even if local MongoDB is not installed!)*

### Step 1: Clone or Navigate to Directory
```bash
git clone https://github.com/your-username/Campus-Lost-and-Found-Portal.git
cd Campus-Lost-and-Found-Portal
```

### Step 2: Install Backend Dependencies
```bash
cd backend
npm install
cd ..
```

### Step 3: Configure Environment Variables
Copy `.env.example` to `.env` in the root folder:
```bash
cp .env.example .env
```
Default configuration values:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/campus_lost_and_found
USE_MEMORY_DB=auto
JWT_SECRET=sai_university_lost_and_found_jwt_secret_key_2026_super_secure
JWT_EXPIRES_IN=7d
UNIVERSITY_NAME="Sai University, Chennai"
DEPARTMENT="School of Computing and Data Science"
```

### Step 4: Populate Seed Data
Populate the database with 12 realistic campus items and sample accounts:
```bash
npm run seed
```

### Step 5: Start the Application
```bash
npm start
```
The application will launch on:
- **Web Portal (Frontend)**: [http://localhost:5000](http://localhost:5000)
- **REST API Base URL**: [http://localhost:5000/api](http://localhost:5000/api)
- **Health Check Endpoint**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## 🔑 Default Evaluation Accounts

| Role | Email | Password | Student ID / Faculty ID |
| :--- | :--- | :--- | :--- |
| **Administrator (Faculty)** | `admin@saiuniversity.edu.in` | `Admin@SaiUniv2026` | `FACULTY-001` |
| **Student A** | `aditya.s@saiuniversity.edu.in` | `Password@123` | `SU26CS014` |
| **Student B** | `pooja.v@saiuniversity.edu.in` | `Password@123` | `SU26CS042` |
| **Student C** | `karthik.r@saiuniversity.edu.in` | `Password@123` | `SU26CS089` |

*(Tip: On the `/login.html` page, click the **Student Demo** or **Admin Demo** buttons to prefill credentials instantly!)*

---

## 🧪 Automated Testing & Postman Collection

### Running the Node.js Automated Test Suite
An automated integration test script is included in `test/api-test.js`:
```bash
npm run test:api
```
**Test Results**:
```text
======================================================
TEST SUITE COMPLETE: 31 PASSED, 0 FAILED
======================================================
```
Verified scenarios:
1. Server health check (`GET /api/health`)
2. Student registration (`POST /api/auth/register`)
3. Student login & JWT issuance (`POST /api/auth/login`)
4. Invalid login credentials rejection (`401 Unauthorized`)
5. Admin login & role verification
6. Lost item creation (`POST /api/items`)
7. Catalog retrieval with search, category & campus location filtering
8. Item details update (`PUT /api/items/:id`)
9. Feature A duplicate detection API (`POST /api/items/check-duplicates`)
10. Route protection without token (`401 Unauthorized`)
11. Role-based authorization: Student blocked from Admin API (`403 Forbidden`)
12. Admin dashboard analytics & KPI charts (`GET /api/admin/dashboard`)
13. Ownership claim submission (`POST /api/claims`)
14. Admin claim approval & status auto-transition to `claimed`

### Importing into Postman
1. Open Postman.
2. Click **Import** &bull; Choose `postman/Campus-Lost-and-Found.postman_collection.json`.
3. Set collection variable `base_url` to `http://localhost:5000/api`.
4. Run the collection to verify all 10+ requests with automatic token passing.

---

## 🛡️ Security Implementation
- **Password Salting & Hashing**: Handled transparently by `bcryptjs` with salt rounds prior to persistence.
- **JWT Authentication**: Secured with secret key and expiration validation.
- **Role-Based Guards**: Middleware ensures students cannot access `/api/admin/*` routes or modify other students' listings.
- **Rate Limiting**: `express-rate-limit` prevents brute-force credential stuffing on `/api/auth/*` routes.
- **CORS Protection**: Controlled cross-origin access configuration.
- **Upload Validation**: File extension and MIME type inspection prevents arbitrary file execution.
- **Mongoose Sanitization**: Parameterized queries eliminate NoSQL injection vulnerabilities.

---

## ☁️ Deployment Instructions

### Deploying to Render.com (Recommended)
1. Push project repository to GitHub.
2. In Render Dashboard, click **New &bull; Web Service**.
3. Connect your GitHub repository.
4. Settings:
   - **Environment**: `Node`
   - **Build Command**: `cd backend && npm install`
   - **Start Command**: `node backend/server.js`
5. Under **Environment Variables**, add:
   - `NODE_ENV=production`
   - `PORT=10000`
   - `MONGODB_URI=<Your MongoDB Atlas Connection String>`
   - `JWT_SECRET=<Your Custom JWT Secret Key>`
6. Click **Deploy Web Service**.

---

## 📄 University Project Declaration
- **University**: Sai University, Chennai
- **Department**: School of Computing and Data Science
- **Course**: B.Tech Computer Science
- **Project Title**: Campus Lost and Found Portal
- **Academic Year**: 2026–2027
- **Submission Deadline**: 30 November 2026
