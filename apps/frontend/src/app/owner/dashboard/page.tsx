import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DJANGO_API_BASE_URL } from "@/features/photo-selection/services/api-config";
import OwnerDashboardClient from "./OwnerDashboardClient";

export const instant = false;

type Gallery = {
  id: string;
  name: string;
  project_code: string;
  photo_count: number;
  selectable_photo_count: number;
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
  export: {
    export_id: string;
    status: string;
    total_photos: number;
    exported_photos: number;
    pending_photos: number;
    running_photos: number;
    failed_photos: number;
    error_message: string;
  } | null;
};

export default async function OwnerDashboardPage() {
  const session = (await cookies()).get("mm_owner_session")?.value;
  if (!session) redirect("/owner/login");

  let base = DJANGO_API_BASE_URL;
  while (base.endsWith("/")) base = base.slice(0, -1);
  const headers = { Cookie: "sessionid=" + session };

  let authenticated = false;
  try {
    const response = await fetch(base + "/admin/", {
      headers,
      cache: "no-store",
      redirect: "manual",
    });
    authenticated = response.status === 200;
  } catch {
    redirect("/owner/login");
  }
  if (!authenticated) redirect("/owner/login");

  let initialGalleries: Gallery[] = [];
  let initialSessions: Session[] = [];
  let initialError = "";
  let unauthorized = false;

  try {
    const [galleryResponse, sessionResponse] = await Promise.all([
      fetch(base + "/api/owner/galleries/", {
        headers,
        cache: "no-store",
      }),
      fetch(base + "/api/owner/selections/", {
        headers,
        cache: "no-store",
      }),
    ]);

    unauthorized =
      galleryResponse.status === 401 ||
      galleryResponse.status === 403 ||
      sessionResponse.status === 401 ||
      sessionResponse.status === 403;

    if (!unauthorized && (!galleryResponse.ok || !sessionResponse.ok)) {
      initialError = "Unable to load owner dashboard data. Use Refresh to try again.";
    } else if (!unauthorized) {
      [initialGalleries, initialSessions] = await Promise.all([
        galleryResponse.json() as Promise<Gallery[]>,
        sessionResponse.json() as Promise<Session[]>,
      ]);
    }
  } catch {
    initialError = "Owner service is temporarily unavailable. Use Refresh to try again.";
  }

  if (unauthorized) redirect("/owner/login");

  return (
    <OwnerDashboardClient
      initialGalleries={initialGalleries}
      initialSessions={initialSessions}
      initialError={initialError}
    />
  );
}
