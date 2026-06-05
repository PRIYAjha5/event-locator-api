# 🎉 Event Locator API

A professional, scalable backend REST API for an Event Locator application built with **Node.js**, **Express.js**, **MongoDB Atlas**, and **Mongoose**. Supports user authentication, event management, location-based search, event registration, and admin controls.

---

## 📌 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Environment Setup](#environment-setup)
- [Running the Server](#running-the-server)
- [API Endpoints](#api-endpoints)
- [Request & Response Examples](#request--response-examples)
- [Authentication Guide](#authentication-guide)
- [Security Features](#security-features)
- [Deployment on Render](#deployment-on-render)
- [How It Works](#how-it-works)

---

## ✅ Features

### User Features
- Register and login with JWT authentication
- View and update profile
- Create, update, and delete events
- Search events by city, category, or keyword
- Find nearby events using GPS coordinates
- View upcoming events
- Register for events (with seat management)
- Cancel event registrations
- View registered events

### Admin Features
- View all users and events
- Delete inappropriate events
- Delete user accounts (with cascading cleanup)
- Dashboard statistics

---

## 🛠 Tech Stack

| Technology         | Purpose                              |
|--------------------|--------------------------------------|
| Node.js            | JavaScript runtime                   |
| Express.js         | Web framework                        |
| MongoDB Atlas      | Cloud database                       |
| Mongoose           | MongoDB object modeling              |
| JWT (jsonwebtoken) | Authentication tokens                |
| bcryptjs           | Password hashing                     |
| dotenv             | Environment variable management      |
| cors               | Cross-origin resource sharing        |
| morgan             | HTTP request logging                 |
| express-validator  | Input validation                     |
| helmet             | HTTP security headers                |
| rate-limiter-flexible | Rate limiting / brute-force protection |

---

## 📁 Project Structure

```
event-locator-api/
│
├── config/
│   └── db.js                  # MongoDB connection setup
│
├── controllers/
│   ├── authController.js      # Register, login, profile
│   ├── eventController.js     # Event CRUD + search
│   ├── registrationController.js  # Event registrations
│   └── adminController.js     # Admin management
│
├── middleware/
│   ├── authMiddleware.js      # JWT token verification
│   ├── adminMiddleware.js     # Admin role check
│   ├── errorMiddleware.js     # Global error handler
│   ├── validateMiddleware.js  # Input validation rules
│   └── rateLimiter.js         # Rate limiting
│
├── models/
│   ├── User.js                # User schema
│   ├── Event.js               # Event schema with GeoJSON
│   └── Registration.js        # Registration schema
│
├── routes/
│   ├── authRoutes.js          # /api/auth/*
│   ├── eventRoutes.js         # /api/events/*
│   ├── registrationRoutes.js  # /api/registrations/*
│   └── adminRoutes.js         # /api/admin/*
│
├── utils/
│   └── generateToken.js       # JWT token generator
│
├── .env                       # Environment variables (DO NOT COMMIT)
├── .gitignore
├── package.json
├── server.js                  # Application entry point
└── README.md
```

---

## 🚀 Installation

### Prerequisites
- Node.js v18 or higher
- MongoDB Atlas account (free tier works)
- Git

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/event-locator-api.git

# 2. Navigate into the project directory
cd event-locator-api

# 3. Install all dependencies
npm install

# 4. Create and configure your .env file (see below)
cp .env .env.example

# 5. Start the development server
npm run dev
```

---

## ⚙️ Environment Setup

Create a `.env` file in the root directory:

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB Atlas
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/<dbname>?retryWrites=true&w=majority

# JWT
JWT_SECRET=your_super_secret_jwt_key_minimum_32_characters
JWT_EXPIRES_IN=7d
```

### MongoDB Atlas Setup
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free account
2. Create a new cluster (free M0 tier)
3. Click **Connect** → **Connect your application**
4. Copy the connection string and paste it as `MONGO_URI`
5. Replace `<username>` and `<password>` with your DB credentials
6. In **Network Access**, add `0.0.0.0/0` to allow connections from anywhere

---

## ▶️ Running the Server

```bash
# Development mode (auto-restarts on file changes)
npm run dev

# Production mode
npm start
```

Server starts at: `http://localhost:5000`

---

## 📡 API Endpoints

### 🔐 Auth Routes
| Method | Endpoint               | Access  | Description         |
|--------|------------------------|---------|---------------------|
| POST   | `/api/auth/register`   | Public  | Register new user   |
| POST   | `/api/auth/login`      | Public  | Login and get token |
| GET    | `/api/auth/profile`    | Private | Get user profile    |

### 🎪 Event Routes
| Method | Endpoint                         | Access  | Description                   |
|--------|----------------------------------|---------|-------------------------------|
| GET    | `/api/events`                    | Public  | Get all events (with filters) |
| POST   | `/api/events`                    | Private | Create new event              |
| GET    | `/api/events/:id`                | Public  | Get single event              |
| PUT    | `/api/events/:id`                | Private | Update event (creator only)   |
| DELETE | `/api/events/:id`                | Private | Delete event (creator/admin)  |
| GET    | `/api/events/search?city=Delhi`  | Public  | Search by city                |
| GET    | `/api/events/category/music`     | Public  | Filter by category            |
| GET    | `/api/events/upcoming`           | Public  | Get upcoming events           |
| GET    | `/api/events/nearby?lat=28.6&lng=77.2&radius=10` | Public | Nearby events |

### 📝 Registration Routes
| Method | Endpoint                              | Access  | Description                     |
|--------|---------------------------------------|---------|---------------------------------|
| POST   | `/api/registrations/:eventId`         | Private | Register for event              |
| DELETE | `/api/registrations/:eventId`         | Private | Cancel registration             |
| GET    | `/api/registrations/my-events`        | Private | My registered events            |
| GET    | `/api/registrations/:eventId/participants` | Private | Event participants (creator/admin) |

### 👑 Admin Routes
| Method | Endpoint                   | Access | Description             |
|--------|----------------------------|--------|-------------------------|
| GET    | `/api/admin/stats`         | Admin  | Dashboard statistics    |
| GET    | `/api/admin/users`         | Admin  | Get all users           |
| GET    | `/api/admin/users/:id`     | Admin  | Get user by ID          |
| DELETE | `/api/admin/users/:id`     | Admin  | Delete user             |
| GET    | `/api/admin/events`        | Admin  | Get all events          |
| DELETE | `/api/admin/events/:id`    | Admin  | Delete any event        |

---

## 📬 Request & Response Examples

### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "pass1234",
  "city": "Delhi"
}
```
**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "_id": "64abc123...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "city": "delhi",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "pass1234"
}
```

### Create Event
```http
POST /api/events
Content-Type: application/json
Authorization: Bearer <your_jwt_token>

{
  "title": "Tech Summit 2026",
  "description": "Annual technology conference featuring speakers from top companies around the world.",
  "category": "tech",
  "eventDate": "2026-08-15",
  "eventTime": "10:00 AM",
  "venue": "India Expo Centre, Greater Noida",
  "city": "Delhi",
  "organizer": "TechIndia Foundation",
  "ticketPrice": 500,
  "availableSeats": 200,
  "latitude": 28.6139,
  "longitude": 77.2090
}
```

### Register for Event
```http
POST /api/registrations/64abc789eventid
Authorization: Bearer <your_jwt_token>
```

### Search Events by City
```http
GET /api/events/search?city=Delhi&page=1&limit=10
```

### Find Nearby Events
```http
GET /api/events/nearby?lat=28.6139&lng=77.2090&radius=15
```

---

## 🔑 Authentication Guide

This API uses **JWT (JSON Web Tokens)** for authentication.

**How to use:**
1. Register or login to get a token
2. For protected routes, add header:
   ```
   Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```

**In Postman:**
1. Go to **Authorization** tab
2. Select **Bearer Token**
3. Paste your token

**Token expires in:** 7 days (configurable via `JWT_EXPIRES_IN`)

---

## 🔒 Security Features

| Feature          | Implementation                            |
|------------------|-------------------------------------------|
| Password Hashing | bcryptjs with 12 salt rounds              |
| JWT Auth         | Signed tokens with expiry                 |
| HTTP Headers     | Helmet.js security headers                |
| Rate Limiting    | 100 req/15min (general), 10 req/15min (auth) |
| CORS             | Configurable allowed origins              |
| Input Validation | express-validator on all inputs           |
| Error Handling   | Centralized, no stack traces in production |
| NoSQL Injection  | Mongoose sanitizes queries                |

---

## 🚀 Deployment on Render

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/event-locator-api.git
   git push -u origin main
   ```

2. **Create Render account** at [render.com](https://render.com)

3. **New Web Service** → Connect your GitHub repo

4. **Configure:**
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: `Node`

5. **Add Environment Variables** in Render dashboard:
   - `MONGO_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = your secret key
   - `NODE_ENV` = `production`
   - `PORT` = `10000` (Render assigns this automatically)

6. **Deploy** - Render auto-deploys on every push to main

---

## 🧠 How It Works

### JWT Authentication Flow
```
Client → POST /api/auth/login
       → Server verifies email + bcrypt password
       → Server creates JWT token (signed with JWT_SECRET)
       → Token returned to client
       → Client stores token (localStorage)
       → Client sends: Authorization: Bearer <token> on protected routes
       → protect middleware verifies token
       → req.user set → controller runs
```

### Middleware Flow
```
Request
  ↓ helmet()        - Security headers
  ↓ cors()          - CORS headers
  ↓ morgan()        - Log request
  ↓ express.json()  - Parse body
  ↓ rateLimiter     - Check request rate
  ↓ Route matched
  ↓ protect()       - Verify JWT (private routes)
  ↓ adminOnly()     - Check admin role (admin routes)
  ↓ validateXxx()   - Validate inputs
  ↓ Controller      - Business logic
  ↓ Response sent
  ↓ errorHandler    - If error thrown, catch here
```

### Event Registration Flow
```
POST /api/registrations/:eventId
  → Verify JWT token (protect)
  → Check event exists
  → Check event date not past
  → Check available seats > 0
  → Check not already registered
  → Check not registering own event
  → Create Registration document
  → Decrement availableSeats by 1
  → Return populated registration
```

### Location-Based Search
```
Event stores: location: { type: "Point", coordinates: [lng, lat] }
MongoDB 2dsphere index enables:
  $nearSphere query → finds events within X km radius
GET /api/events/nearby?lat=28.6&lng=77.2&radius=10
  → Converts radius (km) to meters
  → Queries MongoDB with $nearSphere
  → Returns events sorted by distance
```

---

## 📸 Screenshots

*Add Postman screenshots here after testing*

---

## 👨‍💻 Author

Built with ❤️ for learning and production use.
