import { useCallback, useEffect, useRef } from "react";

export interface SpeechWindow { speakingSeconds: number; speakingTurns: number; wordCount: number; observedSeconds: number; transcriptionSeconds: number; transcriptionAvailable: boolean; }
const empty = (): SpeechWindow => ({ speakingSeconds: 0, speakingTurns: 0, wordCount: 0, observedSeconds: 0, transcriptionSeconds: 0, transcriptionAvailable: false });

export function useSpeechParticipation(stream: MediaStream | null, enabled: boolean) {
  const metrics = useRef(empty());
  const epoch = useRef(0);
  const pending = useRef(new Set<number>());
  useEffect(() => {
    metrics.current = empty(); epoch.current += 1; pending.current.clear();
    if (!stream || !enabled || !stream.getAudioTracks().length) return;
    const context = new AudioContext({ sampleRate: 16000 });
    const source = context.createMediaStreamSource(stream);
    const processor = context.createScriptProcessor(4096, 1, 1);
    const gain = context.createGain(); gain.gain.value = 0;
    const worker = new Worker(new URL("../workers/speech.worker.ts", import.meta.url), { type: "module" });
    const resume = () => { if (context.state === "suspended") void context.resume().catch(() => undefined); };
    resume(); window.addEventListener("pointerdown", resume); window.addEventListener("keydown", resume);
    let chunks: Float32Array[] = []; let samples = 0; let speaking = false; let silentSeconds = 1;
    let chunkEpoch = epoch.current; let requestId = 0; let alive = true;
    let completedSeconds = 0; let asrFailed = false;
    const requests = new Map<number, {epoch:number;seconds:number}>();
    worker.onmessage = (event: MessageEvent<{ id: number; wordCount: number; error?: string }>) => {
      const request = requests.get(event.data.id); requests.delete(event.data.id); pending.current.delete(event.data.id);
      if (!alive || request?.epoch !== epoch.current) return;
      if (event.data.error) asrFailed = true;
      else { metrics.current.wordCount += event.data.wordCount; completedSeconds += request.seconds; }
      metrics.current.transcriptionSeconds = completedSeconds;
      metrics.current.transcriptionAvailable = completedSeconds >= 24;
    };
    worker.onerror = () => { asrFailed = true; pending.current.clear(); requests.clear(); metrics.current.transcriptionAvailable = false; };
    processor.onaudioprocess = (event) => {
      if (chunkEpoch !== epoch.current) { chunks=[]; samples=0; completedSeconds=0; chunkEpoch=epoch.current; }
      if (!stream.getAudioTracks().some(t => t.enabled && !t.muted && t.readyState === "live")) return;
      const input = new Float32Array(event.inputBuffer.getChannelData(0));
      const seconds = input.length / context.sampleRate;
      metrics.current.observedSeconds += seconds;
      let sum=0; for (const x of input) sum+=x*x;
      const active=Math.sqrt(sum/input.length)>0.018;
      if(active) {
        metrics.current.speakingSeconds+=seconds;
        if(!speaking && silentSeconds>=0.5) metrics.current.speakingTurns+=1;
        speaking=true; silentSeconds=0;
      } else { silentSeconds+=seconds; if(silentSeconds>=0.5) speaking=false; }
      if (asrFailed) return; // VAD continues without queuing audio after model failure.
      chunks.push(input); samples+=input.length;
      if(samples >= context.sampleRate*5) {
        // Backpressure prevents unbounded model queues. Incomplete ASR windows export null words.
        if(pending.current.size===0) {
          const merged=new Float32Array(samples); let offset=0;
          for(const chunk of chunks){merged.set(chunk,offset); offset+=chunk.length;}
          const ratio=context.sampleRate/16000;
          const audio=Float32Array.from({length:Math.round(merged.length/ratio)},(_,i)=>merged[Math.min(merged.length-1,Math.round(i*ratio))]);
          const id=requestId++; requests.set(id,{epoch:epoch.current,seconds:audio.length/16000}); pending.current.add(id);
          worker.postMessage({id,audio},[audio.buffer]);
        } else metrics.current.transcriptionAvailable=false;
        chunks=[]; samples=0;
      }
    };
    source.connect(processor); processor.connect(gain); gain.connect(context.destination);
    return () => { alive=false; window.removeEventListener("pointerdown",resume); window.removeEventListener("keydown",resume); processor.disconnect(); source.disconnect(); gain.disconnect(); worker.terminate(); void context.close(); };
  }, [enabled,stream]);
  return useCallback(() => {
    const value={...metrics.current, speakingSeconds:Math.round(metrics.current.speakingSeconds), transcriptionAvailable:metrics.current.transcriptionAvailable && pending.current.size===0};
    metrics.current=empty(); epoch.current+=1;
    return value;
  },[]);
}
