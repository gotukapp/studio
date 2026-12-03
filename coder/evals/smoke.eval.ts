import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "studio_status reports the Cloud Agent coding backend.",
  async test(t) {
    await t.send("Call studio_status and tell me the coding backend.");
    t.succeeded();
    t.calledTool("studio_status");
  },
});
