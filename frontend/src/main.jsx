import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import Admin from "./admin/Admin.jsx";
import "./styles.css";
import "./admin/admin.css";
import "./studio/studio.css";
createRoot(document.getElementById("root")).render(
  <React.StrictMode>{location.pathname.startsWith("/admin")?<Admin/>:<App/>}</React.StrictMode>
);
