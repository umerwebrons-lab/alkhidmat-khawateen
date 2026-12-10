// True on preview copies (GitHub Pages, the single file, local dev): sample screens may be shown so the
// design can be tried without a server. False in the Hostinger build, which is the real website.
export const DEMO = typeof __DEMO__ !== "undefined" ? __DEMO__ : false;
