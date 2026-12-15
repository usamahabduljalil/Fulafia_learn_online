import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { analyzeFaceAttention } from "@/lib/faceEngine";
import { useSpeechParticipation } from "@/hooks/useSpeechParticipation";
import { APP_VERSION, windowSignals } from "@/lib/research";

type Scores = { overall: number | null; attention: number | null; screenFocus: number | null; voice: number | null };
const emptyCounters=()=>({face:0,present:0,attentive:0,focus:0,focused:0});
export function EngagementTracker({sessionId,mediaStream}:{sessionId:string;mediaStream:MediaStream|null}) {
  const {role}=useAuth(); const videoRef=useRef<HTMLVideoElement>(null);
  const [metrics,setMetrics]=useState<Scores>({overall:null,attention:null,screenFocus:null,voice:null});
  const [error,setError]=useState<string|null>(null); const [count,setCount]=useState(0); const [nudge,setNudge]=useState(false);
  const consumeSpeech=useSpeechParticipation(mediaStream,role==="student");
  useEffect(()=>{
    if(role!=="student" || !mediaStream || !videoRef.current) return;
    const video=videoRef.current; video.srcObject=mediaStream;
    let alive=true; let busy=false; let counters=emptyCounters(); let start=Date.now();
    setCount(0); setError(null); setNudge(false);
    void video.play().catch(()=>{if(alive)setError("Camera preview could not start. Check camera permissions.");});
    const focusTimer=window.setInterval(()=>{counters.focus++; if(document.visibilityState==="visible" && document.hasFocus())counters.focused++;},1000);
    const faceTimer=window.setInterval(()=>{
      if(busy || video.readyState<HTMLMediaElement.HAVE_CURRENT_DATA || !mediaStream.getVideoTracks().some(t=>t.enabled&&!t.muted&&t.readyState==="live"))return;
      busy=true; const current=counters;
      void analyzeFaceAttention(video).then(result=>{if(!alive || current!==counters)return; current.face++; if(result.present)current.present++; if(result.present&&result.facingForward)current.attentive++;})
        .catch(()=>undefined).finally(()=>{busy=false;});
    },2000);
    const reportTimer=window.setInterval(()=>{
      const end=Date.now(); const current=counters; counters=emptyCounters(); const speech=consumeSpeech();
      const signals=windowSignals(current.face,current.attentive,current.focus,current.focused,speech.observedSeconds,speech.speakingSeconds,speech.speakingTurns);
      const payload={session_id:sessionId,window_id:crypto.randomUUID(),window_started_at:new Date(start).toISOString(),window_ended_at:new Date(end).toISOString(),app_version:APP_VERSION,
        attention_score:signals.attention,screen_focus_score:signals.screenFocus,voice_activity_score:signals.voice,
        face_present:signals.availability.face?current.present>0:null,camera_enabled:mediaStream.getVideoTracks().some(t=>t.enabled),
        speaking_seconds:speech.speakingSeconds,speaking_turns:speech.speakingTurns,word_count:speech.wordCount,
        signal_availability:{...signals.availability,transcription:speech.transcriptionAvailable},
        sample_coverage:{face_samples:current.face,expected_face_samples:15,focus_samples:current.focus,expected_focus_samples:30,audio_seconds:speech.observedSeconds,transcription_seconds:speech.transcriptionSeconds,elapsed_seconds:(end-start)/1000}};
      start=end;
      void (async()=>{
        const {data,error:failure}=await supabase.functions.invoke("ingest-engagement",{body:payload});
        if(!alive)return;
        if(failure || !data?.metrics){
          let message=failure?.message ?? data?.error ?? "Metrics were not accepted";
          try { const response=(failure as {context?:Response}|null)?.context; if(response)message=(await response.clone().json()).error??message; } catch { /* Preserve SDK diagnostic. */ }
          setError(message); return;
        }
        setError(null); if(!data.duplicate)setCount(n=>n+1); setMetrics(data.metrics); setNudge(Boolean(data.nudge));
      })().catch(()=>{if(alive)setError("Tracking upload failed. Check your connection.");});
    },30000);
    return()=>{alive=false; clearInterval(focusTimer); clearInterval(faceTimer); clearInterval(reportTimer); video.srcObject=null;};
  },[consumeSpeech,mediaStream,role,sessionId]);
  if(role!=="student")return null;
  return <Card><video ref={videoRef} muted playsInline className="hidden"/><CardHeader><CardTitle>Your engagement</CardTitle></CardHeader><CardContent className="space-y-4">
    {error&&<p role="alert" className="text-sm text-destructive">Tracking upload failed: {error}</p>}
    {nudge&&<p role="status" className="rounded bg-amber-50 p-3 text-amber-900">Quick check-in: refocus on the class and adjust your camera if needed.</p>}
    {([["Overall",metrics.overall],["Attention proxy",metrics.attention],["Screen focus",metrics.screenFocus],["Voice activity",metrics.voice]] as const).map(([label,value])=><div key={label}><div className="flex justify-between text-sm"><span>{label}</span><strong>{value===null?"Unavailable":`${value}%`}</strong></div>{value!==null&&<Progress value={value} className="mt-1 h-1.5"/>}</div>)}
    <p className="text-xs text-muted-foreground">{count?`${count} numeric samples sent.`:"The first sample is sent after 30 seconds."} Missing signals are unavailable, not zero. These indicators do not determine learning or misconduct.</p>
  </CardContent></Card>;
}
