const token = sessionStorage.getItem("kapok_token");
const workspaceId = sessionStorage.getItem("kapok_workspace_id");
const storedWorkspaceName = sessionStorage.getItem("kapok_workspace_name");

const workspaceName = document.querySelector("#workspace-name");
const workspaceDescription = document.querySelector("#workspace-description");
const pageMessage = document.querySelector("#workspace-page-message");
const taskForm = document.querySelector("#task-form");
const taskList = document.querySelector("#task-list");
const milestoneForm = document.querySelector("#milestone-form");
const milestoneList = document.querySelector("#milestone-list");
const logoutButton = document.querySelector("#workspace-logout");
const memberForm = document.querySelector("#member-form");
const memberList = document.querySelector("#member-list");

if (!token || !workspaceId) {
  window.location.href = "/app/";
}

workspaceName.textContent = storedWorkspaceName || "Workspace";

function showMessage(message, type = "") {
  pageMessage.textContent = message;
  pageMessage.className = `form-message ${type}`.trim();
  pageMessage.hidden = false;
}

async function requestJson(url, options = {}) {
  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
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

async function loadWorkspace() {
  const result = await requestJson("/api/workspaces");
  const workspace = result.workspaces.find(
    (item) => String(item.id) === String(workspaceId)
  );

  if (!workspace) {
    throw new Error("Workspace tidak ditemukan atau kamu tidak memiliki akses.");
  }

  workspaceName.textContent = workspace.name;
  workspaceDescription.textContent = workspace.description || "Belum ada deskripsi.";
}

function renderTasks(tasks) {
  taskList.replaceChildren();

  if (tasks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "workspace-empty";
    empty.textContent = "Belum ada tugas.";
    taskList.append(empty);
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
    statusSelect.addEventListener("change", async () => {
      await updateTask(task.id, { status: statusSelect.value });
    });

    deleteButton.className = "button-secondary";
    deleteButton.type = "button";
    deleteButton.textContent = "Hapus";
    deleteButton.addEventListener("click", async () => {
      if (!window.confirm(`Hapus tugas "${task.title}"?`)) return;
      await deleteTask(task.id);
    });

    actions.className = "task-card-actions";
    actions.append(statusSelect, deleteButton);
    card.append(title, description, deadline, actions);
    taskList.append(card);
  }
}

async function loadTasks() {
  const result = await requestJson(
    `/api/workspaces/${workspaceId}/tasks`
  );
  renderTasks(result.tasks);
}

async function updateTask(taskId, payload) {
  try {
    await requestJson(
      `/api/workspaces/${workspaceId}/tasks/${taskId}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    );
    await loadTasks();
    showMessage("Status tugas berhasil diperbarui.", "is-success");
  } catch (error) {
    showMessage(error.message, "is-error");
  }
}

async function deleteTask(taskId) {
  try {
    await requestJson(
      `/api/workspaces/${workspaceId}/tasks/${taskId}`,
      { method: "DELETE" }
    );
    await loadTasks();
    showMessage("Tugas berhasil dihapus.", "is-success");
  } catch (error) {
    showMessage(error.message, "is-error");
  }
}

function renderMilestones(milestones) {
  milestoneList.replaceChildren();

  if (milestones.length === 0) {
    const empty = document.createElement("p");
    empty.className = "workspace-empty";
    empty.textContent = "Belum ada milestone.";
    milestoneList.append(empty);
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
    statusSelect.addEventListener("change", async () => {
      await updateMilestone(milestone.id, { status: statusSelect.value });
    });

    deleteButton.className = "button-secondary";
    deleteButton.type = "button";
    deleteButton.textContent = "Hapus";
    deleteButton.addEventListener("click", async () => {
      if (!window.confirm(`Hapus milestone "${milestone.name}"?`)) return;
      await deleteMilestone(milestone.id);
    });

    actions.className = "milestone-card-actions";
    actions.append(statusSelect, deleteButton);
    card.append(name, description, targetDate, actions);
    milestoneList.append(card);
  }
}

async function loadMilestones() {
  const result = await requestJson(
    `/api/workspaces/${workspaceId}/milestones`
  );
  renderMilestones(result.milestones);
}

function renderMembers(members) {
  memberList.replaceChildren();

  if (members.length === 0) {
    const empty = document.createElement("p");
    empty.className = "workspace-empty";
    empty.textContent = "Belum ada anggota tambahan.";
    memberList.append(empty);
    return;
  }

  for (const member of members) {
    const card = document.createElement("article");
    const name = document.createElement("h3");
    const email = document.createElement("p");

    card.className = "member-card";
    name.textContent = member.name;
    email.textContent = member.email;
    card.append(name, email);
    memberList.append(card);
  }
}

async function loadMembers() {
  const result = await requestJson(
    `/api/workspaces/${workspaceId}/members`
  );
  renderMembers(result.members);
}

async function updateMilestone(milestoneId, payload) {
  try {
    await requestJson(
      `/api/workspaces/${workspaceId}/milestones/${milestoneId}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    );
    await loadMilestones();
    showMessage("Status milestone berhasil diperbarui.", "is-success");
  } catch (error) {
    showMessage(error.message, "is-error");
  }
}

async function deleteMilestone(milestoneId) {
  try {
    await requestJson(
      `/api/workspaces/${workspaceId}/milestones/${milestoneId}`,
      { method: "DELETE" }
    );
    await loadMilestones();
    showMessage("Milestone berhasil dihapus.", "is-success");
  } catch (error) {
    showMessage(error.message, "is-error");
  }
}

taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const formData = Object.fromEntries(new FormData(taskForm));
    await requestJson(
      `/api/workspaces/${workspaceId}/tasks`,
      {
        method: "POST",
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          status: formData.status,
          due_date: formData.due_date || null,
        }),
      }
    );
    taskForm.reset();
    await loadTasks();
    showMessage("Tugas berhasil ditambahkan.", "is-success");
  } catch (error) {
    showMessage(error.message, "is-error");
  }
});

milestoneForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const formData = Object.fromEntries(new FormData(milestoneForm));
    await requestJson(
      `/api/workspaces/${workspaceId}/milestones`,
      {
        method: "POST",
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          target_date: formData.target_date || null,
          status: formData.status,
        }),
      }
    );
    milestoneForm.reset();
    await loadMilestones();
    showMessage("Milestone berhasil ditambahkan.", "is-success");
  } catch (error) {
    showMessage(error.message, "is-error");
  }
});

memberForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const formData = Object.fromEntries(new FormData(memberForm));
    const result = await requestJson(
      `/api/workspaces/${workspaceId}/members`,
      {
        method: "POST",
        body: JSON.stringify({ email: formData.email }),
      }
    );
    memberForm.reset();
    await loadMembers();
    showMessage(result.message, "is-success");
  } catch (error) {
    showMessage(error.message, "is-error");
  }
});

logoutButton.addEventListener("click", () => {
  sessionStorage.removeItem("kapok_token");
  sessionStorage.removeItem("kapok_workspace_id");
  sessionStorage.removeItem("kapok_workspace_name");
  window.location.href = "/app/";
});

async function initialize() {
  try {
    await loadWorkspace();
    await Promise.all([loadTasks(), loadMilestones(), loadMembers()]);
  } catch (error) {
    showMessage(error.message, "is-error");
  }
}

initialize();
