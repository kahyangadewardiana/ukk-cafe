"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div role="alert" className="border-2 border-black px-3 py-2 text-sm font-bold">
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="username" className="mb-1 block text-xs font-semibold text-black">
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoFocus
          className="h-10 w-full rounded-lg border border-neutral-800 px-3 text-sm text-black outline-none focus:ring-2 focus:ring-black font-bold"
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-1 block text-xs font-semibold text-black">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="h-10 w-full rounded-lg border border-neutral-800 px-3 text-sm text-black outline-none focus:ring-2 focus:ring-black"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="h-11 w-full rounded-lg bg-black text-sm font-semibold text-white disabled:bg-neutral-400"
      >
        {pending ? "Memproses..." : "Masuk"}
      </button>
    </form>
  );
}
