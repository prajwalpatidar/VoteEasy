# 🗳️ VoteEasy - Secure Online Voting System

VoteEasy is a secure, transparent, and user-friendly online voting platform designed for institutional, campus, and organizational elections. Built with a robust full-stack architecture, VoteEasy ensures single-vote integrity, real-time result aggregation, administrative control over election lifecycles, and a responsive modern user interface.

---

## 🌟 Key Features

- **🔐 Secure Authentication**: Role-based access control with JWT authentication and bcrypt password hashing for administrators.
- **⏱️ Election Lifecycle Management**: Real-time state transitions between `NOT_STARTED`, `ACTIVE`, and `ENDED` states.
- **🛡️ Vote Integrity & Anonymity**: Strict one-voter-one-vote enforcement with unique Voter ID verification and vote recording.
- **📊 Live Results & Visual Analytics**: Instant vote count aggregation, percentage metrics, and visual progress charts.
- **👥 Candidate & Voter Management**: Comprehensive admin dashboard to add, view, and manage candidates and registered voters.
- **📱 Responsive Modern Interface**: Sleek, accessible UI built with React and Tailwind CSS.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **HTTP Client**: Axios

### Backend
- **Runtime**: Node.js (Express.js)
- **Database**: MySQL 8.0+
- **Database Client**: `mysql2/promise` (Connection Pooling)
- **Authentication**: JSON Web Tokens (JWT) & bcryptjs
- **Environment**: dotenv & cors

---

## 📋 Prerequisites

Ensure you have the following installed on your system:
- **Node.js**: v18.0.0 or higher ([Download](https://nodejs.org/))
- **npm**: v9.0.0 or higher
- **MySQL Server**: v8.0 or higher ([Download](https://dev.mysql.com/downloads/mysql/))

---

## 🚀 Quick Start Guide

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/voteEasy.git
cd voteEasy
```

### 2. Set Up the MySQL Database
Log into your MySQL terminal or GUI client (such as MySQL Workbench):
```bash
mysql -u root -p
```

Run the schema and seed scripts in order:
```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
```
*Alternatively, run from your terminal:*
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 3. Configure Server Environment Variables
Create a `.env` file in the `server` directory:
```bash
# server/.env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=voteeasy
DB_PORT=3306
JWT_SECRET=super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=24h
CLIENT_URL=http://localhost:5173
```

### 4. Install Backend Dependencies
```bash
cd server
npm install
```

### 5. Install Frontend Dependencies
```bash
cd ../client
npm install
```

### 6. Start the Backend Server
```bash
cd ../server
npm run dev
```
*The backend API will run at `http://localhost:5000`.*

### 7. Start the Frontend Client
```bash
cd ../client
npm run dev
```
*The frontend application will run at `http://localhost:5173`.*

---

## 🔑 Default Credentials

The seed data provides a pre-configured administrator account:

| Role | Username | Password |
|---|---|---|
| **Administrator** | `admin` | `admin123` |

### Sample Voter IDs for Testing
The seed file registers the following Voter IDs:
- `VOTER001` (Rahul Sharma)
- `VOTER002` (Aman Patel)
- `VOTER003` (Priya Singh)
- `VOTER004` (Rohit Verma)
- `VOTER005` (Sneha Gupta)

---

## 📚 API Documentation

### Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/login` | Admin login & JWT token generation | No |
| `GET` | `/api/auth/me` | Verify active admin session | Yes (Bearer Token) |

### Election Lifecycle (`/api/election`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/election/status` | Fetch current election status & timestamps | No |
| `POST` | `/api/election/start` | Transition status to `ACTIVE` | Yes (Admin) |
| `POST` | `/api/election/end` | Transition status to `ENDED` | Yes (Admin) |
| `POST` | `/api/election/reset` | Reset election, votes, and voter statuses | Yes (Admin) |

### Candidates (`/api/candidates`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/candidates` | List all registered candidates | No |
| `POST` | `/api/candidates` | Register a new candidate | Yes (Admin) |
| `PUT` | `/api/candidates/:id` | Update candidate details | Yes (Admin) |
| `DELETE` | `/api/candidates/:id` | Remove a candidate | Yes (Admin) |

### Voters (`/api/voters`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/voters` | Retrieve list of all voters | Yes (Admin) |
| `POST` | `/api/voters` | Register a new voter ID | Yes (Admin) |
| `POST` | `/api/voters/verify` | Verify eligibility of a voter ID | No |
| `DELETE` | `/api/voters/:id` | Delete a voter entry | Yes (Admin) |

### Voting & Results (`/api/votes` & `/api/results`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/votes` | Cast a vote for a candidate | No (Voter ID validated) |
| `GET` | `/api/results` | Get election results, counts, and percentages | No |

---

## 📁 Project Structure

```
voteEasy/
├── client/                     # Frontend Single Page Application
│   ├── public/                 # Static assets & favicon
│   ├── src/
│   │   ├── assets/             # Images and design assets
│   │   ├── components/         # Reusable UI components (Navbar, Modal, Alert, etc.)
│   │   ├── context/            # React context providers (AuthContext, ElectionContext)
│   │   ├── pages/              # View pages (Home, Vote, Results, AdminDashboard, Login)
│   │   ├── services/           # Axios API service modules
│   │   ├── App.jsx             # Route definitions and layout wrapper
│   │   ├── index.css           # Tailwind CSS directives
│   │   └── main.jsx            # Application entry point
│   ├── index.html              # HTML shell
│   ├── package.json            # Client dependencies and scripts
│   ├── tailwind.config.js      # Tailwind design configuration
│   └── vite.config.js          # Vite bundler configuration
├── server/                     # Backend REST API Server
│   ├── config/
│   │   └── db.js               # MySQL connection pool configuration
│   ├── controllers/            # Request handlers (auth, election, candidates, votes)
│   ├── middleware/             # Auth verification & error handling middleware
│   ├── routes/                 # Express router endpoints
│   ├── .env.example            # Environment variables template
│   ├── package.json            # Server dependencies and scripts
│   └── server.js               # Express application entry point
├── database/                   # Database scripts
│   ├── schema.sql              # Database schema definition
│   └── seed.sql                # Default admin and mock data seeds
├── .gitignore                  # Git untracked patterns
└── README.md                   # Project documentation
```

---

## 🖼️ Screenshots

### Voter Voting Interface
> *Placeholder: Add screenshot of candidate ballot card selection and confirmation dialog.*

### Admin Dashboard
> *Placeholder: Add screenshot of election controls, candidate CRUD table, and voter status list.*

### Live Results & Analytics
> *Placeholder: Add screenshot of real-time vote count breakdown and percentage distribution.*

---

## 🔒 Security Best Practices Implemented

- **Password Hashing**: Admin credentials stored exclusively using salted `bcryptjs` hashes.
- **SQL Injection Prevention**: Parameterized queries across all database calls using `mysql2`.
- **Double-Vote Prevention**: Atomic transactions ensuring a voter is marked `has_voted = TRUE` alongside vote insertion.
- **Stateless Authentication**: Secured admin endpoints using signed JSON Web Tokens (JWT) with configurable expiration.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
