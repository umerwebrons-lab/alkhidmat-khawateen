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
  ];
  for (const p of pages) {
    const mod = await vite.ssrLoadModule(`/src/pages/${p}.jsx`);
    const Comp = mod.default;
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, null, React.createElement(Comp))
    );
    console.log("OK  ", p, "→", html.length, "chars");
  }
  console.log("\nALL PAGES RENDERED WITHOUT ERROR");
} catch (e) {
  console.error("\nSSR RENDER ERROR:\n", e);
  process.exitCode = 1;
} finally {
  await vite.close();
}
