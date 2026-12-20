import {NextRequest,NextResponse} from "next/server";
import {DJANGO_API_BASE_URL} from "@/features/photo-selection/services/api-config";
export async function GET(request:NextRequest){
 const session=request.cookies.get("mm_owner_session")?.value;
 if(!session)return NextResponse.json({authenticated:false},{status:401});
 try{
  const base=DJANGO_API_BASE_URL.replace(/\/+$/,"");
  const result=await fetch(base+"/admin/",{headers:{Cookie:"sessionid="+session},cache:"no-store",redirect:"manual"});
  return result.status===200?NextResponse.json({authenticated:true}):NextResponse.json({authenticated:false},{status:401});
 }catch{return NextResponse.json({authenticated:false},{status:502});}
}