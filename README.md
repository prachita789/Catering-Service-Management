# CaterEase — Catering Service Management

CaterEase is a full-stack MERN application for browsing catering menus, selecting dishes, estimating catering costs, and managing event bookings.

It provides customer and administrator workflows through a React frontend and an Express REST API backed by MongoDB.

**Development Status:** Active Development

Core authentication, booking management, menu management, and persistent menu selection are implemented. Further interface improvements, testing, and deployment preparation are in progress.

## Features

### Customer Features

- User registration and login
- JWT-based authentication
- Browse dynamic catering menus
- Search and filter dishes by category
- Persistent menu selection across navigation
- Estimated catering cost calculation
- Event booking with venue, date, and guest details
- Personal booking history
- Booking cancellation
- Profile management

### Administrator Features

- Dashboard with booking and business overview
- View and manage customer bookings
- Update booking statuses
- Create and update menu items
- Manage menu prices and availability
- View registered users

### Technical Highlights

- Role-based access control
- Protected frontend routes and backend endpoints
- Server-side booking validation and price calculation
- Booking item snapshots to preserve historical prices
- Controlled booking status transitions
- Database-level protection against conflicting confirmed bookings
- Shared React Context for authentication and menu selection
- Session storage for persistent menu selection
- Reusable UI components
- Optimized WebP images
- RESTful API architecture

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite 7, Tailwind CSS 4 |
| Routing | React Router |
| API Communication | Axios |
| Backend | Node.js, Express.js 5 |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| Development Tools | Git, npm, Nodemon, Concurrently, ESLint |
| Manual API Testing | Postman |

## Application Architecture

```text
React Frontend
      |
      | HTTP / JSON (Axios)
      v
Express REST API
      |
      | Authentication and Authorization
      | Business Logic and Validation
      v
Mongoose / MongoDB Atlas
```

## Project Structure

```text
Catering-Service-Management/
├── backend/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── seedAdmin.js
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── index.css
│   └── package.json
│
├── .gitignore
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22.x
- npm
- Git
- MongoDB Atlas account or an accessible MongoDB instance

### 1. Clone the Repository

```bash
git clone https://github.com/prachita789/Catering-Service-Management.git
cd Catering-Service-Management
```

### 2. Install Dependencies

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

### 3. Configure Environment Variables

Create a `.env` file inside the backend directory.

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_unique_random_signing_secret
PORT=5000
```

| Variable | Description |
| --- | --- |
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Secret used for JWT signing and verification |
| PORT | Backend server port |

Never commit actual credentials or environment files to GitHub.

### 4. Run the Application

From the root project directory:

```bash
npm run dev
```

The root development script starts both the frontend and backend using Concurrently.

| Service | URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000 |
| API | http://localhost:5000/api |

The frontend currently uses a local API base URL configured in `frontend/src/api/axios.js`.

### 5. Optional Admin Setup

Add the following variables to `backend/.env`:

```env
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_strong_admin_password
```

Use a unique password of at least 12 characters.

Run:

```bash
cd backend
node seedAdmin.js
```

A fresh database may not contain menu items. Create menu entries using the administrator menu management functionality before testing customer bookings.

## REST API Endpoints

Base URL: `http://localhost:5000/api`

Protected endpoints require a JWT bearer token.

### Authentication and Users

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | /users/register | Public |
| POST | /users/login | Public |
| GET | /users/me | Authenticated |
| PUT | /users/profile | Authenticated |

### Menu Management

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | /menus | Public |
| GET | /menus/all | Admin |
| POST | /menus | Admin |
| PUT | /menus/:id | Admin |

### Booking Management

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | /bookings | Customer |
| POST | /bookings | Customer |
| DELETE | /bookings/:id | Customer |

The DELETE endpoint cancels eligible bookings while preserving their historical records.

### Administration

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | /admin/overview | Admin |
| GET | /admin/bookings | Admin |
| PATCH | /admin/bookings/:id/status | Admin |
| GET | /admin/users | Admin |

## Security and Data Integrity

- Password hashing using bcrypt
- JWT-based authentication
- Backend role-based authorization
- Customer-specific booking access
- Server-side input validation
- Server-side pricing calculations
- Historical booking price preservation
- Environment-based credential configuration

Further production security hardening is planned.

## Development Checks

Build the frontend:

```bash
npm run build --prefix frontend
```

Run frontend linting:

```bash
npm run lint --prefix frontend
```

Core workflows have been tested manually during development. Automated application testing is planned.

Database audit, backup, migration, and index-management scripts are available in `backend/scripts/`.

## Development Roadmap

- [x] MERN application setup
- [x] User authentication
- [x] Role-based authorization
- [x] Dynamic menu management
- [x] Event booking management
- [x] Booking validation and status management
- [x] Home page redesign
- [x] Menu page redesign
- [x] Persistent menu selection
- [x] Image optimization
- [ ] Menu interaction refinements
- [ ] Booking form redesign
- [ ] My Bookings page redesign
- [ ] Admin dashboard improvements
- [ ] Responsive and accessibility improvements
- [ ] Automated testing
- [ ] Production configuration
- [ ] Application deployment
- [ ] Live demo and screenshots

## Author

**Prachita Gajbhiye**

MCA Graduate | Aspiring Full Stack Developer

GitHub: [prachita789](https://github.com/prachita789)

Originally developed as an academic project, CaterEase is now being actively improved as a full-stack development portfolio project.