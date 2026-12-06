# TaskFlow – Smart To-Do Dashboard

A modern, responsive task management application built using HTML, CSS and JavaScript. TaskFlow provides a clean Kanban-style dashboard to organize daily tasks, monitor progress, and improve productivity.

## Project Overview

**Project Name:** TaskFlow – Smart To-Do Dashboard

**Version:** 3.0

**Project Type:** Web Application

**Frontend:** HTML5, CSS3, JavaScript

**Storage:** Browser LocalStorage

**Authentication:** Demo Authentication

**Development Environment:** Visual Studio Code

## Features

### 1. User Authentication
- User registration
- User login
- Logout functionality
- Password hashing using PBKDF2 and Web Crypto API
- Individual browser-based user sessions
- User profile display

### 2. Task Management
- Create new tasks
- Edit existing tasks
- Delete tasks
- Assign task due dates
- Set task priorities
- Change task status
- Individual task descriptions

### 3. Kanban Dashboard

Three task management columns:

- **To Do:** Tasks waiting to be started.
- **In Progress:** Tasks currently being worked on.
- **Done:** Successfully completed tasks.

### 4. Progress Monitoring
- Automatic task progress indicators
- 0% progress for To Do
- 50% progress for In Progress
- 100% progress for Completed
- Overall productivity percentage

### 5. Search, Filter and Sort
- Search tasks by title and description
- Filter today's tasks
- Filter upcoming tasks
- Filter completed tasks
- Filter overdue tasks
- Sort by due date
- Sort by priority
- Sort by newest and oldest

### 6. Calendar
- Dynamic monthly calendar
- Previous and next month navigation
- Current date highlighting
- Task date indicators
- Filter tasks by selected calendar date

### 7. Additional Features
- Today's Project widget
- User profile information
- JSON task export
- Responsive dashboard layout
- Browser-based task persistence

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Dashboard design and responsive layout |
| JavaScript | Application functionality |
| Web Crypto API | Demo password hashing |
| LocalStorage | Browser-based data storage |
| Visual Studio Code | Development environment |
| Git | Version control |
| GitHub | Source code hosting |

## Project Folder Structure

```text
smart-todo-dashboard/
│
├── index.html
│
├── style.css
│
├── script.js
│
├── README.md
│
└── .gitignore
```

## Installation and Setup

### Requirements

- Windows, Linux or macOS
- Visual Studio Code
- Modern web browser
- VS Code Live Server extension

### Step 1: Clone Repository

```bash
git clone https://github.com/chaudharipramod/smart-todo-dashboard.git
```

### Step 2: Open Project

```bash
cd smart-todo-dashboard
```

Open the folder in Visual Studio Code.

### Step 3: Run Application

1. Open `index.html` in VS Code.
2. Right-click the file.
3. Select **Open with Live Server**.
4. The application opens in your browser.

Use localhost or HTTPS so the Web Crypto API is available.

## Authentication and Data Storage

TaskFlow currently uses demonstration authentication and browser-only storage.

- Account records are stored in LocalStorage.
- Passwords are hashed using PBKDF2 with SHA-256.
- A random salt is generated for each account.
- Each account has a separate task storage key.
- Login sessions are maintained in browser storage.

**Security Disclaimer:**

This is not production-secure authentication. LocalStorage is accessible to browser scripts and can be modified by users. Client-side password hashing does not replace server-side authentication. Do not use real passwords or sensitive information.

For production deployment, integrate Firebase Authentication and Cloud Firestore with properly configured Firestore Security Rules.

## Data Export

Users can export their task information in JSON format using the Export Data button.

The exported file contains:
- User information
- Task titles
- Task descriptions
- Due dates
- Priorities
- Task statuses
- Creation and update timestamps

## Current Project Limitations

- No Firebase backend integration yet.
- No cloud synchronization.
- Tasks are stored only in the current browser.
- No multi-device synchronization.
- Calendar and task data are not synchronized with external calendars.
- Demo authentication is not suitable for production security.

## Future Enhancements

- Firebase Authentication integration
- Cloud Firestore database
- Secure user-specific cloud storage
- Real-time task synchronization
- Custom task progress percentages
- Task reminders and notifications
- Drag-and-drop Kanban functionality
- Dark mode
- Team collaboration
- Multiple project management
- Google Calendar integration
- Progressive Web App support

## GitHub Repository

**Repository:**  
https://github.com/chaudharipramod/smart-todo-dashboard

## Developer

**Name:** Pramod Ajay Chaudhari

**Project:** TaskFlow – Smart To-Do Dashboard

**GitHub:**  
https://github.com/chaudharipramod

## License

This project is available for educational and portfolio purposes. Add a formal open-source license before distributing it under specific reuse permissions.

---

**TaskFlow – Stay Focused. Get Things Done.**