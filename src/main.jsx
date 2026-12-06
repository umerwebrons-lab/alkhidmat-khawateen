import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./lib/auth.jsx";
import { bootContent, contentVersion, listenForPreview, onContentChange } from "./lib/siteContent.js";
import "./styles/global.css";
import "./styles/blocks.css";

// VITE_BASE_PATH is set by the GitHub Pages workflow (e.g. "/alkhidmat-khawateen")
// so routes resolve when the site is served from a project subpath.

// The single-file build is also opened straight from disk, where there are no server
// paths to match, so routes live after the "#" there.
const offline = window.location.protocol === "file:";
const Router = offline ? HashRouter : BrowserRouter;

// Content edited in the CMS can arrive after the first render (a newer version than the copy kept from the
// last visit): the app is drawn again with it.
function Site() {
  const [version, setVersion] = useState(contentVersion());
  useEffect(() => onContentChange(() => setVersion(contentVersion())), []);
  return <App key={version} />;
}

bootContent().finally(() => {
  listenForPreview();
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <Router
        basename={offline ? "/" : import.meta.env.VITE_BASE_PATH || "/"}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AuthProvider>
          <Site />
        </AuthProvider>
      </Router>
    </React.StrictMode>
  );
});
