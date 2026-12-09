# Blood Donation Camp Event Portal

A full-stack web application for managing blood donation camps, time slots, and donor registrations.

## Tech Stack

- **Backend:** Node.js, Express, Mongoose (MongoDB), Zod
- **Frontend:** React 18, Vite, Lucide React

## Project Structure

```
.
├── backend/          # Express REST API, Mongoose models, seed script, and tests
└── frontend/         # React + Vite client application
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB running locally (or a MongoDB connection URI)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Configure `.env` if needed (defaults: `PORT=5000`, `MONGODB_URI=mongodb://127.0.0.1:27017/blood_donation_camp`, `CLIENT_ORIGIN=http://localhost:5173`).

Start the backend server:

```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend dev server runs on `http://localhost:5173`.

## Running Tests

From the `backend/` directory:

```bash
npm test
```
