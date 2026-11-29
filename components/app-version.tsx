import { appVersionLabel } from "@/lib/app-version";

export function AppVersion({
  className = "",
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const color = tone === "dark" ? "text-white/35" : "text-black/40";
  return (
    <span
      className={`font-mono text-[10px] tracking-wide ${color} ${className}`}
      title="Build commit"
    >
      {appVersionLabel()}
    </span>
  );
}
