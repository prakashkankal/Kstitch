# KStitch

KStitch is a full-stack tailoring management platform that connects customers with local tailors. Tailors can manage customers, orders, measurements, posts, reviews, invoices, and business profiles, while customers can discover tailors and track orders.

## Features

- Customer and tailor registration, login, email verification, and password reset
- Tailor discovery with service, location, and radius-based search
- Tailor profiles, posts, and customer reviews
- Customer order placement and order tracking
- Tailor dashboard for orders, customers, and revenue statistics
- Measurement presets for repeatable order measurements
- Invoice generation and customizable invoice details
- Responsive PWA interface

## Tech Stack

### Frontend

- React 19
- Vite
- React Router
- Tailwind CSS
- Axios
- GSAP and Framer Motion
- Leaflet and Mapbox
- jsPDF and PDFKit
- Playwright

### Backend

- Node.js
- Express 5
- MongoDB and Mongoose
- JWT authentication
- Cloudinary and Multer
- Nodemailer
- Helmet and express-rate-limit

## Project Structure

```text
Kstitch/
├── src/                    # React frontend
│   ├── Pages/              # Route pages
│   ├── components/         # Reusable UI components
│   ├── config/             # Frontend configuration
│   ├── context/            # React context providers
│   └── hooks/              # Shared React hooks
├── backend/
│   ├── config/             # Database and Cloudinary configuration
│   ├── middleware/         # Authentication middleware
│   ├── models/             # Mongoose models
│   ├── routes/             # Express API routes
│   ├── scripts/            # Maintenance and seed scripts
│   ├── seedData/           # Demo data utilities
│   └── utils/              # Email, invoice, and image utilities
├── public/                 # Static assets and PWA files
└── package.json            # Frontend scripts and dependencies
```

## Prerequisites

- Node.js 18 or newer
- npm
- A MongoDB database
- A Cloudinary account for image uploads
- An SMTP account for verification and password-reset emails
- Optional: Google OAuth and Mapbox credentials

## Installation

Clone the repository and install frontend dependencies:

```powershell
git clone https://github.com/prakashkankal/Kstitch.git
cd Kstitch
npm install
```

Install backend dependencies:

```powershell
cd backend
npm install
```

## Environment Variables

Copy the example backend environment file and replace the placeholders:

```powershell
Copy-Item backend\.env.example backend\.env
```

Required backend variables:

| Variable | Description |
| --- | --- |
| `PORT` | Backend server port, usually `5000` |
| `FRONTEND_URL` | Allowed frontend URL |
| `PUBLIC_APP_URL` | Public backend URL |
| `MONGO_URI` | MongoDB connection URI |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP server port |
| `SMTP_EMAIL` | SMTP login email |
| `SMTP_PASSWORD` | SMTP password or app password |
| `FROM_NAME` | Sender display name |
| `FROM_EMAIL` | Sender email address |

For a frontend build or custom API host, create a root `.env` file:

```dotenv
VITE_API_URL=http://localhost:5000
```

The frontend uses `http://localhost:5000` as the default API URL.

## Running Locally

Start the backend from the `backend` directory:

```powershell
cd backend
npm run dev
```

The API will be available at `http://localhost:5000`.

In a separate terminal, start the frontend from the project root:

```powershell
npm run dev
```

Open `http://localhost:5173`.

## Available Scripts

### Frontend

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run Playwright tests |
| `npm run test:headed` | Run Playwright tests in headed mode |
| `npm run test:ui` | Open the Playwright UI |
| `npm run test:prod` | Run tests against the production configuration |

### Backend

Run these commands from the `backend` directory:

| Command | Description |
| --- | --- |
| `npm start` | Start the API server |
| `npm run dev` | Start the API server with Nodemon |

## API Overview

The backend exposes route groups under `/api`:

| Route group | Purpose |
| --- | --- |
| `/api/auth` | Authentication and account recovery |
| `/api/users` | Customer accounts and operations |
| `/api/tailors` | Tailor profiles and discovery |
| `/api/orders` | Orders and dashboard statistics |
| `/api/presets` | Tailor measurement presets |
| `/api/posts` | Tailor posts |
| `/api/invoices` | Invoice operations |
| `/api/health` | API health check |

## Production Deployment

The frontend is configured for Vercel SPA routing through `vercel.json`. Deploy the frontend to a static host and set `VITE_API_URL` to the public backend URL.

Deploy the backend to a Node.js host and configure the backend environment variables from `.env.example`. Ensure the deployed frontend origin is included in `FRONTEND_URL`.
