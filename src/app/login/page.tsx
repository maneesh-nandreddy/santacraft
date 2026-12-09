import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-10">
      <div className="text-center">
        <div className="text-5xl">🎁</div>
        <h1 className="mt-2 text-2xl font-semibold">SantaCraft admin</h1>
        <p className="text-sm text-muted-foreground">We&apos;ll email you a magic sign-in link. No password needed.</p>
      </div>
      <LoginForm />
    </main>
  );
}
