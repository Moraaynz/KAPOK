const express = require("express");
const authenticateToken = require("../middleware/authMiddleware");
const { readStore, writeStore, nextId } = require("../utils/jsonStore");

const router = express.Router();
router.use(authenticateToken);

const allowedStatuses = ["To Do", "In Progress", "Done"];

function canAccess(store, workspaceId, userId) {
  const workspace = store.workspaces.find((item) => item.id === workspaceId);
  return Boolean(workspace && (
    workspace.owner_id === userId ||
    store.workspace_members.some(
      (member) => member.workspace_id === workspaceId && member.user_id === userId
    )
  ));
}

function validDate(value) {
  return value === null || (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

router.get("/:workspaceId/tasks", (req, res) => {
  const workspaceId = Number(req.params.workspaceId);
  const store = readStore();
  if (!canAccess(store, workspaceId, req.userId)) {
    return res.status(403).json({ error: "Kamu tidak memiliki akses ke workspace ini" });
  }

  const tasks = store.tasks
    .filter((task) => task.workspace_id === workspaceId)
    .sort((a, b) => a.title.localeCompare(b.title));
  return res.status(200).json({ tasks });
});

router.post("/:workspaceId/tasks", (req, res) => {
  const workspaceId = Number(req.params.workspaceId);
  const store = readStore();
  if (!canAccess(store, workspaceId, req.userId)) {
    return res.status(403).json({ error: "Kamu tidak memiliki akses ke workspace ini" });
  }

  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const description =
    typeof req.body?.description === "string" ? req.body.description.trim() : null;
  const status = req.body?.status || "To Do";
  const dueDate = req.body?.due_date ?? null;

  if (!title || title.length > 150) {
    return res.status(400).json({ error: "Judul tugas harus berisi 1 sampai 150 karakter" });
  }
  if (description && description.length > 2000) {
    return res.status(400).json({ error: "Deskripsi tugas maksimal 2000 karakter" });
  }
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: "Status tugas tidak valid" });
  }
  if (!validDate(dueDate)) {
    return res.status(400).json({ error: "Format due_date harus YYYY-MM-DD" });
  }

  const task = {
    id: nextId(store.tasks),
    workspace_id: workspaceId,
    title,
    description,
    status,
    due_date: dueDate,
    created_by: req.userId,
    assignee_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  store.tasks.push(task);
  writeStore(store);
  return res.status(201).json({ message: "Tugas berhasil dibuat", task });
});

router.patch("/:workspaceId/tasks/:taskId", (req, res) => {
  const workspaceId = Number(req.params.workspaceId);
  const taskId = Number(req.params.taskId);
  const store = readStore();

  if (!canAccess(store, workspaceId, req.userId)) {
    return res.status(403).json({ error: "Kamu tidak memiliki akses ke workspace ini" });
  }

  const task = store.tasks.find(
    (item) => item.id === taskId && item.workspace_id === workspaceId
  );
  if (!task) {
    return res.status(404).json({ error: "Tugas tidak ditemukan" });
  }

  if (req.body?.status !== undefined) {
    if (!allowedStatuses.includes(req.body.status)) {
      return res.status(400).json({ error: "Status tugas tidak valid" });
    }
    task.status = req.body.status;
  }
  if (req.body?.title !== undefined) {
    const title = String(req.body.title).trim();
    if (!title || title.length > 150) {
      return res.status(400).json({ error: "Judul tugas harus berisi 1 sampai 150 karakter" });
    }
    task.title = title;
  }
  if (req.body?.description !== undefined) {
    task.description =
      req.body.description === null ? null : String(req.body.description).trim();
  }
  if (req.body?.due_date !== undefined) {
    if (!validDate(req.body.due_date)) {
      return res.status(400).json({ error: "Format due_date harus YYYY-MM-DD" });
    }
    task.due_date = req.body.due_date;
  }

  task.updated_at = new Date().toISOString();
  writeStore(store);
  return res.status(200).json({ message: "Tugas berhasil diperbarui", task });
});

router.delete("/:workspaceId/tasks/:taskId", (req, res) => {
  const workspaceId = Number(req.params.workspaceId);
  const taskId = Number(req.params.taskId);
  const store = readStore();

  if (!canAccess(store, workspaceId, req.userId)) {
    return res.status(403).json({ error: "Kamu tidak memiliki akses ke workspace ini" });
  }

  const index = store.tasks.findIndex(
    (item) => item.id === taskId && item.workspace_id === workspaceId
  );
  if (index === -1) {
    return res.status(404).json({ error: "Tugas tidak ditemukan" });
  }

  store.tasks.splice(index, 1);
  writeStore(store);
  return res.status(200).json({ message: "Tugas berhasil dihapus" });
});

module.exports = router;
