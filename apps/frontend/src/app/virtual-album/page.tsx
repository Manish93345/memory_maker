import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Virtual Wedding Album Demo",
  description:
    "Explore the Memory Maker virtual wedding album demo using synthetic sample pages.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function VirtualAlbumDemoPage() {
  return (
    <main className="fixed inset-0 h-[100dvh] overflow-hidden bg-[#100f0c]">
      <iframe
        src="/virtual-album-demo/index.html"
        title="Memory Maker Virtual Wedding Album Demo"
        className="h-full w-full border-0"
        allow="fullscreen; clipboard-write"
        allowFullScreen
        referrerPolicy="no-referrer"
      />
    </main>
  );
}
