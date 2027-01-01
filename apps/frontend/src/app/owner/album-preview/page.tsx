import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DJANGO_API_BASE_URL } from "@/features/photo-selection/services/api-config";
import VirtualAlbumPreviewClient from "./VirtualAlbumPreviewClient";

export const dynamic = "force-dynamic";

export default async function OwnerAlbumPreviewPage() {
  const session = (await cookies()).get("mm_owner_session")?.value;
  if (!session) redirect("/owner/login");

  const base = DJANGO_API_BASE_URL.replace(/\/+$/, "");
  let authenticated = false;

  try {
    const response = await fetch(base + "/admin/", {
      headers: { Cookie: "sessionid=" + session },
      cache: "no-store",
      redirect: "manual",
    });
    authenticated = response.status === 200;
  } catch {
    redirect("/owner/login");
  }

  if (!authenticated) redirect("/owner/login");

  return <VirtualAlbumPreviewClient />;
}
