import React,{lazy,Suspense} from "react";
import { createRoot } from "react-dom/client";
const App=lazy(()=>import("./App.jsx"));
const Admin=lazy(()=>import("./admin/Admin.jsx"));
const ClientPortal=lazy(()=>import("./next/ClientPortal.jsx"));
const FactorySite=lazy(()=>import("./factory/FactorySite.jsx"));
import "./styles.css";
import "./admin/admin.css";
import "./studio/studio.css";
import "./components/popup.css";
import "./studio/themes.css";
import "./next/next.css";
import "./factory/factory.css";
import "./responsive.css";
import {PopupProvider} from "./components/Popup.jsx";
createRoot(document.getElementById("root")).render(
  <React.StrictMode><PopupProvider><Suspense fallback={<div className="factory-site-state" role="status">Loading…</div>}>{location.pathname.startsWith("/admin")?<Admin/>:location.pathname.startsWith("/client")?<ClientPortal/>:location.pathname.startsWith("/portfolio/")?<FactorySite/>:<App/>}</Suspense></PopupProvider></React.StrictMode>
);
