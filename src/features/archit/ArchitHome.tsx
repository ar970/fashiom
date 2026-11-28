// Archit's feature area. Only Archit / Claude Code edits files in this folder.
import { designs } from "@/shared/designs";

export default function ArchitHome() {
  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-bold">Archit&apos;s features</h1>
      <p className="mt-2 text-neutral-500">Placeholder: Archit&apos;s features go here.</p>
      <p className="mt-4 text-sm text-neutral-500">{designs.length} sample designs loaded from shared data.</p>
    </div>
  );
}
