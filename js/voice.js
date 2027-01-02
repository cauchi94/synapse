/* ---------- the recorded voice: every fixed call, said by one natural voice (Heart, from Kokoro) and kept in voice/calls.bin.
   Words with no recording, such as a name you typed, are said by the phone's own voice instead: see speak() in run.js.
   tools/make-voice.py makes the file and explains how it is packed. ---------- */
let calls1=null,clipNow=null;/* calls1 = {at:{words:[first byte, samples, first step]}, d:bytes}; clipNow = what is playing, until it ends */
fetch($('voicefile').href).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{const n=new DataView(b).getUint32(0,true);
  calls1={at:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),d:new Uint8Array(b,4+n)}}).catch(()=>{});/* no file: the phone's voice */
const vkey=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
/* the recordings that make up a sentence: the whole of it if there is one, else its parts. Null when a part is missing. */
function clipParts(t,slow){const has=k=>slow&&calls1.at['~'+k]?'~'+k:calls1.at[k]?k:'',whole=has(vkey(t));if(whole)return[whole];
  const P=t.replace(/(\d) rep/,'$1, rep').split(/[.:]/).flatMap(s=>has(vkey(s))?[s]:s.split(',')).map(vkey).filter(Boolean).map(has);return P.length&&P.every(Boolean)?P:null}
const PCMSTEP=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
function clipSound(k){const[o,n,i0]=calls1.at[k],d=calls1.d,b=ac.createBuffer(1,n,24000),x=b.getChannelData(0);let p=0,i=i0,acc=0,have=0,j=o;
  for(let s=0;s<n;s++){if(have<5){acc|=d[j++]<<have;have+=8}const c=acc&31,m=c&15,st=PCMSTEP[i];acc>>=5;have-=5;
    let q=st>>4;if(m&8)q+=st;if(m&4)q+=st>>1;if(m&2)q+=st>>2;if(m&1)q+=st>>3;
    p=Math.max(-32768,Math.min(32767,c&16?p-q:p+q));i=Math.max(0,Math.min(88,i+(m<8?-1:[1,2,4,6,8,10,13,16][m-8])));x[s]=p/32768}
  return b}
/* says it now and returns true, or returns false when the phone's voice has to. A new call cuts off the one before it. */
function playClip(t,slow){if(db.voiceName||!calls1||!ac||ac.state!=='running')return false;const P=clipParts(t,slow);if(!P)return false;
  try{hushClip();const me=clipNow={end:0,src:[]};let at=ac.currentTime;
    for(const k of P){const s=ac.createBufferSource();s.buffer=clipSound(k);s.connect(ac.destination);s.start(at);at+=s.buffer.duration+.06;me.src.push(s)}
    me.end=at-.06;me.src[me.src.length-1].onended=()=>{if(clipNow===me)clipNow=null};return true}catch(e){clipNow=null;return false}}
function hushClip(){if(clipNow)for(const s of clipNow.src)try{s.stop()}catch(e){}clipNow=null}
/* the sound's own clock decides, so a missed "ended" can't leave it talking for ever */
const clipTalking=()=>!!clipNow&&!!ac&&ac.state==='running'&&ac.currentTime<clipNow.end;
