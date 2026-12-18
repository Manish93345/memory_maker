import { Suspense } from "react";
import PhotoSelectionClient from "@/features/photo-selection/components/PhotoSelectionClient";

type PageProps = {
  params: Promise<{ sessionId: string }>;
};

async function SelectionPageContent({ params }: PageProps) {
  const { sessionId } = await params;

  return <PhotoSelectionClient sessionId={sessionId} />;
}

export default function SelectionPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#faf8f4]">
          <p className="text-sm text-[#a88a5b]">
            Preparing your private gallery...
          </p>
        </main>
      }
    >
      <SelectionPageContent params={params} />
    </Suspense>
  );
}