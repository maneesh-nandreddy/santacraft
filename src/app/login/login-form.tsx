"use client";
import { useState, useTransition } from "react";
import { MailCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/field";
import { sendMagicLink } from "@/actions/auth";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  if (sent)
    return (
      <div className="rounded-xl border bg-card p-5 text-center" role="status">
        <MailCheck className="mx-auto mb-2 text-primary" />
        <p className="font-medium">Check your inbox</p>
        <p className="text-sm text-muted-foreground">Open the link we sent to {email} on this device.</p>
      </div>
    );

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(undefined);
        start(async () => {
          const r = await sendMagicLink(email);
          if (r.ok) setSent(true);
          else setError(r.error);
        });
      }}
    >
      <Field label="Email" htmlFor="email" error={error}>
        <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </Field>
      <SubmitButton pending={pending} size="lg" className="w-full">Send magic link</SubmitButton>
    </form>
  );
}
