const express = require("express");
const authenticateToken = require("../middleware/authMiddleware");
const { readStore, writeStore, nextId } = require("../utils/jsonStore");

const router = express.Router();
router.use(authenticateToken);

function canAccess(store, workspaceId, userId) {
  const workspace = store.workspaces.find((item) => item.id === workspaceId);
  if (!workspace) return false;
  return workspace.owner_id === userId ||
    store.workspace_members.some(
      (member) => member.workspace_id === workspaceId && member.user_id === userId
    );
}

router.get("/", (req, res) => {
  const store = readStore();
  const workspaces = store.workspaces.filter(
    (workspace) =>
      workspace.owner_id === req.userId ||
      store.workspace_members.some(
        (member) =>
          member.workspace_id === workspace.id && member.user_id === req.userId
      )
  );
  return res.status(200).json({ workspaces });
});

router.post("/", (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const description =
    typeof req.body?.description === "string" ? req.body.description.trim() : null;

  if (!name || name.length > 100) {
    return res.status(400).json({ error: "Nama workspace harus berisi 1 sampai 100 karakter" });
  }
  if (description && description.length > 1000) {
    return res.status(400).json({ error: "Deskripsi maksimal 1000 karakter" });
  }

  const store = readStore();
  const workspace = {
    id: nextId(store.workspaces),
    name,
    description,
    owner_id: req.userId,
    created_at: new Date().toISOString(),
  };
  store.workspaces.push(workspace);
  writeStore(store);
  return res.status(201).json({ message: "Workspace berhasil dibuat", workspace });
});

router.get("/:workspaceId/members", (req, res) => {
  const workspaceId = Number(req.params.workspaceId);
  const store = readStore();

  if (!canAccess(store, workspaceId, req.userId)) {
    return res.status(403).json({ error: "Kamu tidak memiliki akses ke workspace ini" });
  }

  const members = store.workspace_members
    .filter((member) => member.workspace_id === workspaceId)
    .map((member) => {
      const user = store.users.find((item) => item.id === member.user_id);
      return user
        ? { id: user.id, name: user.name, email: user.email, joined_at: member.joined_at }
        : null;
    })
    .filter(Boolean);

  return res.status(200).json({ members });
});

router.post("/:workspaceId/members", (req, res) => {
  const workspaceId = Number(req.params.workspaceId);
  const email =
    typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const store = readStore();
  const workspace = store.workspaces.find((item) => item.id === workspaceId);

  if (!workspace) {
    return res.status(404).json({ error: "Workspace tidak ditemukan" });
  }
  if (workspace.owner_id !== req.userId) {
    return res.status(403).json({ error: "Hanya pemilik workspace yang dapat menambah anggota" });
  }

  const user = store.users.find((item) => item.email === email);
  if (!user) {
    return res.status(404).json({ error: "Pengguna dengan email tersebut tidak ditemukan" });
  }
  if (user.id === workspace.owner_id) {
    return res.status(409).json({ error: "Pemilik sudah menjadi anggota workspace" });
  }
  if (!store.workspace_members.some(
    (member) => member.workspace_id === workspaceId && member.user_id === user.id
  )) {
    store.workspace_members.push({
      workspace_id: workspaceId,
      user_id: user.id,
      joined_at: new Date().toISOString(),
    });
    writeStore(store);
  }

  return res.status(201).json({
    message: "Anggota berhasil ditambahkan",
    member: { id: user.id, name: user.name, email: user.email },
  });
});

module.exports = router;
