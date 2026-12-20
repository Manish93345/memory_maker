import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {DJANGO_API_BASE_URL} from "@/features/photo-selection/services/api-config";
import OwnerDashboardClient from "./OwnerDashboardClient";
export default async function OwnerDashboardPage(){
 const session=(await cookies()).get("mm_owner_session")?.value;
 if(!session) redirect("/owner/login");
 try{const base=DJANGO_API_BASE_URL.replace(/\/+$/,"");const result=await fetch(base+"/admin/",{headers:{Cookie:"sessionid="+session},cache:"no-store",redirect:"manual"});if(result.status!==200)redirect("/owner/login");}catch{redirect("/owner/login");}
 return <OwnerDashboardClient/>;
}