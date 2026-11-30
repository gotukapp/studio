import { BUILD_COMMIT } from "@/lib/build-info";

/** Short git commit shown in the UI (injected at build time). */
export function appVersionLabel() {
  return BUILD_COMMIT;
}
