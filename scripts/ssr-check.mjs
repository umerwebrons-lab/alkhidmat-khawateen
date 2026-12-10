import { createServer } from "vite";
import { renderToStaticMarkup } from "react-dom/server";
import React from "react";

const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
  // react-router ships both module styles: use the ES one here, as the browser build does
  ssr: { noExternal: ["react-router", "react-router-dom"], resolve: { conditions: ["module-sync", "import", "module"] } },
});

try {
  const { MemoryRouter } = await vite.ssrLoadModule("react-router-dom");
  // Main pages are drawn from page-builder blocks (their built-in layout)
  const { CorePage } = await vite.ssrLoadModule("/src/pages/CmsPage.jsx");
  const { CORE_PAGES } = await vite.ssrLoadModule("/src/blocks/defaults.js");
  for (const { slug, path } of CORE_PAGES) {
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(CorePage, { slug }))
    );
    if (html.length < 500) throw new Error(`${slug} rendered almost nothing`);
    console.log("OK  ", `page "${slug}"`, "→", html.length, "chars");
  }
  // Every block type with its starting settings, and inside columns
  const { BLOCKS, newBlock } = await vite.ssrLoadModule("/src/blocks/schema.js");
  const BlockPage = (await vite.ssrLoadModule("/src/blocks/render.jsx")).default;
  const all = Object.keys(BLOCKS).map((type) => newBlock(type));
  const cols = newBlock("columns");
  cols.props.cols[0].blocks = [newBlock("heading"), newBlock("text"), newBlock("image")];
  cols.props.cols[1].blocks = [newBlock("buttons"), newBlock("quote"), newBlock("checklist")];
  const html = renderToStaticMarkup(
    React.createElement(MemoryRouter, null, React.createElement(BlockPage, { doc: { blocks: [...all, cols] } }))
  );
  console.log("OK  ", `all ${all.length} block types`, "→", html.length, "chars");

  const pages = ["NotFound", "Login", "Register", "Account", "DonateConfirm"];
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
  // Blog: every sample story, plus the post preview shape the CMS sends
  const { posts } = await vite.ssrLoadModule("/src/data/content.js");
  const { PostView } = await vite.ssrLoadModule("/src/pages/BlogPost.jsx");
  for (const p of posts) {
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(PostView, { post: p })));
    if (!html.includes("<h1>") || html.length < 800) throw new Error(`post ${p.slug} did not render`);
    console.log("OK  ", `/latest-activity/${p.slug}`, "→", html.length, "chars");
  }
  const blank = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(PostView, { post: { title: "", body: "", tags: [] }, preview: true })));
  console.log("OK  ", "empty post preview", "→", blank.length, "chars");
  // the menu shows the newest posts
  const { navGroups, menuLinks, menuFeature } = await vite.ssrLoadModule("/src/data/content.js");
  const media = navGroups.find((g) => g.label === "Media");
  const postLinks = media.mega.flatMap(menuLinks).filter((l) => l.post);
  if (postLinks.length < 1 || !menuFeature(media)?.to.startsWith("/latest-activity/")) throw new Error("the Media menu does not list the posts");
  console.log("OK  ", "Media menu lists", postLinks.length, "posts");

  console.log("\nALL PAGES RENDERED WITHOUT ERROR");
} catch (e) {
  console.error("\nSSR RENDER ERROR:\n", e);
  process.exitCode = 1;
} finally {
  await vite.close();
}
