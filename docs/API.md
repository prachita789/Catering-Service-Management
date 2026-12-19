# CaterEase REST API

[← Back to README](../README.md)

## Base URLs

| Environment | URL |
|---|---|
| Local | `http://localhost:5000/api` |
| Production | `https://caterease-backend-kk5u.onrender.com/api` |

Protected endpoints require a valid JWT bearer token.

```http
Authorization: Bearer <token>
```

## Authentication and Users

| Method | Endpoint | Access |
|---|---|---|
| POST | `/users/register` | Public |
| POST | `/users/login` | Public |
| GET | `/users/me` | Authenticated |
| PUT | `/users/profile` | Authenticated |

## Menu Management

| Method | Endpoint | Access |
|---|---|---|
| GET | `/menus` | Public |
| GET | `/menus/all` | Admin |
| POST | `/menus` | Admin |
| PUT | `/menus/:id` | Admin |

Supported menu filters include `featured` and `available`.

## Bookings

| Method | Endpoint | Access |
|---|---|---|
| GET | `/bookings` | Customer |
| GET | `/bookings/availability?date=YYYY-MM-DD` | Customer |
| POST | `/bookings` | Customer |
| DELETE | `/bookings/:id` | Customer |

`DELETE /bookings/:id` cancels an eligible booking while preserving its historical record.

Cancellation eligibility follows the [business rules](../README.md#-business-rules).

## Administration

| Method | Endpoint | Access |
|---|---|---|
| GET | `/admin/overview` | Admin |
| GET | `/admin/bookings` | Admin |
| PATCH | `/admin/bookings/:id/status` | Admin |
| GET | `/admin/users` | Admin |

### Booking Query Parameters

| Parameter | Description |
|---|---|
| `page` | Page number |
| `per` | Records per page |
| `status` | Filter by booking status |
| `date` | Filter by event date (YYYY-MM-DD) |

Administrator cancellations require a reason containing 1–500 characters.

## Health Check

| Method | Endpoint | Access |
|---|---|---|
| GET | `/health` | Public |

The health endpoint is available at the server root, outside the `/api` prefix.

| Status Code | Description |
|---|---|
| 200 | Database connected |
| 503 | Database unavailable |