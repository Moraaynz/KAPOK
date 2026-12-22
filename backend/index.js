const express = require("express");
const path = require("path");
const userRoutes = require("./routes/userRoutes");
const workspaceRoutes = require("./routes/workspaceRoutes");
const taskRoutes = require("./routes/taskRoutes");
const milestoneRoutes = require("./routes/milestoneRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use("/app", express.static(path.join(__dirname, "../frontend/public")));

app.get("/", (req, res) => {
  res.redirect("/app/");
});

app.use("/api/users", userRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/workspaces", taskRoutes);
app.use("/api/workspaces", milestoneRoutes);

app.listen(PORT, () => {
  console.log(`Server KAPOK berjalan di http://localhost:${PORT}`);
  console.log("Penyimpanan menggunakan file data/store.json");
});
