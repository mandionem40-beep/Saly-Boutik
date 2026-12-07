// Capture d'erreurs : les erreurs serveur sont simplement journalisées (logs Vercel).
import { isNotFound, isRedirect } from "@tanstack/react-router";
import { createMiddleware } from "@tanstack/react-start";

const isControlFlow = (error) => error instanceof Response || isRedirect(error) || isNotFound(error);

export const errorCaptureFunctionMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next, serverFnMeta }) => {
    try {
      return await next();
    } catch (error) {
      if (!isControlFlow(error)) console.error("[server-fn]", serverFnMeta?.name ?? serverFnMeta?.id ?? "", error);
      throw error;
    }
  },
);

export const errorCaptureRequestMiddleware = createMiddleware({ type: "request" }).server(async ({ next, request }) => {
  try {
    return await next();
  } catch (error) {
    if (!isControlFlow(error)) console.error("[request]", request?.url, error);
    throw error;
  }
});
