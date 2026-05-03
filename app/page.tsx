import Link from "next/link";

export default function Home() {
  return (
    <main className="flex-1 bg-gradient-to-b from-zinc-950 via-zinc-900 to-zinc-950 text-zinc-100">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 py-16 md:py-24">
        <div className="space-y-6">
          <p className="inline-flex rounded-full border border-zinc-700 bg-zinc-900/70 px-4 py-1 text-sm font-medium text-zinc-300">
            HCI Lab
          </p>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Your landing headline goes here.
          </h1>
          <p className="max-w-2xl text-lg text-zinc-300">
            Replace this copy in <code className="text-emerald-300/90">app/page.tsx</code>{" "}
            with your lab or project introduction.
          </p>
        </div>

        <div className="flex flex-wrap gap-4">
          <Link
            href="/projects"
            className="rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            Projects
          </Link>
          <Link
            href="/food"
            className="rounded-full border border-emerald-400/60 px-6 py-3 text-sm font-semibold text-emerald-200 transition hover:border-emerald-300 hover:text-emerald-100"
          >
            Food demo
          </Link>
        </div>
      </section>
    </main>
  );
}
