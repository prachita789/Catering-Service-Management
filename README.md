# CaterEase — Catering Service Management

A full-stack catering management platform that enables customers to explore menus, customise their selections, estimate catering costs and manage event bookings. Administrators can manage bookings, monitor business activity and maintain menu availability.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_CaterEase-A34D35?style=for-the-badge&logo=vercel&logoColor=white)](https://caterease-five.vercel.app/)

![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)

![CaterEase Homepage](docs/screenshots/home.png)

> **Demo note:** The backend is hosted on Render's free tier. The first request after a period of inactivity may take up to a minute or longer while the service starts. Selected requests automatically retry temporary failures.

## 📋 About the Project

CaterEase brings menu selection, event planning, pricing and booking management into a single web application.

Customers can build a personalised catering menu and estimate their event cost before submitting a booking request. Administrators can review requests, confirm available dates, manage cancellations and update dishes.

The application handles business rules such as booking conflicts, minimum advance notice, cancellation deadlines and historical price preservation.

## ✨ Features

### Customer

- Register, log in and manage a profile.
- Browse available dishes with search and category filters.
- Select dishes and retain selections across navigation.
- Calculate estimated catering costs based on guest count.
- Check event date availability.
- Submit bookings with event, venue and contact details.
- Track booking statuses and view booking history.
- Cancel eligible bookings within the permitted time window.

### Administrator

- Monitor booking statistics and total booking value.
- Filter bookings by status and event date.
- Review booking details and manage status changes.
- Confirm bookings and cancel requests with a reason.
- Create, edit and deactivate menu items.
- Manage dish pricing and availability.
- View registered customers.
- Navigate booking records using pagination.

## 📸 Application Screenshots

<details>
<summary><strong>Customer Authentication</strong></summary>

### Registration

![Registration page](docs/screenshots/register.png)

### Login

![Login page](docs/screenshots/login.png)

</details>

<details>
<summary><strong>Menu Exploration</strong></summary>

Browse dishes, search the menu and filter by category.

![Menu page](docs/screenshots/menu.png)

</details>

<details>
<summary><strong>Event Booking and Cost Estimation</strong></summary>

Choose dishes, enter event details and review the estimated total.

![Booking form](docs/screenshots/booking.png)

</details>

<details>
<summary><strong>My Bookings</strong></summary>

Track upcoming events and review booking statuses.

![Customer bookings](docs/screenshots/my-bookings.png)

</details>

<details>
<summary><strong>Admin Dashboard</strong></summary>

Monitor booking activity, upcoming events and booking values.

![Admin overview](docs/screenshots/admin-overview.png)

</details>

<details>
<summary><strong>Admin Booking Management</strong></summary>

Filter bookings, review event details and manage booking statuses.

![Admin booking management](docs/screenshots/admin-bookings.png)

</details>

<details>
<summary><strong>Admin Menu Management</strong></summary>

Manage dish details, prices and availability.

![Admin menu management](docs/screenshots/admin-menu-management.png)

</details>

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, JavaScript, Vite 7 |
| Styling | Tailwind CSS 4 |
| Routing | React Router |
| State Management | React Context API, Hooks |
| API Communication | Axios |
| Backend | Node.js, Express.js 5 |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| Development Tools | Git, npm, ESLint, Nodemon, Concurrently |
| API Testing | Postman |
| Deployment | Vercel, Render |

## ⚙️ Technical Highlights

### Server-side pricing

The backend retrieves menu prices from the database and calculates the booking total using the selected dishes and guest count.

Booking records preserve item and price snapshots so that subsequent menu price changes do not alter historical booking values.

### Booking conflict prevention

The application checks event availability and enforces database-level protection against conflicting confirmed bookings.

Pending requests do not reserve an event date.

### Booking and cancellation policies

- Bookings require at least three days of advance notice.
- Customers can cancel pending bookings before the event starts.
- Confirmed bookings have a 48-hour customer cancellation deadline.
- Administrators must provide a cancellation reason.
- Cancelled bookings remain available as historical records.

### Authentication and authorisation

- JWT-based session authentication.
- Password hashing with bcrypt.
- Role-based access control for customers and administrators.
- Protected frontend routes and backend endpoints.
- Customer-specific access to booking records.
- Rate limiting on selected authentication and profile endpoints.

### API reliability

Selected GET requests automatically retry temporary network failures, timeouts and HTTP 502, 503 and 504 responses.

The retry mechanism supports increasing delays, a maximum of five retries and request cancellation when a component unmounts.

It is used for featured dishes, menu loading and session verification.

### Frontend improvements

- Responsive layouts and reusable components.
- Persistent menu selection using session storage.
- Optimised WebP images.
- Loading states and error recovery.
- Booking filters and pagination.
- Indian currency formatting.

## 🏗️ Application Architecture

```mermaid
flowchart TD
    A[Customer or Administrator] --> B[React Frontend]
    B -->|HTTP and JSON| C[Express REST API]
    C --> D[Authentication and Authorisation]
    D --> E[Business Logic and Validation]
    E --> F[Mongoose]
    F --> G[(MongoDB Atlas)]
```

## 📂 Project Structure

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
├── docs/
│   └── screenshots/
├── .gitignore
├── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 22.x
- npm
- Git
- MongoDB Atlas or a local MongoDB instance

### 1. Clone the repository

```bash
git clone https://github.com/prachita789/Catering-Service-Management.git
cd Catering-Service-Management
```

### 2. Install dependencies

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

### 3. Configure environment variables

Create a `backend/.env` file.

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_unique_random_signing_secret
PORT=5000
CLIENT_URL=http://localhost:5173
```

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used for signing and verifying tokens |
| `PORT` | Backend server port |
| `CLIENT_URL` | Allowed frontend origin |

Optionally, create a `frontend/.env` file to configure the API base URL.

```env
VITE_API_URL=http://localhost:5000/api
```

The frontend defaults to the local API URL when this variable is omitted.

**Never commit credentials, signing secrets or environment files.**

### 4. Start the application

Run the following command from the project root.

```bash
npm run dev
```

The root development script starts the frontend and backend together using Concurrently.

| Service | Local URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000 |
| REST API | http://localhost:5000/api |
| Health check | http://localhost:5000/health |

If Vite starts on a different port, update `CLIENT_URL` accordingly and restart the backend.

### 5. Create an administrator account

Add the following variables to `backend/.env`.

```env
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_strong_admin_password
```

Use a unique password containing at least 12 characters.

```bash
cd backend
node seedAdmin.js
cd ..
```

A fresh database may contain no menu items. Sign in as an administrator and create dishes before testing customer bookings.

## 🔌 REST API Endpoints

The local API base URL is `http://localhost:5000/api`.

Protected endpoints require a valid JWT bearer token.

### Authentication and users

| Method | Endpoint | Access |
|---|---|---|
| POST | `/users/register` | Public |
| POST | `/users/login` | Public |
| GET | `/users/me` | Authenticated |
| PUT | `/users/profile` | Authenticated |

### Menu management

| Method | Endpoint | Access |
|---|---|---|
| GET | `/menus` | Public |
| GET | `/menus/all` | Admin |
| POST | `/menus` | Admin |
| PUT | `/menus/:id` | Admin |

### Booking management

| Method | Endpoint | Access |
|---|---|---|
| GET | `/bookings` | Customer |
| GET | `/bookings/availability?date=YYYY-MM-DD` | Customer |
| POST | `/bookings` | Customer |
| DELETE | `/bookings/:id` | Customer |

The DELETE endpoint cancels eligible bookings while preserving their historical records.

### Administration

| Method | Endpoint | Access |
|---|---|---|
| GET | `/admin/overview` | Admin |
| GET | `/admin/bookings` | Admin |
| PATCH | `/admin/bookings/:id/status` | Admin |
| GET | `/admin/users` | Admin |

## 🧪 Testing and Validation

Manual testing during development covered the following workflows.

- Customer registration, login and authentication.
- Customer and administrator access.
- Menu loading, selection and filtering.
- Booking creation and cancellation.
- Booking status updates.
- Admin booking filters and pagination.
- Temporary network failures and automatic retry behaviour.

### Frontend linting

```bash
npm run lint --prefix frontend
```

### Production build

```bash
npm run build --prefix frontend
```

### Git whitespace validation

```bash
git diff --check
```

Automated unit, integration and end-to-end testing remain planned improvements.

## 🌐 Deployment

| Service | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |

- [Live Application](https://caterease-five.vercel.app/)
- [Backend Health Check](https://caterease-backend-kk5u.onrender.com/health)

The frontend uses an environment-based API URL. The backend uses environment variables for database connectivity, authentication and allowed frontend origins.

## 🔮 Future Enhancements

- Automated API and component testing.
- Email notifications for booking status changes.
- Booking trends and business analytics.
- Online payment integration.
- Accessibility improvements and keyboard navigation.

## 👩‍💻 Author

**Prachita Gajbhiye**

MCA Graduate | Frontend Developer | MERN Stack

[GitHub](https://github.com/prachita789) ·
[LinkedIn](https://www.linkedin.com/in/prachita-gajbhiye-/) ·
[Email](mailto:prachitagajbhiye97@gmail.com)