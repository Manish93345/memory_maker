
"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImageIcon,
  LockKeyhole,
  LoaderCircle,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

import type {
  GalleryPhoto,
  PaginatedResponse,
  SelectionActionResponse,
  SelectionSession,
} from "../types";

type Props = {
  sessionId: string;
};

type ApiError = {
  detail?: string;
};

type GalleryFilter = "all" | "selected";

export default function PhotoSelectionClient({ sessionId }: Props) {
  const [session, setSession] = useState<SelectionSession | null>(null);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [page, setPage] = useState(1);
  const [totalPhotos, setTotalPhotos] = useState(0);

  const [token, setToken] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyPhotoId, setBusyPhotoId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [search, setSearch] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState<GalleryPhoto | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const pageSize = 50;
  const isSubmitted = session?.status === "submitted";

  const sessionUrl = `/api/customer-session/${sessionId}`;
  const photosUrl = `${sessionUrl}/photos/`;
  const getThumbnailUrl = (photoId: string) =>
  `${sessionUrl}/photos/${photoId}/thumbnail/`;

  const loadSession = useCallback(async () => {
    const response = await fetch(sessionUrl, { cache: "no-store" });

    if (!response.ok) {
      throw new Error(
        response.status === 401
          ? "AUTH_REQUIRED"
          : "Unable to load this gallery.",
      );
    }

    const data: SelectionSession = await response.json();
    setSession(data);
  }, [sessionUrl]);

  const loadPhotos = useCallback(
    async (pageNumber: number, filterMode: GalleryFilter = "all") => {
      const params = new URLSearchParams({ page: String(pageNumber) });
      if (filterMode === "selected") {
        params.set("filter", "selected");
      }

      const response = await fetch(`${photosUrl}?${params.toString()}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          (data as ApiError).detail ?? "Unable to load photographs.",
        );
      }

      const result = data as PaginatedResponse<GalleryPhoto>;

      setPhotos(result.results);
      setTotalPhotos(result.count);
      setPage(pageNumber);
    },
    [photosUrl],
  );

  useEffect(() => {
    let active = true;

    async function initialise() {
      try {
        await loadSession();

        if (active) {
          setAuthenticated(true);
          await loadPhotos(1);
        }
      } catch (err) {
        if (
          active &&
          err instanceof Error &&
          err.message !== "AUTH_REQUIRED"
        ) {
          setError(err.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialise();

    return () => {
      active = false;
    };
  }, [loadSession, loadPhotos]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPreviewPhoto(null);
        setConfirmSubmit(false);
      }

      if (event.key === "ArrowRight" && previewPhoto) {
        const index = photos.findIndex((p) => p.id === previewPhoto.id);
        if (index >= 0 && index < photos.length - 1) {
          setPreviewPhoto(photos[index + 1]);
        }
      }

      if (event.key === "ArrowLeft" && previewPhoto) {
        const index = photos.findIndex((p) => p.id === previewPhoto.id);
        if (index > 0) setPreviewPhoto(photos[index - 1]);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewPhoto, photos]);

  async function authenticate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(sessionUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_token: token.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ?? "The access code is invalid or expired.",
        );
      }

      setSession(data as SelectionSession);
      setAuthenticated(true);
      setToken("");
      await loadPhotos(1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to unlock gallery.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function togglePhoto(photo: GalleryPhoto) {
    if (isSubmitted || busyPhotoId) return;

    setBusyPhotoId(photo.id);
    setError("");
    setSuccess("");

    const selectedBeforeRequest = photo.is_selected;
    const url = selectedBeforeRequest
      ? `${photosUrl}${photo.id}/`
      : photosUrl;

    try {
      const response = await fetch(url, {
        method: selectedBeforeRequest ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        ...(selectedBeforeRequest
          ? {}
          : { body: JSON.stringify({ photo_id: photo.id }) }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          (data as ApiError).detail ?? "Unable to update selection.",
        );
      }

      const result = data as SelectionActionResponse;

      setPhotos((current) =>
        current.map((item) =>
          item.id === photo.id
            ? { ...item, is_selected: !selectedBeforeRequest }
            : item,
        ),
      );

      setSession((current) =>
        current ? { ...current, selected_count: result.selected_count } : current,
      );

      setPreviewPhoto((current) =>
        current?.id === photo.id
          ? { ...current, is_selected: !selectedBeforeRequest }
          : current,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setBusyPhotoId(null);
    }
  }

  async function submitSelection() {
    if (!session || isSubmitted || submitting) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${sessionUrl}/submit/`, {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail ?? "Unable to submit selection.");
      }

      setSession((current) =>
        current ? { ...current, status: "submitted" } : current,
      );

      setConfirmSubmit(false);
      setSuccess("Your photo selection has been submitted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit selection.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function changePage(nextPage: number) {
    setLoading(true);
    setError("");

    try {
      await loadPhotos(nextPage, filter);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load this page.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function changeFilter(nextFilter: GalleryFilter) {
    if (nextFilter === filter) return;

    setLoading(true);
    setError("");
    setFilter(nextFilter);

    try {
      await loadPhotos(1, nextFilter);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load selected photographs.",
      );
    } finally {
      setLoading(false);
    }
  }

  const totalPages = Math.ceil(totalPhotos / pageSize);

  const visiblePhotos = useMemo(() => {
    return photos.filter((photo) => {
      const matchesFilter =
        filter === "all" || photo.is_selected;

      const matchesSearch = photo.original_filename
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [photos, filter, search]);

  const selectedCount = session?.selected_count ?? 0;
  const selectionLimit = session?.selection_limit ?? 0;
  const remaining = Math.max(0, selectionLimit - selectedCount);
  const progress = selectionLimit
    ? Math.min(100, (selectedCount / selectionLimit) * 100)
    : 0;

  if (loading && !authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f4]">
        <div className="text-center">
          <LoaderCircle
            className="mx-auto animate-spin text-[#aa8c60]"
            size={34}
          />
          <p className="mt-4 text-sm text-[#8b7d6b]">
            Preparing your memories...
          </p>
        </div>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f8f5ef] px-5 py-12">
        <div className="pointer-events-none absolute -left-28 -top-28 h-80 w-80 rounded-full bg-[#e8ddca]/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-[#eadfcf]/50 blur-3xl" />

        <section className="relative w-full max-w-md rounded-[28px] border border-[#e9e1d5] bg-white/90 p-8 shadow-[0_24px_80px_rgba(77,61,39,0.09)] backdrop-blur sm:p-10">
          <div className="mb-8 flex justify-center">
            <div className="rounded-full border border-[#e9dfcf] bg-[#f8f3ea] p-5 text-[#a88a5b]">
              <LockKeyhole size={27} strokeWidth={1.5} />
            </div>
          </div>

          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#a88a5b]">
              Memory Maker
            </p>

            <h1 className="mt-5 font-serif text-4xl leading-tight text-[#302b25]">
              Your memories await.
            </h1>

            <p className="mx-auto mt-4 max-w-xs text-sm leading-7 text-[#82796d]">
              A little collection of moments, made yours forever. Enter your
              private access code to begin.
            </p>
          </div>

          <form onSubmit={authenticate} className="mt-9 space-y-4">
            <label
              htmlFor="gallery-token"
              className="block text-xs font-semibold uppercase tracking-[0.13em] text-[#665b4d]"
            >
              Private gallery access code
            </label>

            <input
              id="gallery-token"
              type="password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Enter your access code"
              autoComplete="off"
              required
              className="w-full rounded-xl border border-[#e7dfd3] bg-[#fdfcf9] px-4 py-4 text-sm text-[#302b25] outline-none transition placeholder:text-[#b5aa9c] focus:border-[#b49a70] focus:ring-4 focus:ring-[#b49a70]/10"
            />

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#302b25] px-5 py-4 text-sm font-medium tracking-wide text-white transition hover:bg-[#514638] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <LockKeyhole size={17} />
              )}
              Unlock my gallery
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-[#a49a8e]">
            <ShieldCheck size={14} className="mr-1 inline" />
            Your private memories are safe with us.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#faf8f4] text-[#302b25]">
      <header className="border-b border-[#eae4da] bg-white/90">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
          <div className="flex min-w-0 items-center gap-3">
            <Image
              src="/assets/brand/logo_dark.png"
              alt="Memory Maker"
              width={190}
              height={65}
              priority
              className="h-auto w-[145px] object-contain sm:w-[180px]"
            />
            <span className="hidden h-9 w-px bg-[#e9e1d5] sm:block" />
            <p className="hidden text-[9px] uppercase leading-5 tracking-[0.18em] text-[#a88a5b] sm:block">
              Your memories,
              <br />
              beautifully preserved
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#e9e1d5] bg-[#faf8f4] px-3 py-2 text-xs text-[#806b4e]">
            <ShieldCheck size={15} />
            <span className="hidden sm:inline">Private gallery</span>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:px-12">
        <div className="relative mx-auto max-w-3xl text-center">
          <div className="mb-5 flex items-center justify-center gap-2 text-[10px] font-semibold uppercase tracking-[0.32em] text-[#a88a5b]">
            <Sparkles size={14} />
            A collection made just for you
          </div>

          <h1 className="font-serif text-4xl leading-tight text-[#302b25] sm:text-5xl lg:text-6xl">
            {session?.gallery_name ?? "Your Wedding Memories"}
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#82796d] sm:text-base">
            Every photograph tells a story. Explore your gallery, choose the
            moments closest to your heart, and let us turn them into something
            beautiful.
          </p>

          <div className="mx-auto mt-7 flex items-center justify-center gap-3 text-xs text-[#a18e74]">
            <span className="h-px w-10 bg-[#d8c7aa]" />
            MADE TO BE REMEMBERED
            <span className="h-px w-10 bg-[#d8c7aa]" />
          </div>
        </div>

        <section className="mx-auto mt-12 max-w-4xl rounded-[24px] border border-[#e9e2d7] bg-white p-5 shadow-[0_12px_40px_rgba(77,61,39,0.045)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#938778]">
                Your album selection
              </p>

              <p className="mt-2 font-serif text-4xl text-[#302b25]">
                <span className="text-[#a88a5b]">{selectedCount}</span>
                <span className="text-[#c6bcae]"> / {selectionLimit}</span>
              </p>

              <p className="mt-1 text-xs text-[#938778]">
                Photographs selected
              </p>
            </div>

            <div className="rounded-2xl bg-[#f7f3ec] px-5 py-4">
              <p className="font-serif text-2xl text-[#806b4e]">
                {remaining}
              </p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#938778]">
                Selections remaining
              </p>
            </div>
          </div>

          <div
            className="mt-6 h-2 overflow-hidden rounded-full bg-[#eee8df]"
            role="progressbar"
            aria-label="Photo selection progress"
            aria-valuenow={selectedCount}
            aria-valuemin={0}
            aria-valuemax={selectionLimit || 1}
          >
            <div
              className="h-full rounded-full bg-[#b49a70] transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-3 flex justify-between text-[10px] text-[#a49a8e]">
            <span>Selection progress</span>
            <span>{Math.round(progress)}% complete</span>
          </div>

          {isSubmitted && (
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#eff5ed] px-4 py-3 text-sm text-[#557451]">
              <CheckCircle2 size={17} />
              Your selection has been submitted and is now locked.
            </div>
          )}
        </section>

        {error && (
          <p
            role="alert"
            className="mx-auto mt-6 max-w-4xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            className="mx-auto mt-6 max-w-4xl rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            <CheckCircle2 className="mr-2 inline" size={16} />
            {success}
          </p>
        )}

        <div className="mt-14 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a88a5b]">
              The gallery
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl">
              Choose your favourites
            </h2>
            <p className="mt-2 text-xs text-[#938778]">
              {totalPhotos} photographs · Page {page} of {Math.max(totalPages, 1)}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a49a8e]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Find a photograph..."
                aria-label="Search photographs on this page"
                className="w-full rounded-xl border border-[#e6ded2] bg-white py-3 pl-9 pr-4 text-xs outline-none transition focus:border-[#b49a70] sm:w-56"
              />
            </div>

            <div className="flex rounded-xl border border-[#e6ded2] bg-white p-1">
              <button
                type="button"
                onClick={() => void changeFilter("all")}
                className={`rounded-lg px-4 py-2 text-xs transition ${filter === "all"
                  ? "bg-[#302b25] text-white"
                  : "text-[#82796d] hover:bg-[#f7f3ec]"
                  }`}
              >
                All photos
              </button>
              <button
                type="button"
                onClick={() => void changeFilter("selected")}
                className={`rounded-lg px-4 py-2 text-xs transition ${filter === "selected"
                  ? "bg-[#302b25] text-white"
                  : "text-[#82796d] hover:bg-[#f7f3ec]"
                  }`}
              >
                Selected
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-b border-[#e9e2d7] pb-4 text-[11px] text-[#a49a8e]">
          <span>
            Showing {visiblePhotos.length} of {photos.length} photos on this page
          </span>
          <span className="hidden sm:inline">
            Select a photograph to add it to your album
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <LoaderCircle
              size={30}
              className="animate-spin text-[#a88a5b]"
            />
          </div>
        ) : visiblePhotos.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[#ded5c8] bg-white px-6 py-20 text-center">
            <ImageIcon className="mx-auto text-[#b49a70]" size={34} />
            <h3 className="mt-4 font-serif text-2xl">
              {filter === "selected"
                ? "No selected photographs"
                : "No photographs found"}
            </h3>
            <p className="mt-2 text-sm text-[#938778]">
              {filter === "selected"
                ? "Your selected photos from this page will appear here."
                : "Try another search or check back later."}
            </p>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
            {visiblePhotos.map((photo) => {
              const selected = photo.is_selected;
              const busy = busyPhotoId === photo.id;

              return (
                <article
                  key={photo.id}
                  className={`group relative overflow-hidden rounded-[17px] border bg-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(77,61,39,0.12)] ${selected
                    ? "border-[#b49a70] shadow-[0_0_0_2px_rgba(180,154,112,0.12)]"
                    : "border-[#eee8df]"
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => setPreviewPhoto(photo)}
                    className="relative block aspect-[4/5] w-full overflow-hidden bg-[#eee9e1] text-left"
                    aria-label={`Preview ${photo.original_filename}`}
                  >
                    {photo.thumbnail_url ? (
                      <Image
                        src={getThumbnailUrl(photo.id)}
                        alt={photo.original_filename}
                        fill
                        unoptimized
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        className="object-cover transition duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#b5aa9b]">
                        <ImageIcon size={34} />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/5 opacity-70 transition group-hover:opacity-100" />

                    <div
                      className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-md transition ${selected
                        ? "bg-[#a88a5b] text-white"
                        : "bg-white/95 text-[#766b5d]"
                        }`}
                    >
                      {selected ? <Check size={18} /> : <Heart size={17} />}
                    </div>

                    <span className="absolute bottom-3 left-3 rounded-full bg-black/35 px-3 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                      Preview
                    </span>
                  </button>

                  <div className="p-3">
                    <p
                      className="truncate text-[11px] font-medium text-[#554c41]"
                      title={photo.original_filename}
                    >
                      {photo.original_filename}
                    </p>

                    <button
                      type="button"
                      disabled={isSubmitted || busy || busyPhotoId !== null}
                      onClick={() => void togglePhoto(photo)}
                      className={`mt-3 flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] transition disabled:cursor-not-allowed disabled:opacity-60 ${selected
                        ? "bg-[#f2ede4] text-[#806b4e] hover:bg-[#eae1d3]"
                        : "bg-[#302b25] text-white hover:bg-[#514638]"
                        }`}
                    >
                      {busy ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : selected ? (
                        <Check size={14} />
                      ) : (
                        <Heart size={13} />
                      )}
                      {selected ? "Selected" : "Select photo"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <nav
            aria-label="Gallery pagination"
            className="mt-12 flex items-center justify-center gap-5"
          >
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => void changePage(page - 1)}
              className="flex items-center gap-2 rounded-xl border border-[#e2d9cd] bg-white px-4 py-3 text-xs transition hover:bg-[#f7f3ec] disabled:opacity-40"
            >
              <ArrowLeft size={15} />
              Previous
            </button>

            <span className="text-xs text-[#82796d]">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => void changePage(page + 1)}
              className="flex items-center gap-2 rounded-xl border border-[#e2d9cd] bg-white px-4 py-3 text-xs transition hover:bg-[#f7f3ec] disabled:opacity-40"
            >
              Next
              <ArrowRight size={15} />
            </button>
          </nav>
        )}

        <section className="mt-16 border-t border-[#e9e2d7] pt-10 text-center">
          {isSubmitted ? (
            <>
              <CheckCircle2
                size={30}
                className="mx-auto text-[#8b9b79]"
              />
              <h3 className="mt-4 font-serif text-3xl">
                Your memories are in good hands.
              </h3>
              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#82796d]">
                Thank you for choosing your photographs with Memory Maker.
                We look forward to bringing your album to life.
              </p>
            </>
          ) : (
            <>
              <p className="mx-auto max-w-lg text-xs leading-7 text-[#938778]">
                Take your time and review your choices. Once you submit your
                selection, your photographs will be locked for album
                preparation and cannot be changed through this gallery.
              </p>

              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                disabled={
                  submitting ||
                  loading ||
                  !session ||
                  selectedCount === 0
                }
                className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-[#302b25] px-8 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#514638] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check size={16} />
                Review & submit selection
              </button>
            </>
          )}
        </section>
      </section>

      <footer className="bg-[#29251f] px-5 pb-7 pt-12 text-center text-white sm:pt-16">
        <div className="mx-auto max-w-5xl">
          <Image
            src="/assets/brand/logo_light.png"
            alt="Memory Maker"
            width={210}
            height={75}
            className="mx-auto h-auto w-[165px] object-contain sm:w-[195px]"
          />

          <p className="mx-auto mt-5 max-w-md text-xs leading-7 text-[#c8bdae]">
            Every photograph holds a story. We help you preserve the moments
            that deserve to stay with you forever.
          </p>

          <div className="mx-auto my-8 h-px max-w-xs bg-white/15" />

          <div className="flex flex-col items-center justify-center gap-3 text-[10px] tracking-[0.12em] text-[#b9ad9d] sm:flex-row sm:gap-8">
            <span className="flex items-center gap-2">
              <ShieldCheck size={14} />
              PRIVATE PHOTO COLLECTIONS
            </span>
            <span className="hidden sm:block">•</span>
            <span>MADE WITH CARE & LOVE</span>
          </div>

          <p className="mt-8 text-[10px] text-[#918576]">
            © {new Date().getFullYear()} Memory Maker. All rights reserved.
          </p>
        </div>
      </footer>

      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171411]/95 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Photograph preview"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPreviewPhoto(null);
          }}
        >
          <button
            type="button"
            onClick={() => setPreviewPhoto(null)}
            aria-label="Close preview"
            className="absolute right-5 top-5 z-10 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20"
          >
            <X size={22} />
          </button>

          <button
            type="button"
            disabled={
              photos.findIndex((p) => p.id === previewPhoto.id) <= 0
            }
            onClick={() => {
              const index = photos.findIndex((p) => p.id === previewPhoto.id);
              if (index > 0) setPreviewPhoto(photos[index - 1]);
            }}
            aria-label="Previous photograph"
            className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 disabled:opacity-20 sm:left-6"
          >
            <ChevronLeft size={24} />
          </button>

          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col items-center">
            <div className="relative h-[65vh] w-full">
              {previewPhoto.thumbnail_url ? (
                <Image
                  src={getThumbnailUrl(previewPhoto.id)}
                  alt={previewPhoto.original_filename}
                  fill
                  unoptimized
                  sizes="100vw"
                  className="object-contain"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-white/50">
                  <ImageIcon size={48} />
                </div>
              )}
            </div>

            <div className="mt-5 flex w-full flex-wrap items-center justify-between gap-4 px-2 text-white">
              <div className="min-w-0">
                <p className="truncate text-sm">
                  {previewPhoto.original_filename}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.15em] text-white/50">
                  {previewPhoto.is_selected ? "Selected for album" : "Not selected"}
                </p>
              </div>

              <button
                type="button"
                disabled={isSubmitted || busyPhotoId !== null}
                onClick={() => void togglePhoto(previewPhoto)}
                className={`flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold transition disabled:opacity-50 ${previewPhoto.is_selected
                  ? "bg-white/15 text-white hover:bg-white/25"
                  : "bg-[#b49a70] text-white hover:bg-[#9e835c]"
                  }`}
              >
                {busyPhotoId === previewPhoto.id ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : previewPhoto.is_selected ? (
                  <Check size={15} />
                ) : (
                  <Heart size={15} />
                )}
                {previewPhoto.is_selected ? "Remove from album" : "Add to album"}
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={
              photos.findIndex((p) => p.id === previewPhoto.id) >=
              photos.length - 1
            }
            onClick={() => {
              const index = photos.findIndex((p) => p.id === previewPhoto.id);
              if (index >= 0 && index < photos.length - 1) {
                setPreviewPhoto(photos[index + 1]);
              }
            }}
            aria-label="Next photograph"
            className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 disabled:opacity-20 sm:right-6"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      )}

      {confirmSubmit && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#171411]/65 p-5 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="w-full max-w-md rounded-[26px] border border-[#eee5d8] bg-[#fffdf9] p-7 shadow-2xl sm:p-9"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f4eee3] text-[#a88a5b]">
              <Sparkles size={25} />
            </div>

            <div className="mt-6 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a88a5b]">
                One last look
              </p>
              <h2
                id="confirm-title"
                className="mt-3 font-serif text-3xl text-[#302b25]"
              >
                Ready to preserve these memories?
              </h2>
              <p className="mt-4 text-sm leading-7 text-[#82796d]">
                You have selected{" "}
                <strong className="text-[#806b4e]">{selectedCount}</strong>{" "}
                photographs. Once submitted, your selection will be locked
                and sent for album preparation.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                disabled={submitting}
                className="rounded-xl border border-[#e5dccf] px-4 py-3.5 text-xs font-semibold text-[#665b4d] transition hover:bg-[#f7f3ec] disabled:opacity-50"
              >
                Go back
              </button>

              <button
                type="button"
                onClick={() => void submitSelection()}
                disabled={submitting}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#302b25] px-4 py-3.5 text-xs font-semibold text-white transition hover:bg-[#514638] disabled:opacity-60"
              >
                {submitting ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <Check size={15} />
                )}
                Confirm selection
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
