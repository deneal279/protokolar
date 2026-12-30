import type { Instrumentation } from "next";

/** Každá neošetřená chyba na serveru → záznam a e-mail provozovateli. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportError } = await import("@/lib/errors");
  await reportError(`${request.method} ${context.routePath || request.path.split("?")[0]}`, err);
};
