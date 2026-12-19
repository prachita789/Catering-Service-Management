# CaterEase — Catering Service Management

A full-stack MERN application that allows customers to customise catering menus, estimate event costs and request bookings. Administrators manage booking approvals, menu availability and customer records through a dedicated dashboard.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_CaterEase-A34D35?style=for-the-badge&logo=vercel&logoColor=white)](https://caterease-five.vercel.app/)

![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)

![CaterEase Homepage](docs/screenshots/home.png)

> **Demo note:** The backend runs on Render's free tier. The first request after inactivity may take a minute or longer while the service starts.

## ✨ Key Features

### Customers

- Register, log in and manage a profile.
- Browse dishes using search and category filters.
- Retain selected dishes across navigation.
- Estimate catering costs based on guest count.
- Check date availability and request event bookings.
- Track booking statuses and cancel eligible bookings.

### Administrators

- Monitor booking statistics and total booking value.
- Filter bookings by status and event date with pagination.
- Confirm bookings or cancel them with a reason.
- Create, edit and deactivate menu items.
- Manage dish pricing, availability and customer records.

## 📋 Business Rules

- **Booking availability** — Only one confirmed booking is permitted per event date. Pending requests do not reserve a date.
- **Booking approval** — Administrators review pending requests and confirm eligible bookings. Confirmation triggers automatic cancellation of competing pending requests for the same date.
- **Advance notice** — Bookings require at least three calendar days of notice.
- **Guest limits** — Events support 10 to 1,000 guests.
- **Event timings** — Event start, end and food service times are validated in Indian Standard Time (IST).
- **Cancellation policy** — Customers can cancel pending requests before the event starts and confirmed bookings at least 48 hours before the event.
- **Booking history** — Cancelled bookings are retained, and administrator cancellations require a reason.

## ⚙️ Technical Highlights

- **Server-side pricing** — The backend calculates booking totals using database prices and guest counts. Item and price snapshots preserve historical booking values.
- **Conflict prevention** — Availability checks and a unique partial database index protect against conflicting confirmed bookings.
- **Authentication and authorisation** — JWT authentication, bcrypt password hashing, role-based access control, protected routes and selected endpoint rate limiting.
- **API reliability** — Selected GET requests automatically retry temporary network failures, timeouts and HTTP 502, 503 and 504 responses with increasing delays and up to five retries.
- **Frontend development** — Responsive layouts, reusable components, React Context, loading and error states, optimised WebP assets and Indian currency formatting.

## 📸 Application Screenshots

<details>
<summary><strong>Customer Authentication</strong></summary>

### Registration

![Registration](docs/screenshots/register.png)

### Login

![Login](docs/screenshots/login.png)

</details>

<details>
<summary><strong>Menu Exploration</strong></summary>

![Menu](docs/screenshots/menu.png)

</details>

<details>
<summary><strong>Event Booking and Cost Estimation</strong></summary>

![Booking form](docs/screenshots/booking.png)

</details>

<details>
<summary><strong>My Bookings</strong></summary>

![Customer bookings](docs/screenshots/my-bookings.png)

</details>

<details>
<summary><strong>Admin Dashboard</strong></summary>

![Admin overview](docs/screenshots/admin-overview.png)

</details>

<details>
<summary><strong>Admin Booking Management</strong></summary>

![Admin bookings](docs/screenshots/admin-bookings.png)

</details>

<details>
<summary><strong>Admin Menu Management</strong></summary>

![Admin menu](docs/screenshots/admin-menu-management.png)

</details>

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, JavaScript, Vite 7, Tailwind CSS 4 |
| Routing and State | React Router, Context API, Hooks |
| API Communication | Axios |
| Backend | Node.js, Express.js 5 |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| Tools | Git, npm, ESLint, Nodemon, Concurrently, Postman |
| Deployment | Vercel, Render |

## 🏗️ Architecture

```mermaid
flowchart TD
    A[Customer or Administrator] --> B[React Frontend]
    B -->|HTTP and JSON| C[Express REST API]
    C --> D[Authentication and Authorisation]
    D --> E[Business Logic and Validation]
    E --> F[Mongoose]
    F --> G[(MongoDB Atlas)]
```

[API Documentation](docs/API.md) · [Backend Health Check](https://caterease-backend-kk5u.onrender.com/health)

## 🚀 Local Setup

### Prerequisites

Node.js 22.x, npm, Git and a MongoDB Atlas account or local MongoDB instance.

### 1. Clone and install dependencies

```bash
git clone https://github.com/prachita789/Catering-Service-Management.git
cd Catering-Service-Management

npm install
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure environment variables

Create `backend/.env`.

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_unique_random_signing_secret
PORT=5000
CLIENT_URL=http://localhost:5173
```

Optionally, create `frontend/.env` to override the default local API URL.

```env
VITE_API_URL=http://localhost:5000/api
```

Never commit actual credentials, secrets or `.env` files.

### 3. Start the application

```bash
npm run dev
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000 |
| REST API | http://localhost:5000/api |

If Vite uses a different port, update `CLIENT_URL` and restart the backend.

<details>
<summary><strong>Optional administrator setup</strong></summary>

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

For a fresh database, create menu items through the admin dashboard before testing customer bookings.

</details>

## 🧪 Testing

Manual testing covered authentication, menu selection, booking creation and cancellation, administrator status updates, filtering, pagination and recovery from temporary network failures.

Postman was used for API testing.

```bash
npm run lint --prefix frontend
npm run build --prefix frontend
```

## ⚠️ Known Limitations

- The free-tier backend may experience cold-start delays.
- Online payments and automated email notifications are not implemented.
- Customers track booking decisions through My Bookings.
- Automated unit, integration and end-to-end testing remains planned.

## 👩‍💻 Author

**Prachita Gajbhiye**

MCA Graduate | Frontend Developer | MERN Stack

[GitHub](https://github.com/prachita789) · [LinkedIn](https://www.linkedin.com/in/prachita-gajbhiye-/) · [Email](mailto:prachitagajbhiye97@gmail.com)