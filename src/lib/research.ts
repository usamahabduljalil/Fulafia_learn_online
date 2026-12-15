export const RESEARCH_PROTOCOL_VERSION = "fulafia-pilot-1";
export const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? "local-unversioned";

export function windowSignals(faceSamples: number, attentiveSamples: number, focusSamples: number, focusedSeconds: number, audioSeconds: number, speakingSeconds: number, turns: number) {
  const face = faceSamples >= 10;
  const focus = focusSamples >= 24;
  const audio = audioSeconds >= 24;
  return {
    availability: { face, focus, audio },
    attention: face ? Math.round(attentiveSamples / faceSamples * 100) : null,
    screenFocus: focus ? Math.min(100, Math.round(focusedSeconds / focusSamples * 100)) : null,
    voice: audio ? Math.min(100, Math.round(speakingSeconds / 10 * 70 + turns * 10)) : null,
  };
}

export function downloadJson(data: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a"); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
