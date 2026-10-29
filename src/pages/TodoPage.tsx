/** Stand-in for a page that isn't built yet, so every route already exists. */
export default function TodoPage({ title, issue }: { title: string; issue?: number }) {
  return (
    <main className="mx-auto max-w-300 px-4 pt-14 pb-24 sm:px-6">
      <div className="card flex flex-col gap-3 p-10">
        <h1 className="font-display text-5xl">{title}</h1>
        <p className="text-muted">Not built yet{issue && ` (frontend #${issue})`}.</p>
      </div>
    </main>
  )
}
