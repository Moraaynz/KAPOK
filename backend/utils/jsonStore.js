const fs = require("fs");
const path = require("path");

const storePath = path.join(__dirname, "../data/store.json");

function readStore() {
  if (!fs.existsSync(storePath)) {
    return {
      users: [],
      workspaces: [],
      workspace_members: [],
      tasks: [],
      milestones: [],
    };
  }

  return JSON.parse(fs.readFileSync(storePath, "utf8"));
}

function writeStore(store) {
  fs.writeFileSync(storePath, JSON.stringify(store, null, 2), "utf8");
}

function nextId(items) {
  return items.reduce((highest, item) => Math.max(highest, item.id), 0) + 1;
}

module.exports = { readStore, writeStore, nextId };
