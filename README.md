
# Smart To-Do Dashboard

A responsive task management dashboard built using HTML, CSS and Vanilla JavaScript, featuring demo user authentication and individual task lists.

## Version 2.0 Features

### Authentication
- User registration
- Email and password login
- Password confirmation
- PBKDF2 password hashing using Web Crypto API
- Login session restoration
- Logout functionality
- Basic email validation

### Task Management
- Create tasks
- Edit tasks
- Delete tasks
- To Do, In Progress and Completed columns
- Task priority management
- Due dates
- Search and filtering
- Completion percentage

### Data Management
- Browser LocalStorage
- Separate task storage for each demo account
- Persistent task data after refreshing
- Session restoration

## Technology Stack

- HTML5
- CSS3
- JavaScript ES6+
- Web Crypto API
- LocalStorage
- Git and GitHub

## Project Structure

smart-todo-dashboard/
├── index.html
├── style.css
├── script.js
├── README.md
└── .gitignore

## Run Locally

1. Clone the repository.
2. Open the folder in Visual Studio Code.
3. Install the Live Server extension.
4. Right-click index.html.
5. Select Open with Live Server.

## Demo Authentication

1. Open the application.
2. Select Register.
3. Enter your name, email and password.
4. Create your account.
5. Return to Login.
6. Sign in using your credentials.
7. Create and manage your tasks.

## Data Storage

Account records and task lists are stored in browser LocalStorage.

Each account has its own task storage key.

The current demo does not synchronize accounts or tasks between browsers or devices.

## Security Disclaimer

This project implements demonstration-only client-side authentication.

Password hashes are generated using PBKDF2 and a random salt, but browser storage and client-side JavaScript can be modified by the user.

This implementation is not suitable for sensitive data, commercial authentication or production multi-user security.

For production use, implement server-side authentication, authorization, secure session management and a protected database.

## Future Improvements

- Firebase Authentication
- Cloud Firestore
- Password reset
- Google Sign-In
- Drag and drop
- Task reminders
- Dark mode
- Automated tests

## Author

Pramod Ajay Chaudhari

## License

MIT
