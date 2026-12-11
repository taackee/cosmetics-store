"use client";

import { useActionState } from "react";
import { login } from "../auth-actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="a-label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="username" className="a-input" />
      </div>
      <div>
        <label htmlFor="password" className="a-label">Lozinka</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="a-input" />
      </div>
      {state?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{state.error}</p>}
      <button className="a-btn-primary w-full" disabled={pending}>{pending ? "Prijavljivanje…" : "Prijavi se"}</button>
    </form>
  );
}
