# ChatApp — Real-Time Full Stack Chat Application

> **CESBL603 Full Stack Development Laboratory · Semester VI · 2025–26**
> Fr. C. Rodrigues Institute of Technology, Vashi — Department of Computer Engineering

A production-grade real-time chat application built with React, Node.js, Express, MongoDB, and Socket.IO. Every one of the **10 lab practicals** is demonstrably implemented in this codebase.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Lab Practicals Coverage](#lab-practicals-coverage)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Socket.IO Events](#socketio-events)
- [Security Measures](#security-measures)
- [Practical Annotations](#practical-annotations)

---

## Features

| Feature | Description |
|---|---|
| Real-time messaging | Instant delivery via WebSockets (Socket.IO) |
| Public & private rooms | Create open rooms or invite-only rooms with codes |
| Typing indicators | Live "Alice is typing…" with animated dots |
| Message history | Paginated scroll-to-load-more with date groupings |
| Message reactions | Emoji reactions with toggle support |
| Reply in context | Thread-like reply preview on messages |
| Edit & delete | Soft-delete and inline edit of own messages |
| Online presence | Real-time online/offline with last-seen timestamps |
| Member panel | Slide-over panel listing all room members |
| Secure auth | JWT + bcrypt, rate limiting, input validation |
| Responsive UI | Mobile-first, sidebar toggle, accessible keyboard nav |
| Explore rooms | Browse and join public rooms in-app |

---

## Tech Stack

### Backend
- **Node.js** — JavaScript runtime
- **Express.js** — REST API framework
- **Socket.IO** — WebSocket abstraction for real-time events
- **MongoDB** — NoSQL database
- **Mongoose** — ODM with schemas, validation, and indexing
- **JSON Web Tokens** — Stateless authentication
- **bcryptjs** — Password hashing (salt rounds: 12)
- **helmet** — HTTP security headers
- **express-rate-limit** — Rate limiting middleware
- **express-validator** — Input sanitisation and validation

### Frontend
- **React 18** — UI library with hooks
- **React Router v6** — Client-side routing with protected routes
- **Socket.IO Client** — Real-time event handling
- **TanStack Query** — Server state management and caching
- **Tailwind CSS** — Utility-first CSS framework
- **Axios** — HTTP client with interceptors
- **react-hot-toast** — Toast notifications
- **date-fns** — Date formatting utilities
- **Vite** — Build tool and dev server

---

## Lab Practicals Coverage

| # | Practical | Where Implemented |
|---|---|---|
| **P1** | Analyze and Design User-Centered UI/UX Using Wireframing Techniques | Landing page hero, chat layout, modal designs, sidebar hierarchy, empty states |
| **P2** | Evaluate Usability Through User Testing and Feedback Analysis | Password strength meter, character counter, error states, toast notifications, loading spinners |
| **P3** | Assess Accessibility Issues and Propose Design Improvements | ARIA labels, `role="dialog"`, `aria-invalid`, `aria-describedby`, keyboard-navigable modals (Escape closes), visible focus rings, semantic HTML |
| **P4** | Design and Implement Static Pages Using React and Next.js Framework | `LandingPage`, `LoginPage`, `RegisterPage` — all static React pages with component-based architecture |
| **P5** | Develop Multi-Page Navigation Using Routing in Next.js | React Router v6 — `<Routes>`, `<Route>`, `useParams`, `useNavigate`, `<Navigate>`, protected route HOC |
| **P6** | Implement Dynamic Rendering Using Server-Side Rendering | Real-time state updates driven by Socket.IO events — messages, typing, presence — without page refresh |
| **P7** | Design and Implement RESTful APIs Using Node.js and ExpressJs | Full REST API: `/api/auth`, `/api/rooms`, `/api/messages`, `/api/users` with proper HTTP verbs and status codes |
| **P8** | Integrate MongoDB with RESTful APIs Using Mongoose | `User`, `Room`, `Message` Mongoose models with schemas, indexes, virtuals, instance methods, and population |
| **P9** | Implement Secure Authentication and Authorization | JWT-based auth, bcrypt password hashing, `protect` middleware, `socketAuth` middleware, role-based checks |
| **P10** | Enhance Full-Stack App Using System Design and Cybersecurity | `helmet`, `express-rate-limit` (global + auth-specific), `express-validator`, env secrets, CORS policy, error sanitisation in production |

---

## Project Structure

```
chatapp/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection (P8)
│   ├── controllers/
│   │   ├── authController.js      # Register, Login, Logout, Me (P9)
│   │   ├── roomController.js      # CRUD + join/leave (P7, P8)
│   │   ├── messageController.js   # History, edit, delete, react (P7, P8)
│   │   └── userController.js      # Search, profile (P7)
│   ├── middleware/
│   │   ├── authMiddleware.js      # JWT protect + socket auth (P9)
│   │   └── validationMiddleware.js# Input validation (P10)
│   ├── models/
│   │   ├── User.js                # User schema (P8, P9)
│   │   ├── Room.js                # Room schema (P8)
│   │   └── Message.js             # Message schema (P8)
│   ├── routes/
│   │   ├── authRoutes.js          # /api/auth/* (P7)
│   │   ├── roomRoutes.js          # /api/rooms/* (P7)
│   │   ├── messageRoutes.js       # /api/messages/* (P7)
│   │   └── userRoutes.js          # /api/users/* (P7)
│   ├── utils/
│   │   └── socketHandler.js       # All Socket.IO events (P7, P9)
│   ├── .env.example
│   ├── package.json
│   └── server.js                  # App entry point (P7, P10)
│
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── package.json
    └── src/
        ├── main.jsx               # React entry + providers
        ├── App.jsx                # Routes (P5)
        ├── context/
        │   ├── AuthContext.jsx    # Auth state (P4, P9)
        │   └── SocketContext.jsx  # Socket connection (P7)
        ├── hooks/
        │   ├── useMessages.js     # Message state + socket (P6)
        │   └── useRooms.js        # Room state
        ├── pages/
        │   ├── LandingPage.jsx    # Home / marketing (P4, P1)
        │   ├── LoginPage.jsx      # Sign in (P4, P9, P3)
        │   ├── RegisterPage.jsx   # Sign up with strength meter (P4, P2, P3)
        │   └── ChatPage.jsx       # Main app (P4, P5, P6)
        ├── components/
        │   ├── Auth/
        │   │   └── ProtectedRoute.jsx  # Route guard (P5, P9)
        │   ├── Chat/
        │   │   ├── RoomSidebar.jsx     # Room list + nav (P1, P5)
        │   │   ├── RoomHeader.jsx      # Room info bar (P1)
        │   │   ├── RoomItem.jsx        # Room list entry (P1)
        │   │   ├── MessageList.jsx     # Scrollable messages (P6)
        │   │   ├── MessageBubble.jsx   # Message with actions (P1, P2)
        │   │   ├── MessageInput.jsx    # Compose area (P1, P2, P3)
        │   │   ├── TypingIndicator.jsx # "X is typing…" (P6)
        │   │   ├── MembersPanel.jsx    # Slide-over panel (P1)
        │   │   ├── CreateRoomModal.jsx # Create/join room (P1, P2)
        │   │   └── ExploreRoomsModal.jsx # Browse public rooms (P1)
        │   └── UI/
        │       ├── Avatar.jsx          # User avatar (P1, P3)
        │       └── Modal.jsx           # Accessible modal (P3)
        ├── styles/
        │   └── index.css              # Tailwind + design tokens (P1, P3)
        └── utils/
            ├── api.js                 # Axios client (P7)
            └── format.js              # Date/text helpers
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB (local or Atlas)
- npm or yarn

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd chatapp
```

### 2. Set up the Backend

```bash
cd backend
npm install

# Copy and fill in your environment variables
cp .env.example .env
# Edit .env — set MONGO_URI and JWT_SECRET
```

### 3. Set up the Frontend

```bash
cd ../frontend
npm install
```

### 4. Run in development

Open **two terminals**:

```bash
# Terminal 1 — Backend
cd backend
npm run dev       # nodemon, hot reload on port 5000

# Terminal 2 — Frontend
cd frontend
npm run dev       # Vite dev server on port 3000
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Build for production

```bash
# Build frontend
cd frontend
npm run build     # outputs to frontend/dist/

# Serve with backend
cd ../backend
NODE_ENV=production node server.js
```

> Serve the frontend `dist/` folder via a static file server or configure Express to serve it.

---

## Environment Variables

Create `backend/.env` from `.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/chatapp
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

| Variable | Description |
|---|---|
| `PORT` | Port for the Express server |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for signing JWTs — use a long random string in production |
| `JWT_EXPIRES_IN` | Token expiry (e.g. `7d`, `24h`) |
| `CLIENT_URL` | Frontend origin — used for CORS and Socket.IO |
| `NODE_ENV` | `development` or `production` |

---

## API Reference

### Auth — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | ❌ | Create account |
| POST | `/login` | ❌ | Sign in, returns JWT |
| POST | `/logout` | ✅ | Sign out, sets offline |
| GET | `/me` | ✅ | Get current user |

### Rooms — `/api/rooms`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | ✅ | List public rooms (paginated, searchable) |
| GET | `/my` | ✅ | Rooms the user is a member of |
| POST | `/` | ✅ | Create a room |
| GET | `/:id` | ✅ | Get room details + members |
| POST | `/:id/join` | ✅ | Join a room (with invite code for private) |
| POST | `/:id/leave` | ✅ | Leave a room |
| DELETE | `/:id` | ✅ | Delete room (creator only) |

### Messages — `/api/messages`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/:roomId` | ✅ | Paginated message history |
| PATCH | `/:id` | ✅ | Edit own message |
| DELETE | `/:id` | ✅ | Soft-delete own message |
| POST | `/:id/react` | ✅ | Add / toggle emoji reaction |

### Users — `/api/users`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/search?q=` | ✅ | Search users by username / email |
| GET | `/:id` | ✅ | Get user public profile |
| PATCH | `/me` | ✅ | Update own profile (bio, avatar) |

---

## Socket.IO Events

### Client → Server (emit)

| Event | Payload | Description |
|---|---|---|
| `room:join` | `{ roomId }` | Join a Socket.IO room |
| `message:send` | `{ roomId, content, replyTo? }` | Send a message |
| `message:edit` | `{ messageId, content }` | Edit own message |
| `message:delete` | `{ messageId }` | Delete own message |
| `message:react` | `{ messageId, emoji }` | Toggle reaction |
| `typing:start` | `{ roomId }` | Notify typing started |
| `typing:stop` | `{ roomId }` | Notify typing stopped |

### Server → Client (on)

| Event | Payload | Description |
|---|---|---|
| `message:new` | `{ message }` | New message in room |
| `message:edited` | `{ message }` | Message was edited |
| `message:deleted` | `{ messageId, roomId }` | Message was deleted |
| `message:reacted` | `{ messageId, reactions }` | Reactions updated |
| `typing:update` | `{ roomId, users[] }` | Current typing users |
| `user:status` | `{ userId, isOnline }` | Presence change |
| `room:joined` | `{ roomId }` | Confirmed join |
| `error` | `{ message }` | Server-side error |

---

## Security Measures (Practical 10)

1. **Helmet.js** — Sets 14 security-relevant HTTP response headers
2. **Rate limiting** — 100 req/15 min globally; 20 req/15 min on `/api/auth`
3. **Input validation** — `express-validator` on all POST/PATCH routes
4. **Password hashing** — bcrypt with 12 salt rounds
5. **JWT authentication** — Stateless, short-lived tokens with expiry
6. **Consistent error messages** — Login returns the same message for wrong email or wrong password (prevents user enumeration)
7. **CORS policy** — Only the configured `CLIENT_URL` origin is allowed
8. **Environment secrets** — All sensitive values in `.env`, never hardcoded
9. **Error sanitisation** — Stack traces hidden in production responses
10. **Socket authentication** — Every socket connection verifies JWT before any event is processed
11. **Authorisation checks** — Users can only edit/delete their own messages; only room creators can delete rooms
12. **Soft deletes** — Deleted messages are never destroyed, preserving audit trail

---

## Practical Annotations

Each source file begins with a comment indicating which practicals it fulfils:

```js
// Practical 8: Integrate MongoDB with RESTful APIs Using Mongoose
// Practical 9: Implement Secure Authentication and Authorization
```

Use `grep -r "Practical" backend/ frontend/src/` to see every annotation in the project.

---

## License

MIT — Free to use for educational purposes.

---

*Made with ❤️ for CESBL603 Full Stack Development Laboratory, Semester VI, 2025–26*
*Fr. C. Rodrigues Institute of Technology, Vashi*
