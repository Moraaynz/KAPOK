const token = sessionStorage.getItem("kapok_token");
const message = document.querySelector("#workspaces-message");
const form = document.querySelector("#workspace-form");
const list = document.querySelector("#workspace-list");
const pendingTaskList = document.querySelector("#pending-task-list");

if (!token) window.location.href = "/app/";

function showMessage(text, type = "") {
  message.textContent = text;
  message.className = `form-message ${type}`.trim();
  message.hidden = false;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Permintaan tidak berhasil.");
  return result;
}

async function loadWorkspaces() {
  const result = await requestJson("/api/workspaces");
  list.replaceChildren();

  await loadPendingTasks(result.workspaces);

  if (result.workspaces.length === 0) {
    const empty = document.createElement("p");
    empty.className = "workspace-empty";
    empty.textContent = "Belum ada workspace.";
    list.append(empty);
    return;
  }

  for (const workspace of result.workspaces) {
    const card = document.createElement("article");
    const title = document.createElement("h3");
    const description = document.createElement("p");
    const openButton = document.createElement("button");

    card.className = "workspace-card";
    title.textContent = workspace.name;
    description.textContent = workspace.description || "Belum ada deskripsi.";
    openButton.className = "button-primary";
    openButton.type = "button";
    openButton.textContent = "Buka workspace";
    openButton.addEventListener("click", () => {
      sessionStorage.setItem("kapok_workspace_id", String(workspace.id));
      sessionStorage.setItem("kapok_workspace_name", workspace.name);
      window.location.href = "/app/workspace.html";
    });
    card.append(title, description, openButton);
    list.append(card);
  }
}

async function loadPendingTasks(workspaces) {
  const taskResults = await Promise.all(
    workspaces.map(async (workspace) => {
      const result = await requestJson(
        `/api/workspaces/${workspace.id}/tasks`
      );

      return result.tasks
        .filter((task) => task.status !== "Done")
        .map((task) => ({
          ...task,
          workspaceName: workspace.name,
        }));
    })
  );
  const pendingTasks = taskResults.flat();

  pendingTaskList.replaceChildren();

  if (pendingTasks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "workspace-empty";
    empty.textContent = "Tidak ada tugas yang belum selesai.";
    pendingTaskList.append(empty);
    return;
  }

  for (const task of pendingTasks) {
    const card = document.createElement("article");
    const title = document.createElement("h3");
    const workspaceName = document.createElement("p");
    const status = document.createElement("span");

    card.className = "pending-task-card";
    title.textContent = task.title;
    workspaceName.textContent = `Workspace: ${task.workspaceName}`;
    status.className = "task-status-badge";
    status.textContent = task.status;
    card.append(title, workspaceName, status);
    pendingTaskList.append(card);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const formData = Object.fromEntries(new FormData(form));
    await requestJson("/api/workspaces", {
      method: "POST",
      body: JSON.stringify(formData),
    });
    form.reset();
    showMessage("Workspace berhasil dibuat.", "is-success");
    await loadWorkspaces();
  } catch (error) {
    showMessage(error.message, "is-error");
  }
});

document.querySelector("#workspaces-logout").addEventListener("click", () => {
  sessionStorage.clear();
  window.location.href = "/app/";
});

loadWorkspaces().catch((error) => showMessage(error.message, "is-error"));
