const authSection = document.getElementById("auth-section");
const dashboardSection = document.getElementById("dashboard-section");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const taskForm = document.getElementById("task-form");

const showLoginButton = document.getElementById("show-login");
const showRegisterButton = document.getElementById("show-register");

const authMessage = document.getElementById("auth-message");
const dashboardMessage = document.getElementById("dashboard-message");
const taskList = document.getElementById("task-list");
const reminderList = document.getElementById("reminder-list");
const summaryCards = document.getElementById("summary-cards");

const welcome = document.getElementById("welcome");
const roleChip = document.getElementById("role-chip");

const logoutButton = document.getElementById("logout");
const resetTaskButton = document.getElementById("reset-task");
const applyFiltersButton = document.getElementById("apply-filters");

const filterStatus = document.getElementById("filter-status");
const filterPriority = document.getElementById("filter-priority");
const filterSearch = document.getElementById("filter-search");

const tokenKey = "task_app_token";
const userKey = "task_app_user";

let state = {
  token: localStorage.getItem(tokenKey),
  user: JSON.parse(localStorage.getItem(userKey) || "null"),
};

const setMessage = (element, message, isError = true) => {
  element.style.color = isError ? "#b23a48" : "#007f5f";
  element.textContent = message;
};

const apiRequest = async (path, options = {}) => {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
};

const setAuthView = (mode) => {
  const isLogin = mode === "login";
  loginForm.classList.toggle("show", isLogin);
  registerForm.classList.toggle("show", !isLogin);
  showLoginButton.classList.toggle("active", isLogin);
  showRegisterButton.classList.toggle("active", !isLogin);
  authMessage.textContent = "";
};

const setAppView = (isAuthenticated) => {
  authSection.classList.toggle("show", !isAuthenticated);
  dashboardSection.classList.toggle("show", isAuthenticated);
};

const persistAuth = (token, user) => {
  state.token = token;
  state.user = user;
  localStorage.setItem(tokenKey, token);
  localStorage.setItem(userKey, JSON.stringify(user));
};

const clearAuth = () => {
  state.token = null;
  state.user = null;
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
};

const formatDate = (value) => {
  if (!value) {
    return "No deadline";
  }
  return new Date(value).toLocaleString();
};

const taskToForm = (task) => {
  taskForm.taskId.value = task._id;
  taskForm.title.value = task.title;
  taskForm.description.value = task.description || "";
  taskForm.priority.value = task.priority;
  taskForm.status.value = task.status;
  taskForm.deadline.value = task.deadline ? new Date(task.deadline).toISOString().slice(0, 16) : "";
};

const resetTaskForm = () => {
  taskForm.reset();
  taskForm.taskId.value = "";
  taskForm.priority.value = "medium";
  taskForm.status.value = "todo";
};

const renderSummary = (summary) => {
  const cards = [
    { label: "Total", value: summary.total },
    { label: "Done", value: summary.byStatus.done },
    { label: "In Progress", value: summary.byStatus["in-progress"] },
    { label: "Todo", value: summary.byStatus.todo },
    { label: "Overdue", value: summary.overdue },
    { label: "Due Soon", value: summary.dueSoon },
    { label: "Completion", value: `${summary.completionRate}%` },
  ];

  summaryCards.innerHTML = cards
    .map(
      (card) => `
      <article class="stat-card">
        <span>${card.label}</span>
        <strong>${card.value}</strong>
      </article>
    `
    )
    .join("");
};

const renderTasks = (tasks) => {
  if (!tasks.length) {
    taskList.innerHTML = "<p class=\"task-meta\">No tasks match your filters.</p>";
    return;
  }

  taskList.innerHTML = tasks
    .map(
      (task) => `
      <article class="task-item">
        <div>
          <h4>${task.title}</h4>
          <p>${task.description || "No description"}</p>
          <p class="task-meta">
            Status: ${task.status} | Priority: ${task.priority} | Deadline: ${formatDate(task.deadline)}
          </p>
          ${task.owner ? `<p class="task-meta">Owner: ${task.owner.name} (${task.owner.email})</p>` : ""}
        </div>
        <div class="task-actions">
          <button class="btn secondary" data-action="edit" data-id="${task._id}">Edit</button>
          <button class="btn ghost" data-action="delete" data-id="${task._id}">Delete</button>
        </div>
      </article>
    `
    )
    .join("");
};

const renderReminders = (reminders) => {
  reminderList.innerHTML = reminders.length
    ? reminders
        .map(
          (task) => `<li>${task.title} | ${formatDate(task.deadline)} | ${task.priority.toUpperCase()}</li>`
        )
        .join("")
    : "<li>No upcoming reminders.</li>";
};

const loadDashboard = async () => {
  const params = new URLSearchParams();
  if (filterStatus.value) {
    params.set("status", filterStatus.value);
  }
  if (filterPriority.value) {
    params.set("priority", filterPriority.value);
  }
  if (filterSearch.value.trim()) {
    params.set("search", filterSearch.value.trim());
  }

  if (state.user?.role === "admin") {
    params.set("all", "true");
  }

  const query = params.toString() ? `?${params.toString()}` : "";

  const [tasks, summary, reminders] = await Promise.all([
    apiRequest(`/api/tasks${query}`),
    apiRequest(`/api/dashboard/summary${query}`),
    apiRequest(`/api/dashboard/reminders${query}`),
  ]);

  renderTasks(tasks);
  renderSummary(summary);
  renderReminders(reminders);
};

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const payload = {
      email: loginForm.email.value.trim(),
      password: loginForm.password.value,
    };

    const data = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    persistAuth(data.token, data.user);
    welcome.textContent = `Welcome, ${data.user.name}`;
    roleChip.textContent = data.user.role;
    setAppView(true);
    setMessage(authMessage, "Logged in successfully", false);
    await loadDashboard();
  } catch (error) {
    setMessage(authMessage, error.message);
  }
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const payload = {
      name: registerForm.name.value.trim(),
      email: registerForm.email.value.trim(),
      password: registerForm.password.value,
    };

    const data = await apiRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    persistAuth(data.token, data.user);
    welcome.textContent = `Welcome, ${data.user.name}`;
    roleChip.textContent = data.user.role;
    setAppView(true);
    setMessage(authMessage, "Account created successfully", false);
    await loadDashboard();
  } catch (error) {
    setMessage(authMessage, error.message);
  }
});

taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  dashboardMessage.textContent = "";

  const isEdit = Boolean(taskForm.taskId.value);
  const taskId = taskForm.taskId.value;

  const payload = {
    title: taskForm.title.value.trim(),
    description: taskForm.description.value.trim(),
    priority: taskForm.priority.value,
    status: taskForm.status.value,
    deadline: taskForm.deadline.value ? new Date(taskForm.deadline.value).toISOString() : null,
  };

  try {
    await apiRequest(isEdit ? `/api/tasks/${taskId}` : "/api/tasks", {
      method: isEdit ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });

    setMessage(dashboardMessage, isEdit ? "Task updated" : "Task created", false);
    resetTaskForm();
    await loadDashboard();
  } catch (error) {
    setMessage(dashboardMessage, error.message);
  }
});

resetTaskButton.addEventListener("click", () => {
  resetTaskForm();
});

logoutButton.addEventListener("click", () => {
  clearAuth();
  setAppView(false);
  setAuthView("login");
  resetTaskForm();
});

applyFiltersButton.addEventListener("click", async () => {
  try {
    await loadDashboard();
  } catch (error) {
    setMessage(dashboardMessage, error.message);
  }
});

taskList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }

  const { action, id } = button.dataset;

  try {
    if (action === "delete") {
      await apiRequest(`/api/tasks/${id}`, { method: "DELETE" });
      setMessage(dashboardMessage, "Task deleted", false);
      await loadDashboard();
      return;
    }

    if (action === "edit") {
      const tasks = await apiRequest("/api/tasks");
      const task = tasks.find((item) => item._id === id);
      if (task) {
        taskToForm(task);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  } catch (error) {
    setMessage(dashboardMessage, error.message);
  }
});

showLoginButton.addEventListener("click", () => setAuthView("login"));
showRegisterButton.addEventListener("click", () => setAuthView("register"));

const bootstrap = async () => {
  setAuthView("login");

  if (!state.token || !state.user) {
    setAppView(false);
    return;
  }

  try {
    const data = await apiRequest("/api/auth/me");
    state.user = data.user;
    localStorage.setItem(userKey, JSON.stringify(data.user));

    welcome.textContent = `Welcome, ${data.user.name}`;
    roleChip.textContent = data.user.role;
    setAppView(true);
    await loadDashboard();
  } catch (_error) {
    clearAuth();
    setAppView(false);
  }
};

bootstrap();
