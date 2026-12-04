import { site } from "../data/content.js";

// There is no backend yet, so forms hand the message to the visitor's own email app.
export const mailtoLink = (subject, lines) =>
  `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
