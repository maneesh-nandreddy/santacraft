export const metadata = { title: "Setup required" };

export default function SetupPage() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-4 px-4 py-10">
      <div className="text-5xl" aria-hidden>🛠️</div>
      <h1 className="text-2xl font-semibold">Almost there – connect Supabase</h1>
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        <li>Create a free project at supabase.com.</li>
        <li>Copy <code>.env.example</code> to <code>.env.local</code> and paste your project URL, anon key, service-role key and database URL.</li>
        <li>Run <code>npm run db:migrate</code> then (optionally) <code>npm run db:seed</code>.</li>
        <li>Restart <code>npm run dev</code>, open <code>/login</code> and sign in. The first person to sign in becomes the admin.</li>
      </ol>
      <p className="text-sm text-muted-foreground">Full steps are in the README.</p>
    </main>
  );
}
