# 🎵 Melodia – Music Classes Management & Booking Platform

**Melodia** is a modern and responsive music classes management web application designed to make music learning and class management easier. It allows students to explore music teachers, browse available batches, book classes, track attendance and manage payments through a single platform.

🌐 **Live Website:** https://melodia-music-classes.vercel.app/

💻 **GitHub Repository:** https://github.com/Anjalibarak/melodia-music-classes

---

## 📌 Table of Contents

- [About the Project](#-about-the-project)
- [Live Website](#-live-website)
- [Screenshots](#-screenshots)
- [Features](#-features)
- [Website Modules](#-website-modules)
- [Project Structure](#-project-structure)
- [Technologies Used](#-technologies-used)
- [Installation and Setup](#-installation-and-setup)
- [Available Routes](#-available-routes)
- [How to Use](#-how-to-use)
- [Future Improvements](#-future-improvements)
- [Author](#-author)

---

## 📖 About the Project

Melodia is a music classes booking and management platform that connects students with music teachers and provides an organised way to manage music lessons.

The platform provides information about teachers, their experience, musical instruments, available batches, class schedules and fees.

It also provides attendance management and a payment dashboard to help users keep track of class activities and payments.

The main goal of this project is to provide a simple, user-friendly and organised digital platform for music academies.

---

## 🌐 Live Website

Explore the deployed application:

**[Visit Melodia Music Classes](https://melodia-music-classes.vercel.app/)**

The website is deployed using Vercel.

---

## 📸 Screenshots

The following screenshots showcase the main sections of the Melodia application.

### 1. Home Page

![Melodia Home Page](screenshots/home.png)

### 2. Teachers Page

![Teachers Page](screenshots/teachers.png)

### 3. Batches Page

![Batches Page](screenshots/batches.png)

### 4. Attendance Management

![Attendance Page](screenshots/attendance.png)

### 5. Payment Dashboard

![Payment Dashboard](screenshots/dashboard.png)

> **Note:** Add your actual website screenshots inside the `screenshots` folder using the filenames shown above.

---

## ✨ Features

- **Responsive User Interface:** Clean and user-friendly design for easy navigation.
- **Teacher Profiles:** Explore music teachers, their experience, specialities, ratings and session fees.
- **Batch Booking:** Browse available music batches and view their schedules, levels, fees and available seats.
- **Instrument Categories:** Explore different instruments, including Piano, Guitar, Violin, Vocals, Drums and Flute.
- **Attendance Management:** Mark students as present or absent and monitor attendance percentages.
- **Payment Dashboard:** View collected payments, pending dues, refunds and booking transactions.
- **Booking Management:** Access booking-related information through the platform.
- **Interactive Components:** Navigate between different sections and interact with the available features.

---

## 🖥️ Website Modules

| Module | Description |
|---|---|
| Home | Introduction to the platform and featured music teachers |
| Teachers | Displays teacher profiles, experience and specialities |
| Batches | Displays available music batches, schedules and fees |
| My Bookings | Provides access to booking information |
| Attendance | Helps manage student attendance |
| Payments | Displays payment details and transaction information |
| Dashboard | Provides an overview of payment collections and pending dues |

---

## 📂 Project Structure

```text
melodia-music-classes/
│
├── app/
│   ├── page.js
│   ├── teachers/
│   ├── batches/
│   ├── bookings/
│   ├── attendance/
│   ├── dashboard/
│   └── globals.css
│
├── components/
│   ├── Navbar
│   ├── TeacherCard
│   ├── BatchCard
│   ├── BookingModal
│   ├── StatusPill
│   └── StoreProvider
│
├── lib/
│   └── data.js
│
├── report/
│   ├── Project Report
│   └── DFD Diagrams
│
├── screenshots/
│   ├── home.png
│   ├── teachers.png
│   ├── batches.png
│   ├── attendance.png
│   └── dashboard.png
│
├── public/
│
├── .gitignore
├── jsconfig.json
├── next.config.mjs
├── package.json
├── package-lock.json
└── README.md
```

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Next.js 15 | React framework for web development |
| React 19 | Building interactive user interfaces |
| JavaScript | Application functionality |
| HTML5 | Website structure |
| CSS3 | Styling and responsive design |
| Vercel | Website deployment |
| Git & GitHub | Version control and source code management |

---

## ⚙️ Installation and Setup

Follow these steps to run the project on your local machine.

### Prerequisites

Make sure you have installed:

- Node.js (18.18 or later)
- npm
- Git

### Step 1: Clone the Repository

```bash
git clone https://github.com/Anjalibarak/melodia-music-classes.git
```

### Step 2: Navigate to the Project Folder

```bash
cd melodia-music-classes
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Start the Development Server

```bash
npm run dev
```

### Step 5: Open in Browser

Visit:

```text
http://localhost:3000
```

The application will now run on your local machine.

---

## 🔗 Available Routes

| Page | Route |
|---|---|
| Home | `/` |
| Teachers | `/teachers` |
| Batches | `/batches` |
| My Bookings | `/bookings` |
| Attendance | `/attendance` |
| Payment Dashboard | `/dashboard` |

---

## 🚀 How to Use

1. Open the Melodia website.
2. Explore the available music teachers and their profiles.
3. Browse different music batches based on instruments and learning levels.
4. Select a suitable batch and use the booking option.
5. Visit the attendance section to view and manage attendance.
6. Open the payment dashboard to check payment collections and pending dues.

---

## 🔮 Future Improvements

Some features that can be added in future versions include:

- User registration and login authentication.
- Separate student, teacher and admin dashboards.
- Real-time online payment gateway integration.
- Database integration for permanent data storage.
- Email and SMS booking notifications.
- Advanced search and filtering options.
- Automated attendance reports.
- Online class scheduling and meeting integration.

---

## 👩‍💻 Author

**Anjali Barak**

- GitHub: [@Anjalibarak](https://github.com/Anjalibarak)
- Project: [Melodia Music Classes](https://github.com/Anjalibarak/melodia-music-classes)
- Live Website: [melodia-music-classes.vercel.app](https://melodia-music-classes.vercel.app/)

---

## ⭐ Acknowledgements

This project was developed as part of the academic learning process to gain practical experience in modern web application development using Next.js, React and JavaScript.

**Thank you for visiting Melodia! 🎶**

If you like this project, consider giving the repository a ⭐ star.
