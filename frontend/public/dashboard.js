const token = sessionStorage.getItem("kapok_token");
const savedName = sessionStorage.getItem("kapok_user_name");

if (!token) {
  window.location.href = "/app/";
}

document.querySelector("#dashboard-greeting").textContent =
  savedName ? `Halo, ${savedName}` : "Halo";

document.querySelector("#dashboard-logout").addEventListener("click", () => {
  sessionStorage.clear();
  window.location.href = "/app/";
});
