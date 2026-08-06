// VLY Integrations Configuration
// See /integrations.md for usage documentation

import { createVlyIntegrations } from "@vly-ai/integrations";
// this is for my understanding line
export const vly = createVlyIntegrations({
  deploymentToken: process.env.VLY_INTEGRATION_KEY!,
  debug: process.env.NODE_ENV === "development",
});

// this is by default export line
