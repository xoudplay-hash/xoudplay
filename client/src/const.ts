export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

export const startLogin = () => {
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const next = current === "/login" || current.startsWith("/login?") || current === "/register" || current.startsWith("/register?") ? "/" : current;
  window.location.href = `/login?next=${encodeURIComponent(next)}`;
};
