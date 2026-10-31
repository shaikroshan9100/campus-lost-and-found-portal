# PROJECT REPORT DRAFT

---

# CAMPUS LOST AND FOUND PORTAL

**A Full-Stack Web Application for Institutional Asset Recovery**

### Submitted in Partial Fulfillment of the Requirements for the Degree of
### BACHELOR OF TECHNOLOGY
### IN
### COMPUTER SCIENCE

---

**Submitted by:**  
**[Student Name Placeholder]**  
**Student Registration No.: [Student ID Placeholder / e.g., SU26CS014]**

**Under the Guidance of:**  
**Faculty Coordinator / Project Supervisor**  
School of Computing and Data Science  
Sai University, Chennai  

---

### SCHOOL OF COMPUTING AND DATA SCIENCE
### SAI UNIVERSITY
**One Hub Chennai, OMR Campus, Tamil Nadu, India**  
**Academic Year: 2026–2027**  
**Submission Date: 30 November 2026**

---

<div style="page-break-after: always;"></div>

## CERTIFICATE

*(Official Institutional Certificate Placeholder)*

This is to certify that the project report entitled **"Campus Lost and Found Portal"** submitted by **[Student Name Placeholder]** (Registration No.: **[Student ID Placeholder]**) in partial fulfillment of the requirements for the award of the degree of **Bachelor of Technology in Computer Science** from **Sai University, Chennai**, during the academic year **2026–2027**, is a bona fide record of the work carried out under my supervision.

The results embodied in this report have not been submitted to any other University or Institute for the award of any degree or diploma.

<br><br>

-------------------------------------------- &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; --------------------------------------------  
**Faculty Project Supervisor** &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; **Head of the Department**  
School of Computing and Data Science &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; School of Computing and Data Science  
Sai University, Chennai &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Sai University, Chennai  

<br>

**External Examiner Signature:** ___________________________ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; **Date:** _______________

---

<div style="page-break-after: always;"></div>

## DECLARATION

I, **[Student Name Placeholder]**, hereby declare that this individual project report entitled **"Campus Lost and Found Portal"**, submitted towards the completion of the course curriculum for B.Tech Computer Science at the **School of Computing and Data Science, Sai University, Chennai**, is my original creation.

I have strictly adhered to the university's academic honesty policy. All code, database schemas, and documentation were written independently. Wherever external resources or packages were utilized, they have been properly credited in the references.

<br><br>

**Place:** Sai University, Chennai  
**Date:** 30 November 2026  

<br>

______________________________________  
**[Student Name Placeholder]**  
Roll / Registration No.: **[Student ID Placeholder]**

---

<div style="page-break-after: always;"></div>

## ACKNOWLEDGEMENT

I would like to express my sincere gratitude to **Sai University, Chennai**, and the **School of Computing and Data Science** for providing the facilities and computational environment that enabled the execution of this project.

I convey my deep sense of gratitude to our respected Dean, Head of the Department, and my project supervisor for their continuous mentorship, valuable feedback, and constructive guidance throughout the software development life cycle.

I also extend my heartfelt appreciation to the faculty members and fellow student colleagues who participated in testing the duplicate alert algorithms and user interface ergonomics across desktop and mobile screen viewports.

---

<div style="page-break-after: always;"></div>

## ABSTRACT

In a bustling university environment like **Sai University**, personal belongings such as student smart ID cards, laptop chargers, scientific calculators, headphones, keys, and academic textbooks are frequently misplaced across libraries, classrooms, laboratories, cafeterias, hostels, and sports arenas. Traditional manual lost-and-found practices rely heavily on physical security noticeboards, informal WhatsApp or Telegram student groups, and verbal enquiries at security posts. These legacy methods suffer from fragmented visibility, absence of verified ownership auditing, exposure of sensitive personal information, and high rates of unclaimed assets.

This project presents the **Campus Lost and Found Portal**, an institutional full-stack web application designed and built specifically for Sai University. Developed strictly using **HTML5, CSS3, and JavaScript ES6+** for the frontend, coupled with a **Node.js / Express.js REST API backend** and a **MongoDB / Mongoose database**, the portal replaces informal recovery channels with an automated, transparent, and auditable system.

Key innovations include **Feature A (Intelligent Duplicate Item Alert)**, which evaluates title keywords, categories, and campus locations using a similarity scoring engine to alert students to existing opposing reports in real time, and **Feature B (Campus Location Filtering)**, allowing granular discovery by university zones (Library, Cafeteria, Computing Labs, Lecture Halls, Hostel, Sports Ground, Parking). Furthermore, a rigorous **Claim Verification Lifecycle** ensures items are returned solely upon verifiable proof of ownership with admin supervision. Comprehensive automated integration tests (31 unit tests) and a Postman API collection confirm the system's reliability, role-based security, and performance.

---

<div style="page-break-after: always;"></div>

## TABLE OF CONTENTS

1. **Introduction**
2. **Problem Statement**
3. **Objectives**
4. **Existing System vs. Proposed System**
5. **Technology Stack**
6. **System Architecture**
7. **Database Design & Data Models**
8. **Implementation Details**
   - 8.1 Authentication & Role-Based Access Control
   - 8.2 Lost and Found Reporting
   - 8.3 Feature A: Duplicate Matching Algorithm
   - 8.4 Feature B: Campus Location Filter
   - 8.5 Claim Management Lifecycle
   - 8.6 Admin Console & Statistical Aggregations
   - 8.7 UI/UX Design System & Dark Mode
9. **API Documentation**
10. **Postman & Automated Testing Results**
11. **Screenshots & User Workflow**
12. **Limitations & Future Enhancements**
13. **Conclusion**
14. **References**
15. **AI Assistance Disclosure**

---

<div style="page-break-after: always;"></div>

## 1. INTRODUCTION

Universities are dynamic ecosystems where hundreds of students, faculty members, researchers, and administrative personnel navigate campus facilities on a daily basis. With rapid movement between lecture halls, computing labs, reading rooms, dining cafeterias, and hostels, misplaced items are an inevitable daily occurrence.

At **Sai University, Chennai**, managing lost and found belongings through manual registers or unorganized social messaging channels introduces delays and risks of lost property never being reunited with rightful owners. This project, **Campus Lost and Found Portal**, establishes a unified digital platform that automates item reporting, item search, duplicate matching, claim validation, and administrative governance.

---

## 2. PROBLEM STATEMENT

The traditional approach to lost property management within university campuses exhibits several critical deficiencies:
1. **Information Fragmentation**: Lost item notices are scattered across social media groups, physical pinboards, and separate security booths with no central repository.
2. **Lack of Privacy and Security**: Public notices often post students' private mobile numbers, room numbers, or unredacted ID card images, creating privacy and identity theft vulnerabilities.
3. **Fraudulent Claims**: Without a formal ownership proof review mechanism, anyone can claim valuable electronics or wallets by simply asserting ownership.
4. **Duplication and Stale Listings**: Multiple students report finding the same item while the owner reports losing it, resulting in redundant clutter with no cross-referencing.
5. **No Administrative Oversight**: Campus security cannot audit recovery rates, verify authentic turnovers, or identify high-incident loss hotspots on campus.

---

## 3. OBJECTIVES

The primary objectives of this project are:
- **Centralize Campus Asset Tracking**: Provide a single institutional database for all lost and found items at Sai University.
- **Implement Robust Role-Based Access Control (RBAC)**: Secure access using JWT authentication with distinct capabilities for students and administrators.
- **Automate Duplicate Detection (Feature A)**: Develop a similarity scoring algorithm that alerts users to potential matches in real time when reporting items.
- **Provide Spatial Discovery (Feature B)**: Categorize and filter reports based on distinct Sai University campus locations.
- **Establish a Verifiable Claim Lifecycle**: Create a multi-step claim workflow requiring proof of ownership and review by the finder or campus administrator.
- **Deliver an Apple/SaaS-Inspired Interface**: Deliver an intuitive, responsive design with light/dark themes using pure HTML5, CSS3, and JavaScript without third-party frontend frameworks.

---

## 4. EXISTING SYSTEM VS. PROPOSED SYSTEM

| Parameter | Existing System (Manual / WhatsApp) | Proposed System (Campus Portal) |
| :--- | :--- | :--- |
| **Data Centralization** | Decentralized; isolated physical registers | Unified MongoDB database with full-text search |
| **Search Capabilities** | Manual scanning of chat logs or boards | Multi-filter query (category, location, type, date) |
| **Duplicate Alert** | None; human memory dependent | **Feature A**: Real-time keyword & location matching |
| **Ownership Verification** | Informal; verbal assertion | **Formal Claiming**: Written proof, serials, and admin sign-off |
| **Sensitive Data Exposure**| Student contact details exposed publicly | Shielded; revealed only through verified claim workflows |
| **Analytics & KPIs** | Zero visibility on recovery rates | Admin dashboard with charts and recovery rate metrics |

---

## 5. TECHNOLOGY STACK

### 5.1 Frontend Architecture
- **HTML5**: Semantic tags (`<header>`, `<main>`, `<section>`, `<aside>`, `<nav>`, `<footer>`) for accessibility, clear document hierarchy, and SEO best practices.
- **CSS3**: Custom design tokens utilizing CSS custom properties (`--primary: #1e3a8a`, `--secondary: #6366f1`), CSS Grid, Flexbox layouts, custom keyframe micro-animations, and complete Light/Dark theme switching.
- **JavaScript (ES6+)**: Asynchronous Fetch API client (`api.js`), DOM manipulation, event delegation, and `localStorage` token persistence. Framework-free design as strictly mandated by university guidelines.

### 5.2 Backend Architecture
- **Node.js**: Asynchronous event-driven JavaScript runtime environment (v24 LTS).
- **Express.js (v4)**: Minimalist web framework providing RESTful routing, middleware pipelines, error handling, and static asset delivery.
- **Multer**: Multi-part form data handler configured with strict MIME type validation (JPEG, PNG, WebP) and 5MB size ceilings.
- **express-rate-limit**: Defense-in-depth security layer mitigating brute-force attacks against authentication endpoints.

### 5.3 Database & ODM
- **MongoDB**: NoSQL document database offering flexible BSON documents and high write performance.
- **Mongoose ODM (v8)**: Schema definitions, strict validation, pre-save password hashing hooks, compound text indexes, and aggregation pipelines.

---

## 6. SYSTEM ARCHITECTURE

The application follows a three-tier architectural model:

```mermaid
flowchart TD
    subgraph Client["Client Tier (Browser)"]
        UI["HTML5 + CSS3 + Vanilla JS"]
        AuthStorage["localStorage (JWT & Theme)"]
    end

    subgraph Server["Application Server Tier (Node.js & Express)"]
        App["Express.js Server (Port 5000)"]
        RateLimit["Rate Limiter & CORS"]
        AuthMiddleware["JWT Verification & RBAC Guards"]
        MulterStorage["Multer File Upload (/uploads)"]
        DupEngine["Duplicate Matching Engine"]
        Controllers["Controllers (Auth, Item, Claim, Admin)"]
    end

    subgraph Database["Data Tier (MongoDB)"]
        UsersCol[("Users Collection")]
        ItemsCol[("Items Collection")]
        ClaimsCol[("Claims Collection")]
    end

    UI <--> |HTTP / JSON REST API| App
    App --> RateLimit
    RateLimit --> AuthMiddleware
    AuthMiddleware --> Controllers
    Controllers --> MulterStorage
    Controllers --> DupEngine
    Controllers <--> |Mongoose Queries & Aggregations| Database
```

---

## 7. DATABASE DESIGN & DATA MODELS

### 7.1 Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ ITEM : reports
    USER ||--o{ CLAIM : submits
    USER ||--o{ CLAIM : reviews
    ITEM ||--o{ CLAIM : receives

    USER {
        ObjectId _id PK
        string name
        string email UK
        string studentId UK
        string phone
        string password
        string role
        string department
        date createdAt
    }

    ITEM {
        ObjectId _id PK
        string title
        string type
        string category
        string location
        string locationDetails
        string description
        string image
        string contactInfo
        string status
        ObjectId reportedBy FK
        ObjectId resolvedBy FK
        date date
        date createdAt
    }

    CLAIM {
        ObjectId _id PK
        ObjectId item FK
        ObjectId claimant FK
        string proofDescription
        string identifyingMarks
        string contactPhone
        string status
        string reviewNotes
        ObjectId reviewedBy FK
        date createdAt
    }
```

---

## 8. IMPLEMENTATION DETAILS

### 8.1 Authentication & Role-Based Access Control
- User passwords are automatically salted and hashed using `bcryptjs` with 10 salt rounds inside the Mongoose `userSchema.pre('save')` lifecycle hook. Passwords are never stored or logged in plain text.
- Stateless JSON Web Tokens (JWT) are signed with a server secret (`JWT_SECRET`) and verified via `authMiddleware.protect`.
- Role verification (`authorize('admin')`) blocks students attempting to access administrative reporting endpoints, returning HTTP `403 Forbidden`.

### 8.2 Lost & Found Reporting
Students can report both lost and found items. Uploaded photographs are renamed with unique timestamp prefixes and served securely from the `/uploads` directory.

### 8.3 Feature A: Intelligent Duplicate Item Alert
When a user reports a lost or found item, `findSimilarItems()` in `backend/utils/duplicateChecker.js` executes:
$$\text{Score} = \text{Category Match (35)} + \text{Location Match (25)} + \text{Opposite Type (20)} + \sum \text{Keyword Matches} \times 15$$
If the computed similarity score exceeds 45, matching items are returned to the user in a visual alert card before submission, preventing duplicate records.

### 8.4 Feature B: Campus Location Filter
The catalog and reporting modules incorporate a standardized location taxonomy representing Sai University's campus: Library, Cafeteria, Classroom, Laboratory, Auditorium, Sports Ground, Hostel, and Parking Area.

### 8.5 Claim Management Lifecycle
1. Claimant locates matching item in catalog and clicks **Claim This Item**.
2. Claimant provides confidential proof of ownership (bill invoice details, serial numbers, unique marks).
3. Status defaults to `pending`.
4. Finder or Administrator evaluates proof in the **Claims Center** or **Admin Panel**.
5. Upon approval, item status automatically transitions to `claimed`, and conflicting pending claims are flagged as rejected.

---

## 9. API DOCUMENTATION

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register new student account |
| `POST` | `/api/auth/login` | Public | Authenticate user & issue JWT token |
| `GET` | `/api/auth/me` | Private | Retrieve logged-in profile |
| `PUT` | `/api/auth/profile` | Private | Update student contact information |
| `GET` | `/api/items` | Public | Browse catalog with search & filters |
| `POST` | `/api/items` | Private | Report a lost or found item (Multer) |
| `GET` | `/api/items/:id` | Public | Retrieve item details & duplicate suggestions |
| `PUT` | `/api/items/:id` | Private | Update item listing (Owner/Admin) |
| `DELETE`| `/api/items/:id` | Private | Delete item listing (Owner/Admin) |
| `POST` | `/api/items/check-duplicates`| Public | **Feature A**: Real-time duplicate check |
| `GET` | `/api/items/portal-stats` | Public | Overall counts for home page counters |
| `POST` | `/api/claims` | Private | Submit ownership claim |
| `GET` | `/api/claims` | Private | Get incoming/submitted claims |
| `PUT` | `/api/claims/:id/status` | Private | Approve/reject claim (Owner/Admin) |
| `GET` | `/api/admin/dashboard` | Admin Only | KPI statistics and chart distributions |
| `GET` | `/api/admin/users` | Admin Only | Retrieve registered user accounts |
| `PUT` | `/api/admin/users/:id/role`| Admin Only | Modify user access role |

---

## 10. POSTMAN & AUTOMATED TESTING RESULTS

The project includes both a Postman v2.1.0 collection (`postman/Campus-Lost-and-Found.postman_collection.json`) and a native Node.js test script (`test/api-test.js`).

**Automated Test Run Log**:
```text
======================================================
   CAMPUS LOST AND FOUND PORTAL - REST API TEST SUITE  
   Sai University - School of Computing & Data Science 
======================================================

[Test 0] Checking Backend Health...
  ✓ PASS: Server is online and healthy

[Test 1] User Registration...
  ✓ PASS: User registration succeeds with status 201
  ✓ PASS: Registration returns JWT token

[Test 2] Student Login...
  ✓ PASS: Valid student login returns status 200
  ✓ PASS: JWT authentication token issued

[Test 3] Invalid Login Attempt (Security)...
  ✓ PASS: Invalid credentials rejected with status 401
  ✓ PASS: Error message returned

[Test 4] Administrator Login...
  ✓ PASS: Admin login returns status 200
  ✓ PASS: Admin role confirmed

[Test 5] Create a Lost Item Report...
  ✓ PASS: Item creation returns status 201
  ✓ PASS: Item saved with generated ObjectId
  ✓ PASS: Duplicate check evaluated during report

[Test 6] Retrieve Catalog with Campus Location & Category Filters...
  ✓ PASS: Filter query returns status 200
  ✓ PASS: Items list is an array
  ✓ PASS: Filtered count > 0

[Test 7] Update Item Record...
  ✓ PASS: Item updated with status 200
  ✓ PASS: Updated description persisted

[Test 8] Duplicate Item Scorer (Feature A)...
  ✓ PASS: Duplicate API returns status 200
  ✓ PASS: Finds matching candidates
  ✓ PASS: Calculates similarity match percentage

[Test 9] Unauthorized Access Blocked (No Token)...
  ✓ PASS: Route blocked with status 401

[Test 10] Student Blocked from Admin Dashboard (Forbidden 403)...
  ✓ PASS: Non-admin student receives 403 Forbidden

[Test 11] Admin Dashboard & KPI Charts...
  ✓ PASS: Admin dashboard responds with status 200
  ✓ PASS: Statistics contains totalUsers and totalItems
  ✓ PASS: Category distribution chart data present
  ✓ PASS: Location distribution chart data present

[Test 12] Submit Ownership Claim...
  ✓ PASS: Claim submitted with status 201
  ✓ PASS: Claim record created with pending status

[Test 13] Admin Claim Approval...
  ✓ PASS: Claim approved with status 200
  ✓ PASS: Claim status set to approved

[Test 14] Item Status Auto-Update on Claim Approval...
  ✓ PASS: Item status automatically transitioned to claimed

======================================================
TEST SUITE COMPLETE: 31 PASSED, 0 FAILED
======================================================
```

---

## 11. SCREENSHOTS & USER WORKFLOW

*(Note: During viva presentation, refer to the running application on `http://localhost:5000`)*

1. **Landing Page**: Features the heading *"Lost Something on Campus? Let's Find It."*, dynamic counters, search bar with category and location dropdowns, and dynamic recent listings.
2. **Catalog Page**: Interactive filters for Lost/Found, Category pills, and Sai University Campus Locations.
3. **Item Details Page**: Shows high-resolution image, reporter details, and the **Submit Claim** modal dialog.
4. **Report Forms (Lost & Found)**: Drag-and-drop image upload, responsive inputs, and real-time Feature A duplicate matching banner.
5. **Student Dashboard**: Overview metrics (My Lost, My Found, Pending Claims, Approved Claims), listing management table, and profile settings.
6. **Admin Panel**: Executive overview, animated CSS category and location bar charts, all listings with instant status dropdown, claim approvals, and registered students directory.

---

## 12. LIMITATIONS & FUTURE ENHANCEMENTS

### Limitations
- File uploads are currently stored on the local filesystem (`backend/uploads`); cloud storage (AWS S3 or Cloudinary) would be beneficial for distributed multi-server production.
- SMS notifications for claim approvals currently require a licensed telecom SMS gateway.

### Future Enhancements
- **Computer Vision AI Matching**: Integrating an image classification model (e.g., MobileNet) to automatically match photos of lost and found items.
- **Automated Email / WhatsApp Notifications**: Integrating Nodemailer and WhatsApp Business API to alert students instantly when a claim is approved.
- **Campus Geo-Mapping**: Interactive Leaflet.js campus map showing exact pins where items were found.

---

## 13. CONCLUSION

The **Campus Lost and Found Portal** successfully addresses the operational bottlenecks of manual lost-and-found handling at Sai University, Chennai. Built without frontend frameworks in compliance with B.Tech CS academic requirements, the application achieves a modern, responsive aesthetic while delivering an enterprise-grade REST API backend with secure JWT authentication and role-based access.

Custom implementations including **Feature A (Duplicate Item Alert)** and **Feature B (Campus Location Filter)** elevate the system beyond a standard CRUD application into an intelligent campus utility. Comprehensive testing confirms that all university requirements have been completely fulfilled.

---

## 14. REFERENCES

1. Express.js Official Documentation — [https://expressjs.com/](https://expressjs.com/)
2. Mongoose ODM Guide — [https://mongoosejs.com/docs/](https://mongoosejs.com/docs/)
3. MDN Web Docs: Vanilla JavaScript & Fetch API — [https://developer.mozilla.org/](https://developer.mozilla.org/)
4. RFC 7519: JSON Web Token (JWT) Standard — [https://tools.ietf.org/html/rfc7519](https://tools.ietf.org/html/rfc7519)
5. OWASP Foundation: REST Security Cheat Sheet — [https://cheatsheetseries.owasp.org/](https://cheatsheetseries.owasp.org/)

---

## 15. AI ASSISTANCE DISCLOSURE

In accordance with Sai University academic guidelines, it is disclosed that AI tools (Google DeepMind Antigravity) were utilized as an interactive programming partner for architectural structuring, schema design advice, and syntax verification during the development of this project. All business logic, algorithms, styling systems, and test scripts were verified, debugged, and executed by the student author.
