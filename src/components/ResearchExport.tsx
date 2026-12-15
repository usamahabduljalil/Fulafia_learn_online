import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { downloadJson } from "@/lib/research";

export function ResearchExport({sessionId}:{sessionId:string}) {
  const [busy,setBusy]=useState(false); const [error,setError]=useState<string|null>(null);
  const run=async()=>{
    setBusy(true); setError(null);
    try {
      const {data,error:failure}=await supabase.rpc("export_research_session",{_session_id:sessionId});
      if(failure)throw failure;
      downloadJson(data,`research-${sessionId}.json`);
    } catch(e) { setError(e instanceof Error?e.message:(e as {message?:string}).message??"Research export failed"); }
    finally{setBusy(false);}
  };
  return <div><Button variant="outline" onClick={run} disabled={busy}>{busy?"Exporting…":"Research observations (JSON)"}</Button>{error&&<p role="alert" className="max-w-xs text-sm text-destructive">{error}</p>}</div>;
}
