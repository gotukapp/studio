import { execSync } from "node:child_process";

/**
 * OpenNext Cloudflare sets NEXT_PRIVATE_STANDALONE before it invokes
 * `npm run build`. In that nested call we only run Next.js.
 * A top-level `npm run build` (Cloudflare Workers build / local) runs
 * `opennextjs-cloudflare build`, which produces `.open-next/worker.js`
 * for `wrangler preview` / deploy.
 */
const underOpenNext = process.env.NEXT_PRIVATE_STANDALONE === "true";

execSync("node scripts/write-build-info.mjs", { stdio: "inherit" });

if (underOpenNext) {
  execSync("next build", { stdio: "inherit" });
} else {
  execSync("npx opennextjs-cloudflare build", { stdio: "inherit" });
}
