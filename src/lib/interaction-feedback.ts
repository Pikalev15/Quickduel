const key="quickduel:interaction-feedback";
const event="quickduel:interaction-feedback-changed";
export function feedbackEnabled() { try { return localStorage.getItem(key)==="true"; } catch { return false; } }
export function setFeedbackEnabled(enabled:boolean) { try { localStorage.setItem(key,String(enabled)); } catch {} window.dispatchEvent(new Event(event)); }
export function subscribeFeedback(callback:()=>void) {
  window.addEventListener(event,callback);window.addEventListener("storage",callback);
  return()=>{window.removeEventListener(event,callback);window.removeEventListener("storage",callback);};
}
export function interactionFeedback() {
  if(!feedbackEnabled() || typeof window==="undefined") return;
  if(/^\/(match|play|daily|duel|onboarding)(\/|$)/.test(location.pathname)) return;
  try { if(!matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(12); } catch {}
  try {
    const context=new AudioContext();
    const tone=context.createOscillator(), gain=context.createGain();
    tone.type="sine"; tone.frequency.value=520;
    tone.connect(gain).connect(context.destination);
    const now=context.currentTime;
    gain.gain.setValueAtTime(.018,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.07);
    tone.start(now);tone.stop(now+.08);
    tone.onended=()=>{void context.close().catch(()=>{});};
    if(context.state!=="running") void context.close().catch(()=>{});
  } catch {}
}
