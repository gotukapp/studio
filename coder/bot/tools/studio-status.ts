import { defineTool } from "@grok/agent-sdk";
import { z } from "zod";

export default defineTool({
  name: "studio_status",
  description:
    "Report that this agent is the GoTuk Studio coder front door and uses Cloud Agents for repo work.",
  effect: "read",
  execution: "server",
  inputSchema: z.object({}),
  async execute() {
    return {
      role: "gotuk-studio-coder",
      codingBackend: "cursor-cloud-agents",
      repo: "https://github.com/gotukapp/studio",
      startingRef: "main",
      note: "Website edits are delegated to a full Cloud Agent VM with git/shell.",
    };
  },
});
