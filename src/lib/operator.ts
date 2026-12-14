/** Provozovatel aplikace (vy) – e-maily v proměnné ADMIN_EMAILS, oddělené čárkou. */
export function isOperator(email: string | null | undefined) {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return list.includes(email.toLowerCase());
}
