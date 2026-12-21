"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";

export default function OwnerLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/owner/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.detail ?? "Login failed.");
        return;
      }

      router.replace("/owner/dashboard");
      router.refresh();
    } catch {
      setError("Unable to connect to the owner service.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f5f2] px-5 py-12">
      <section
        className="w-full max-w-md rounded-2xl border border-[#e8e2dc] bg-white p-8 text-[#29231f] shadow-sm sm:p-10"
        style={{ colorScheme: "light" }}
      >
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#f3e9df] text-[#8b6348]">
            <LockKeyhole size={25} aria-hidden="true" />
          </div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#9a765c]">
            Memory Maker
          </p>
          <h1 className="text-2xl font-semibold text-[#29231f]">Owner Login</h1>
          <p className="mt-2 text-sm text-[#827a73]">
            Sign in to manage customer photo selections.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label
              htmlFor="owner-username"
              className="block text-sm font-semibold text-[#29231f]"
            >
              Username
            </label>
            <div className="mt-2 flex items-center rounded-lg border border-[#cfc5bc] bg-white px-3 transition focus-within:border-[#806047] focus-within:ring-2 focus-within:ring-[#806047]/15">
              <UserRound
                size={18}
                className="shrink-0 text-[#8b6348]"
                aria-hidden="true"
              />
              <input
                id="owner-username"
                required
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="w-full bg-transparent px-3 py-3 text-base text-[#29231f] caret-[#806047] outline-none placeholder:text-[#9a9188]"
                placeholder="Enter username"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="owner-password"
              className="block text-sm font-semibold text-[#29231f]"
            >
              Password
            </label>
            <div className="mt-2 flex items-center rounded-lg border border-[#cfc5bc] bg-white px-3 transition focus-within:border-[#806047] focus-within:ring-2 focus-within:ring-[#806047]/15">
              <LockKeyhole
                size={18}
                className="shrink-0 text-[#8b6348]"
                aria-hidden="true"
              />
              <input
                id="owner-password"
                required
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full bg-transparent px-3 py-3 text-base text-[#29231f] caret-[#806047] outline-none placeholder:text-[#9a9188]"
                placeholder="Enter password"
              />
              <button
                type="button"
                onClick={() => setShow((visible) => !visible)}
                aria-label={show ? "Hide password" : "Show password"}
                className="shrink-0 rounded p-1 text-[#8b6348] transition hover:bg-[#f3e9df] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#806047]"
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#806047] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#6f523c] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-[#827a73]">
          Secure owner access · Memory Maker
        </p>
      </section>
    </main>
  );
}
