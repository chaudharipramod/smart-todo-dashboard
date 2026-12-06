"use strict";

/* ==========================================
   SMART TODO DASHBOARD
   Application logic
========================================== */

const STORAGE_KEY = "smartTodoDashboard.tasks.v1";

const elements = {
    addButton: document.getElementById("addTaskBtn"),
    dialog: document.getElementById("taskDialog"),
    form: document.getElementById("taskForm"),
    dialogTitle: document.getElementById("dialogTitle"),
    title: document.getElementById("taskTitle"),
    description: document.getElementById("taskDescription"),
    date: document.getElementById("taskDate"),
    priority: document.getElementById("taskPriority"),
    status: document.getElementById("taskStatus"),
    cancelButton: document.getElementById("cancelBtn"),
    search: document.getElementById("searchInput"),

    todoList: document.getElementById("todoList"),
    progressList: document.getElementById("progressList"),
    doneList: document.getElementById("doneList"),

    todoCount: document.getElementById("todoCount"),
    progressCount: document.getElementById("progressCount"),
    doneCount: document.getElementById("doneCount"),
    progressValue: document.getElementById("progressValue"),

    navigation: document.querySelectorAll(".nav-item")
};

const VALID_STATUSES = ["todo", "progress", "done"];
const VALID_PRIORITIES = ["Low", "Medium", "High"];

let tasks = loadTasks();
let editingTaskId = null;
let activeFilter = "all";
let searchQuery = "";

/* ==========================================
   STORAGE
========================================== */

function loadTasks() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);

        if (!stored) return [];

        const parsed = JSON.parse(stored);

        if (!Array.isArray(parsed)) return [];

        const seenIds = new Set();

        return parsed.filter(task => {
            if (!task || typeof task !== "object") return false;

            if (
                typeof task.id !== "string" ||
                !task.id ||
                seenIds.has(task.id)
            ) {
                return false;
            }

            seenIds.add(task.id);

            return (
                typeof task.title === "string" &&
                task.title.trim().length > 0 &&
                typeof task.description === "string" &&
                VALID_STATUSES.includes(task.status) &&
                VALID_PRIORITIES.includes(task.priority) &&
                isValidDate(task.date) &&
                typeof task.createdAt === "number"
            );
        }).map(task => ({
            id: task.id,
            title: task.title.trim().slice(0, 100),
            description: task.description.slice(0, 500),
            date: task.date,
            priority: task.priority,
            status: task.status,
            createdAt: task.createdAt,
            updatedAt: typeof task.updatedAt === "number"
                ? task.updatedAt
                : task.createdAt
        }));

    } catch (error) {
        console.error("Unable to load tasks:", error);
        return [];
    }
}

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        return true;
    } catch (error) {
        console.error("Unable to save tasks:", error);
        alert("Unable to save tasks. Check your browser storage settings.");
        return false;
    }
}

/* ==========================================
   VALIDATION AND HELPERS
========================================== */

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

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function generateId() {
    if (crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return (
        Date.now().toString(36) +
        "-" +
        Math.random().toString(36).slice(2)
    );
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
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

/* ==========================================
   TASK DIALOG
========================================== */

function openDialog(task = null) {
    elements.form.reset();

    editingTaskId = task ? task.id : null;

    elements.dialogTitle.textContent = task
        ? "Edit Task"
        : "Create Task";

    elements.title.value = task ? task.title : "";
    elements.description.value = task ? task.description : "";
    elements.date.value = task ? task.date : getToday();

    elements.priority.value = task
        ? task.priority
        : "Medium";

    elements.status.value = task
        ? task.status
        : "todo";

    elements.dialog.showModal();

    elements.title.focus();
}

function closeDialog() {
    elements.dialog.close();
    elements.form.reset();
    editingTaskId = null;
}

/* ==========================================
   CREATE AND UPDATE TASK
========================================== */

function handleTaskSubmit(event) {
    event.preventDefault();

    const title = elements.title.value.trim();
    const description = elements.description.value.trim();
    const date = elements.date.value;
    const priority = elements.priority.value;
    const status = elements.status.value;

    if (!title || title.length > 100) {
        alert("Enter a task title between 1 and 100 characters.");
        elements.title.focus();
        return;
    }

    if (description.length > 500) {
        alert("Description cannot exceed 500 characters.");
        return;
    }

    if (!isValidDate(date)) {
        alert("Please select a valid due date.");
        elements.date.focus();
        return;
    }

    if (
        !VALID_PRIORITIES.includes(priority) ||
        !VALID_STATUSES.includes(status)
    ) {
        alert("Please select a valid priority and status.");
        return;
    }

    const now = Date.now();

    if (editingTaskId) {
        const index = tasks.findIndex(
            task => task.id === editingTaskId
        );

        if (index === -1) {
            alert("Task no longer exists.");
            closeDialog();
            return;
        }

        const previous = tasks[index];

        tasks[index] = {
            ...previous,
            title,
            description,
            date,
            priority,
            status,
            updatedAt: now
        };

    } else {
        tasks.push({
            id: generateId(),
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
    }
}

/* ==========================================
   DELETE TASK
========================================== */

function deleteTask(id) {
    const task = tasks.find(item => item.id === id);

    if (!task) return;

    const confirmed = confirm(
        `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) return;

    const previousTasks = tasks;

    tasks = tasks.filter(item => item.id !== id);

    if (!saveTasks()) {
        tasks = previousTasks;
        return;
    }

    renderTasks();
}

/* ==========================================
   CHANGE TASK STATUS
========================================== */

function changeStatus(id, status) {
    if (!VALID_STATUSES.includes(status)) return;

    const task = tasks.find(item => item.id === id);

    if (!task) return;

    const previousStatus = task.status;
    const previousUpdatedAt = task.updatedAt;

    task.status = status;
    task.updatedAt = Date.now();

    if (!saveTasks()) {
        task.status = previousStatus;
        task.updatedAt = previousUpdatedAt;
        return;
    }

    renderTasks();
}

/* ==========================================
   FILTER TASKS
========================================== */

function getFilteredTasks() {
    const today = getToday();

    return tasks.filter(task => {
        const query = searchQuery.toLowerCase();

        const matchesSearch =
            task.title.toLowerCase().includes(query) ||
            task.description.toLowerCase().includes(query);

        let matchesFilter = true;

        switch (activeFilter) {
            case "today":
                matchesFilter = task.date === today;
                break;

            case "upcoming":
                matchesFilter = task.date > today &&
                    task.status !== "done";
                break;

            case "completed":
                matchesFilter = task.status === "done";
                break;

            default:
                matchesFilter = true;
        }

        return matchesSearch && matchesFilter;
    });
}

/* ==========================================
   RENDER TASK CARD
========================================== */

function createTaskCard(task) {
    const card = document.createElement("article");

    card.className = "task-card";

    const safeTitle = escapeHTML(task.title);
    const safeDescription = escapeHTML(task.description);
    const safeDate = escapeHTML(formatDate(task.date));
    const safePriority = escapeHTML(task.priority);

    const priorityClass = task.priority.toLowerCase();

    let statusOptions = "";

    VALID_STATUSES.forEach(status => {
        const labels = {
            todo: "To Do",
            progress: "In Progress",
            done: "Completed"
        };

        statusOptions += `
            <option value="${status}"
                ${task.status === status ? "selected" : ""}>
                ${labels[status]}
            </option>
        `;
    });

    card.innerHTML = `
        <h4>${safeTitle}</h4>

        ${safeDescription
            ? `<p>${safeDescription}</p>`
            : ""
        }

        <div class="task-meta">
            <span class="priority ${priorityClass}">
                ${safePriority}
            </span>

            <span class="task-date">
                ${safeDate}
            </span>
        </div>

        <div class="task-actions">
            <button type="button" data-action="edit">
                Edit
            </button>

            <button type="button" class="delete-btn"
                data-action="delete">
                Delete
            </button>
        </div>

        <label class="status-label">
            <span class="visually-hidden">Task status</span>
            <select class="status-select" data-action="status"
                aria-label="Change status of ${safeTitle}">
                ${statusOptions}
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

/* ==========================================
   RENDER BOARD
========================================== */

function renderColumn(container, filteredTasks, status) {
    container.replaceChildren();

    const columnTasks = filteredTasks.filter(
        task => task.status === status
    );

    if (columnTasks.length === 0) {
        const empty = document.createElement("div");

        empty.className = "empty-state";
        empty.textContent = "No tasks here yet";

        container.appendChild(empty);
        return;
    }

    columnTasks.forEach(task => {
        container.appendChild(createTaskCard(task));
    });
}

function renderTasks() {
    const filteredTasks = getFilteredTasks();

    renderColumn(elements.todoList, filteredTasks, "todo");
    renderColumn(elements.progressList, filteredTasks, "progress");
    renderColumn(elements.doneList, filteredTasks, "done");

    elements.todoCount.textContent =
        tasks.filter(task => task.status === "todo").length;

    elements.progressCount.textContent =
        tasks.filter(task => task.status === "progress").length;

    elements.doneCount.textContent =
        tasks.filter(task => task.status === "done").length;

    const total = tasks.length;

    const completed = tasks.filter(
        task => task.status === "done"
    ).length;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    elements.progressValue.textContent = `${percentage}%`;
}

/* ==========================================
   NAVIGATION
========================================== */

elements.navigation.forEach(button => {
    button.addEventListener("click", () => {
        activeFilter = button.dataset.filter;

        elements.navigation.forEach(item => {
            item.classList.toggle(
                "active",
                item === button
            );
        });

        renderTasks();
    });
});

/* ==========================================
   SEARCH
========================================== */

elements.search.addEventListener("input", event => {
    searchQuery = event.target.value.trim();
    renderTasks();
});

/* ==========================================
   EVENT LISTENERS
========================================== */

elements.addButton.addEventListener("click", () => {
    openDialog();
});

elements.cancelButton.addEventListener("click", closeDialog);

elements.form.addEventListener("submit", handleTaskSubmit);

elements.dialog.addEventListener("click", event => {
    if (event.target === elements.dialog) {
        closeDialog();
    }
});

/* ==========================================
   APPLICATION INITIALIZATION
========================================== */

function initializeApp() {
    renderTasks();

    console.log("Smart To-Do Dashboard initialized.");
    console.log(`Loaded ${tasks.length} saved task(s).`);
}

initializeApp();
