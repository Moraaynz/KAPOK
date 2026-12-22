const express = require("express");
const authenticateToken = require("../middleware/authMiddleware");
const { readStore, writeStore, nextId } = require("../utils/jsonStore");

const router = express.Router();
router.use(authenticateToken);

const allowedStatuses = ["Planned", "Achieved"];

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

router.get("/:workspaceId/milestones", (req, res) => {
  const workspaceId = Number(req.params.workspaceId);
  const store = readStore();
  if (!canAccess(store, workspaceId, req.userId)) {
    return res.status(403).json({ error: "Kamu tidak memiliki akses ke workspace ini" });
  }

  const milestones = store.milestones.filter(
    (item) => item.workspace_id === workspaceId
  );
  return res.status(200).json({ milestones });
});

router.post("/:workspaceId/milestones", (req, res) => {
  const workspaceId = Number(req.params.workspaceId);
  const store = readStore();
  if (!canAccess(store, workspaceId, req.userId)) {
    return res.status(403).json({ error: "Kamu tidak memiliki akses ke workspace ini" });
  }

  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const description =
    typeof req.body?.description === "string" ? req.body.description.trim() : null;
  const targetDate = req.body?.target_date ?? null;
  const status = req.body?.status || "Planned";

  if (!name || name.length > 150) {
    return res.status(400).json({ error: "Nama milestone harus berisi 1 sampai 150 karakter" });
  }
  if (description && description.length > 2000) {
    return res.status(400).json({ error: "Deskripsi milestone maksimal 2000 karakter" });
  }
  if (!validDate(targetDate)) {
    return res.status(400).json({ error: "Format target_date harus YYYY-MM-DD" });
  }
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: "Status milestone tidak valid" });
  }

  const milestone = {
    id: nextId(store.milestones),
    workspace_id: workspaceId,
    name,
    description,
    target_date: targetDate,
    status,
    created_by: req.userId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  store.milestones.push(milestone);
  writeStore(store);
  return res.status(201).json({ message: "Milestone berhasil dibuat", milestone });
});

router.patch("/:workspaceId/milestones/:milestoneId", (req, res) => {
  const workspaceId = Number(req.params.workspaceId);
  const milestoneId = Number(req.params.milestoneId);
  const store = readStore();
  if (!canAccess(store, workspaceId, req.userId)) {
    return res.status(403).json({ error: "Kamu tidak memiliki akses ke workspace ini" });
  }

  const milestone = store.milestones.find(
    (item) => item.id === milestoneId && item.workspace_id === workspaceId
  );
  if (!milestone) {
    return res.status(404).json({ error: "Milestone tidak ditemukan" });
  }

  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name || name.length > 150) {
      return res.status(400).json({ error: "Nama milestone harus berisi 1 sampai 150 karakter" });
    }
    milestone.name = name;
  }
  if (req.body?.description !== undefined) {
    milestone.description =
      req.body.description === null ? null : String(req.body.description).trim();
  }
  if (req.body?.target_date !== undefined) {
    if (!validDate(req.body.target_date)) {
      return res.status(400).json({ error: "Format target_date harus YYYY-MM-DD" });
    }
    milestone.target_date = req.body.target_date;
  }
  if (req.body?.status !== undefined) {
    if (!allowedStatuses.includes(req.body.status)) {
      return res.status(400).json({ error: "Status milestone tidak valid" });
    }
    milestone.status = req.body.status;
  }

  milestone.updated_at = new Date().toISOString();
  writeStore(store);
  return res.status(200).json({ message: "Milestone berhasil diperbarui", milestone });
});

router.delete("/:workspaceId/milestones/:milestoneId", (req, res) => {
  const workspaceId = Number(req.params.workspaceId);
  const milestoneId = Number(req.params.milestoneId);
  const store = readStore();
  if (!canAccess(store, workspaceId, req.userId)) {
    return res.status(403).json({ error: "Kamu tidak memiliki akses ke workspace ini" });
  }

  const index = store.milestones.findIndex(
    (item) => item.id === milestoneId && item.workspace_id === workspaceId
  );
  if (index === -1) {
    return res.status(404).json({ error: "Milestone tidak ditemukan" });
  }

  store.milestones.splice(index, 1);
  writeStore(store);
  return res.status(200).json({ message: "Milestone berhasil dihapus" });
});

module.exports = router;
