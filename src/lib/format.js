export const pkr = (n) => `PKR ${Number(n || 0).toLocaleString("en-PK")}`;

/** Server dates are UTC "YYYY-MM-DD HH:MM:SS" or plain "YYYY-MM-DD". Shown in Pakistan time. */
export function toDate(s) {
  if (!s) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T12:00:00Z`) : new Date(`${s.replace(" ", "T")}Z`);
}

export function shortDate(s) {
  const d = toDate(s);
  return d ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Karachi" }) : "";
}

export const today = () => new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10); // Pakistan date

export const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";

export const statusLabel = { received: "Received", pledged: "Awaiting payment", cancelled: "Cancelled" };

/** The date that matters for a donation: when it arrived, or when it was pledged. */
export const donationDate = (d) => (d.status === "received" && d.receivedAt ? d.receivedAt : d.createdAt);
