import { getAccessToken } from "@base44/sdk";

const isBrowser = typeof window !== "undefined";

export function getAppParams() {
  return {
    appId: "saly-boutik",
    token: isBrowser ? getAccessToken() : null,
    functionsVersion: undefined,
    appBaseUrl: import.meta.env.VITE_SITE_URL || "",
  };
}
