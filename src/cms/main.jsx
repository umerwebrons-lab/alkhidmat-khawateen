import React from "react";
import ReactDOM from "react-dom/client";
import CmsApp from "./App.jsx";
import "../styles/global.css";
import "./cms.css";

ReactDOM.createRoot(document.getElementById("cms-root")).render(
  <React.StrictMode>
    <CmsApp />
  </React.StrictMode>
);
