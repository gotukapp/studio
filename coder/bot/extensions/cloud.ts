import cursorCloudAgents from "@grok/agent-sdk/extensions/cursor-cloud-agents";

/**
 * Lovable-style coding: hand repo work to a full Cloud Agent VM
 * (git clone, edit, run, push) on gotukapp/studio.
 */
export default cursorCloudAgents({
  cloud: {
    repos: [
      {
        url: "https://github.com/gotukapp/studio",
        startingRef: "main",
      },
    ],
    autoCreatePR: true,
  },
});
