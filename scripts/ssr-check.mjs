import { createServer } from "vite";
import { renderToStaticMarkup } from "react-dom/server";
import React from "react";

const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

try {
  const { MemoryRouter } = await vite.ssrLoadModule("react-router-dom");
  const pages = [
    "Home", "About", "Programs", "Appeals", "Events",
    "Gallery", "Volunteer", "News", "Contact", "Donate", "Zakat", "NotFound",
    "Login", "Register", "Account", "Admin",
  ];
  for (const p of pages) {
    const mod = await vite.ssrLoadModule(`/src/pages/${p}.jsx`);
    const Comp = mod.default;
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, null, React.createElement(Comp))
    );
    console.log("OK  ", p, "→", html.length, "chars");
  }
  // account recovery pages share one module
  const rec = await vite.ssrLoadModule("/src/pages/AccountRecovery.jsx");
  for (const name of ["ForgotPassword", "ResetPassword", "VerifyEmail"]) {
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(rec[name])));
    console.log("OK  ", name, "->", html.length, "chars");
  }
  // programme pages need their route parameter
  const { Routes, Route } = await vite.ssrLoadModule("react-router-dom");
  const { programPages } = await vite.ssrLoadModule("/src/data/programPages.js");
  const Detail = (await vite.ssrLoadModule("/src/pages/ProgramDetail.jsx")).default;
  for (const { slug, title } of programPages) {
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, { initialEntries: [`/programs/${slug}`] },
        React.createElement(Routes, null,
          React.createElement(Route, { path: "/programs/:slug", element: React.createElement(Detail) })))
    );
    if (!html.includes(title.replace("&", "&amp;"))) throw new Error(`programme page ${slug} did not render`);
    console.log("OK  ", `/programs/${slug}`, "→", html.length, "chars");
  }
  console.log("\nALL PAGES RENDERED WITHOUT ERROR");
} catch (e) {
  console.error("\nSSR RENDER ERROR:\n", e);
  process.exitCode = 1;
} finally {
  await vite.close();
}
