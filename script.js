
"use strict";

/* =========================================================
   TASKFLOW - SMART TODO DASHBOARD
   VERSION 3.0

   Technologies:
   HTML5, CSS3, JavaScript, Web Crypto API, LocalStorage

   Features:
   Authentication, Task CRUD, Calendar, Search,
   Filtering, Sorting, Progress, Export and User Sessions.

   NOTE:
   This is demonstration-only browser authentication.
========================================================= */


/* =========================================================
   1. CONFIGURATION
========================================================= */

const CONFIG = {
    accountKey: "taskflow.demo.accounts.v1",
    sessionKey: "taskflow.demo.session.v1",
    taskPrefix: "taskflow.tasks.",
    taskVersion: ".v1",
    passwordIterations: 310000,
    maxTaskTitle: 100,
    maxDescription: 500
};

const VALID_STATUSES = ["todo", "progress", "done"];
const VALID_PRIORITIES = ["Low", "Medium", "High"];

const STATUS_LABELS = {
    todo: "To Do",
    progress: "In Progress",
    done: "Completed"
};

const PRIORITY_WEIGHT = {
    High: 3,
    Medium: 2,
    Low: 1
};


/* =========================================================
   2. DOM ELEMENTS
========================================================= */

const $ = id => document.getElementById(id);

const ui = {
    authScreen: $("authScreen"),
    app: $("app"),

    authForm: $("authForm"),
    loginTab: $("loginTab"),
    registerTab: $("registerTab"),
    authSubmit: $("authSubmit"),
    authMessage: $("authMessage"),

    nameGroup: $("nameGroup"),
    confirmGroup: $("confirmGroup"),

    authName: $("authName"),
    authEmail: $("authEmail"),
    authPassword: $("authPassword"),
    confirmPassword: $("confirmPassword"),

    logoutBtn: $("logoutBtn"),
    userName: $("userName"),
    userEmail: $("userEmail"),
    userAvatar: $("userAvatar"),
    headerAvatar: $("headerAvatar"),

    addTaskBtn: $("addTaskBtn"),
    exportBtn: $("exportBtn"),

    taskDialog: $("taskDialog"),
    taskForm: $("taskForm"),
    dialogTitle: $("dialogTitle"),

    taskTitle: $("taskTitle"),
    taskDescription: $("taskDescription"),
    taskDate: $("taskDate"),
    taskPriority: $("taskPriority"),
    taskStatus: $("taskStatus"),

    cancelBtn: $("cancelBtn"),

    searchInput: $("searchInput"),

    todoList: $("todoList"),
    progressList: $("progressList"),
    doneList: $("doneList"),

    todoCount: $("todoCount"),
    progressCount: $("progressCount"),
    doneCount: $("doneCount"),

    progressValue: $("progressValue"),

    calendarMonth: $("calendarMonth"),
    calendarDays: $("calendarDays"),
    previousMonth: $("previousMonth"),
    nextMonth: $("nextMonth"),

    filterToggle: $("filterToggle"),
    sortToggle: $("sortToggle"),

    pageTabs: document.querySelectorAll(".page-tab"),
    columnButtons: document.querySelectorAll("[data-new-status]"),
    sidebarLinks: document.querySelectorAll(".sidebar-link"),

    menuToggle: document.querySelector(".menu-toggle")
};


/* =========================================================
   3. APPLICATION STATE
========================================================= */

let currentUser = null;
let tasks = [];

let authMode = "login";
let editingTaskId = null;

let activeFilter = "all";
let searchQuery = "";
let sortMode = "date";

let selectedCalendarDate = null;

let calendarDate = new Date();
calendarDate = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth(),
    1
);


/* =========================================================
   4. STORAGE UTILITIES
========================================================= */

function readJSON(key, fallback) {
    try {
        const value = localStorage.getItem(key);

        if (value === null) {
            return fallback;
        }

        return JSON.parse(value);

    } catch (error) {
        console.error("Storage read error:", error);
        return fallback;
    }
}


function saveJSON(key, value) {
    try {
        localStorage.setItem(
            key,
            JSON.stringify(value)
        );

        return true;

    } catch (error) {
        console.error("Storage save error:", error);

        alert(
            "Unable to save data. Please check your browser storage."
        );

        return false;
    }
}


function getAccounts() {
    const accounts = readJSON(
        CONFIG.accountKey,
        []
    );

    if (!Array.isArray(accounts)) {
        return [];
    }

    return accounts.filter(account =>
        account &&
        typeof account.id === "string" &&
        typeof account.name === "string" &&
        typeof account.email === "string" &&
        typeof account.salt === "string" &&
        typeof account.passwordHash === "string"
    );
}


function getTaskStorageKey(userId) {
    return (
        CONFIG.taskPrefix +
        userId +
        CONFIG.taskVersion
    );
}


/* =========================================================
   5. DATE UTILITIES
========================================================= */

function getToday() {
    const date = new Date();

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}


function isValidDate(value) {
    if (typeof value !== "string") {
        return false;
    }

    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

    if (!match) {
        return false;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const date = new Date(
        Date.UTC(year, month - 1, day)
    );

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}


function formatDate(value) {
    if (!isValidDate(value)) {
        return "Invalid date";
    }

    const [year, month, day] = value.split("-").map(Number);

    return new Intl.DateTimeFormat(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    }).format(
        new Date(Date.UTC(year, month - 1, day))
    );
}


function dateToString(year, month, day) {
    return [
        year,
        String(month).padStart(2, "0"),
        String(day).padStart(2, "0")
    ].join("-");
}


/* =========================================================
   6. PASSWORD HASHING
========================================================= */

function toBase64(bytes) {
    let binary = "";

    bytes.forEach(byte => {
        binary += String.fromCharCode(byte);
    });

    return btoa(binary);
}


function fromBase64(value) {
    return Uint8Array.from(
        atob(value),
        character => character.charCodeAt(0)
    );
}


async function hashPassword(password, salt) {
    if (!window.crypto?.subtle) {
        throw new Error(
            "Browser cryptography unavailable. Open the application using VS Code Live Server."
        );
    }

    const encoder = new TextEncoder();

    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const result = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: fromBase64(salt),
            iterations: CONFIG.passwordIterations,
            hash: "SHA-256"
        },
        key,
        256
    );

    return toBase64(
        new Uint8Array(result)
    );
}


/* =========================================================
   7. AUTHENTICATION UI
========================================================= */

function showAuthMessage(message, success = false) {
    ui.authMessage.textContent = message;

    ui.authMessage.classList.toggle(
        "success",
        success
    );
}


function setAuthMode(mode) {
    authMode = mode;

    const registering = mode === "register";

    ui.loginTab.classList.toggle(
        "active",
        !registering
    );

    ui.registerTab.classList.toggle(
        "active",
        registering
    );

    ui.nameGroup.hidden = !registering;
    ui.confirmGroup.hidden = !registering;

    ui.authName.required = registering;
    ui.confirmPassword.required = registering;

    ui.authPassword.autocomplete = registering
        ? "new-password"
        : "current-password";

    ui.authForm.reset();

    ui.authSubmit.textContent = registering
        ? "Create Account"
        : "Login";

    showAuthMessage("");
}


function showAuthScreen() {
    ui.app.hidden = true;
    ui.authScreen.hidden = false;

    currentUser = null;
    tasks = [];

    if (ui.taskDialog.open) {
        ui.taskDialog.close();
    }

    setAuthMode("login");
}


/* =========================================================
   8. REGISTRATION
========================================================= */

async function registerAccount() {
    const name = ui.authName.value.trim();

    const email = ui.authEmail.value
        .trim()
        .toLowerCase();

    const password = ui.authPassword.value;

    const confirmation = ui.confirmPassword.value;


    if (name.length < 2 || name.length > 60) {
        throw new Error(
            "Name must contain 2 to 60 characters."
        );
    }


    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error(
            "Enter a valid email address."
        );
    }


    if (password.length < 8 || password.length > 128) {
        throw new Error(
            "Password must contain 8 to 128 characters."
        );
    }


    if (password !== confirmation) {
        throw new Error(
            "Passwords do not match."
        );
    }


    const accounts = getAccounts();

    if (accounts.some(account => account.email === email)) {
        throw new Error(
            "This email is already registered."
        );
    }


    const saltBytes = crypto.getRandomValues(
        new Uint8Array(16)
    );

    const salt = toBase64(saltBytes);

    const passwordHash = await hashPassword(
        password,
        salt
    );


    const account = {
        id: crypto.randomUUID(),
        name,
        email,
        salt,
        passwordHash,
        createdAt: Date.now()
    };


    accounts.push(account);

    if (!saveJSON(CONFIG.accountKey, accounts)) {
        throw new Error(
            "Unable to save your account."
        );
    }


    setAuthMode("login");

    showAuthMessage(
        "Account created successfully. Please login.",
        true
    );
}


/* =========================================================
   9. LOGIN
========================================================= */

async function loginAccount() {
    const email = ui.authEmail.value
        .trim()
        .toLowerCase();

    const password = ui.authPassword.value;


    if (!email || !password) {
        throw new Error(
            "Enter your email and password."
        );
    }


    const account = getAccounts().find(
        item => item.email === email
    );


    if (!account) {
        throw new Error(
            "Invalid email or password."
        );
    }


    const calculatedHash = await hashPassword(
        password,
        account.salt
    );


    if (calculatedHash !== account.passwordHash) {
        throw new Error(
            "Invalid email or password."
        );
    }


    const session = {
        userId: account.id,
        createdAt: Date.now()
    };


    if (!saveJSON(CONFIG.sessionKey, session)) {
        throw new Error(
            "Unable to create login session."
        );
    }


    showDashboard(account);
}


/* =========================================================
   10. AUTHENTICATION EVENTS
========================================================= */

ui.loginTab.addEventListener("click", () => {
    setAuthMode("login");
});


ui.registerTab.addEventListener("click", () => {
    setAuthMode("register");
});


ui.authForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (ui.authSubmit.disabled) {
        return;
    }

    ui.authSubmit.disabled = true;

    ui.authSubmit.textContent = "Please wait...";

    try {
        if (authMode === "register") {
            await registerAccount();
        } else {
            await loginAccount();
        }

    } catch (error) {
        console.error("Authentication error:", error);

        showAuthMessage(
            error.message || "Authentication failed."
        );

    } finally {
        ui.authSubmit.disabled = false;

        ui.authSubmit.textContent =
            authMode === "register"
                ? "Create Account"
                : "Login";
    }
});


/* =========================================================
   11. DASHBOARD SESSION
========================================================= */

function showDashboard(account) {
    currentUser = account;

    ui.authScreen.hidden = true;
    ui.app.hidden = false;

    ui.userName.textContent = account.name;
    ui.userEmail.textContent = account.email;

    const initial = account.name
        .charAt(0)
        .toUpperCase();

    ui.userAvatar.textContent = initial;
    ui.headerAvatar.textContent = initial;

    activeFilter = "all";
    searchQuery = "";
    selectedCalendarDate = null;

    ui.searchInput.value = "";

    loadUserTasks();

    updatePageTabs("all");

    renderTasks();
    renderCalendar();
    renderTodayProjects();
}


function restoreSession() {
    const session = readJSON(
        CONFIG.sessionKey,
        null
    );

    if (
        !session ||
        typeof session.userId !== "string"
    ) {
        showAuthScreen();
        return;
    }

    const account = getAccounts().find(
        item => item.id === session.userId
    );

    if (!account) {
        logout();
        return;
    }

    showDashboard(account);
}


function logout() {
    try {
        localStorage.removeItem(CONFIG.sessionKey);

    } catch (error) {
        console.error("Logout error:", error);
    }

    showAuthScreen();
}


ui.logoutBtn.addEventListener("click", logout);


/* =========================================================
   12. USER TASK STORAGE
========================================================= */

function loadUserTasks() {
    if (!currentUser) {
        tasks = [];
        return;
    }

    const saved = readJSON(
        getTaskStorageKey(currentUser.id),
        []
    );

    if (!Array.isArray(saved)) {
        tasks = [];
        return;
    }

    const ids = new Set();

    tasks = saved.filter(task => {
        if (!task || typeof task !== "object") {
            return false;
        }

        if (
            typeof task.id !== "string" ||
            !task.id ||
            ids.has(task.id)
        ) {
            return false;
        }

        if (
            typeof task.title !== "string" ||
            !task.title.trim() ||
            task.title.length > CONFIG.maxTaskTitle
        ) {
            return false;
        }

        if (
            typeof task.description !== "string" ||
            task.description.length > CONFIG.maxDescription
        ) {
            return false;
        }

        if (
            !VALID_STATUSES.includes(task.status) ||
            !VALID_PRIORITIES.includes(task.priority) ||
            !isValidDate(task.date) ||
            typeof task.createdAt !== "number"
        ) {
            return false;
        }

        ids.add(task.id);

        return true;
    });
}


function saveTasks() {
    if (!currentUser) {
        return false;
    }

    return saveJSON(
        getTaskStorageKey(currentUser.id),
        tasks
    );
}


/* =========================================================
   13. TASK VALIDATION
========================================================= */

function validateTask(title, description, date, priority, status) {
    if (
        !title ||
        title.length > CONFIG.maxTaskTitle
    ) {
        throw new Error(
            "Task title must contain 1 to 100 characters."
        );
    }

    if (
        description.length > CONFIG.maxDescription
    ) {
        throw new Error(
            "Description cannot exceed 500 characters."
        );
    }

    if (!isValidDate(date)) {
        throw new Error(
            "Select a valid task date."
        );
    }

    if (!VALID_PRIORITIES.includes(priority)) {
        throw new Error(
            "Select a valid priority."
        );
    }

    if (!VALID_STATUSES.includes(status)) {
        throw new Error(
            "Select a valid status."
        );
    }
}


/* =========================================================
   14. TASK DIALOG
========================================================= */

function openDialog(task = null, defaultStatus = "todo") {
    if (!currentUser) {
        return;
    }

    ui.taskForm.reset();

    editingTaskId = task ? task.id : null;

    ui.dialogTitle.textContent = task
        ? "Edit Task"
        : "Create Task";


    ui.taskTitle.value = task
        ? task.title
        : "";

    ui.taskDescription.value = task
        ? task.description
        : "";

    ui.taskDate.value = task
        ? task.date
        : getToday();

    ui.taskPriority.value = task
        ? task.priority
        : "Medium";

    ui.taskStatus.value = task
        ? task.status
        : defaultStatus;


    ui.taskDialog.showModal();

    ui.taskTitle.focus();
}


function closeDialog() {
    if (ui.taskDialog.open) {
        ui.taskDialog.close();
    }

    ui.taskForm.reset();

    editingTaskId = null;
}


ui.cancelBtn.addEventListener("click", closeDialog);


ui.taskDialog.addEventListener("click", event => {
    if (event.target === ui.taskDialog) {
        closeDialog();
    }
});


/* =========================================================
   15. ADD AND EDIT TASK
========================================================= */

function handleTaskSubmit(event) {
    event.preventDefault();

    if (!currentUser) {
        return;
    }

    const title = ui.taskTitle.value.trim();

    const description = ui.taskDescription.value.trim();

    const date = ui.taskDate.value;

    const priority = ui.taskPriority.value;

    const status = ui.taskStatus.value;


    try {
        validateTask(
            title,
            description,
            date,
            priority,
            status
        );

    } catch (error) {
        alert(error.message);
        return;
    }


    const previousTasks = tasks.map(
        task => ({ ...task })
    );

    const now = Date.now();


    if (editingTaskId) {
        const index = tasks.findIndex(
            task => task.id === editingTaskId
        );

        if (index === -1) {
            alert("Task not found.");
            closeDialog();
            return;
        }

        tasks[index] = {
            ...tasks[index],
            title,
            description,
            date,
            priority,
            status,
            updatedAt: now
        };

    } else {
        tasks.push({
            id: crypto.randomUUID(),

            title,
            description,
            date,
            priority,
            status,

            createdAt: now,
            updatedAt: now
        });
    }


    if (saveTasks()) {
        closeDialog();

        renderTasks();
        renderCalendar();
        renderTodayProjects();

    } else {
        tasks = previousTasks;
    }
}


ui.taskForm.addEventListener(
    "submit",
    handleTaskSubmit
);


/* =========================================================
   16. DELETE TASK
========================================================= */

function deleteTask(id) {
    if (!currentUser) {
        return;
    }

    const task = tasks.find(
        item => item.id === id
    );

    if (!task) {
        return;
    }

    if (!confirm(`Delete "${task.title}"?`)) {
        return;
    }

    const previousTasks = tasks;

    tasks = tasks.filter(
        item => item.id !== id
    );

    if (saveTasks()) {
        renderTasks();
        renderCalendar();
        renderTodayProjects();

    } else {
        tasks = previousTasks;
    }
}


/* =========================================================
   17. CHANGE TASK STATUS
========================================================= */

function changeStatus(id, status) {
    if (
        !currentUser ||
        !VALID_STATUSES.includes(status)
    ) {
        return;
    }

    const task = tasks.find(
        item => item.id === id
    );

    if (!task) {
        return;
    }

    const previousStatus = task.status;
    const previousUpdated = task.updatedAt;

    task.status = status;
    task.updatedAt = Date.now();


    if (saveTasks()) {
        renderTasks();
        renderTodayProjects();

    } else {
        task.status = previousStatus;
        task.updatedAt = previousUpdated;
    }
}


/* =========================================================
   18. TASK PROGRESS
========================================================= */

function getTaskProgress(task) {
    switch (task.status) {
        case "todo":
            return 0;

        case "progress":
            return 50;

        case "done":
            return 100;

        default:
            return 0;
    }
}


function getProgressColor(status) {
    switch (status) {
        case "todo":
            return "#171717";

        case "progress":
            return "#6848ed";

        case "done":
            return "#df500b";

        default:
            return "#6848ed";
    }
}


function getProgressBackground(status) {
    switch (status) {
        case "todo":
            return "#d8d8d8";

        case "progress":
            return "#d8ccff";

        case "done":
            return "#ffddc9";

        default:
            return "#eeeeee";
    }
}


/* =========================================================
   19. SEARCH AND FILTER
========================================================= */

function getFilteredTasks() {
    const today = getToday();

    const query = searchQuery.toLowerCase();

    return tasks.filter(task => {

        const matchesSearch =
            task.title.toLowerCase().includes(query) ||
            task.description.toLowerCase().includes(query);


        let matchesFilter = true;

        switch (activeFilter) {

            case "today":
                matchesFilter = task.date === today;
                break;

            case "upcoming":
                matchesFilter =
                    task.date > today &&
                    task.status !== "done";
                break;

            case "completed":
                matchesFilter = task.status === "done";
                break;

            case "overdue":
                matchesFilter =
                    task.date < today &&
                    task.status !== "done";
                break;

            case "selected-date":
                matchesFilter =
                    task.date === selectedCalendarDate;
                break;

            default:
                matchesFilter = true;
        }

        return matchesSearch && matchesFilter;
    });
}


ui.searchInput.addEventListener("input", event => {
    searchQuery = event.target.value.trim();

    renderTasks();
});


/* =========================================================
   20. TASK SORTING
========================================================= */

function getSortedTasks(list) {
    const result = [...list];

    switch (sortMode) {

        case "priority":
            result.sort((a, b) =>
                PRIORITY_WEIGHT[b.priority] -
                PRIORITY_WEIGHT[a.priority]
            );
            break;

        case "newest":
            result.sort((a, b) =>
                b.createdAt - a.createdAt
            );
            break;

        case "oldest":
            result.sort((a, b) =>
                a.createdAt - b.createdAt
            );
            break;

        default:
            result.sort((a, b) =>
                a.date.localeCompare(b.date)
            );
    }

    return result;
}


ui.sortToggle.addEventListener("click", () => {

    const modes = [
        "date",
        "priority",
        "newest",
        "oldest"
    ];

    const labels = {
        date: "⇅ Sort: Due date",
        priority: "⇅ Sort: Priority",
        newest: "⇅ Sort: Newest",
        oldest: "⇅ Sort: Oldest"
    };

    const index = modes.indexOf(sortMode);

    sortMode = modes[
        (index + 1) % modes.length
    ];

    ui.sortToggle.textContent = labels[sortMode];

    renderTasks();
});


/* =========================================================
   21. FILTER BUTTON
========================================================= */

ui.filterToggle.addEventListener("click", () => {

    const modes = [
        "all",
        "today",
        "upcoming",
        "completed",
        "overdue"
    ];

    const labels = {
        all: "☰ Filters: All",
        today: "☰ Filters: Today",
        upcoming: "☰ Filters: Upcoming",
        completed: "☰ Filters: Completed",
        overdue: "☰ Filters: Overdue"
    };

    const index = modes.indexOf(activeFilter);

    activeFilter = modes[
        (index + 1) % modes.length
    ];

    selectedCalendarDate = null;

    ui.filterToggle.textContent =
        labels[activeFilter];

    renderTasks();
});


/* =========================================================
   22. CREATE TASK CARD
========================================================= */

function createTaskCard(task) {
    const card = document.createElement("article");

    card.className = "task-card";

    const safeTitle = escapeHTML(task.title);

    const safeDescription = escapeHTML(
        task.description
    );

    const safeDate = escapeHTML(
        formatDate(task.date)
    );

    const safePriority = escapeHTML(
        task.priority
    );

    const progress = getTaskProgress(task);

    const progressColor = getProgressColor(
        task.status
    );

    const progressBackground = getProgressBackground(
        task.status
    );


    const options = VALID_STATUSES.map(status => `
        <option
            value="${status}"
            ${task.status === status ? "selected" : ""}>
            ${STATUS_LABELS[status]}
        </option>
    `).join("");


    card.innerHTML = `
        <div class="task-card-top">

            <span class="priority ${task.priority.toLowerCase()}">
                ${safePriority}
            </span>

            <button
                type="button"
                class="task-menu-button"
                aria-label="Edit task"
                data-action="edit">
                ⋯
            </button>

        </div>

        <h4>${safeTitle}</h4>

        <p>${safeDescription || "No description provided."}</p>

        <div class="task-progress-heading">

            <span>Progress</span>

            <strong>${progress}%</strong>

        </div>

        <div
            class="task-progress-track"
            style="background:${progressBackground}">

            <div
                class="task-progress-fill"
                style="
                    width:${progress}%;
                    background:${progressColor};
                ">
            </div>

        </div>

        <div class="task-meta">

            <span class="task-date">
                ${safeDate}
            </span>

            <span class="task-status-label">
                ${STATUS_LABELS[task.status]}
            </span>

        </div>

        <div class="task-actions">

            <button
                type="button"
                data-action="edit">
                Edit
            </button>

            <button
                type="button"
                class="delete-btn"
                data-action="delete">
                Delete
            </button>

        </div>

        <label class="status-label">

            <span class="visually-hidden">
                Change task status
            </span>

            <select
                class="status-select"
                data-action="status">
                ${options}
            </select>

        </label>
    `;


    card.querySelectorAll('[data-action="edit"]')
        .forEach(button => {
            button.addEventListener("click", () => {
                openDialog(task);
            });
        });


    card.querySelector('[data-action="delete"]')
        .addEventListener("click", () => {
            deleteTask(task.id);
        });


    card.querySelector('[data-action="status"]')
        .addEventListener("change", event => {
            changeStatus(
                task.id,
                event.target.value
            );
        });


    return card;
}


/* =========================================================
   23. RENDER TASK COLUMN
========================================================= */

function renderColumn(container, list, status) {
    container.replaceChildren();

    const filtered = list.filter(
        task => task.status === status
    );

    if (filtered.length === 0) {
        const empty = document.createElement("div");

        empty.className = "empty-state";

        empty.textContent = "No tasks here yet";

        container.appendChild(empty);

        return;
    }

    filtered.forEach(task => {
        container.appendChild(
            createTaskCard(task)
        );
    });
}


/* =========================================================
   24. UPDATE TASK COUNTS
========================================================= */

function updateTaskCounts() {
    ui.todoCount.textContent =
        tasks.filter(task =>
            task.status === "todo"
        ).length + " Total";


    ui.progressCount.textContent =
        tasks.filter(task =>
            task.status === "progress"
        ).length + " Total";


    ui.doneCount.textContent =
        tasks.filter(task =>
            task.status === "done"
        ).length + " Total";
}


/* =========================================================
   25. UPDATE PRODUCTIVITY
========================================================= */

function updateProductivity() {
    const total = tasks.length;

    const completed = tasks.filter(
        task => task.status === "done"
    ).length;

    const percentage = total === 0
        ? 0
        : Math.round(
            completed / total * 100
        );

    ui.progressValue.textContent =
        percentage + "%";
}


/* =========================================================
   26. RENDER TASK BOARD
========================================================= */

function renderTasks() {
    if (!currentUser) {
        return;
    }

    const filtered = getSortedTasks(
        getFilteredTasks()
    );

    renderColumn(
        ui.todoList,
        filtered,
        "todo"
    );

    renderColumn(
        ui.progressList,
        filtered,
        "progress"
    );

    renderColumn(
        ui.doneList,
        filtered,
        "done"
    );

    updateTaskCounts();

    updateProductivity();
}


/* =========================================================
   27. PAGE NAVIGATION
========================================================= */

function updatePageTabs(activeView) {
    ui.pageTabs.forEach(tab => {
        tab.classList.toggle(
            "active",
            tab.dataset.view === activeView
        );
    });
}


ui.pageTabs.forEach(tab => {

    tab.addEventListener("click", () => {

        const view = tab.dataset.view;

        updatePageTabs(view);

        selectedCalendarDate = null;

        if (view === "all" || view === "overview" || view === "project") {
            activeFilter = "all";
        }

        if (view === "list") {
            activeFilter = "all";
        }

        renderTasks();
    });
});


/* =========================================================
   28. COLUMN ADD BUTTONS
========================================================= */

ui.columnButtons.forEach(button => {

    button.addEventListener("click", () => {

        if (!currentUser) {
            return;
        }

        const status = button.dataset.newStatus;

        openDialog(null, status);
    });
});


/* =========================================================
   29. COMPATIBILITY ADD BUTTON
========================================================= */

if (ui.addTaskBtn) {
    ui.addTaskBtn.addEventListener("click", () => {
        openDialog();
    });
}


/* =========================================================
   30. CALENDAR RENDERING
========================================================= */

function renderCalendar() {
    if (!ui.calendarDays || !ui.calendarMonth) {
        return;
    }

    const year = calendarDate.getFullYear();

    const month = calendarDate.getMonth();

    const firstDay = new Date(
        year,
        month,
        1
    ).getDay();

    const daysInMonth = new Date(
        year,
        month + 1,
        0
    ).getDate();


    ui.calendarMonth.textContent =
        new Intl.DateTimeFormat(undefined, {
            month: "short",
            year: "numeric"
        }).format(calendarDate);


    ui.calendarDays.replaceChildren();


    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement("span");

        empty.setAttribute("aria-hidden", "true");

        ui.calendarDays.appendChild(empty);
    }


    for (let day = 1; day <= daysInMonth; day++) {

        const button = document.createElement("button");

        button.type = "button";

        button.textContent = day;

        const dateValue = dateToString(
            year,
            month + 1,
            day
        );

        button.setAttribute(
            "aria-label",
            `Select ${formatDate(dateValue)}`
        );


        if (dateValue === getToday()) {
            button.classList.add("today");
        }

        if (dateValue === selectedCalendarDate) {
            button.classList.add("selected");
        }


        const hasTasks = tasks.some(
            task => task.date === dateValue
        );

        if (hasTasks) {
            button.classList.add("has-tasks");
        }


        button.addEventListener("click", () => {

            if (selectedCalendarDate === dateValue) {

                selectedCalendarDate = null;
                activeFilter = "all";

                ui.filterToggle.textContent =
                    "☰ Filters";

            } else {

                selectedCalendarDate = dateValue;
                activeFilter = "selected-date";

                ui.filterToggle.textContent =
                    "☰ Filters: " + formatDate(dateValue);
            }

            renderCalendar();
            renderTasks();
        });


        ui.calendarDays.appendChild(button);
    }
}


/* =========================================================
   31. CALENDAR MONTH NAVIGATION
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
   32. TODAY'S PROJECT WIDGET
========================================================= */

function renderTodayProjects() {
    const container = document.querySelector(
        ".today-project-list"
    );

    if (!container) {
        return;
    }

    container.replaceChildren();

    const today = getToday();

    const todaysTasks = tasks
        .filter(task => task.date === today)
        .slice(0, 6);


    if (todaysTasks.length === 0) {

        const empty = document.createElement("p");

        empty.className = "empty-state";

        empty.textContent =
            "No projects scheduled for today.";

        container.appendChild(empty);

        return;
    }


    todaysTasks.forEach(task => {

        const article = document.createElement("article");

        article.className = "mini-project";

        const title = document.createElement("h4");

        title.textContent = task.title;

        const description = document.createElement("p");

        description.textContent =
            task.description || STATUS_LABELS[task.status];

        article.append(title, description);

        container.appendChild(article);
    });
}


/* =========================================================
   33. EXPORT TASK DATA
========================================================= */

ui.exportBtn.addEventListener("click", () => {

    if (!currentUser) {
        return;
    }

    const exportData = {
        application: "TaskFlow",
        version: "3.0",
        exportedAt: new Date().toISOString(),
        user: {
            name: currentUser.name,
            email: currentUser.email
        },
        tasks: tasks
    };


    const blob = new Blob(
        [JSON.stringify(exportData, null, 2)],
        {
            type: "application/json"
        }
    );


    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "taskflow-backup.json";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
});


/* =========================================================
   34. SIDEBAR MENU
========================================================= */

if (ui.menuToggle) {

    ui.menuToggle.addEventListener("click", () => {

        ui.app.classList.toggle(
            "sidebar-collapsed"
        );
    });
}


/* =========================================================
   35. INITIALIZE APPLICATION
========================================================= */

function initializeApp() {

    console.log(
        "TaskFlow Version 3.0 starting..."
    );

    restoreSession();

    console.log(
        "TaskFlow Version 3.0 initialized."
    );
}


initializeApp();
