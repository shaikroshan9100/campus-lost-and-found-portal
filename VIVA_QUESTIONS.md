# VIVA VOCE PREPARATION GUIDE
### Campus Lost and Found Portal — Sai University, Chennai
**School of Computing and Data Science &bull; B.Tech Computer Science (2026–2027)**

This document provides **30 essential viva questions and clear, concise answers** designed to help you confidently explain your individual full-stack web development project during faculty and external examinations.

---

## SECTION 1: ARCHITECTURE & GENERAL OVERVIEW

### Q1. What is the main objective of the Campus Lost and Found Portal?
**Answer:**  
The portal provides a centralized, institutional web platform for Sai University students, faculty, and security staff to report lost or found belongings, search campus listings, and verify ownership claims. It replaces chaotic WhatsApp groups and manual registers with a secure, searchable, and auditable digital workflow.

### Q2. What is the architectural model of your application?
**Answer:**  
It follows a **Three-Tier Architecture**:
1. **Presentation Tier (Client)**: Pure HTML5, CSS3, and Vanilla JavaScript running in the browser.
2. **Application Tier (Server)**: Node.js and Express.js providing a stateless REST API with middleware pipelines.
3. **Data Tier (Database)**: MongoDB with Mongoose ODM handling document storage, validation, indexing, and aggregation.

### Q3. Why did you choose Vanilla JavaScript instead of React, Angular, or Vue?
**Answer:**  
The university project specification explicitly mandated pure HTML5, CSS3, and modern JavaScript (ES6+). Building with Vanilla JS demonstrates a solid fundamental grasp of the DOM API, asynchronous Fetch requests, event delegation, and browser state management without relying on heavy external framework abstractions.

---

## SECTION 2: FRONTEND & UI/UX DESIGN

### Q4. How did you implement Light and Dark mode without external UI libraries?
**Answer:**  
We used **CSS Custom Properties (variables)** defined in `:root` and an override block `[data-theme="dark"]`. A lightweight script (`js/theme.js`) reads the preference from `localStorage` (or system preferences via `matchMedia`), dynamically sets the `data-theme` attribute on the `<html>` root element, and toggles icons between ☀️ and 🌙.

### Q5. How does your frontend communicate with the backend?
**Answer:**  
We built a centralized helper function `apiRequest()` in `js/api.js` using JavaScript's native `fetch()` API. It automatically attaches the `Authorization: Bearer <token>` header from `localStorage`, sets appropriate `Content-Type` headers (or lets the browser manage boundaries for `FormData` file uploads), and handles HTTP 401 token expiration errors gracefully.

### Q6. How are dynamic statistics and recent items loaded on the landing page?
**Answer:**  
When `index.html` loads, `js/main.js` issues asynchronous `GET` requests to `/api/items/portal-stats` and `/api/items?limit=6`. The response data is dynamically rendered into the DOM using JavaScript element creation, with an animated counter function for numbers.

### Q7. What are the key responsive design techniques used?
**Answer:**  
We used CSS Flexbox for adaptive navigation bars and metric cards, CSS Grid with `repeat(auto-fit, minmax(...))` for item card catalog grids, and standard media queries (`@media (max-width: 768px)`) to collapse sidebars and transform tables into horizontally scrollable wrappers.

---

## SECTION 3: BACKEND & EXPRESS.JS

### Q8. What is Node.js, and why is it suitable for this project?
**Answer:**  
Node.js is an open-source, cross-platform JavaScript runtime environment built on Chrome's V8 engine. It uses a **single-threaded, non-blocking, event-driven I/O model**, making it efficient and lightweight for handling concurrent HTTP REST requests such as file uploads and database searches.

### Q9. What is Express.js, and how is middleware used in your backend?
**Answer:**  
Express.js is a minimalist web framework for Node.js. Middleware functions are functions that have access to the request object (`req`), response object (`res`), and the `next` function in the application's request-response cycle. We use middleware for:
- JSON body parsing (`express.json()`).
- Cross-Origin Resource Sharing (`cors()`).
- Rate limiting (`express-rate-limit`).
- JWT authentication and role authorization (`protect`, `authorize`).
- Centralized error handling and 404 trapping.

### Q10. How does your centralized error handling middleware work?
**Answer:**  
In `backend/middleware/errorMiddleware.js`, we implemented an Express error middleware `(err, req, res, next)`. It catches unhandled exceptions, inspects Mongoose error types (like `CastError` for invalid ObjectIds, duplicate key error code `11000`, or Multer size limit errors), and formats a clean JSON response with an appropriate HTTP status code (400, 401, 403, 404, or 500) rather than crashing the server.

---

## SECTION 4: DATABASE & MONGOOSE

### Q11. Why did you choose MongoDB over a relational database like MySQL?
**Answer:**  
MongoDB is a NoSQL document database that stores records as flexible JSON-like BSON documents. It aligns with JavaScript objects, allows nested subdocuments, provides full-text search indexing, and accommodates variable item metadata (such as conditional location details or proof images) without rigid relational table migrations.

### Q12. What are the main MongoDB collections in your database?
**Answer:**  
We designed three Mongoose models:
1. **Users**: Stores student/faculty accounts (`name`, `email`, `studentId`, `phone`, hashed `password`, `role`).
2. **Items**: Stores lost/found reports (`title`, `type`, `category`, `location`, `locationDetails`, `image`, `status`, `reportedBy`).
3. **Claims**: Stores ownership verification requests (`item`, `claimant`, `proofDescription`, `identifyingMarks`, `contactPhone`, `status`, `reviewNotes`).

### Q13. How does indexing work in your Item model?
**Answer:**  
We defined a compound text index on `Item`:
`itemSchema.index({ title: 'text', description: 'text', locationDetails: 'text' });`  
This allows fast keyword searches without scanning every document in the collection.

### Q14. What are Mongoose lifecycle hooks (middleware)?
**Answer:**  
Mongoose hooks are functions that run before or after document execution. In `User.js`, we use a pre-save hook (`userSchema.pre('save')`): if the password field is modified, it automatically hashes the plain password using bcrypt before persisting it to disk.

---

## SECTION 5: AUTHENTICATION & SECURITY

### Q15. How are user passwords secured?
**Answer:**  
We use `bcryptjs` with 10 salt rounds. Salt is a random string added before hashing to defend against rainbow table attacks. We never store plain text passwords, and the password field has `select: false` in Mongoose so it is excluded from regular queries by default.

### Q16. What is a JWT and what does it contain in your application?
**Answer:**  
A JSON Web Token (JWT) is a compact, URL-safe means of representing claims securely between two parties. It consists of three parts separated by dots: **Header** (algorithm), **Payload** (user ID and expiration), and **Signature** (signed using `JWT_SECRET`). The client stores it in `localStorage` and sends it as `Bearer <token>` in the HTTP `Authorization` header.

### Q17. How do you distinguish between a student and an administrator?
**Answer:**  
Each user document has a `role` field (`'student'` or `'admin'`). In our backend routes, we apply the `authorize('admin')` middleware after `protect`. If a student attempts to query `/api/admin/dashboard`, the server rejects the request with HTTP `403 Forbidden`.

### Q18. How do you prevent brute-force attacks on login?
**Answer:**  
We configured `express-rate-limit` in `rateLimiter.js`. It restricts requests from a single IP to a maximum of 30 attempts per 15-minute window on `/api/auth/login` and `/api/auth/register`.

### Q19. How are file uploads secured against malicious scripts?
**Answer:**  
In `backend/middleware/uploadMiddleware.js`, Multer uses a file filter regex that tests both the file extension and the MIME type (`/jpeg|jpg|png|webp|gif/`). Executable extensions like `.exe`, `.sh`, or `.js` are rejected immediately. File sizes are capped at 5MB.

---

## SECTION 6: CUSTOM FEATURES (FEATURE A & FEATURE B)

### Q20. Explain Feature A: Duplicate Item Alert. How does it work?
**Answer:**  
When a student begins typing an item name and selects a category and location, the frontend calls `POST /api/items/check-duplicates`.  
In `backend/utils/duplicateChecker.js`:
- It extracts clean keywords from the title.
- It finds candidate items that share the category, location, or keywords.
- It assigns weights: Category match (+35 points), Location match (+25 points), Opposite report type (+20 points), and +15 points per matching keyword.
- If the score exceeds 45, it displays a real-time banner showing matching items so users can review existing records before submitting a duplicate report.

### Q21. Explain Feature B: Campus Location Filter. Why is it significant?
**Answer:**  
Instead of generic location text fields, Feature B provides an institutional campus taxonomy: Library, Cafeteria, Classroom, Laboratory, Auditorium, Sports Ground, Hostel, and Parking Area. Users can filter listings by their daily routes or where they visited on campus, expediting asset recovery.

---

## SECTION 7: REST API & TESTING

### Q22. What are the key HTTP methods and status codes used in your REST API?
**Answer:**  
- **Methods**: `GET` (retrieve), `POST` (create), `PUT` (update), `DELETE` (remove).
- **Status Codes**:
  - `200 OK`: Successful read or update.
  - `201 Created`: Resource successfully created (new item, user, or claim).
  - `400 Bad Request`: Validation failure or missing required fields.
  - `401 Unauthorized`: Missing or invalid JWT token.
  - `403 Forbidden`: Authenticated user lacks permission (e.g., student calling admin route).
  - `404 Not Found`: Item or user does not exist.
  - `500 Internal Server Error`: Unexpected server exception.

### Q23. How did you test your REST API?
**Answer:**  
1. **Automated Integration Script (`test/api-test.js`)**: An automated Node.js test runner executing 31 unit and scenario tests covering registration, login, security barriers, duplicate checks, claim approval, and status transitions.
2. **Postman Collection (`Campus-Lost-and-Found.postman_collection.json`)**: Formatted according to Postman v2.1.0 specifications with automated environment variables and validation scripts.

### Q24. How does the claim approval workflow work step-by-step?
**Answer:**  
1. Claimant finds an item listing and submits a claim with proof description and contact phone (`POST /api/claims`).
2. Status is set to `'pending'`.
3. The original item reporter or an admin reviews the proof in their dashboard or claims tab.
4. Calling `PUT /api/claims/:id/status` with `approved` updates the claim to `'approved'`, automatically transitions the item status to `'claimed'`, and rejects other conflicting pending claims on that item.

---

## SECTION 8: DATABASE RESILIENCE & DEPLOYMENT

### Q25. What happens if MongoDB Community Server is not running on the evaluator's machine?
**Answer:**  
In `backend/config/db.js`, we implemented an **automatic fallback mechanism**. If connecting to local MongoDB (`mongodb://127.0.0.1:27017`) fails, it spins up an embedded in-memory MongoDB instance via `mongodb-memory-server`. Furthermore, `server.js` detects an empty database on startup and automatically seeds the 12 campus items and evaluation accounts. This ensures the application works out-of-the-box in any environment.

### Q26. How do you deploy this full-stack application to production?
**Answer:**  
1. **Database**: Create a free MongoDB Atlas M0 cluster and obtain the connection URI.
2. **Web Service**: Connect the GitHub repository to a cloud provider like **Render** or **Railway**.
3. **Configuration**: Specify build command (`cd backend && npm install`) and start command (`node backend/server.js`).
4. **Environment Variables**: Set `NODE_ENV=production`, `MONGODB_URI`, and a secure `JWT_SECRET`.
5. Since Express statically serves the `frontend/` directory, both the frontend and backend run together under a single domain without CORS complications.

---

## SECTION 9: ADVANCED QUESTIONS & EDGE CASES

### Q27. Can a student claim their own reported item?
**Answer:**  
No. In `backend/controllers/claimController.js`, we explicitly verify:
`if (item.reportedBy.toString() === req.user.id) { return res.status(400)... }`
This prevents users from cluttering claims on items they reported themselves.

### Q28. Can a student modify or delete another student's item listing?
**Answer:**  
No. In `itemController.js` during `updateItem` and `deleteItem`:
`const isOwner = item.reportedBy.toString() === req.user.id;`  
`const isAdmin = req.user.role === 'admin';`  
`if (!isOwner && !isAdmin) return res.status(403)...;`  
Only the original reporter or a campus administrator has edit and delete authorization.

### Q29. How are found items protected against public exploitation?
**Answer:**  
When an item is reported as **found**, the specific sensitive identifying marks (such as exact serial numbers or private contact details) are not displayed publicly. A claimant must independently specify these identifying marks in their claim form, proving genuine ownership.

### Q30. What would be the next feature you would implement given more time?
**Answer:**  
I would integrate **Computer Vision AI Image Matching** using a pre-trained image embedding model (such as MobileNet or CLIP). When a photo of a found item is uploaded, the model would compute vector similarity against photos of reported lost items, automatically notifying users of visual matches.
