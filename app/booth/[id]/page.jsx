import { notFound } from "next/navigation";
import Link from "next/link";

import { booths } from "../../data/booths";
import BuildingViewer from "../../../components/BuildingViewer";

export default async function BoothPage({ params }) {
  const { id } = await params;

  const booth = booths.find((item) => item.id === id);

  if (!booth) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
        <div>
          <h1 className="text-xl font-bold">{booth.title}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {booth.dimensions}
          </p>
        </div>

        <Link
          href="/"
          className="rounded-lg border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800"
        >
          Back to Booths
        </Link>
      </header>

      <BuildingViewer modelPath={booth.model} />
    </main>
  );
}