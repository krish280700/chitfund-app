# Chit Fund App — Claude Code Prompt

Build a full-stack Chit Fund Management application using the following spec. Do not ask for clarification — implement everything described below.

---

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Database:** MongoDB (via Mongoose)
- **Auth:** JWT stored in httpOnly cookies
- **Styling:** Tailwind CSS
- No third-party auth libraries (no NextAuth, no Passport)

---

## Roles

### 1. Super Admin
- Created via a one-time seed script (`seed.js`)
- Can create other Super Admins
- Can create Admins and set their permissions
- Can view all chits, all members, all payments across the system
- Full access to everything

### 2. Admin
- Created by Super Admin
- Permissions are assigned by Super Admin (can be toggled): `create_chit`, `manage_members`, `record_payment`
- Can create chits (if permitted)
- Can create and manage Members (if has `manage_members`)
- Can add/remove members from chits they manage (if permitted)
- Can manually record monthly payments for chit members (if has `record_payment`)
- Cannot manage other admin users

---

## Database Models (Mongoose)

### User _(system login accounts)_

| Field | Type | Notes |
|---|---|---|
| name | String | required |
| email | String | unique, required |
| password | String | bcrypt hashed |
| role | enum | `'super_admin'`, `'admin'` |
| permissions | [String] | `'create_chit'`, `'manage_members'`, `'record_payment'` |
| createdBy | ObjectId | ref User |
| createdAt, updatedAt | Date | timestamps |

### Member _(chit fund participants — NOT login accounts)_

| Field | Type | Notes |
|---|---|---|
| name | String | required |
| phone | String | required, store as string to preserve leading zeros |
| emergencyContact.name | String | |
| emergencyContact.phone | String | |
| emergencyContact.relationship | String | |
| address.line1 | String | |
| address.line2 | String | |
| address.city | String | |
| address.state | String | |
| address.pincode | String | |
| createdBy | ObjectId | ref User (admin who added this member) |
| createdAt, updatedAt | Date | timestamps |

### Chit

| Field | Type | Notes |
|---|---|---|
| name | String | required |
| chitValue | Number | total value e.g. 100000 |
| duration | Number | number of months |
| monthlyContribution | Number | auto-calculated: `chitValue / duration`, stored in DB |
| members | [ObjectId] | ref Member |
| createdBy | ObjectId | ref User |
| status | enum | `'active'`, `'completed'` — default `'active'` |
| createdAt, updatedAt | Date | timestamps |

### Payment

| Field | Type | Notes |
|---|---|---|
| chit | ObjectId | ref Chit, required |
| member | ObjectId | ref Member, required |
| month | Number | 1–N (month number within chit cycle) |
| year | Number | calendar year e.g. 2025 |
| amount | Number | defaults to chit's monthlyContribution, allow override |
| status | enum | `'paid'`, `'pending'` — default `'pending'` |
| paidOn | Date | set when status = `'paid'` |
| recordedBy | ObjectId | ref User (admin who marked payment) |
| notes | String | optional remarks |
| createdAt, updatedAt | Date | timestamps |

> Add a compound unique index on Payment: `{ chit, member, month, year }` — one payment record per member per month per chit.

---

## API Routes

### Auth

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/login` | accepts email + password, returns JWT in httpOnly cookie |
| POST | `/api/auth/logout` | clears cookie |
| GET | `/api/auth/me` | returns current user info |

### Users _(Super Admin only)_

| Method | Route | Description |
|---|---|---|
| POST | `/api/users` | create admin or super_admin — body: `{ name, email, password, role, permissions[] }` |
| GET | `/api/users` | list all admins |
| PUT | `/api/users/[id]/permissions` | update admin permissions — body: `{ permissions: [...] }` |
| DELETE | `/api/users/[id]` | delete admin (cannot delete self) |

### Members _(Admin with `manage_members` or Super Admin)_

| Method | Route | Description |
|---|---|---|
| POST | `/api/members` | create a new member |
| GET | `/api/members` | list all members, supports `?search=` by name or phone |
| GET | `/api/members/[id]` | get single member details |
| PUT | `/api/members/[id]` | update member details |
| DELETE | `/api/members/[id]` | delete member (blocked if member is in an active chit) |
| GET | `/api/members/[id]/payments` | payment history across all chits for this member |

### Chits

| Method | Route | Description |
|---|---|---|
| POST | `/api/chits` | create a chit — body: `{ name, chitValue, duration }` — auto-calculates `monthlyContribution` |
| GET | `/api/chits` | list chits (Super Admin sees all, Admin sees own) |
| GET | `/api/chits/[id]` | chit details with populated members list |
| POST | `/api/chits/[id]/members` | add member to chit — body: `{ memberId }` — auto-generates payment records |
| DELETE | `/api/chits/[id]/members/[memberId]` | remove member (blocked if any paid payments exist) |

### Payments

| Method | Route | Description |
|---|---|---|
| GET | `/api/chits/[id]/payments` | full payment grid — rows = members, columns = months |
| PUT | `/api/payments/[id]` | mark paid or update — body: `{ status, amount?, paidOn?, notes? }` |

---

## Middleware

**`middleware.js`** (at project root):
- Protect all `/api` routes except `/api/auth/login`
- Verify JWT from cookie on each request
- Attach decoded user to request as `x-user` header (JSON stringified)
- Return `401` if token missing or invalid
- Return `403` if role/permission check fails

**`lib/auth.js`**:
- `verifyToken(token)` — verify and decode JWT
- `requireSuperAdmin(user)` — throws if not super_admin
- `hasPermission(user, permission)` — returns boolean
- `getCurrentUser(request)` — parse `x-user` header and return user object

---

## Pages (App Router)

### `/login`
- Email + password form
- Redirect to `/dashboard` on success

### `/dashboard`
- **Super Admin:** summary cards — total chits, total members, total admins, total pending payments this month
- **Admin:** summary cards — chits I manage, total members in my chits, payments pending this month

### `/members`
- Table: name, phone, city, actions
- Search bar (filter by name or phone via `?search=`)
- **Add Member** button → modal/slide-over form:
  - Personal: Name\*, Phone\*
  - Emergency Contact: Name, Phone, Relationship
  - Address: Line 1, Line 2, City, State, Pincode
- Click row → `/members/[id]`
- Edit and Delete buttons per row

### `/members/[id]`
- Full member profile (all fields)
- Edit button → inline editable form
- Payment history section: all chits this member belongs to with per-month payment status

### `/chits`
- Table: name, value, duration, members count, status
- **Create Chit** button (visible if permitted)
- Click row → `/chits/[id]`

### `/chits/new`
- Form: Chit Name, Chit Value (₹), Duration (months)
- Live preview: _"Monthly contribution: ₹X,XX,XXX"_

### `/chits/[id]`
- Chit details header (name, value, duration, monthly contribution, status)
- **Tab 1 — Members**
  - List of enrolled members (name, phone, city)
  - Add Member button → searchable modal to pick from existing members
  - Remove member button (disabled with tooltip if any paid payments exist)
- **Tab 2 — Payments**
  - Payment grid: rows = members, columns = Month 1 … Month N
  - Each cell: green badge (`paid`) or amber badge (`pending`)
  - Click pending cell → modal with amount (pre-filled), paid-on date, notes, "Mark as Paid" button
  - Click paid cell → shows paid details (amount, date, recorded by, notes)

### `/users` _(Super Admin only)_
- Table: name, email, role, permissions (inline toggleable checkboxes), delete button
- **Add User** modal: name, email, password, role, permissions checkboxes
- Permissions: `[ ] Create Chit  [ ] Manage Members  [ ] Record Payment`
- Inline permission toggle calls `PUT /api/users/[id]/permissions` immediately on checkbox change

---

## Seed Script

Create `scripts/seed.js` (run with `node scripts/seed.js`):

```js
// Connects to MongoDB using MONGODB_URI from .env.local
// If no super_admin exists, creates one:
//   name: "Super Admin"
//   email: "superadmin@chitfund.com"
//   password: "Admin@123" (bcrypt hashed)
//   role: "super_admin"
// Logs credentials to console, then exits cleanly
```

---

## Environment Variables (`.env.local`)

```env
MONGODB_URI=mongodb://localhost:27017/chitfund
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRY=7d
```

---

## Project Structure

```
/app
  /login/page.jsx
  /dashboard/page.jsx
  /members/page.jsx
  /members/[id]/page.jsx
  /chits/page.jsx
  /chits/new/page.jsx
  /chits/[id]/page.jsx
  /users/page.jsx
  layout.jsx

/app/api
  /auth/login/route.js
  /auth/logout/route.js
  /auth/me/route.js
  /users/route.js
  /users/[id]/route.js
  /users/[id]/permissions/route.js
  /members/route.js
  /members/[id]/route.js
  /members/[id]/payments/route.js
  /chits/route.js
  /chits/[id]/route.js
  /chits/[id]/members/route.js
  /chits/[id]/members/[memberId]/route.js
  /chits/[id]/payments/route.js
  /payments/[id]/route.js

/lib
  /db.js
  /auth.js
  /models/
    User.js
    Member.js
    Chit.js
    Payment.js

/middleware.js
/scripts/seed.js
```

---

## Key Business Logic

1. **Member vs User distinction** — Members are chit participants with no login access. Users are system accounts. They are separate entities — do not conflate them.

2. **Auto-generate payments on enrollment** — When a member is added to a chit, immediately create Payment documents for every month (`1..chit.duration`) with `status='pending'` and `amount=chit.monthlyContribution`. The payment grid must always be fully populated.

3. **Payment grid API shape** — `GET /api/chits/[id]/payments` must return a pre-shaped object for grid rendering:
   ```json
   {
     "members": [...],
     "months": [1, 2, 3, ...N],
     "payments": {
       "[memberId]": {
         "[month]": { paymentDoc }
       }
     }
   }
   ```
   Do not make the frontend do N+1 calls.

4. **Removing a member is guarded** — Only allowed if zero paid payments exist for that member in that chit. If blocked, return a clear `400` error message.

5. **Permission hierarchy** — Super Admin bypasses all permission checks. For Admin, check the specific permission string in `user.permissions[]`.

6. **Indian currency formatting** — All monetary values displayed with:
   ```js
   toLocaleString('en-IN', { style: 'currency', currency: 'INR' })
   ```

7. **Standard API response shape:**
   ```json
   { "success": true, "data": {}, "message": "" }
   ```
   Use proper HTTP status codes: `200`, `201`, `400`, `401`, `403`, `404`, `500`.

8. **`useAuth` hook** — Client-side hook that calls `/api/auth/me` on mount, stores user in React context, and redirects to `/login` if unauthenticated. Wrap all protected pages with this.

---

## Nav Links by Role

| Role | Nav Items |
|---|---|
| Super Admin | Dashboard · Chits · Members · Users |
| Admin | Dashboard · Chits · Members _(if has `manage_members`)_ |

---

## Build Order

> Follow this sequence strictly:
>
> **Models → Middleware → Auth API → Users API → Members API → Chits API → Payments API → Pages**