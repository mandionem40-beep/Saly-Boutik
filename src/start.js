import { createStart } from "@tanstack/react-start";
import { authMiddleware, base44RequestMiddleware } from "@/lib/auth-middleware";
import { errorCaptureFunctionMiddleware, errorCaptureRequestMiddleware } from "@/lib/error-capture";
import { securityHeadersMiddleware } from "@/lib/security-headers";

// Every server function and server route gets `context.getBase44()`, acting as the visitor.
export const startInstance = createStart(() => ({
  requestMiddleware: [securityHeadersMiddleware, errorCaptureRequestMiddleware, base44RequestMiddleware],
  functionMiddleware: [errorCaptureFunctionMiddleware, authMiddleware],
}));
