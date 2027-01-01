"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Clipboard,
  ExternalLink,
  Images,
  LogOut,
  Plus,
  RefreshCw,
  UploadCloud,
} from "lucide-react";

type Gallery = {
  id: string;
  name: string;
  project_code: string;
  photo_count: number;
  selectable_photo_count: number;
};

type Export = {
  export_id: string;
  status: string;
  total_photos: number;
  exported_photos: number;
  pending_photos: number;
  running_photos: number;
  failed_photos: number;
  error_message: string;
};

type Session = {
  session_id: string;
  gallery_name: string;
  project_code: string;
  selection_limit: number;
  selected_count: number;
  status: string;
  expires_at: string | null;
  created_at: string;
  export: Export | null;
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch("/api/owner/" + path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail ?? `Request failed (${response.status})`);
  }
  return data as T;
}

const date = (value: string | null) =>
  value ? new Date(value).toLocaleString() : "No expiry";

const accessStorageKey = (sessionId: string) =>
  `mm_selection_access_${sessionId}`;

type OwnerDashboardProps = {
  initialGalleries: Gallery[];
  initialSessions: Session[];
  initialError?: string;
};

export default function OwnerDashboardClient({
  initialGalleries,
  initialSessions,
  initialError = "",
}: OwnerDashboardProps) {
  const router = useRouter();
  const [galleries, setGalleries] = useState<Gallery[]>(initialGalleries);
  const [sessions, setSessions] = useState<Session[]>(initialSessions);
  const [gallery, setGallery] = useState(initialGalleries[0]?.id ?? "");
  const [limit, setLimit] = useState("250");
  const [days, setDays] = useState("14");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [notice, setNotice] = useState("");
  const [actionFeedback, setActionFeedback] = useState<Record<string, string>>({});
  const [checkingSessionId, setCheckingSessionId] = useState<string | null>(null);
  const [checkingExportId, setCheckingExportId] = useState<string | null>(null);
  const [access, setAccess] = useState<{ id: string; token: string } | null>(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [galleryRows, sessionRows] = await Promise.all([
        api<Gallery[]>("galleries"),
        api<Session[]>("selections"),
      ]);
      setGalleries(galleryRows);
      setSessions(sessionRows);
      setGallery((current) => current || galleryRows[0]?.id || "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  }

  async function reopenSelection(sessionId: string) {
    const confirmed = window.confirm(
      "Reopen this submitted selection? Existing selected photos will stay selected. The customer can add or remove photos and submit again. Reopening is only available before an export is prepared.",
    );
    if (!confirmed) return;

    const feedbackKey = `session:${sessionId}`;
    setBusy(true);
    setError("");
    setNotice("");
    setActionFeedback((current) => ({
      ...current,
      [feedbackKey]: "Reopening selection…",
    }));

    try {
      const result = await api<{
        session_id: string;
        status: string;
        selected_count: number;
        message: string;
      }>(`selections/${sessionId}/reopen`, {
        method: "POST",
        body: "{}",
      });

      setSessions((current) =>
        current.map((session) =>
          session.session_id === sessionId
            ? {
                ...session,
                status: result.status,
                selected_count: result.selected_count,
              }
            : session,
        ),
      );
      setActionFeedback((current) => ({
        ...current,
        [feedbackKey]: result.message,
      }));
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Could not reopen selection.";
      setActionFeedback((current) => ({
        ...current,
        [feedbackKey]: `Selection reopen failed: ${message}`,
      }));
    } finally {
      setBusy(false);
    }
  }

  async function checkSession(sessionId: string) {
    const feedbackKey = `session:${sessionId}`;
    setBusy(true);
    setCheckingSessionId(sessionId);
    setError("");
    setNotice("");
    setActionFeedback((current) => ({
      ...current,
      [feedbackKey]: "Checking session…",
    }));

    try {
      const updated = await api<Session>(`selections/${sessionId}`);
      setSessions((current) =>
        current.map((session) =>
          session.session_id === sessionId ? updated : session,
        ),
      );
      setActionFeedback((current) => ({
        ...current,
        [feedbackKey]: `Session updated at ${new Date().toLocaleTimeString()}.`,
      }));
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Could not check session.";
      setActionFeedback((current) => ({
        ...current,
        [feedbackKey]: `Session check failed: ${message}`,
      }));
    } finally {
      setCheckingSessionId(null);
      setBusy(false);
    }
  }

  async function checkExportStatus(exportId: string) {
    const feedbackKey = `export:${exportId}`;
    setBusy(true);
    setCheckingExportId(exportId);
    setError("");
    setNotice("");
    setActionFeedback((current) => ({
      ...current,
      [feedbackKey]: "Checking export status…",
    }));

    try {
      const updated = await api<Export>(`exports/${exportId}`);
      setSessions((current) =>
        current.map((session) =>
          session.export?.export_id === exportId
            ? { ...session, export: updated }
            : session,
        ),
      );
      setActionFeedback((current) => ({
        ...current,
        [feedbackKey]: `Export status updated at ${new Date().toLocaleTimeString()}.`,
      }));
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Could not check export status.";
      setActionFeedback((current) => ({
        ...current,
        [feedbackKey]: `Export status check failed: ${message}`,
      }));
    } finally {
      setCheckingExportId(null);
      setBusy(false);
    }
  }

  async function createSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    setAccess(null);
    try {
      const expires_at =
        days === "never"
          ? null
          : new Date(Date.now() + Number(days) * 86400000).toISOString();
      const result = await api<{ session_id: string; access_token: string }>(
        "selections",
        {
          method: "POST",
          body: JSON.stringify({
            gallery_id: gallery,
            selection_limit: Number(limit),
            expires_at,
          }),
        },
      );
      sessionStorage.setItem(
        accessStorageKey(result.session_id),
        result.access_token,
      );
      setAccess({ id: result.session_id, token: result.access_token });
      setNotice(
        "Session created. Its access code is saved in this browser tab and will remain available after refresh.",
      );
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create session.");
    } finally {
      setBusy(false);
    }
  }

  async function regenerateAccessCode(sessionId: string) {
    const confirmed = window.confirm(
      "Generate a new access code? This immediately invalidates the previous code, so any customer using it will need the new code.",
    );
    if (!confirmed) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await api<{ session_id: string; access_token: string }>(
        `selections/${sessionId}/access-code`,
        { method: "POST", body: "{}" },
      );

      sessionStorage.setItem(
        accessStorageKey(result.session_id),
        result.access_token,
      );
      setAccess({ id: result.session_id, token: result.access_token });
      setNotice(
        "A new access code was generated. The previous code is invalid; share this new code with the customer.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not generate a new access code.",
      );
    } finally {
      setBusy(false);
    }
  }

  function showSessionAccessCode(sessionId: string) {
    const token = sessionStorage.getItem(accessStorageKey(sessionId));

    if (token) {
      setAccess({ id: sessionId, token });
      setNotice("Saved access code loaded from this browser tab.");
      return;
    }

    void regenerateAccessCode(sessionId);
  }

  async function prepareExport(sessionId: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api<{ export_id: string; status: string; total_photos: number }>(
        `selections/${sessionId}`,
        { method: "POST", body: "{}" },
      );
      setNotice(
        `Export prepared for ${result.total_photos} photos. Review the count, then explicitly execute the export.`,
      );
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not prepare export.");
    } finally {
      setBusy(false);
    }
  }

  async function executeExport(exportId: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(`exports/${exportId}/execute`, {
        method: "POST",
        body: JSON.stringify({ batch_size: 10 }),
      });
      setNotice("Export execution has been queued. Refresh to check its progress.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not execute export.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("Copied.");
    } catch {
      setNotice("Clipboard unavailable; select and copy manually.");
    }
  }

  async function logout() {
    setBusy(true);
    try {
      const response = await fetch("/api/owner/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Logout failed.");
      setBusy(false);
      return;
    }
    for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = sessionStorage.key(index);
      if (key?.startsWith("mm_selection_access_")) {
        sessionStorage.removeItem(key);
      }
    }
    setAccess(null);
    router.replace("/owner/login");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#f7f5f2] px-4 py-7 text-[#29231f] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.25em] text-[#9a765c]">
              Memory Maker · Owner workspace
            </p>
            <h1 className="mt-2 text-3xl font-semibold">Photo Selection Operations</h1>
            <p className="mt-1 text-sm text-[#827a73]">
              Create private selection links and manage exports.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/owner/album-preview"
              className="inline-flex items-center gap-2 rounded-lg border border-[#806047]/30 bg-white px-4 py-2 text-sm text-[#76563f] transition hover:bg-[#faf8f5]"
            >
              <BookOpen size={16} /> Virtual album beta
            </a>
            <button
              onClick={() => {
                setLoading(true);
                void load();
              }}
              disabled={loading || busy}
              className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm"
            >
              <RefreshCw size={16} /> Refresh
            </button>
            <button
              onClick={() => void logout()}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-[#806047] px-4 py-2 text-sm text-white"
            >
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </header>

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          {[
            ["Galleries", galleries.length],
            ["Sessions", sessions.length],
            ["Submitted", sessions.filter((session) => session.status === "submitted").length],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border bg-white p-5">
              <p className="text-sm text-[#827a73]">{label}</p>
              <p className="mt-1 text-3xl font-semibold">{value}</p>
            </div>
          ))}
        </div>

        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mb-4 rounded-lg bg-[#f5eee7] p-3 text-sm text-[#76563f]">
            {notice}
          </p>
        )}

        <section className="mb-6 rounded-2xl border bg-white p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <Plus className="text-[#8b6348]" />
            <div>
              <h2 className="font-semibold">Create customer selection link</h2>
              <p className="text-sm text-[#827a73]">
                Choose a registered gallery and set the photo limit.
              </p>
            </div>
          </div>
          {!loading && !galleries.length ? (
            <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
              No galleries registered. Scan and register a project gallery first.
            </p>
          ) : (
            <form onSubmit={createSession} className="grid gap-4 md:grid-cols-4">
              <label className="text-sm font-medium md:col-span-2">
                Gallery
                <select
                  required
                  value={gallery}
                  onChange={(event) => setGallery(event.target.value)}
                  className="mt-2 w-full rounded-lg border bg-white p-3"
                >
                  {galleries.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.project_code} · {item.name} ({item.selectable_photo_count} ready photos)
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Selection limit
                <input
                  type="number"
                  min="1"
                  max="10000"
                  required
                  value={limit}
                  onChange={(event) => setLimit(event.target.value)}
                  className="mt-2 w-full rounded-lg border p-3"
                />
              </label>
              <label className="text-sm font-medium">
                Validity
                <select
                  value={days}
                  onChange={(event) => setDays(event.target.value)}
                  className="mt-2 w-full rounded-lg border bg-white p-3"
                >
                  <option value="7">7 days</option>
                  <option value="14">14 days</option>
                  <option value="30">30 days</option>
                  <option value="never">No expiry</option>
                </select>
              </label>
              <button
                disabled={busy || !gallery}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#806047] px-5 py-3 text-sm font-semibold text-white md:col-span-4 md:justify-self-start"
              >
                <Plus size={16} /> Create session
              </button>
            </form>
          )}

          {access && (
            <div className="mt-5 rounded-xl border bg-[#faf8f5] p-4">
              <p className="mb-2 text-sm font-semibold">Customer access details</p>
              <p className="text-xs text-[#827a73]">Selection link</p>
              <div className="mt-1 flex gap-2">
                <code className="min-w-0 flex-1 break-all rounded bg-white p-2 text-xs">
                  {typeof window !== "undefined"
                    ? `${window.location.origin}/select/${access.id}`
                    : `/select/${access.id}`}
                </code>
                <button
                  type="button"
                  onClick={() => void copy(window.location.origin + "/select/" + access.id)}
                  className="rounded border px-3"
                  aria-label="Copy customer link"
                >
                  <Clipboard size={15} />
                </button>
              </div>
              <p className="mt-3 text-xs text-[#827a73]">Private access code</p>
              <div className="mt-1 flex gap-2">
                <code className="min-w-0 flex-1 break-all rounded bg-white p-2 text-xs">
                  {access.token}
                </code>
                <button
                  type="button"
                  onClick={() => void copy(access.token)}
                  className="rounded border px-3"
                  aria-label="Copy access token"
                >
                  <Clipboard size={15} />
                </button>
              </div>
              <p className="mt-2 text-xs text-[#9a765c]">
                Saved in this browser tab, including after refresh. If it is unavailable, generate a new code; the previous code will stop working.
              </p>
            </div>
          )}
        </section>

        <section className="rounded-2xl border bg-white p-5 sm:p-7">
          <h2 className="mb-1 font-semibold">Selection sessions</h2>
          <p className="mb-5 text-sm text-[#827a73]">Latest 100 customer sessions.</p>
          {loading ? (
            <p className="py-8 text-center text-sm text-[#827a73]">Loading...</p>
          ) : !sessions.length ? (
            <div className="py-10 text-center text-sm text-[#827a73]">
              <Images className="mx-auto mb-2" /> No sessions yet.
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => (
                <article key={session.session_id} className="rounded-xl border p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{session.gallery_name}</h3>
                      <p className="text-xs text-[#827a73]">
                        {session.project_code} · {date(session.created_at)}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#f3e9df] px-3 py-1 text-xs font-semibold">
                      {session.status}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[#91877e]">Session ID</span>
                    <code className="rounded bg-[#faf8f5] px-2 py-1">{session.session_id.slice(0, 8)}…</code>
                    <button
                      type="button"
                      onClick={() => void copy(session.session_id)}
                      className="rounded border px-2 py-1"
                    >
                      Copy ID
                    </button>
                  </div>
                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                    <p>
                      <span className="block text-xs text-[#91877e]">Selected</span>
                      <strong>{session.selected_count}/{session.selection_limit}</strong>
                    </p>
                    <p>
                      <span className="block text-xs text-[#91877e]">Expires</span>
                      <strong>{date(session.expires_at)}</strong>
                    </p>
                    <p>
                      <span className="block text-xs text-[#91877e]">Export</span>
                      <strong>
                        {session.export
                          ? `${session.export.status} · ${session.export.exported_photos}/${session.export.total_photos}`
                          : "Not prepared"}
                      </strong>
                    </p>
                  </div>
                  {session.export && (
                    <div className="mt-3 rounded-lg bg-[#faf8f5] p-3 text-xs text-[#65594f]">
                      <p>
                        Pending: {session.export.pending_photos} · Running: {session.export.running_photos} · Failed: {session.export.failed_photos}
                      </p>
                      {session.export.error_message && (
                        <p className="mt-2 text-red-700">{session.export.error_message}</p>
                      )}
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      aria-busy={checkingSessionId === session.session_id}
                      onClick={() => void checkSession(session.session_id)}
                      className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition hover:bg-[#faf8f5] disabled:cursor-wait disabled:opacity-60"
                    >
                      <RefreshCw
                        size={13}
                        className={checkingSessionId === session.session_id ? "animate-spin" : ""}
                      />
                      {checkingSessionId === session.session_id ? "Checking…" : "Check Session"}
                    </button>
                    <a
                      href={"/select/" + session.session_id}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs"
                    >
                      <ExternalLink size={14} /> Customer page
                    </a>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => showSessionAccessCode(session.session_id)}
                      className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs disabled:opacity-60"
                    >
                      <Clipboard size={13} />
                      Access code
                    </button>
                    {session.status === "submitted" && !session.export && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void reopenSelection(session.session_id)}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#9a765c] px-3 py-2 text-xs font-semibold text-[#76563f] transition hover:bg-[#faf8f5] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <RefreshCw size={13} /> Reopen selection
                      </button>
                    )}
                    {session.status === "submitted" && session.export && (
                      <span className="self-center text-xs text-[#827a73]">
                        Reopening is unavailable after export preparation.
                      </span>
                    )}
                    {session.status === "submitted" && !session.export && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void prepareExport(session.session_id)}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#806047] px-3 py-2 text-xs font-semibold text-white"
                      >
                        <UploadCloud size={14} /> Prepare export
                      </button>
                    )}
                    {session.export && (
                      <button
                        type="button"
                        disabled={busy}
                        aria-busy={checkingExportId === session.export.export_id}
                        onClick={() => void checkExportStatus(session.export!.export_id)}
                        className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition hover:bg-[#faf8f5] disabled:cursor-wait disabled:opacity-60"
                      >
                        <RefreshCw
                          size={13}
                          className={checkingExportId === session.export.export_id ? "animate-spin" : ""}
                        />
                        {checkingExportId === session.export.export_id
                          ? "Checking…"
                          : "Check Export Status"}
                      </button>
                    )}
                    {session.export?.status === "pending" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void executeExport(session.export!.export_id)}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#806047] px-3 py-2 text-xs font-semibold text-white"
                      >
                        <UploadCloud size={14} /> Execute export
                      </button>
                    )}
                    {session.export?.status === "running" && (
                      <span className="self-center text-xs text-[#827a73]">
                        Export is running. Refresh to check progress.
                      </span>
                    )}
                    {session.export?.status === "failed" && (
                      <span className="self-center text-xs text-red-700">
                        Export failed · manual review required.
                      </span>
                    )}
                  </div>
                  {(actionFeedback[`session:${session.session_id}`] ||
                    (session.export &&
                      actionFeedback[`export:${session.export.export_id}`])) && (
                    <div
                      className="mt-3 space-y-1 rounded-lg border border-[#eee5dc] bg-[#faf8f5] px-3 py-2 text-xs text-[#65594f]"
                      role="status"
                      aria-live="polite"
                    >
                      {actionFeedback[`session:${session.session_id}`] && (
                        <p>{actionFeedback[`session:${session.session_id}`]}</p>
                      )}
                      {session.export &&
                        actionFeedback[`export:${session.export.export_id}`] && (
                          <p>{actionFeedback[`export:${session.export.export_id}`]}</p>
                        )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
