import { useState } from "react";

export default function CopyButton({ text, label = "Copy", className = "btn btn--outline btn--sm" }) {
  const [state, setState] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("Copied ✓");
    } catch {
      setState("Copy failed");
    }
    setTimeout(() => setState(""), 2000);
  };
  return (
    <button type="button" className={className} onClick={copy} aria-live="polite">
      {state || label}
    </button>
  );
}
