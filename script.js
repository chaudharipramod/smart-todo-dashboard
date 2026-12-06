
"use strict";

/* =========================================
   SMART TODO DASHBOARD - VERSION 2.0
   Demo Authentication + LocalStorage
========================================= */

const ACCOUNT_KEY = "taskflow.demo.accounts.v1";
const SESSION_KEY = "taskflow.demo.session.v1";

const VALID_STATUSES = ["todo", "progress", "done"];
const VALID_PRIORITIES = ["Low", "Medium", "High"];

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

    logout: $("logoutBtn"),
    userName: $("userName"),
    userEmail: $("userEmail"),
    userAvatar: $("userAvatar"),

    addButton: $("addTaskBtn"),
    dialog: $("taskDialog"),
    form: $("taskForm"),
    dialogTitle: $("dialogTitle"),
    title: $("taskTitle"),
    description: $("taskDescription"),
    date: $("taskDate"),
    priority: $("taskPriority"),
    status: $("taskStatus"),
    cancel: $("cancelBtn"),
    search: $("searchInput"),

    todoList: $("todoList"),
    progressList: $("progressList"),
    doneList: $("doneList"),
    todoCount: $("todoCount"),
    progressCount: $("progressCount"),
    doneCount: $("doneCount"),
    progressValue: $("progressValue"),

    navigation: document.querySelectorAll(".nav-item")
};

let authMode = "login";
let currentUser = null;
let tasks = [];
let editingTaskId = null;
let activeFilter = "all";
let searchQuery = "";

/* =========================================
   STORAGE HELPERS
========================================= */

function readJSON(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        if (value === null) return fallback;
        return JSON.parse(value);
    } catch (error) {
        console.error("Storage read failed:", error);
        return fallback;
    }
}

function saveJSON(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error("Storage write failed:", error);
        alert("Unable to save data. Check your browser storage.");
        return false;
    }
}

function getAccounts() {
    const accounts = readJSON(ACCOUNT_KEY, []);

    if (!Array.isArray(accounts)) return [];

    return accounts.filter(account =>
        account &&
        typeof account.id === "string" &&
        typeof account.email === "string" &&
        typeof account.name === "string" &&
        typeof account.salt === "string" &&
        typeof account.passwordHash === "string"
    );
}

function getTaskStorageKey(userId) {
    return `taskflow.tasks.${userId}.v1`;
}

/* =========================================
   PASSWORD HASHING
========================================= */

function toBase64(bytes) {
    let binary = "";

    bytes.forEach(byte => {
        binary += String.fromCharCode(byte);
    });

    return btoa(binary);
}

function fromBase64(value) {
    return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}

async function hashPassword(password, salt) {
    if (!window.crypto?.subtle) {
        throw new Error(
            "Secure browser cryptography unavailable. Use localhost with Live Server."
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
            iterations: 310000,
            hash: "SHA-256"
        },
        key,
        256
    );

    return toBase64(new Uint8Array(result));
}

/* =========================================
   AUTHENTICATION UI
========================================= */

function showAuthMessage(message, success = false) {
    ui.authMessage.textContent = message;
    ui.authMessage.classList.toggle("success", success);
}

function setAuthMode(mode) {
    authMode = mode;

    const registering = mode === "register";

    ui.loginTab.classList.toggle("active", !registering);
    ui.registerTab.classList.toggle("active", registering);

    ui.nameGroup.hidden = !registering;
    ui.confirmGroup.hidden = !registering;

    ui.authName.required = registering;
    ui.confirmPassword.required = registering;

    ui.authSubmit.textContent = registering ? "Create Account" : "Login";

    ui.authPassword.autocomplete = registering
        ? "new-password"
        : "current-password";

    ui.authForm.reset();
    showAuthMessage("");
}

function showAuthScreen() {
    ui.app.hidden = true;
    ui.authScreen.hidden = false;

    currentUser = null;
    tasks = [];

    if (ui.dialog.open) ui.dialog.close();

    setAuthMode("login");
}

function showDashboard(account) {
    currentUser = account;

    ui.authScreen.hidden = true;
    ui.app.hidden = false;

    ui.userName.textContent = account.name;
    ui.userEmail.textContent = account.email;
    ui.userAvatar.textContent = account.name.charAt(0).toUpperCase();

    activeFilter = "all";
    searchQuery = "";
    ui.search.value = "";

    ui.navigation.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.filter === "all"
        );
    });

    loadUserTasks();
    renderTasks();
}

/* =========================================
   REGISTER
========================================= */

async function registerAccount() {
    const name = ui.authName.value.trim();
    const email = ui.authEmail.value.trim().toLowerCase();
    const password = ui.authPassword.value;
    const confirmation = ui.confirmPassword.value;

    if (name.length < 2 || name.length > 60) {
        throw new Error("Name must contain 2 to 60 characters.");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("Enter a valid email address.");
    }

    if (password.length < 8 || password.length > 128) {
        throw new Error("Password must contain 8 to 128 characters.");
    }

    if (password !== confirmation) {
        throw new Error("Passwords do not match.");
    }

    const accounts = getAccounts();

    if (accounts.some(account => account.email === email)) {
        throw new Error("An account with this email already exists.");
    }

    const saltBytes = crypto.getRandomValues(new Uint8Array(16));
    const salt = toBase64(saltBytes);
    const passwordHash = await hashPassword(password, salt);

    const account = {
        id: crypto.randomUUID(),
        name,
        email,
        salt,
        passwordHash,
        createdAt: Date.now()
    };

    accounts.push(account);

    if (!saveJSON(ACCOUNT_KEY, accounts)) {
        throw new Error("Account could not be saved.");
    }

    showAuthMessage(
        "Account created successfully. You can now log in.",
        true
    );

    ui.authForm.reset();
    setAuthMode("login");

    showAuthMessage("Account created. Please log in.", true);
}

/* =========================================
   LOGIN
========================================= */

async function loginAccount() {
    const email = ui.authEmail.value.trim().toLowerCase();
    const password = ui.authPassword.value;

    if (!email || !password) {
        throw new Error("Enter your email and password.");
    }

    const account = getAccounts().find(
        item => item.email === email
    );

    if (!account) {
        throw new Error("Invalid email or password.");
    }

    const calculatedHash = await hashPassword(
        password,
        account.salt
    );

    if (calculatedHash !== account.passwordHash) {
        throw new Error("Invalid email or password.");
    }

    const session = {
        userId: account.id,
        createdAt: Date.now()
    };

    if (!saveJSON(SESSION_KEY, session)) {
        throw new Error("Unable to create session.");
    }

    showDashboard(account);
}

/* =========================================
   AUTH FORM EVENTS
========================================= */

ui.loginTab.addEventListener("click", () => setAuthMode("login"));

ui.registerTab.addEventListener("click", () => setAuthMode("register"));

ui.authForm.addEventListener("submit", async event => {
    event.preventDefault();

    ui.authSubmit.disabled = true;
    ui.authSubmit.textContent = "Please wait...";

    try {
        if (authMode === "register") {
            await registerAccount();
        } else {
            await loginAccount();
        }
    } catch (error) {
        showAuthMessage(error.message || "Authentication failed.");
    } finally {
        ui.authSubmit.disabled = false;

        ui.authSubmit.textContent =
            authMode === "register" ? "Create Account" : "Login";
    }
});

/* =========================================
   LOGOUT AND SESSION RESTORE
========================================= */

function logout() {
    try {
        localStorage.removeItem(SESSION_KEY);
    } catch (error) {
        console.error("Logout storage error:", error);
    }

    showAuthScreen();
}

ui.logout.addEventListener("click", logout);

function restoreSession() {
    const session = readJSON(SESSION_KEY, null);

    if (!session || typeof session.userId !== "string") {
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

/* =========================================
   TASK VALIDATION
========================================= */

function isValidDate(value) {
    if (typeof value !== "string") return false;

    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

    if (!match) return false;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}

function getToday() {
    const now = new Date();

    return [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatDate(value) {
    if (!isValidDate(value)) return "Invalid date";

    const [year, month, day] = value.split("-").map(Number);

    return new Intl.DateTimeFormat(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    }).format(new Date(Date.UTC(year, month - 1, day)));
}

/* =========================================
   USER-SPECIFIC TASK STORAGE
========================================= */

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
        if (!task || typeof task !== "object") return false;

        if (
            typeof task.id !== "string" ||
            !task.id ||
            ids.has(task.id)
        ) return false;

        ids.add(task.id);

        return (
            typeof task.title === "string" &&
            task.title.trim().length > 0 &&
            typeof task.description === "string" &&
            VALID_STATUSES.includes(task.status) &&
            VALID_PRIORITIES.includes(task.priority) &&
            isValidDate(task.date) &&
            typeof task.createdAt === "number"
        );
    });
}

function saveTasks() {
    if (!currentUser) return false;

    return saveJSON(
        getTaskStorageKey(currentUser.id),
        tasks
    );
}

/* =========================================
   TASK DIALOG
========================================= */

function openDialog(task = null) {
    ui.form.reset();

    editingTaskId = task ? task.id : null;

    ui.dialogTitle.textContent = task
        ? "Edit Task"
        : "Create Task";

    ui.title.value = task ? task.title : "";
    ui.description.value = task ? task.description : "";
    ui.date.value = task ? task.date : getToday();
    ui.priority.value = task ? task.priority : "Medium";
    ui.status.value = task ? task.status : "todo";

    ui.dialog.showModal();
    ui.title.focus();
}

function closeDialog() {
    ui.dialog.close();
    ui.form.reset();
    editingTaskId = null;
}

/* =========================================
   CREATE AND UPDATE TASK
========================================= */

function handleTaskSubmit(event) {
    event.preventDefault();

    if (!currentUser) return;

    const title = ui.title.value.trim();
    const description = ui.description.value.trim();
    const date = ui.date.value;
    const priority = ui.priority.value;
    const status = ui.status.value;

    if (!title || title.length > 100) {
        alert("Title must contain 1 to 100 characters.");
        return;
    }

    if (description.length > 500) {
        alert("Description cannot exceed 500 characters.");
        return;
    }

    if (!isValidDate(date)) {
        alert("Please select a valid date.");
        return;
    }

    if (
        !VALID_PRIORITIES.includes(priority) ||
        !VALID_STATUSES.includes(status)
    ) {
        alert("Invalid priority or status.");
        return;
    }

    const now = Date.now();
    const oldTasks = tasks.map(task => ({ ...task }));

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
    } else {
        tasks = oldTasks;
    }
}

/* =========================================
   DELETE TASK
========================================= */

function deleteTask(id) {
    const task = tasks.find(item => item.id === id);

    if (!task || !currentUser) return;

    if (!confirm(`Delete "${task.title}"?`)) return;

    const previous = tasks;

    tasks = tasks.filter(item => item.id !== id);

    if (saveTasks()) {
        renderTasks();
    } else {
        tasks = previous;
    }
}

/* =========================================
   CHANGE STATUS
========================================= */

function changeStatus(id, status) {
    if (!currentUser || !VALID_STATUSES.includes(status)) return;

    const task = tasks.find(item => item.id === id);

    if (!task) return;

    const oldStatus = task.status;
    const oldUpdated = task.updatedAt;

    task.status = status;
    task.updatedAt = Date.now();

    if (saveTasks()) {
        renderTasks();
    } else {
        task.status = oldStatus;
        task.updatedAt = oldUpdated;
    }
}

/* =========================================
   FILTER AND SEARCH
========================================= */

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
                    task.date > today && task.status !== "done";
                break;

            case "completed":
                matchesFilter = task.status === "done";
                break;
        }

        return matchesSearch && matchesFilter;
    });
}

/* =========================================
   CREATE TASK CARD
========================================= */

function createTaskCard(task) {
    const card = document.createElement("article");
    card.className = "task-card";

    const safeTitle = escapeHTML(task.title);
    const safeDescription = escapeHTML(task.description);
    const safeDate = escapeHTML(formatDate(task.date));
    const safePriority = escapeHTML(task.priority);

    const labels = {
        todo: "To Do",
        progress: "In Progress",
        done: "Completed"
    };

    const options = VALID_STATUSES.map(status => `
        <option value="${status}"
            ${task.status === status ? "selected" : ""}>
            ${labels[status]}
        </option>
    `).join("");

    card.innerHTML = `
        <h4>${safeTitle}</h4>

        ${safeDescription ? `<p>${safeDescription}</p>` : ""}

        <div class="task-meta">
            <span class="priority ${task.priority.toLowerCase()}">
                ${safePriority}
            </span>
            <span class="task-date">${safeDate}</span>
        </div>

        <div class="task-actions">
            <button type="button" data-action="edit">Edit</button>
            <button type="button" class="delete-btn"
                data-action="delete">Delete</button>
        </div>

        <label class="status-label">
            <span class="visually-hidden">Task status</span>
            <select class="status-select" data-action="status">
                ${options}
            </select>
        </label>
    `;

    card.querySelector('[data-action="edit"]')
        .addEventListener("click", () => openDialog(task));

    card.querySelector('[data-action="delete"]')
        .addEventListener("click", () => deleteTask(task.id));

    card.querySelector('[data-action="status"]')
        .addEventListener("change", event => {
            changeStatus(task.id, event.target.value);
        });

    return card;
}

/* =========================================
   RENDER BOARD
========================================= */

function renderColumn(container, filtered, status) {
    container.replaceChildren();

    const items = filtered.filter(
        task => task.status === status
    );

    if (items.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No tasks here yet";
        container.appendChild(empty);
        return;
    }

    items.forEach(task => {
        container.appendChild(createTaskCard(task));
    });
}

function renderTasks() {
    if (!currentUser) return;

    const filtered = getFilteredTasks();

    renderColumn(ui.todoList, filtered, "todo");
    renderColumn(ui.progressList, filtered, "progress");
    renderColumn(ui.doneList, filtered, "done");

    ui.todoCount.textContent =
        tasks.filter(task => task.status === "todo").length;

    ui.progressCount.textContent =
        tasks.filter(task => task.status === "progress").length;

    ui.doneCount.textContent =
        tasks.filter(task => task.status === "done").length;

    const total = tasks.length;
    const completed = tasks.filter(
        task => task.status === "done"
    ).length;

    const percentage = total
        ? Math.round(completed / total * 100)
        : 0;

    ui.progressValue.textContent = `${percentage}%`;
}

/* =========================================
   NAVIGATION
========================================= */

ui.navigation.forEach(button => {
    button.addEventListener("click", () => {
        activeFilter = button.dataset.filter;

        ui.navigation.forEach(item => {
            item.classList.toggle("active", item === button);
        });

        renderTasks();
    });
});

/* =========================================
   SEARCH
========================================= */

ui.search.addEventListener("input", event => {
    searchQuery = event.target.value.trim();
    renderTasks();
});

/* =========================================
   DIALOG EVENTS
========================================= */

ui.addButton.addEventListener("click", () => {
    if (currentUser) openDialog();
});

ui.cancel.addEventListener("click", closeDialog);

ui.form.addEventListener("submit", handleTaskSubmit);

ui.dialog.addEventListener("click", event => {
    if (event.target === ui.dialog) closeDialog();
});

/* =========================================
   APPLICATION STARTUP
========================================= */

function initializeApp() {
    restoreSession();

    console.log("TaskFlow 2.0 initialized.");
}

initializeApp();
