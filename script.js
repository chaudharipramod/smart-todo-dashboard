
"use strict";

/* =========================================================
   TASKFLOW 3.0
   Offline Task Management Application
   HTML + CSS + JavaScript + LocalStorage
========================================================= */


/* =========================================================
   1. CONFIGURATION AND STORAGE
========================================================= */

const CONFIG = {
    usersKey: "taskflow_users_v3",
    sessionKey: "taskflow_session_v3",
    taskPrefix: "taskflow_tasks_v3_",
    profilePrefix: "taskflow_profile_v3_",
    iterations: 150000,
    version: 3
};

const STATUS = {
    TODO: "todo",
    PROGRESS: "inprogress",
    DONE: "done"
};

const PRIORITIES = ["low", "medium", "high"];

let currentUser = null;
let currentTasks = [];

let activePage = "dashboard";
let activeTaskFilter = "all";
let activePriorityFilter = "all";
let activeSort = "newest";

let calendarDate = new Date();
let selectedCalendarDate = getLocalDateString(new Date());

let confirmCallback = null;


/* =========================================================
   2. HTML ELEMENT REFERENCES
========================================================= */

const ui = {
    authScreen: document.getElementById("authScreen"),
    app: document.getElementById("app"),

    authForm: document.getElementById("authForm"),
    loginTab: document.getElementById("loginTab"),
    registerTab: document.getElementById("registerTab"),
    authSubmit: document.getElementById("authSubmit"),
    authMessage: document.getElementById("authMessage"),

    nameGroup: document.getElementById("nameGroup"),
    confirmGroup: document.getElementById("confirmGroup"),
    authName: document.getElementById("authName"),
    authEmail: document.getElementById("authEmail"),
    authPassword: document.getElementById("authPassword"),
    confirmPassword: document.getElementById("confirmPassword"),

    logoutBtn: document.getElementById("logoutBtn"),
    userName: document.getElementById("userName"),
    userEmail: document.getElementById("userEmail"),
    userAvatar: document.getElementById("userAvatar"),
    headerAvatar: document.getElementById("headerAvatar"),

    menuToggle: document.getElementById("menuToggle"),
    sidebar: document.getElementById("sidebar"),

    pageTitle: document.getElementById("pageTitle"),

    dashboardPage: document.getElementById("dashboardPage"),
    calendarPage: document.getElementById("calendarPage"),
    productivityPage: document.getElementById("productivityPage"),
    remindersPage: document.getElementById("remindersPage"),
    settingsPage: document.getElementById("settingsPage"),
    helpPage: document.getElementById("helpPage"),
    aboutPage: document.getElementById("aboutPage"),

    addTaskBtn: document.getElementById("addTaskBtn"),
    exportBtn: document.getElementById("exportBtn"),

    taskDialog: document.getElementById("taskDialog"),
    taskForm: document.getElementById("taskForm"),
    dialogTitle: document.getElementById("dialogTitle"),
    taskId: document.getElementById("taskId"),
    taskTitle: document.getElementById("taskTitle"),
    taskDescription: document.getElementById("taskDescription"),
    taskDate: document.getElementById("taskDate"),
    taskPriority: document.getElementById("taskPriority"),
    taskStatus: document.getElementById("taskStatus"),
    taskMessage: document.getElementById("taskMessage"),
    saveTaskBtn: document.getElementById("saveTaskBtn"),
    cancelBtn: document.getElementById("cancelBtn"),
    closeDialogBtn: document.getElementById("closeDialogBtn"),

    confirmDialog: document.getElementById("confirmDialog"),
    confirmTitle: document.getElementById("confirmTitle"),
    confirmMessage: document.getElementById("confirmMessage"),
    confirmCancelBtn: document.getElementById("confirmCancelBtn"),
    confirmActionBtn: document.getElementById("confirmActionBtn"),

    searchInput: document.getElementById("searchInput"),

    todoList: document.getElementById("todoList"),
    progressList: document.getElementById("progressList"),
    doneList: document.getElementById("doneList"),

    totalCount: document.getElementById("totalCount"),
    todoCount: document.getElementById("todoCount"),
    progressCount: document.getElementById("progressCount"),
    doneCount: document.getElementById("doneCount"),

    todoColumnCount: document.getElementById("todoColumnCount"),
    progressColumnCount: document.getElementById("progressColumnCount"),
    doneColumnCount: document.getElementById("doneColumnCount"),

    filterToggle: document.getElementById("filterToggle"),
    sortToggle: document.getElementById("sortToggle"),

    previousMonth: document.getElementById("previousMonth"),
    nextMonth: document.getElementById("nextMonth"),
    calendarMonth: document.getElementById("calendarMonth"),
    calendarDays: document.getElementById("calendarDays"),
    calendarTaskList: document.getElementById("calendarTaskList"),

    progressValue: document.getElementById("progressValue"),
    completionPercentage: document.getElementById("completionPercentage"),
    statsTotal: document.getElementById("statsTotal"),
    statsCompleted: document.getElementById("statsCompleted"),
    statsPending: document.getElementById("statsPending"),

    remindersList: document.getElementById("remindersList"),

    settingsName: document.getElementById("settingsName"),
    saveProfileBtn: document.getElementById("saveProfileBtn"),

    backupBtn: document.getElementById("backupBtn"),
    restoreInput: document.getElementById("restoreInput"),
    clearDataBtn: document.getElementById("clearDataBtn"),

    toastContainer: document.getElementById("toastContainer")
};


/* =========================================================
   3. GENERAL UTILITIES
========================================================= */

function getLocalDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function generateId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return (
        Date.now().toString(36) +
        Math.random().toString(36).substring(2, 12)
    );
}


function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}


function showToast(message, type = "success") {
    if (!ui.toastContainer) return;

    const toast = document.createElement("div");

    toast.className = `toast ${type}`;
    toast.textContent = message;

    ui.toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}


function formatDate(dateString) {
    if (!dateString) return "No due date";

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return "Invalid date";
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


function safeParseJSON(value, fallback) {
    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}


function getUserTasksKey(userId) {
    return CONFIG.taskPrefix + userId;
}


function getUserProfileKey(userId) {
    return CONFIG.profilePrefix + userId;
}


function getCurrentUserTasks() {
    if (!currentUser) return [];

    return currentTasks;
}


/* =========================================================
   4. LOCAL STORAGE OPERATIONS
========================================================= */

function readStorage(key, fallback = null) {
    try {
        const value = localStorage.getItem(key);

        if (value === null) {
            return fallback;
        }

        return safeParseJSON(value, fallback);

    } catch (error) {
        console.error("Storage read error:", error);
        showToast("Unable to read browser storage.", "error");

        return fallback;
    }
}


function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;

    } catch (error) {
        console.error("Storage write error:", error);

        if (error.name === "QuotaExceededError") {
            showToast(
                "Storage is full. Export a backup and free some space.",
                "error"
            );
        } else {
            showToast("Unable to save data.", "error");
        }

        return false;
    }
}


function removeStorage(key) {
    try {
        localStorage.removeItem(key);
        return true;

    } catch (error) {
        console.error("Storage removal error:", error);
        showToast("Unable to remove stored data.", "error");

        return false;
    }
}


/* =========================================================
   5. PASSWORD SECURITY
========================================================= */

function isSecureCryptoAvailable() {
    return Boolean(
        window.crypto &&
        window.crypto.subtle &&
        window.crypto.getRandomValues
    );
}


function generateSalt() {
    if (!isSecureCryptoAvailable()) {
        throw new Error(
            "Secure password hashing is unavailable. Open TaskFlow using localhost or HTTPS."
        );
    }

    const salt = new Uint8Array(16);

    crypto.getRandomValues(salt);

    return Array.from(salt)
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}


function hexToBytes(hex) {
    const bytes = new Uint8Array(hex.length / 2);

    for (let index = 0; index < bytes.length; index++) {
        bytes[index] = parseInt(
            hex.substring(index * 2, index * 2 + 2),
            16
        );
    }

    return bytes;
}


async function hashPassword(password, saltHex) {
    if (!isSecureCryptoAvailable()) {
        throw new Error(
            "Secure password hashing requires localhost or HTTPS."
        );
    }

    const encoder = new TextEncoder();

    const keyMaterial = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const derivedBits = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: hexToBytes(saltHex),
            iterations: CONFIG.iterations,
            hash: "SHA-256"
        },
        keyMaterial,
        256
    );

    return Array.from(new Uint8Array(derivedBits))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}


function secureCompare(first, second) {
    if (
        typeof first !== "string" ||
        typeof second !== "string" ||
        first.length !== second.length
    ) {
        return false;
    }

    let result = 0;

    for (let index = 0; index < first.length; index++) {
        result |= first.charCodeAt(index) ^ second.charCodeAt(index);
    }

    return result === 0;
}


/* =========================================================
   6. AUTHENTICATION UI
========================================================= */

let authMode = "login";


function setAuthMode(mode) {
    authMode = mode;

    const isRegister = mode === "register";

    ui.loginTab.classList.toggle("active", !isRegister);
    ui.registerTab.classList.toggle("active", isRegister);

    ui.nameGroup.hidden = !isRegister;
    ui.confirmGroup.hidden = !isRegister;

    ui.authName.required = isRegister;
    ui.confirmPassword.required = isRegister;

    ui.authPassword.autocomplete = isRegister
        ? "new-password"
        : "current-password";

    ui.authSubmit.textContent = isRegister
        ? "Create Account"
        : "Login";

    ui.authMessage.textContent = "";
    ui.authForm.reset();
}


function showAuthScreen() {
    currentUser = null;
    currentTasks = [];

    ui.authScreen.hidden = false;
    ui.app.hidden = true;

    setAuthMode("login");
}


function showApplication() {
    ui.authScreen.hidden = true;
    ui.app.hidden = false;

    updateProfileUI();

    renderAll();

    navigateTo("dashboard");
}


/* =========================================================
   7. USER REGISTRATION
========================================================= */

async function registerUser() {
    const name = ui.authName.value.trim();
    const email = ui.authEmail.value.trim().toLowerCase();
    const password = ui.authPassword.value;
    const confirmPassword = ui.confirmPassword.value;

    if (!name || !email || !password || !confirmPassword) {
        throw new Error("Please complete all required fields.");
    }

    if (name.length > 60) {
        throw new Error("Name must be 60 characters or fewer.");
    }

    if (!ui.authEmail.validity.valid) {
        throw new Error("Please enter a valid email address.");
    }

    if (password.length < 4) {
        throw new Error("Password must contain at least 4 characters.");
    }

    if (password !== confirmPassword) {
        throw new Error("Passwords do not match.");
    }

    const users = readStorage(CONFIG.usersKey, []);

    if (!Array.isArray(users)) {
        throw new Error("Account data is invalid.");
    }

    const existingUser = users.find(user => user.email === email);

    if (existingUser) {
        throw new Error("An account with this email already exists.");
    }

    const salt = generateSalt();
    const passwordHash = await hashPassword(password, salt);

    const newUser = {
        id: generateId(),
        name,
        email,
        salt,
        passwordHash,
        createdAt: new Date().toISOString()
    };

    const updatedUsers = [...users, newUser];

    if (!writeStorage(CONFIG.usersKey, updatedUsers)) {
        throw new Error("Account could not be saved.");
    }

    currentUser = {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email
    };

    currentTasks = [];

    if (!writeStorage(getUserTasksKey(currentUser.id), [])) {
        writeStorage(
            CONFIG.usersKey,
            users
        );

        currentUser = null;

        throw new Error("Unable to initialize your task storage.");
    }

    writeStorage(
        getUserProfileKey(currentUser.id),
        {
            name,
            email
        }
    );

    saveSession();

    showApplication();

    showToast("Account created successfully!");
}


/* =========================================================
   8. USER LOGIN
========================================================= */

async function loginUser() {
    const email = ui.authEmail.value.trim().toLowerCase();
    const password = ui.authPassword.value;

    if (!email || !password) {
        throw new Error("Enter your email and password.");
    }

    const users = readStorage(CONFIG.usersKey, []);

    if (!Array.isArray(users)) {
        throw new Error("Account database is invalid.");
    }

    const user = users.find(item => item.email === email);

    if (!user) {
        throw new Error("Invalid email or password.");
    }

    const enteredHash = await hashPassword(
        password,
        user.salt
    );

    if (!secureCompare(enteredHash, user.passwordHash)) {
        throw new Error("Invalid email or password.");
    }

    currentUser = {
        id: user.id,
        name: user.name,
        email: user.email
    };

    currentTasks = readStorage(
        getUserTasksKey(currentUser.id),
        []
    );

    if (!Array.isArray(currentTasks)) {
        currentTasks = [];
        showToast("Your task data was invalid. Starting with an empty list.", "warning");
    }

    saveSession();

    showApplication();

    showToast("Welcome back, " + currentUser.name + "!");
}


/* =========================================================
   9. SESSION MANAGEMENT
========================================================= */

function saveSession() {
    if (!currentUser) return false;

    return writeStorage(CONFIG.sessionKey, {
        userId: currentUser.id
    });
}


function restoreSession() {
    const session = readStorage(CONFIG.sessionKey);

    if (!session || !session.userId) {
        showAuthScreen();
        return;
    }

    const users = readStorage(CONFIG.usersKey, []);

    if (!Array.isArray(users)) {
        removeStorage(CONFIG.sessionKey);
        showAuthScreen();
        return;
    }

    const user = users.find(
        item => item.id === session.userId
    );

    if (!user) {
        removeStorage(CONFIG.sessionKey);
        showAuthScreen();
        return;
    }

    currentUser = {
        id: user.id,
        name: user.name,
        email: user.email
    };

    currentTasks = readStorage(
        getUserTasksKey(user.id),
        []
    );

    if (!Array.isArray(currentTasks)) {
        currentTasks = [];
    }

    showApplication();
}


function logoutUser() {
    removeStorage(CONFIG.sessionKey);

    currentUser = null;
    currentTasks = [];

    showAuthScreen();

    showToast("Logged out successfully.");
}


/* =========================================================
   10. PROFILE MANAGEMENT
========================================================= */

function updateProfileUI() {
    if (!currentUser) return;

    const profile = readStorage(
        getUserProfileKey(currentUser.id),
        null
    );

    if (profile && typeof profile.name === "string") {
        currentUser.name = profile.name;
    }

    const initial = currentUser.name
        .trim()
        .charAt(0)
        .toUpperCase() || "U";

    ui.userName.textContent = currentUser.name;
    ui.userEmail.textContent = currentUser.email;

    ui.userAvatar.textContent = initial;
    ui.headerAvatar.textContent = initial;

    ui.settingsName.value = currentUser.name;
}


function saveProfile() {
    if (!currentUser) return;

    const name = ui.settingsName.value.trim();

    if (!name) {
        showToast("Display name cannot be empty.", "error");
        return;
    }

    if (name.length > 60) {
        showToast("Name must be 60 characters or fewer.", "error");
        return;
    }

    const profile = {
        name,
        email: currentUser.email
    };

    if (!writeStorage(
        getUserProfileKey(currentUser.id),
        profile
    )) {
        return;
    }

    currentUser.name = name;

    const users = readStorage(CONFIG.usersKey, []);

    const updatedUsers = users.map(user => {
        if (user.id === currentUser.id) {
            return {
                ...user,
                name
            };
        }

        return user;
    });

    if (!writeStorage(CONFIG.usersKey, updatedUsers)) {
        return;
    }

    updateProfileUI();

    showToast("Profile updated successfully.");
}


/* =========================================================
   11. TASK STORAGE
========================================================= */

function saveTasks() {
    if (!currentUser) return false;

    return writeStorage(
        getUserTasksKey(currentUser.id),
        currentTasks
    );
}


function validateTask(task) {
    if (!task.title || !task.title.trim()) {
        throw new Error("Task title is required.");
    }

    if (task.title.length > 120) {
        throw new Error("Task title is too long.");
    }

    if (task.description.length > 1000) {
        throw new Error("Description is too long.");
    }

    if (!Object.values(STATUS).includes(task.status)) {
        throw new Error("Invalid task status.");
    }

    if (!PRIORITIES.includes(task.priority)) {
        throw new Error("Invalid task priority.");
    }

    if (task.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) {
        throw new Error("Invalid due date.");
    }
}


/* =========================================================
   12. TASK DIALOG
========================================================= */

function openTaskDialog(status = STATUS.TODO, taskId = null) {
    if (!currentUser) return;

    ui.taskForm.reset();

    ui.taskId.value = "";
    ui.taskMessage.textContent = "";

    if (taskId) {
        const task = currentTasks.find(
            item => item.id === taskId
        );

        if (!task) {
            showToast("Task not found.", "error");
            return;
        }

        ui.dialogTitle.textContent = "Edit Task";

        ui.taskId.value = task.id;
        ui.taskTitle.value = task.title;
        ui.taskDescription.value = task.description;
        ui.taskDate.value = task.dueDate || "";
        ui.taskPriority.value = task.priority;
        ui.taskStatus.value = task.status;

        ui.saveTaskBtn.textContent = "Update Task";

    } else {
        ui.dialogTitle.textContent = "Create New Task";

        ui.taskStatus.value = status;
        ui.taskPriority.value = "medium";

        ui.saveTaskBtn.textContent = "Save Task";
    }

    if (!ui.taskDialog.open) {
        ui.taskDialog.showModal();
    }

    ui.taskTitle.focus();
}


function closeTaskDialog() {
    if (ui.taskDialog.open) {
        ui.taskDialog.close();
    }

    ui.taskForm.reset();
    ui.taskMessage.textContent = "";
}


/* =========================================================
   13. CREATE AND UPDATE TASK
========================================================= */

function handleTaskSubmit(event) {
    event.preventDefault();

    if (!currentUser) return;

    try {
        const id = ui.taskId.value;

        const taskData = {
            title: ui.taskTitle.value.trim(),
            description: ui.taskDescription.value.trim(),
            dueDate: ui.taskDate.value,
            priority: ui.taskPriority.value,
            status: ui.taskStatus.value
        };

        validateTask(taskData);

        if (id) {
            updateTask(id, taskData);
        } else {
            createTask(taskData);
        }

        closeTaskDialog();

    } catch (error) {
        ui.taskMessage.textContent = error.message;
    }
}


function createTask(data) {
    const task = {
        id: generateId(),
        title: data.title,
        description: data.description,
        dueDate: data.dueDate,
        priority: data.priority,
        status: data.status,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    const updatedTasks = [...currentTasks, task];

    if (!writeStorage(
        getUserTasksKey(currentUser.id),
        updatedTasks
    )) {
        throw new Error("Task could not be saved.");
    }

    currentTasks = updatedTasks;

    renderAll();

    showToast("Task created successfully.");
}


function updateTask(taskId, data) {
    const existing = currentTasks.find(
        task => task.id === taskId
    );

    if (!existing) {
        throw new Error("Task no longer exists.");
    }

    const updatedTasks = currentTasks.map(task => {
        if (task.id !== taskId) return task;

        return {
            ...task,
            ...data,
            updatedAt: new Date().toISOString()
        };
    });

    if (!writeStorage(
        getUserTasksKey(currentUser.id),
        updatedTasks
    )) {
        throw new Error("Task update could not be saved.");
    }

    currentTasks = updatedTasks;

    renderAll();

    showToast("Task updated successfully.");
}


/* =========================================================
   14. DELETE TASK
========================================================= */

function deleteTask(taskId) {
    const task = currentTasks.find(
        item => item.id === taskId
    );

    if (!task) {
        showToast("Task not found.", "error");
        return;
    }

    showConfirmDialog(
        "Delete Task",
        `Are you sure you want to delete "${task.title}"?`,
        () => {
            const updatedTasks = currentTasks.filter(
                item => item.id !== taskId
            );

            if (!writeStorage(
                getUserTasksKey(currentUser.id),
                updatedTasks
            )) {
                return;
            }

            currentTasks = updatedTasks;

            renderAll();

            showToast("Task deleted successfully.");
        }
    );
}


/* =========================================================
   15. CHANGE TASK STATUS
========================================================= */

function changeTaskStatus(taskId, newStatus) {
    if (!Object.values(STATUS).includes(newStatus)) {
        showToast("Invalid task status.", "error");
        return;
    }

    const task = currentTasks.find(
        item => item.id === taskId
    );

    if (!task) return;

    const updatedTasks = currentTasks.map(item => {
        if (item.id !== taskId) return item;

        return {
            ...item,
            status: newStatus,
            updatedAt: new Date().toISOString()
        };
    });

    if (!writeStorage(
        getUserTasksKey(currentUser.id),
        updatedTasks
    )) {
        return;
    }

    currentTasks = updatedTasks;

    renderAll();

    showToast("Task status updated.");
}


/* =========================================================
   16. TASK FILTERING AND SORTING
========================================================= */

function getFilteredTasks() {
    let tasks = [...currentTasks];

    const search = ui.searchInput.value
        .trim()
        .toLowerCase();

    const today = getLocalDateString(new Date());

    if (search) {
        tasks = tasks.filter(task => {
            return (
                task.title.toLowerCase().includes(search) ||
                task.description.toLowerCase().includes(search)
            );
        });
    }

    if (activeTaskFilter === "today") {
        tasks = tasks.filter(
            task => task.dueDate === today
        );
    }

    if (activeTaskFilter === "upcoming") {
        tasks = tasks.filter(
            task =>
                task.dueDate &&
                task.dueDate > today &&
                task.status !== STATUS.DONE
        );
    }

    if (activeTaskFilter === "completed") {
        tasks = tasks.filter(
            task => task.status === STATUS.DONE
        );
    }

    if (activePriorityFilter !== "all") {
        tasks = tasks.filter(
            task => task.priority === activePriorityFilter
        );
    }

    switch (activeSort) {
        case "newest":
            tasks.sort(
                (a, b) =>
                    new Date(b.createdAt) - new Date(a.createdAt)
            );
            break;

        case "oldest":
            tasks.sort(
                (a, b) =>
                    new Date(a.createdAt) - new Date(b.createdAt)
            );
            break;

        case "dueDate":
            tasks.sort((a, b) => {
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;

                return a.dueDate.localeCompare(b.dueDate);
            });
            break;

        case "priority": {
            const priorityOrder = {
                high: 3,
                medium: 2,
                low: 1
            };

            tasks.sort(
                (a, b) =>
                    priorityOrder[b.priority] -
                    priorityOrder[a.priority]
            );
            break;
        }

        case "alphabetical":
            tasks.sort(
                (a, b) => a.title.localeCompare(b.title)
            );
            break;
    }

    return tasks;
}


/* =========================================================
   17. TASK CARD GENERATION
========================================================= */

function createTaskCard(task) {
    const card = document.createElement("article");

    card.className = "task-card";
    card.dataset.taskId = task.id;

    const safeTitle = escapeHTML(task.title);
    const safeDescription = escapeHTML(task.description);
    const safeDate = escapeHTML(formatDate(task.dueDate));

    card.innerHTML = `
        <div class="task-card-top">

            <span class="task-priority priority-${task.priority}">
                ${escapeHTML(task.priority)}
            </span>

            <div class="task-actions">

                <button
                    type="button"
                    class="edit-task"
                    data-action="edit"
                    aria-label="Edit task"
                >
                    Edit
                </button>

                <button
                    type="button"
                    class="delete-task"
                    data-action="delete"
                    aria-label="Delete task"
                >
                    Delete
                </button>

            </div>

        </div>

        <h4>${safeTitle}</h4>

        <p>${safeDescription || "No description provided."}</p>

        <div class="task-card-footer">

            <span class="task-date">
                Due: ${safeDate}
            </span>

            <select
                class="task-status-select"
                aria-label="Change task status"
            >
                <option value="todo" ${task.status === "todo" ? "selected" : ""}>
                    To Do
                </option>

                <option value="inprogress" ${task.status === "inprogress" ? "selected" : ""}>
                    In Progress
                </option>

                <option value="done" ${task.status === "done" ? "selected" : ""}>
                    Done
                </option>
            </select>

        </div>
    `;

    card.querySelector('[data-action="edit"]')
        .addEventListener("click", () => {
            openTaskDialog(STATUS.TODO, task.id);
        });

    card.querySelector('[data-action="delete"]')
        .addEventListener("click", () => {
            deleteTask(task.id);
        });

    card.querySelector(".task-status-select")
        .addEventListener("change", event => {
            changeTaskStatus(task.id, event.target.value);
        });

    return card;
}


/* =========================================================
   18. RENDER TASK BOARD
========================================================= */

function renderTaskBoard() {
    const tasks = getFilteredTasks();

    const columns = {
        todo: ui.todoList,
        inprogress: ui.progressList,
        done: ui.doneList
    };

    const emptyMessages = {
        todo: "No tasks to do.",
        inprogress: "No tasks in progress.",
        done: "No completed tasks."
    };

    Object.entries(columns).forEach(([status, container]) => {
        container.replaceChildren();

        const matchingTasks = tasks.filter(
            task => task.status === status
        );

        if (matchingTasks.length === 0) {
            const empty = document.createElement("p");

            empty.className = "empty-state";
            empty.textContent = emptyMessages[status];

            container.appendChild(empty);

        } else {
            matchingTasks.forEach(task => {
                container.appendChild(createTaskCard(task));
            });
        }
    });

    const todo = currentTasks.filter(
        task => task.status === STATUS.TODO
    ).length;

    const progress = currentTasks.filter(
        task => task.status === STATUS.PROGRESS
    ).length;

    const done = currentTasks.filter(
        task => task.status === STATUS.DONE
    ).length;

    ui.todoColumnCount.textContent = tasks.filter(
        task => task.status === STATUS.TODO
    ).length;

    ui.progressColumnCount.textContent = tasks.filter(
        task => task.status === STATUS.PROGRESS
    ).length;

    ui.doneColumnCount.textContent = tasks.filter(
        task => task.status === STATUS.DONE
    ).length;

    ui.todoCount.textContent = todo;
    ui.progressCount.textContent = progress;
    ui.doneCount.textContent = done;
    ui.totalCount.textContent = currentTasks.length;
}


/* =========================================================
   19. DASHBOARD STATISTICS
========================================================= */

function renderStatistics() {
    const total = currentTasks.length;

    const completed = currentTasks.filter(
        task => task.status === STATUS.DONE
    ).length;

    const pending = currentTasks.filter(
        task => task.status !== STATUS.DONE
    ).length;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    ui.progressValue.style.width = `${percentage}%`;
    ui.completionPercentage.textContent = `${percentage}%`;

    ui.statsTotal.textContent = total;
    ui.statsCompleted.textContent = completed;
    ui.statsPending.textContent = pending;
}


/* =========================================================
   20. CALENDAR
========================================================= */

function renderCalendar() {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    ui.calendarMonth.textContent = calendarDate.toLocaleDateString(
        "en-IN",
        {
            month: "long",
            year: "numeric"
        }
    );

    ui.calendarDays.replaceChildren();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const previousMonthDays = new Date(year, month, 0).getDate();

    const today = getLocalDateString(new Date());

    const taskDates = new Set(
        currentTasks
            .filter(task => task.dueDate)
            .map(task => task.dueDate)
    );

    for (let index = 0; index < 42; index++) {
        let day;
        let cellDate;
        let isOtherMonth = false;

        if (index < firstDay) {
            day = previousMonthDays - firstDay + index + 1;

            cellDate = new Date(
                year,
                month - 1,
                day
            );

            isOtherMonth = true;

        } else if (index >= firstDay + daysInMonth) {
            day = index - firstDay - daysInMonth + 1;

            cellDate = new Date(
                year,
                month + 1,
                day
            );

            isOtherMonth = true;

        } else {
            day = index - firstDay + 1;

            cellDate = new Date(
                year,
                month,
                day
            );
        }

        const dateString = getLocalDateString(cellDate);

        const button = document.createElement("button");

        button.type = "button";
        button.className = "calendar-day";
        button.textContent = day;

        if (isOtherMonth) {
            button.classList.add("other-month");
        }

        if (dateString === today) {
            button.classList.add("today");
        }

        if (dateString === selectedCalendarDate) {
            button.classList.add("selected");
        }

        if (taskDates.has(dateString)) {
            button.classList.add("has-tasks");
        }

        button.addEventListener("click", () => {
            selectedCalendarDate = dateString;

            if (isOtherMonth) {
                calendarDate = new Date(
                    cellDate.getFullYear(),
                    cellDate.getMonth(),
                    1
                );
            }

            renderCalendar();
            renderCalendarTasks();
        });

        ui.calendarDays.appendChild(button);
    }

    renderCalendarTasks();
}


function renderCalendarTasks() {
    ui.calendarTaskList.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Tasks for " + formatDate(selectedCalendarDate);

    ui.calendarTaskList.appendChild(heading);

    const tasks = currentTasks.filter(
        task => task.dueDate === selectedCalendarDate
    );

    if (tasks.length === 0) {
        const message = document.createElement("p");

        message.textContent = "No tasks scheduled for this date.";

        ui.calendarTaskList.appendChild(message);
        return;
    }

    tasks.forEach(task => {
        const item = document.createElement("div");

        item.className = "reminder-card";
        item.textContent = `${task.title} — ${task.status}`;

        ui.calendarTaskList.appendChild(item);
    });
}


/* =========================================================
   21. REMINDERS
========================================================= */

function renderReminders() {
    ui.remindersList.replaceChildren();

    const today = getLocalDateString(new Date());

    const reminders = currentTasks
        .filter(task => {
            return (
                task.dueDate &&
                task.status !== STATUS.DONE &&
                task.dueDate <= today
            );
        })
        .sort(
            (a, b) => a.dueDate.localeCompare(b.dueDate)
        );

    if (reminders.length === 0) {
        const empty = document.createElement("p");

        empty.className = "empty-state";
        empty.textContent = "No overdue or due-today tasks.";

        ui.remindersList.appendChild(empty);
        return;
    }

    reminders.forEach(task => {
        const card = document.createElement("article");

        const overdue = task.dueDate < today;

        card.className = overdue
            ? "reminder-card overdue"
            : "reminder-card";

        const heading = document.createElement("h3");
        heading.textContent = task.title;

        const description = document.createElement("p");
        description.textContent =
            `${overdue ? "Overdue" : "Due today"} · ${formatDate(task.dueDate)}`;

        card.append(heading, description);

        ui.remindersList.appendChild(card);
    });
}


/* =========================================================
   22. COMPLETE APPLICATION RENDER
========================================================= */

function renderAll() {
    if (!currentUser) return;

    renderTaskBoard();
    renderStatistics();
    renderCalendar();
    renderReminders();
    updateProfileUI();
}


/* =========================================================
   23. PAGE NAVIGATION
========================================================= */

const pageConfiguration = {
    dashboard: {
        element: ui.dashboardPage,
        title: "Dashboard"
    },

    calendar: {
        element: ui.calendarPage,
        title: "Calendar"
    },

    productivity: {
        element: ui.productivityPage,
        title: "Productivity"
    },

    reminders: {
        element: ui.remindersPage,
        title: "Reminders"
    },

    settings: {
        element: ui.settingsPage,
        title: "Settings"
    },

    help: {
        element: ui.helpPage,
        title: "Help & Feedback"
    },

    about: {
        element: ui.aboutPage,
        title: "About TaskFlow"
    }
};


function navigateTo(page) {
    const configuration = pageConfiguration[page];

    if (!configuration) return;

    activePage = page;

    Object.values(pageConfiguration).forEach(item => {
        item.element.hidden = true;
        item.element.classList.remove("active");
    });

    configuration.element.hidden = false;
    configuration.element.classList.add("active");

    ui.pageTitle.textContent = configuration.title;

    document.querySelectorAll(".sidebar-link").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    ui.sidebar.classList.remove("open");

    if (page === "calendar") {
        renderCalendar();
    }

    if (page === "productivity") {
        renderStatistics();
    }

    if (page === "reminders") {
        renderReminders();
    }

    if (page === "settings") {
        updateProfileUI();
    }
}


/* =========================================================
   24. TASK EXPORT
========================================================= */

function downloadJSON(data, filename) {
    const blob = new Blob(
        [JSON.stringify(data, null, 2)],
        {
            type: "application/json"
        }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}


function exportTasks() {
    if (!currentUser) return;

    const backup = {
        application: "TaskFlow",
        version: CONFIG.version,
        exportedAt: new Date().toISOString(),

        user: {
            name: currentUser.name,
            email: currentUser.email
        },

        tasks: currentTasks
    };

    const filename =
        `taskflow-backup-${getLocalDateString(new Date())}.json`;

    downloadJSON(backup, filename);

    showToast("Task backup exported.");
}


/* =========================================================
   25. BACKUP EXPORT
========================================================= */

function exportBackup() {
    if (!currentUser) return;

    const backup = {
        application: "TaskFlow",
        version: CONFIG.version,
        exportedAt: new Date().toISOString(),

        user: {
            name: currentUser.name,
            email: currentUser.email
        },

        tasks: currentTasks
    };

    downloadJSON(
        backup,
        `taskflow-full-backup-${getLocalDateString(new Date())}.json`
    );

    showToast("Full backup downloaded.");
}


/* =========================================================
   26. BACKUP IMPORT
========================================================= */

async function importBackup(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
        if (file.size > 5 * 1024 * 1024) {
            throw new Error("Backup file must be smaller than 5 MB.");
        }

        const content = await file.text();

        const backup = JSON.parse(content);

        if (
            !backup ||
            backup.application !== "TaskFlow" ||
            !Array.isArray(backup.tasks)
        ) {
            throw new Error("This is not a valid TaskFlow backup.");
        }

        if (backup.tasks.length > 10000) {
            throw new Error("Backup contains too many tasks.");
        }

        const importedTasks = backup.tasks.map(task => {
            if (
                !task ||
                typeof task.title !== "string" ||
                !task.id
            ) {
                throw new Error("Backup contains an invalid task.");
            }

            const normalized = {
                id: String(task.id),
                title: task.title.trim(),
                description: String(task.description || ""),
                dueDate: String(task.dueDate || ""),
                priority: task.priority,
                status: task.status,
                createdAt: task.createdAt,
                updatedAt: task.updatedAt || task.createdAt
            };

            validateTask(normalized);

            if (
                !Number.isFinite(Date.parse(normalized.createdAt)) ||
                !Number.isFinite(Date.parse(normalized.updatedAt))
            ) {
                throw new Error("Backup contains an invalid task date.");
            }

            return normalized;
        });

        const ids = importedTasks.map(task => task.id);

        if (new Set(ids).size !== ids.length) {
            throw new Error("Backup contains duplicate task IDs.");
        }

        showConfirmDialog(
            "Restore Backup",
            `This will replace your current ${currentTasks.length} tasks with ${importedTasks.length} imported tasks. Continue?`,
            () => {
                if (!writeStorage(
                    getUserTasksKey(currentUser.id),
                    importedTasks
                )) {
                    return;
                }

                currentTasks = importedTasks;

                renderAll();

                showToast("Backup restored successfully.");
            }
        );

    } catch (error) {
        showToast(error.message || "Unable to import backup.", "error");

    } finally {
        ui.restoreInput.value = "";
    }
}


/* =========================================================
   27. CLEAR TASKS
========================================================= */

function clearTasks() {
    if (!currentUser) return;

    showConfirmDialog(
        "Clear All Tasks",
        "This will permanently delete all your tasks from this browser. Export a backup first if you need them.",
        () => {
            if (!writeStorage(
                getUserTasksKey(currentUser.id),
                []
            )) {
                return;
            }

            currentTasks = [];

            renderAll();

            showToast("All tasks cleared.");
        }
    );
}


/* =========================================================
   28. CONFIRMATION DIALOG
========================================================= */

function showConfirmDialog(title, message, callback) {
    confirmCallback = callback;

    ui.confirmTitle.textContent = title;
    ui.confirmMessage.textContent = message;

    if (!ui.confirmDialog.open) {
        ui.confirmDialog.showModal();
    }
}


function closeConfirmDialog() {
    if (ui.confirmDialog.open) {
        ui.confirmDialog.close();
    }

    confirmCallback = null;
}


function executeConfirmAction() {
    const callback = confirmCallback;

    closeConfirmDialog();

    if (typeof callback === "function") {
        callback();
    }
}


/* =========================================================
   29. EVENT LISTENERS — AUTHENTICATION
========================================================= */

ui.loginTab.addEventListener("click", () => {
    setAuthMode("login");
});


ui.registerTab.addEventListener("click", () => {
    setAuthMode("register");
});


ui.authForm.addEventListener("submit", async event => {
    event.preventDefault();

    ui.authMessage.textContent = "";
    ui.authSubmit.disabled = true;

    try {
        if (authMode === "register") {
            await registerUser();
        } else {
            await loginUser();
        }

    } catch (error) {
        ui.authMessage.textContent = error.message;
    } finally {
        ui.authSubmit.disabled = false;
    }
});


ui.logoutBtn.addEventListener("click", logoutUser);


/* =========================================================
   30. EVENT LISTENERS — TASKS
========================================================= */

ui.addTaskBtn.addEventListener("click", () => {
    openTaskDialog();
});


document.querySelectorAll(".column-add").forEach(button => {
    button.addEventListener("click", () => {
        openTaskDialog(button.dataset.newStatus);
    });
});


ui.taskForm.addEventListener("submit", handleTaskSubmit);


ui.cancelBtn.addEventListener("click", closeTaskDialog);


ui.closeDialogBtn.addEventListener("click", closeTaskDialog);


ui.taskDialog.addEventListener("click", event => {
    if (event.target === ui.taskDialog) {
        closeTaskDialog();
    }
});


/* =========================================================
   31. EVENT LISTENERS — SEARCH AND FILTERS
========================================================= */

ui.searchInput.addEventListener("input", () => {
    renderTaskBoard();
});


document.querySelectorAll(".page-tab").forEach(button => {
    button.addEventListener("click", () => {
        activeTaskFilter = button.dataset.filter;

        document.querySelectorAll(".page-tab").forEach(tab => {
            tab.classList.toggle("active", tab === button);
        });

        renderTaskBoard();
    });
});


ui.filterToggle.addEventListener("change", event => {
    activePriorityFilter = event.target.value;

    renderTaskBoard();
});


ui.sortToggle.addEventListener("change", event => {
    activeSort = event.target.value;

    renderTaskBoard();
});


/* =========================================================
   32. EVENT LISTENERS — CALENDAR
========================================================= */

ui.previousMonth.addEventListener("click", () => {
    calendarDate = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth() - 1,
        1
    );

    renderCalendar();
});


ui.nextMonth.addEventListener("click", () => {
    calendarDate = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth() + 1,
        1
    );

    renderCalendar();
});


/* =========================================================
   33. EVENT LISTENERS — NAVIGATION
========================================================= */

document.querySelectorAll(".sidebar-link").forEach(button => {
    button.addEventListener("click", () => {
        navigateTo(button.dataset.page);
    });
});


ui.menuToggle.addEventListener("click", () => {
    ui.sidebar.classList.toggle("open");
});


document.addEventListener("click", event => {
    if (
        window.innerWidth <= 800 &&
        ui.sidebar.classList.contains("open") &&
        !ui.sidebar.contains(event.target) &&
        !ui.menuToggle.contains(event.target)
    ) {
        ui.sidebar.classList.remove("open");
    }
});


/* =========================================================
   34. EVENT LISTENERS — PROFILE AND BACKUP
========================================================= */

ui.saveProfileBtn.addEventListener("click", saveProfile);


ui.exportBtn.addEventListener("click", exportTasks);


ui.backupBtn.addEventListener("click", exportBackup);


ui.restoreInput.addEventListener("change", importBackup);


ui.clearDataBtn.addEventListener("click", clearTasks);


/* =========================================================
   35. EVENT LISTENERS — CONFIRMATION
========================================================= */

ui.confirmCancelBtn.addEventListener(
    "click",
    closeConfirmDialog
);


ui.confirmActionBtn.addEventListener(
    "click",
    executeConfirmAction
);


ui.confirmDialog.addEventListener("click", event => {
    if (event.target === ui.confirmDialog) {
        closeConfirmDialog();
    }
});


/* =========================================================
   36. STORAGE EVENT
   Detect changes from other browser tabs
========================================================= */

window.addEventListener("storage", event => {
    if (!currentUser) return;

    if (
        event.key === getUserTasksKey(currentUser.id) ||
        event.key === CONFIG.usersKey
    ) {
        currentTasks = readStorage(
            getUserTasksKey(currentUser.id),
            []
        );

        if (!Array.isArray(currentTasks)) {
            currentTasks = [];
        }

        renderAll();

        showToast("Your data was updated in another tab.", "warning");
    }

    if (event.key === CONFIG.sessionKey && event.newValue === null) {
        currentUser = null;
        currentTasks = [];

        showAuthScreen();
    }
});


/* =========================================================
   37. APPLICATION INITIALIZATION
========================================================= */

function initializeApplication() {
    console.log("TaskFlow 3.0 initializing...");

    if (
        !ui.authScreen ||
        !ui.app ||
        !ui.authForm ||
        !ui.taskForm
    ) {
        console.error(
            "TaskFlow initialization failed: required HTML elements are missing."
        );

        return;
    }

    if (!isSecureCryptoAvailable()) {
        ui.authMessage.textContent =
            "Open TaskFlow through VS Code Live Server (localhost) to enable secure password hashing.";
    }

    restoreSession();

    console.log("TaskFlow initialization complete.");
}


/* =========================================================
   38. START APPLICATION
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    initializeApplication,
    { once: true }
);
