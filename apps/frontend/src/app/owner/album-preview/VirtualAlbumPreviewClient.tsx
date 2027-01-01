"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type TouchEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Expand,
  FileUp,
  RotateCcw,
  X,
} from "lucide-react";

const MAX_PDF_BYTES = 100 * 1024 * 1024;
const FLIP_DURATION_MS = 780;

type FlipDirection = "next" | "previous";

export default function VirtualAlbumPreviewClient() {
  const [pdfUrl, setPdfUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [albumTitle, setAlbumTitle] = useState("Our Wedding Story");
  const [pageCount, setPageCount] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isOpen, setIsOpen] = useState(false);
  const [flippingTo, setFlippingTo] = useState<number | null>(null);
  const [flipDirection, setFlipDirection] = useState<FlipDirection>("next");
  const [error, setError] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const bookRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const flipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalPages = Math.min(
    500,
    Math.max(1, Number.parseInt(pageCount, 10) || 1),
  );

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      if (flipTimer.current) window.clearTimeout(flipTimer.current);
    };
  }, [pdfUrl]);

  useEffect(() => {
    function updateFullscreen() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", updateFullscreen);
    };
  }, []);

  function pageSource(page: number) {
    return (
      pdfUrl +
      "#page=" +
      page +
      "&zoom=page-fit&toolbar=0&navpanes=0&scrollbar=0"
    );
  }

  async function choosePdf(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Please choose a PDF album file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setError("For this preview, choose a PDF smaller than 100 MB.");
      event.target.value = "";
      return;
    }

    const signature = await file.slice(0, 5).text();
    if (signature !== "%PDF-") {
      setError("This file does not look like a valid PDF.");
      event.target.value = "";
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    setPdfUrl(nextUrl);
    setFileName(file.name);
    setPageCount("");
    setCurrentPage(1);
    setIsOpen(false);
    setFlippingTo(null);
  }

  function stopFlip() {
    if (flipTimer.current) {
      window.clearTimeout(flipTimer.current);
      flipTimer.current = null;
    }
    setFlippingTo(null);
  }

  function flipTo(nextPage: number, direction: FlipDirection) {
    if (!pdfUrl || flippingTo !== null) return;
    if (nextPage < 1 || nextPage > totalPages || nextPage === currentPage) {
      return;
    }

    setFlipDirection(direction);
    setFlippingTo(nextPage);
    flipTimer.current = window.setTimeout(() => {
      setCurrentPage(nextPage);
      setFlippingTo(null);
      flipTimer.current = null;
    }, FLIP_DURATION_MS);
  }

  function openAlbum() {
    setIsOpen(true);
    if (totalPages > 1) {
      flipTo(2, "next");
    }
  }

  function closeAlbum() {
    stopFlip();
    setIsOpen(false);
    setCurrentPage(1);
  }

  function goNext() {
    if (!isOpen) {
      openAlbum();
      return;
    }
    flipTo(currentPage + 1, "next");
  }

  function goPrevious() {
    if (currentPage <= 2) {
      closeAlbum();
      return;
    }
    flipTo(currentPage - 1, "previous");
  }

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStartX.current;
    const end = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (start === null || end === undefined) return;

    const difference = end - start;
    if (Math.abs(difference) < 45) return;
    if (difference < 0) goNext();
    else goPrevious();
  }

  async function toggleFullscreen() {
    const element = bookRef.current;
    if (!element) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await element.requestFullscreen();
      }
    } catch {
      setError("Fullscreen is not available in this browser.");
    }
  }

  function resetPreview() {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfUrl("");
    setFileName("");
    setPageCount("");
    setCurrentPage(1);
    setIsOpen(false);
    setError("");
    stopFlip();
  }

  const visiblePage = flippingTo ?? currentPage;
  const canGoNext = currentPage < totalPages && flippingTo === null;
  const canGoPrevious = currentPage > 1 && flippingTo === null;

  return (
    <main className="min-h-screen bg-[#090806] px-4 py-6 text-[#f7f1e4] sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#b68b32]/30 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#d6a83d]">
              Memory Maker · Studio
            </p>
            <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">
              Virtual Wedding Album
            </h1>
            <p className="mt-1 text-sm text-[#aaa295]">
              Local PDF flipbook preview · Beta
            </p>
          </div>
          <Link
            href="/owner/dashboard"
            className="inline-flex items-center gap-2 rounded-full border border-[#8c6b2a]/60 px-4 py-2 text-sm text-[#e8c46d] transition hover:bg-[#b68b32]/10"
          >
            <ArrowLeft size={16} /> Owner dashboard
          </Link>
        </header>

        {!pdfUrl ? (
          <section className="mx-auto mt-10 max-w-3xl rounded-3xl border border-[#9e7829]/40 bg-[radial-gradient(circle_at_top,#30230d,#100e09_62%)] p-6 shadow-2xl sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#b68b32]/50 bg-[#d5a83d]/10 text-[#e6ba4e]">
              <BookOpen size={31} />
            </div>
            <div className="mt-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#d6a83d]">
                A new way to relive the day
              </p>
              <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">
                Open your memories
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#aaa295]">
                Choose a sample wedding album PDF from this device. It stays
                in this browser for preview and is not uploaded to Memory Maker
                or Google Drive.
              </p>
            </div>

            <label className="mx-auto mt-8 flex max-w-xl cursor-pointer flex-col items-center rounded-2xl border border-dashed border-[#c59b3d]/70 bg-black/20 px-5 py-10 text-center transition hover:bg-[#b68b32]/10">
              <FileUp size={30} className="text-[#e8c46d]" />
              <span className="mt-3 font-semibold text-[#f6e8c4]">
                Choose wedding album PDF
              </span>
              <span className="mt-1 text-xs text-[#9d9589]">
                PDF only · Maximum 100 MB for this prototype
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                onChange={(event) => void choosePdf(event)}
              />
            </label>

            {error && (
              <p role="alert" className="mt-4 rounded-xl border border-red-900/60 bg-red-950/40 p-3 text-sm text-red-200">
                {error}
              </p>
            )}

            <div className="mt-7 grid gap-3 text-xs text-[#a49b8c] sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                <strong className="block text-[#e8c46d]">12 × 18</strong>
                Album-friendly landscape preview
              </div>
              <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                <strong className="block text-[#e8c46d]">3D page turn</strong>
                Flip forward and backward
              </div>
              <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                <strong className="block text-[#e8c46d]">Device-local</strong>
                No PDF upload or sharing yet
              </div>
            </div>
          </section>
        ) : (
          <>
            <section className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0 flex-1">
                <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#c6a04b]">
                  Album title
                </label>
                <input
                  value={albumTitle}
                  onChange={(event) => setAlbumTitle(event.target.value)}
                  className="mt-2 w-full max-w-xl border-b border-[#9e7829]/60 bg-transparent pb-2 text-xl font-semibold text-[#f4e7c8] outline-none focus:border-[#e8c46d]"
                  maxLength={100}
                />
                <p className="mt-2 truncate text-xs text-[#928a7e]">
                  {fileName}
                </p>
              </div>

              <div className="flex items-end gap-2">
                <label className="block text-xs text-[#aaa295]">
                  Total PDF pages
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={pageCount}
                    onChange={(event) => {
                      setPageCount(event.target.value);
                      setCurrentPage((current) =>
                        Math.min(current, Math.max(1, Number(event.target.value) || 1)),
                      );
                    }}
                    placeholder="e.g. 47"
                    className="mt-1 block w-28 rounded-lg border border-[#7b612b]/60 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[#e8c46d]"
                  />
                </label>
                <button
                  type="button"
                  onClick={resetPreview}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs text-[#c4bba9] transition hover:bg-white/5"
                >
                  <X size={14} /> Change PDF
                </button>
              </div>
            </section>

            {!pageCount || Number(pageCount) < 1 ? (
              <div className="rounded-xl border border-[#96752f]/40 bg-[#211a0d] p-4 text-sm text-[#e8d6a8]">
                Enter the total number of pages in the PDF to enable the album
                controls. PDF page count is entered manually in this prototype.
              </div>
            ) : (
              <section
                ref={bookRef}
                className="relative overflow-hidden rounded-3xl border border-[#9e7829]/40 bg-[radial-gradient(ellipse_at_center,#31230e,#100e09_68%)] p-3 shadow-[0_25px_90px_rgba(0,0,0,0.65)] sm:p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d6a83d]">
                      Memory Maker
                    </p>
                    <p className="mt-1 text-sm text-[#c2b8a5]">{albumTitle}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-[#b68b32]/40 px-3 py-1 text-[11px] uppercase tracking-wider text-[#e7c66f]">
                      {isOpen ? "Album open" : "Cover"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleFullscreen()}
                      className="rounded-full border border-[#b68b32]/40 p-2 text-[#e8c46d] transition hover:bg-[#b68b32]/10"
                      aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                    >
                      <Expand size={17} />
                    </button>
                  </div>
                </div>

                <div
                  className="relative mx-auto w-full max-w-6xl overflow-hidden rounded-lg bg-[#f5f0e5] shadow-[0_20px_55px_rgba(0,0,0,0.55)]"
                  style={{ aspectRatio: "3 / 2", perspective: "2200px" }}
                  onTouchStart={onTouchStart}
                  onTouchEnd={onTouchEnd}
                >
                  <iframe
                    key={visiblePage}
                    title={"Wedding album PDF page " + visiblePage}
                    src={pageSource(visiblePage)}
                    className="absolute inset-0 h-full w-full border-0 bg-white"
                    referrerPolicy="no-referrer"
                  />

                  {isOpen && (
                    <div
                      className="absolute inset-0 z-10 touch-pan-y bg-transparent"
                      onTouchStart={onTouchStart}
                      onTouchEnd={onTouchEnd}
                      aria-label="Swipe left or right to turn album pages"
                    />
                  )}

                  {flippingTo !== null && (
                    <div
                      className={
                        "mm-album-turn " +
                        (flipDirection === "previous" ? "mm-album-turn-reverse" : "")
                      }
                      style={{ animationDuration: FLIP_DURATION_MS + "ms" }}
                      aria-hidden="true"
                    >
                      <div className="mm-album-face mm-album-face-front">
                        <iframe
                          title="Current album page"
                          src={pageSource(currentPage)}
                          className="h-full w-full border-0 bg-white"
                          tabIndex={-1}
                        />
                      </div>
                      <div className="mm-album-face mm-album-face-back">
                        <iframe
                          title="Next album page"
                          src={pageSource(flippingTo)}
                          className="h-full w-full border-0 bg-white"
                          tabIndex={-1}
                        />
                      </div>
                    </div>
                  )}

                  {!isOpen && (
                    <div className="absolute inset-0 z-20 flex items-end justify-center bg-gradient-to-t from-black/70 via-transparent to-transparent p-5 sm:p-8">
                      <button
                        type="button"
                        onClick={openAlbum}
                        className="inline-flex items-center gap-3 rounded-full border border-[#f3d782]/70 bg-[#d9a92f] px-6 py-3 text-sm font-semibold text-[#211707] shadow-xl transition hover:scale-[1.02] hover:bg-[#efc04d]"
                      >
                        <BookOpen size={19} /> Open your album
                      </button>
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-px bg-gradient-to-b from-transparent via-black/20 to-transparent" />
                  <div className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_0_30px_rgba(0,0,0,0.12)]" />
                </div>

                {isOpen && (
                  <div className="mx-auto mt-5 flex max-w-6xl flex-wrap items-center gap-3 rounded-full border border-[#705722]/60 bg-black/40 p-2 sm:gap-4 sm:px-4">
                    <button
                      type="button"
                      onClick={goPrevious}
                      disabled={!canGoPrevious}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#94752e]/60 text-[#e6bd55] transition hover:bg-[#b68b32]/10 disabled:opacity-30"
                      aria-label="Previous page"
                    >
                      <ArrowLeft size={20} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <input
                        type="range"
                        min="2"
                        max={Math.max(2, totalPages)}
                        value={Math.min(currentPage, Math.max(2, totalPages))}
                        onChange={(event) => {
                          const next = Number(event.target.value);
                          stopFlip();
                          setCurrentPage(next);
                        }}
                        className="w-full accent-[#e2b53c]"
                        aria-label="Album page position"
                      />
                    </div>
                    <span className="min-w-16 rounded-full border border-[#94752e]/60 px-3 py-2 text-center text-xs font-semibold text-[#f3d782]">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={goNext}
                      disabled={!canGoNext}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#94752e]/60 text-[#e6bd55] transition hover:bg-[#b68b32]/10 disabled:opacity-30"
                      aria-label="Next page"
                    >
                      <ArrowRight size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={closeAlbum}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#94752e]/60 text-[#c4bba9] transition hover:bg-white/5"
                      aria-label="Close album"
                    >
                      <RotateCcw size={17} />
                    </button>
                  </div>
                )}
              </section>
            )}
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-red-900/60 bg-red-950/40 p-3 text-sm text-red-200">
            {error}
          </p>
        )}

        <p className="mt-6 text-center text-xs leading-5 text-[#81786a]">
          Testing prototype only · The selected PDF stays in this browser
          session and is never uploaded or shared.
        </p>
      </div>

      <style jsx global>{`
        @keyframes mmAlbumTurnNext {
          from { transform: rotateY(0deg); }
          to { transform: rotateY(-180deg); }
        }
        @keyframes mmAlbumTurnPrevious {
          from { transform: rotateY(0deg); }
          to { transform: rotateY(180deg); }
        }
        .mm-album-turn {
          position: absolute;
          inset: 0;
          z-index: 15;
          transform-style: preserve-3d;
          transform-origin: left center;
          animation-name: mmAlbumTurnNext;
          animation-timing-function: cubic-bezier(0.22, 0.7, 0.2, 1);
          animation-fill-mode: forwards;
          box-shadow: 10px 0 24px rgba(0,0,0,0.25);
        }
        .mm-album-turn-reverse {
          transform-origin: right center;
          animation-name: mmAlbumTurnPrevious;
        }
        .mm-album-face {
          position: absolute;
          inset: 0;
          overflow: hidden;
          background: #fff;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .mm-album-face-back {
          transform: rotateY(180deg);
        }
        @media (prefers-reduced-motion: reduce) {
          .mm-album-turn {
            animation-duration: 1ms !important;
          }
        }
      `}</style>
    </main>
  );
}
