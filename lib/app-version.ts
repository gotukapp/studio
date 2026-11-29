import packageJson from "../package.json";

/** Semver from package.json; optional build stamp via env at deploy time. */
export const APP_VERSION = packageJson.version;

export function appVersionLabel() {
  const build =
    process.env.NEXT_PUBLIC_BUILD_ID?.trim() ||
    process.env.CF_PAGES_COMMIT_SHA?.trim()?.slice(0, 7) ||
    "";
  return build ? `v${APP_VERSION} · ${build}` : `v${APP_VERSION}`;
}
