import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});

serve(async(req)=>{
  if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
  if(req.method!=="POST") return out({error:"method_not_allowed"},405);

  const auth=req.headers.get("Authorization");
  if(!auth) return out({error:"unauthorized"},401);

  const supabase=createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    {global:{headers:{Authorization:auth}}}
  );

  const {data:{user},error:authError}=await supabase.auth.getUser(auth.replace("Bearer ",""));
  if(authError||!user) return out({error:"unauthorized"},401);

  const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).single();
  if(!profile||!["jefe","admin"].includes(profile.role)) return out({error:"forbidden"},403);

  const p=await req.json().catch(()=>null);
  if(!p?.event_id) return out({error:"event_id_required"},400);

  const {data:event,error:eventError}=await supabase.from("alert_events").select("id,area_id,level,message,sent_at").eq("id",p.event_id).single();
  if(eventError||!event) return out({error:"event_not_found"},404);

  const {data:area}=await supabase.from("areas").select("name").eq("id",event.area_id).single();
  const {data:destinations}=await supabase.from("alert_destinations").select("channel,destination,label,levels,enabled").eq("enabled",true);
  const ds=(destinations||[]).filter((d:any)=>Array.isArray(d.levels)&&d.levels.includes(event.level));

  const results=[];
  for(const d of ds){
    try{
      const url=d.channel==="email"?Deno.env.get("HPJRM_EMAIL_WEBHOOK_URL"):d.channel==="whatsapp"?Deno.env.get("HPJRM_WHATSAPP_WEBHOOK_URL"):null;
      if(!url){results.push({channel:d.channel,destination:d.destination,status:"not_configured"});continue;}
      const text="🚨 PEDIATRÍA HPJRM\n"+(area?.name||"Área")+"\n"+event.message;
      const body=d.channel==="email"
        ? {to:d.destination,subject:"🚨 PEDIATRÍA HPJRM · "+String(event.level).toUpperCase()+" · "+(area?.name||"Área"),text,html:"<h2>🚨 PEDIATRÍA HPJRM</h2><p><b>"+(area?.name||"Área")+"</b></p><p>"+event.message+"</p>"}
        : {to:d.destination,text};
      const rr=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      results.push({channel:d.channel,destination:d.destination,status:rr.ok?"sent":"failed"});
    }catch(_){results.push({channel:d.channel,destination:d.destination,status:"failed"});}
  }
  return out({event_id:event.id,results});
});