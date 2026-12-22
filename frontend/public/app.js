const authTitle = document.querySelector("#auth-title");
const authDescription = document.querySelector("#auth-description");
const authMessage = document.querySelector("#auth-message");
const authTabs = document.querySelector(".auth-tabs");
const loginTab = document.querySelector("#login-tab");
const registerTab = document.querySelector("#register-tab");
const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");
const profilePanel = document.querySelector("#profile-panel");
const profileName = document.querySelector("#profile-name");
const profileEmail = document.querySelector("#profile-email");
const logoutButton = document.querySelector("#logout-button");
const workspaceForm = document.querySelector("#workspace-form");
const workspaceMessage = document.querySelector("#workspace-message");
const workspaceList = document.querySelector("#workspace-list");
const taskSection = document.querySelector(".task-section");
const selectedWorkspaceName = document.querySelector("#selected-workspace-name");
const taskForm = document.querySelector("#task-form");
const taskMessage = document.querySelector("#task-message");
const taskList = document.querySelector("#task-list");
const milestoneSection = document.querySelector(".milestone-section");
const milestoneForm = document.querySelector("#milestone-form");
const milestoneMessage = document.querySelector("#milestone-message");
const milestoneList = document.querySelector("#milestone-list");

let authToken = sessionStorage.getItem("kapok_token");
let currentUserId = null;
let selectedWorkspaceId = null;

function showMessage(message, type = "", target = authMessage) {
  target.textContent = message;
  target.className = `form-message ${type}`.trim();
  target.hidden = false;
}

function setMode(mode) {
  const isLogin = mode === "login";

  authTitle.textContent = isLogin ? "Masuk ke akun" : "Buat akun KAPOK";
  authDescription.hidden = false;
  loginTab.classList.toggle("active", isLogin);
  loginTab.setAttribute("aria-pressed", String(isLogin));
  registerTab.classList.toggle("active", !isLogin);
  registerTab.setAttribute("aria-pressed", String(!isLogin));
  loginForm.hidden = !isLogin;
  registerForm.hidden = isLogin;
  profilePanel.hidden = true;
  authTabs.hidden = false;
  authMessage.hidden = true;
  workspaceMessage.hidden = true;
  taskSection.hidden = true;
  milestoneSection.hidden = true;
}

async function requestJson(url, options = {}) {
  const headers = {
    Accept: "application/json",
    ...options.headers,
  };

  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, { ...options, headers });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Permintaan tidak berhasil.");
  }

  return result;
}

async function handleFormSubmit(form, action, messageElement = authMessage) {
  const button = form.querySelector('button[type="submit"]');
  const originalText = button.textContent;

  button.disabled = true;
  button.textContent = "Memproses...";

  try {
    await action();
  } catch (error) {
    showMessage(error.message, "is-error", messageElement);
    console.error("Permintaan form gagal:", error);
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

function renderWorkspaces(workspaces) {
  workspaceList.replaceChildren();

  if (workspaces.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "workspace-empty";
    emptyMessage.textContent = "Belum ada workspace. Buat workspace pertama kamu.";
    workspaceList.append(emptyMessage);
    return;
  }

  for (const workspace of workspaces) {
    const card = document.createElement("article");
    const name = document.createElement("h5");
    const description = document.createElement("p");
    const role = document.createElement("span");

    card.className = "workspace-card";
    name.textContent = workspace.name;
    description.textContent = workspace.description || "Belum ada deskripsi.";
    role.className = "workspace-role";
    role.textContent = workspace.owner_id === currentUserId ? "Pemilik" : "Anggota";
    const actions = document.createElement("div");
    const openButton = document.createElement("button");
    actions.className = "workspace-card-actions";
    openButton.className = "button-secondary";
    openButton.type = "button";
    openButton.textContent = "Buka workspace";
    openButton.addEventListener("click", () => {
      sessionStorage.setItem("kapok_workspace_id", String(workspace.id));
      sessionStorage.setItem("kapok_workspace_name", workspace.name);
      window.location.href = "/app/workspace.html";
    });
    actions.append(openButton);
    card.append(name, description, role, actions);
    workspaceList.append(card);
  }
}

async function loadWorkspaces() {
  const result = await requestJson("/api/workspaces", {
    headers: { Authorization: `Bearer ${authToken}` },
  });

  renderWorkspaces(result.workspaces);
}

async function loadTasks() {
  if (!selectedWorkspaceId) return;

  const result = await requestJson(
    `/api/workspaces/${selectedWorkspaceId}/tasks`,
    { headers: { Authorization: `Bearer ${authToken}` } }
  );

  renderTasks(result.tasks);
}

async function loadMilestones() {
  if (!selectedWorkspaceId) return;

  const result = await requestJson(
    `/api/workspaces/${selectedWorkspaceId}/milestones`,
    { headers: { Authorization: `Bearer ${authToken}` } }
  );

  renderMilestones(result.milestones);
}

function renderMilestones(milestones) {
  milestoneList.replaceChildren();

  if (milestones.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "workspace-empty";
    emptyMessage.textContent = "Belum ada milestone di workspace ini.";
    milestoneList.append(emptyMessage);
    return;
  }

  for (const milestone of milestones) {
    const card = document.createElement("article");
    const name = document.createElement("h5");
    const description = document.createElement("p");
    const targetDate = document.createElement("p");
    const actions = document.createElement("div");
    const statusSelect = document.createElement("select");
    const deleteButton = document.createElement("button");

    card.className = "milestone-card";
    name.textContent = milestone.name;
    description.textContent = milestone.description || "Belum ada deskripsi.";
    targetDate.textContent = milestone.target_date
      ? `Target: ${milestone.target_date}`
      : "Target: Tidak ditentukan";

    for (const status of ["Planned", "Achieved"]) {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      option.selected = milestone.status === status;
      statusSelect.append(option);
    }
    statusSelect.className = "milestone-status-select";
    statusSelect.setAttribute("aria-label", `Status milestone ${milestone.name}`);

    statusSelect.addEventListener("change", async () => {
      try {
        await requestJson(
          `/api/workspaces/${selectedWorkspaceId}/milestones/${milestone.id}`,
          {
            method: "PATCH",
            headers: { Authorization: `Bearer ${authToken}` },
            body: JSON.stringify({ status: statusSelect.value }),
          }
        );
        await loadMilestones();
        showMessage("Status milestone berhasil diperbarui.", "is-success", milestoneMessage);
      } catch (error) {
        showMessage(error.message, "is-error", milestoneMessage);
      }
    });

    deleteButton.className = "button-secondary";
    deleteButton.type = "button";
    deleteButton.textContent = "Hapus";
    deleteButton.addEventListener("click", async () => {
      if (!window.confirm(`Hapus milestone "${milestone.name}"?`)) return;

      try {
        await requestJson(
          `/api/workspaces/${selectedWorkspaceId}/milestones/${milestone.id}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${authToken}` },
          }
        );
        await loadMilestones();
        showMessage("Milestone berhasil dihapus.", "is-success", milestoneMessage);
      } catch (error) {
        showMessage(error.message, "is-error", milestoneMessage);
      }
    });

    actions.className = "milestone-card-actions";
    actions.append(statusSelect, deleteButton);
    card.append(name, description, targetDate, actions);
    milestoneList.append(card);
  }
}

async function openWorkspace(workspace) {
  selectedWorkspaceId = workspace.id;
  selectedWorkspaceName.textContent = workspace.name;
  taskSection.hidden = false;
  milestoneSection.hidden = false;
  taskMessage.hidden = true;
  milestoneMessage.hidden = true;

  try {
    await loadTasks();
  } catch (error) {
    showMessage(error.message, "is-error", taskMessage);
  }

  try {
    await loadMilestones();
  } catch (error) {
    showMessage(error.message, "is-error", milestoneMessage);
  }
}

function renderTasks(tasks) {
  taskList.replaceChildren();

  if (tasks.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "workspace-empty";
    emptyMessage.textContent = "Belum ada tugas di workspace ini.";
    taskList.append(emptyMessage);
    return;
  }

  for (const task of tasks) {
    const card = document.createElement("article");
    const title = document.createElement("h5");
    const description = document.createElement("p");
    const deadline = document.createElement("p");
    const actions = document.createElement("div");
    const statusSelect = document.createElement("select");
    const deleteButton = document.createElement("button");

    card.className = "task-card";
    title.textContent = task.title;
    description.textContent = task.description || "Belum ada deskripsi.";
    deadline.textContent = task.due_date
      ? `Deadline: ${task.due_date}`
      : "Deadline: Tidak ditentukan";

    for (const status of ["To Do", "In Progress", "Done"]) {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      option.selected = task.status === status;
      statusSelect.append(option);
    }
    statusSelect.className = "task-status-select";
    statusSelect.setAttribute("aria-label", `Status tugas ${task.title}`);

    statusSelect.addEventListener("change", async () => {
      try {
        await requestJson(
          `/api/workspaces/${selectedWorkspaceId}/tasks/${task.id}`,
          {
            method: "PATCH",
            headers: { Authorization: `Bearer ${authToken}` },
            body: JSON.stringify({ status: statusSelect.value }),
          }
        );
        await loadTasks();
        showMessage("Status tugas berhasil diperbarui.", "is-success", taskMessage);
      } catch (error) {
        showMessage(error.message, "is-error", taskMessage);
      }
    });

    deleteButton.className = "button-secondary";
    deleteButton.type = "button";
    deleteButton.textContent = "Hapus";
    deleteButton.addEventListener("click", async () => {
      if (!window.confirm(`Hapus tugas "${task.title}"?`)) return;

      try {
        await requestJson(
          `/api/workspaces/${selectedWorkspaceId}/tasks/${task.id}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${authToken}` },
          }
        );
        await loadTasks();
        showMessage("Tugas berhasil dihapus.", "is-success", taskMessage);
      } catch (error) {
        showMessage(error.message, "is-error", taskMessage);
      }
    });

    actions.className = "task-card-actions";
    actions.append(statusSelect, deleteButton);
    card.append(title, description, deadline, actions);
    taskList.append(card);
  }
}

loginTab.addEventListener("click", () => setMode("login"));
registerTab.addEventListener("click", () => setMode("register"));

registerForm.addEventListener("submit", (event) => {
  event.preventDefault();

  handleFormSubmit(registerForm, async () => {
    const formData = Object.fromEntries(new FormData(registerForm));
    const result = await requestJson("/api/users", {
      method: "POST",
      body: JSON.stringify(formData),
    });

    registerForm.reset();
    setMode("login");
    loginForm.elements.email.value = formData.email;
    showMessage(result.message, "is-success");
  });
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  handleFormSubmit(loginForm, async () => {
    const formData = Object.fromEntries(new FormData(loginForm));
    const result = await requestJson("/api/users/login", {
      method: "POST",
      body: JSON.stringify(formData),
    });

    const token = result.token;
    const profile = await requestJson("/api/users/me", {
      headers: { Authorization: `Bearer ${token}` },
    });

    authToken = token;
    sessionStorage.setItem("kapok_token", token);
    sessionStorage.setItem("kapok_user_name", profile.user.name);
    window.location.href = "/app/dashboard.html";
  });
});

workspaceForm.addEventListener("submit", (event) => {
  event.preventDefault();

  handleFormSubmit(
    workspaceForm,
    async () => {
      const formData = Object.fromEntries(new FormData(workspaceForm));
      const result = await requestJson("/api/workspaces", {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}` },
        body: JSON.stringify(formData),
      });

      workspaceForm.reset();
      showMessage(result.message, "is-success", workspaceMessage);
      await loadWorkspaces();
    },
    workspaceMessage
  );
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  handleFormSubmit(
    taskForm,
    async () => {
      const formData = Object.fromEntries(new FormData(taskForm));
      const payload = {
        title: formData.title,
        description: formData.description,
        status: formData.status,
        due_date: formData.due_date || null,
      };
      const result = await requestJson(
        `/api/workspaces/${selectedWorkspaceId}/tasks`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${authToken}` },
          body: JSON.stringify(payload),
        }
      );

      taskForm.reset();
      showMessage(result.message, "is-success", taskMessage);
      await loadTasks();
    },
    taskMessage
  );
});

milestoneForm.addEventListener("submit", (event) => {
  event.preventDefault();

  handleFormSubmit(
    milestoneForm,
    async () => {
      const formData = Object.fromEntries(new FormData(milestoneForm));
      const payload = {
        name: formData.name,
        description: formData.description,
        target_date: formData.target_date || null,
        status: formData.status,
      };
      const result = await requestJson(
        `/api/workspaces/${selectedWorkspaceId}/milestones`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${authToken}` },
          body: JSON.stringify(payload),
        }
      );

      milestoneForm.reset();
      showMessage(result.message, "is-success", milestoneMessage);
      await loadMilestones();
    },
    milestoneMessage
  );
});

logoutButton.addEventListener("click", () => {
  authToken = null;
  sessionStorage.removeItem("kapok_token");
  currentUserId = null;
  selectedWorkspaceId = null;
  workspaceForm.reset();
  taskForm.reset();
  milestoneForm.reset();
  workspaceList.replaceChildren();
  taskList.replaceChildren();
  milestoneList.replaceChildren();
  taskSection.hidden = true;
  milestoneSection.hidden = true;
  setMode("login");
  showMessage("Kamu sudah keluar.", "is-success");
});

setMode("login");
