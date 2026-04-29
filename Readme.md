# Qatar Foundation Admin Portal — Flask Backend

## Setup

```bash
pip install -r requirements.txt
python app.py
```

Server starts at `http://localhost:5000`.

---

## API Reference

### Auth

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/signup` | Register new admin |
| POST | `/api/login` | Log in |
| POST | `/api/logout` | Log out |
| GET  | `/api/me` | Current session info |
| POST | `/api/forgot-password` | Request password reset (logs link internally) |
| POST | `/api/reset-password/<token>` | Reset password with token (expires in 1 hour) |

### Opportunities (login required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/opportunities` | List all for logged-in admin |
| POST   | `/api/opportunities` | Create opportunity |
| GET    | `/api/opportunities/<id>` | Get single opportunity |
| PUT    | `/api/opportunities/<id>` | Update opportunity |
| DELETE | `/api/opportunities/<id>` | Delete opportunity |

---

## Request Examples

### POST `/api/signup`
```json
{
  "full_name": "John Doe",
  "email": "john@example.com",
  "password": "secure123",
  "confirm_password": "secure123"
}
```

### POST `/api/login`
```json
{
  "email": "john@example.com",
  "password": "secure123",
  "remember_me": true
}
```

### POST `/api/opportunities`
```json
{
  "name": "Full Stack Internship",
  "duration": "3 months",
  "start_date": "2025-06-01",
  "description": "Build web applications end-to-end.",
  "skills": "React, Flask, SQLite",
  "category": "Technology",
  "future_opportunities": "Full-time hire possible.",
  "max_applicants": 20
}
```
`max_applicants` is optional. All other fields are required.

---

## Security Notes
- Passwords hashed with PBKDF2-SHA256 via Werkzeug.
- `remember_me` extends session to 30 days; otherwise ends on browser close.
- Password reset tokens expire after 1 hour and are single-use.
- Admins can only access their own opportunities.
- Forgot-password always returns same message (prevents email enumeration).

---

## Frontend Integration
Add `credentials: 'include'` to every fetch call so the session cookie is sent:

```js
fetch('http://localhost:5000/api/login', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password, remember_me })
});
```
