// SHARED FILE — landing page. Ask before editing; each person adds their own link.
import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl font-bold">Fashiom</h1>
      <p className="text-neutral-500">Hackathon build: pick a section</p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link href="/archit" className="rounded-full bg-black px-6 py-3 text-white dark:bg-white dark:text-black">
          Archit&apos;s features
        </Link>
        <Link href="/teammate" className="rounded-full border px-6 py-3">
          Teammate&apos;s features
        </Link>
      </div>
    </main>
  );
}
