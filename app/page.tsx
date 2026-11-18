import { LandingPrompt } from "@/components/landing-prompt";

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[linear-gradient(165deg,#ecf8f4_0%,#f7faf9_42%,#e8eefc_100%)]" />
        <div className="absolute -top-24 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(15,118,110,0.22),transparent_68%)] blur-2xl" />
        <div className="absolute bottom-[-10%] right-[-8%] h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.18),transparent_70%)] blur-2xl" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(15,84,74,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(15,84,74,0.05) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage:
              "radial-gradient(circle at center, black 35%, transparent 85%)",
          }}
        />
      </div>

      <header className="flex items-center justify-between px-5 py-5 md:px-8">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-teal-800 text-sm font-semibold text-teal-50 shadow-sm">
            S
          </span>
          <span className="font-[family-name:var(--font-display)] text-xl tracking-tight text-teal-950">
            Spark
          </span>
        </div>
        <p className="text-xs text-teal-900/60 md:text-sm">Prompt → preview</p>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center px-5 pb-16 pt-8 md:px-8">
        <div className="mb-8 max-w-3xl text-center animate-in fade-in duration-700">
          <p className="font-[family-name:var(--font-display)] text-5xl tracking-tight text-teal-950 sm:text-6xl md:text-7xl">
            Spark
          </p>
          <h1 className="mt-4 text-balance text-xl font-medium tracking-tight text-teal-950/90 sm:text-2xl">
            Describe an app. Watch it appear.
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-sm leading-relaxed text-teal-900/65 sm:text-base">
            A Lovable-style builder for tiny React apps — chat to generate, then
            refine the live preview until it feels right.
          </p>
        </div>
        <LandingPrompt />
      </section>
    </main>
  );
}
