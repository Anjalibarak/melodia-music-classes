# 🎵 Melodia – Music Class Booking Platform

### Music class booking, attendance and fee management in one place.

Melodia is a web-based music class management platform where students can book instrument batches, teachers can manage attendance, and administrators can track payments and overall performance.

## 🌐 Live Demo

**Website:** https://melodia-music-classes.vercel.app/login

Sign in using the demo accounts below and explore all three role-based portals.

| Role | What You Can Explore |
|---|---|
| 🎓 Student | Book batches, apply coupons, join waitlists and request refunds. |
| 🎼 Teacher | Manage attendance, add progress notes and share lecture materials. |
| 🛠️ Admin | View revenue charts, manage payments, approve make-up classes and export reports. |

> **Note:** The live demo uses browser storage for individual user changes. Changes are not shared between visitors because Vercel uses a read-only filesystem.

## 📌 Overview

Many small music academies manage bookings through phone calls, attendance through paper registers and fees through notebooks.

**Melodia** brings these activities together in one platform with three separate portals:

| Role | Main Responsibilities |
|---|---|
| 🎓 Student | Browse teachers, book batches, make payments, track attendance and request make-up classes. |
| 🎼 Teacher | Create batches, mark attendance, track student progress and share learning materials. |
| 🛠️ Admin | Manage teachers, batches, payments, revenue, make-up requests and reports. |

**Note:** Payments are simulated. No real money or banking information is collected.

## ✨ Features

### 🎓 Student Portal
- Browse and search teachers by instrument, rating, price and experience.
- View teacher profiles, specialties, languages and reviews.
- Explore weekly batch calendars and timetables.
- Book instrument batches through a three-step booking process.
- View itemised bills with 18% GST.
- Choose payment options: UPI, Card, Net Banking or Pay Later.
- Use two-instalment payment plans.
- Apply discount coupons (`FIRST10` and `SIBLING5`).
- Book free trial classes for beginner batches.
- Detect overlapping batch schedules.
- Join waitlists for fully booked batches.
- Cancel bookings according to the refund policy.
- Track attendance, payment status and teacher progress notes.
- Request make-up classes for missed sessions.
- Review teachers after booking.

### 🎼 Teacher Portal
- Create and manage music batches.
- Mark student attendance using an interactive attendance register.
- View attendance summaries for each batch.
- Identify students with attendance below 75%.
- Add student progress notes, ratings and remarks.
- Share lecture notes, video links and PDF materials.
- Export attendance records to CSV.
- Prevent overlapping batch schedules.

### 🛠️ Admin Portal
- View total revenue, pending payments and refunds.
- Monitor monthly revenue through interactive charts.
- Track paid and unpaid bookings.
- View batch capacity and fill rates.
- Analyse revenue by teacher.
- Manage overdue and pending payments.
- Update payment status.
- View transaction history and export CSV reports.
- Generate printable payment receipts.
- Approve or reject make-up requests.
- Create batches and add new teachers.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 15 | Frontend framework and application routing |
| React 19 | User interface development |
| JavaScript | Application programming |
| CSS | Styling and responsive design |
| jose | JWT-based authentication |
| bcryptjs | Password hashing |
| JSON File Storage | Local data storage |
| Vercel | Deployment and hosting |

## 🚀 Getting Started

Follow these steps to run the project locally.

### Prerequisites

- Node.js 18.18 or newer
- npm
- Git

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/Anjalibarak/melodia-music-classes.git
```

**2. Open the project folder**

```bash
cd melodia-music-classes
```

**3. Install dependencies**

```bash
npm install
```

**4. Create an environment file**

Create a `.env.local` file in the project root and add:

```env
AUTH_SECRET=replace-with-a-long-random-secret
```

**5. Start the development server**

```bash
npm run dev
```

**6. Open the application**

Visit:

http://localhost:3000

You will be redirected to the login page.

### Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build the application for production |
| `npm start` | Start the production server |

## 📏 Business Rules

| Rule | Description |
|---|---|
| GST | 18% GST is added to the discounted fee. |
| FIRST10 | 10% discount, once per email. |
| SIBLING5 | 5% discount. |
| Instalments | 50% at booking and 50% later. |
| Free Trial | Available for beginner batches. |
| Refund Policy | 7 or more days before start: 100%; 1–6 days: 50%; on or after start: no refund. |
| Schedule Clash | Students and teachers cannot have overlapping batches on the same weekday. |
| Waitlist | The first waitlisted student is promoted when a seat becomes available. |
| Attendance | Attendance below 75% is highlighted with a warning. |

## 📂 Project Structure

```text
melodia-music-classes/
│
├── app/
│   ├── (auth)/login/       # Login and student registration
│   ├── api/                # API routes
│   ├── attendance/         # Attendance management
│   ├── batches/            # Batch calendar and timetable
│   ├── bookings/           # Bookings and payments
│   ├── dashboard/          # Admin dashboard
│   ├── learn/              # Lecture materials
│   ├── teachers/           # Teacher directory and profiles
│   ├── globals.css         # Global styling
│   └── layout.js           # Root layout
│
├── components/             # Reusable UI components
│
├── lib/
│   ├── auth.js             # Authentication
│   ├── db.js               # JSON data storage
│   ├── clash.js             # Schedule clash detection
│   ├── refund.js            # Refund calculations
│   ├── coupons.js           # Coupon validation
│   ├── validate.js          # Form and API validation
│   ├── csv.js               # CSV export
│   └── data.js              # Application data
│
├── db/
│   └── data.json            # Local application data
│
├── report/                  # Project documentation
│
├── middleware.js            # Role-based route protection
├── package.json
└── README.md
```

## 🔐 Authentication and Security

- JWT-based authentication using `jose`.
- Secure HTTP-only session cookies.
- Password hashing using `bcryptjs`.
- Role-based access for students, teachers and admins.
- API-level authentication and authorization.
- Server-side validation of booking prices, discounts and GST.

## ⚠️ Known Limitations

- **JSON storage:** Local JSON storage is suitable for demonstration and development, not multi-user production use.
- **Vercel deployment:** Changes made in the live demo are stored separately in browser storage and are not shared between visitors.
- **Simulated payments:** No real payment gateway is connected.
- **Notifications:** Email and SMS notifications are not implemented.
- **Demo credentials:** Public demo accounts are provided for testing. They should not be used for real deployments.

## 🔮 Future Enhancements

- Integrate PostgreSQL or another production database.
- Add a real payment gateway such as Razorpay.
- Implement email and SMS notifications.
- Add editing and deletion of batches.
- Improve waitlist management.
- Allow students to convert free trials into regular bookings.

## 📄 Documentation

Project documentation, including the Software Requirements Specification (SRS) and Data Flow Diagrams (DFDs), is available in the `report/` folder.

## 👩‍💻 Author

**Anjali Barak**

GitHub: https://github.com/Anjalibarak

---

**🎵 Melodia – Making Music Learning Management Easier!**

⭐ If you like this project, consider giving it a star!
