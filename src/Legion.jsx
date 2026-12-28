import {standDown,followUp} from './conversation';
import {useState,useRef,useEffect} from 'react';
import {dispatch} from './legion';
import workerSource from './coach.worker.js?raw';
import runtime from 'legion-runtime';
import './legion.css';

const shortcuts=['Brief me','Next quest','Boss tactics','Schedule','My XP','Evening review'];
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
const synth=window.speechSynthesis;
const voiceKey='iron.legion.voice.v2';
const speakers={michael:'Michael · US',fenrir:'Fenrir · US',george:'George · UK'};
const voiceId=v=>JSON.stringify([v.voiceURI,v.lang,v.name]);
function preference(){
 try{return localStorage.getItem(voiceKey)||'michael'}catch{return 'michael'}
}
function englishVoices(){
 return (synth?.getVoices()||[]).filter(v=>/^en([-_]|$)/i.test(v.lang));
}
function Signal(){
 return <div className="signal" aria-hidden="true">{[8,15,23,10,19,28,12,21,10].map((n,i)=><i key={i} style={{height:n,animationDelay:-i*.23+'s'}}/>)}</div>
}
export function LegionLink({go}){
 return <button className="legionLink" onClick={()=>go('legion')}>
  <Signal/><strong>LEGION</strong><span>Talk to me ›</span>
 </button>
}
export function Legion(props){
 const {data,go,p,commit,todayKey,picture}=props;
 const [chat,setChat]=useState(()=>[{...dispatch('brief me',props)}]);
 const [question,type]=useState('');
 const [voices,setVoices]=useState(englishVoices);
 const [sound,setSound]=useState(preference);
 const neural=Object.hasOwn(speakers,sound);
 const chosen=voices.find(v=>voiceId(v)===sound);
 const audio=useRef(null),engine=useRef(null),job=useRef(0),sources=useRef(new Set()),watch=useRef(null);
 function unlock(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  audio.current??=new Audio();
  return audio.current.resume();
 }
 const sample=useRef(null);
 function preview(){
  if(mode!=='Ready')return stopAudio();
  if(!neural)return read('This is Legion. Take a breath. Choose one mission. See it through.');
  stopAudio();tell('');
  const clip=new Audio('/voices/'+sound+'.mp3');
  sample.current=clip;
  status('Speaking');
  clip.onended=()=>{if(sample.current===clip){sample.current=null;status('Ready')}};
  clip.play().catch(()=>{
   if(sample.current===clip){tell('Could not play the sample. Check your connection.');clip.onended()}
  });
 }
 function stopVoice(){
  if(sample.current){sample.current.pause();sample.current=null}
  clearTimeout(watch.current);
  engine.current?.postMessage({id:++job.current});
  for(const source of sources.current)source.stop();
  sources.current.clear();
 }
 function narrate(message){
  const id=++job.current;
  status('Preparing voice');
  function fail(){
   if(id!==job.current)return;
   stopVoice();engine.current?.terminate();engine.current=null;
   endTalk('Voice unavailable. Retry on Wi-Fi or choose a phone voice in LEGION voice.');
  }
  try{
   unlock().catch(fail);
   const ctx=audio.current;
   engine.current??=new Worker(new URL('./voice.worker.js',import.meta.url),{type:'module'});
   const w=engine.current;
   let end=0,done=false;
   const guard=()=>{clearTimeout(watch.current);watch.current=setTimeout(fail,180000)};
   guard();
   w.onerror=fail;
   w.onmessage=({data:r})=>{
    if(r.id!==id||job.current!==id)return;
    if(r.error)return fail();
    if(r.done){
     if(!end)return fail();
     done=true;clearTimeout(watch.current);
     if(!sources.current.size)finished();
     return;
    }
    if(ctx.state!=='running')return fail();
    guard();
    const buffer=ctx.createBuffer(1,r.samples.length,24000);
    buffer.copyToChannel(r.samples,0);
    const node=ctx.createBufferSource();
    node.buffer=buffer;node.connect(ctx.destination);sources.current.add(node);
    node.onended=()=>{
     sources.current.delete(node);
     if(id===job.current&&done&&!sources.current.size)finished();
    };
    const start=Math.max(ctx.currentTime,end);
    node.start(start);end=start+buffer.duration+.06;
    status('Speaking');
   };
   w.postMessage({id,name:sound,message});
  }catch{fail()}
 }
 useEffect(()=>{
  const refresh=()=>setVoices(englishVoices());
  synth?.addEventListener?.('voiceschanged',refresh);
  refresh();
  return ()=>synth?.removeEventListener?.('voiceschanged',refresh);
 },[]);
 function tune(next){
  stopAudio();tell('');setSound(next);
  try{localStorage.setItem(voiceKey,next)}
  catch{tell('Voice changes will only last for this session.')}
 }
 const [voice,speakBack]=useState(false);
 const [mode,status]=useState('Ready');
 const [hint,tell]=useState('');
 const [model,showModel]=useState('Off');
 const [busy,wait]=useState(false);
 const reader=useRef(null),mic=useRef(null),worker=useRef(null),log=useRef(null),timer=useRef(null);
 const latest=chat.at(-1);
 const [talking,setTalking]=useState(false);
 const session=useRef(false),restart=useRef(null),idle=useRef(null),resume=useRef(null);
 const awaitingAI=useRef(false);
 function endTalk(reason='Conversation ended.'){
  session.current=false;setTalking(false);stopAudio();tell(reason);
 }
 function startTalk(){
  if(neural){try{unlock().catch(()=>{})}catch{}}
  session.current=true;setTalking(true);listen();
 }
 function finished(){
  status('Ready');
  if(session.current)restart.current=setTimeout(()=>{
   if(session.current&&!document.hidden)resume.current();
  },400);
 }
 useEffect(()=>{resume.current=listen});
 useEffect(()=>{
  function hide(){if(session.current)endTalk()}
  function check(){if(document.hidden)hide()}
  document.addEventListener('visibilitychange',check);
  window.addEventListener('pagehide',hide);
  return ()=>{
   session.current=false;
   document.removeEventListener('visibilitychange',check);
   window.removeEventListener('pagehide',hide);
  };
 },[]);
 function stopAudio(){
  clearTimeout(restart.current);clearTimeout(idle.current);

  stopVoice();
  if(reader.current){reader.current=null;synth?.cancel()}
  if(mic.current){const r=mic.current;mic.current=null;r.abort()}
  status('Ready');
 }
 function release(){
  if(awaitingAI.current){awaitingAI.current=false;if(session.current)endTalk()}
  clearTimeout(timer.current);
  const w=worker.current;
  if(w){w.terminate();w.urls.forEach(url=>URL.revokeObjectURL(url))}
  worker.current=null;showModel('Off');wait(false);
 }
 useEffect(()=>()=>{stopAudio();engine.current?.terminate();audio.current?.close();release()},[]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[chat,busy]);
 function read(message){
  stopAudio();tell('');
  if(neural)return narrate(message);
  if(!chosen){endTalk("Choose an available LEGION voice.");return}
  if(!synth||!window.SpeechSynthesisUtterance){endTalk('Read aloud is unavailable in this browser.');return}
  const u=new SpeechSynthesisUtterance(message.replaceAll('·',', '));
  reader.current=u;
  u.voice=chosen;u.lang=chosen.lang;
  const finish=()=>{if(reader.current===u){reader.current=null;finished()}};
  u.onend=finish;
  u.onerror=()=>{if(reader.current===u)endTalk('Could not play this voice. Check your device’s speech settings.')};
  status('Speaking');try{synth.speak(u)}catch{endTalk('Speech unavailable. Try another voice.')}
 }
 function reply(item){
  setChat(old=>[...old.slice(-11),item]);
  if(voice||session.current)read(item.message);
 }
 useEffect(()=>{if(latest.ai&&awaitingAI.current){awaitingAI.current=false;if(session.current||(!latest.conversation&&voice))read(latest.message)}},[latest]);
 function toggleLion(){
  if(!mic.current)return listen();
  // Let recognition return any final words before closing the mic.
  try{mic.current.stop()}catch{endTalk()}
 }
 function listen(){
  stopAudio();tell('');
  if(!Recognition){endTalk('Use the microphone on your keyboard to dictate.');return}
  try{
   const r=new Recognition();mic.current=r;r.lang='en-US';r.continuous=false;
   r.interimResults=false;
   let spoken='';
   r.onresult=e=>{
    if(mic.current!==r)return;
    spoken=Array.from(e.results).filter(result=>result.isFinal)
     .map(result=>result[0].transcript.trim()).join(' ').trim();
   };
   r.onerror=()=>{
    if(mic.current!==r)return;
    mic.current=null;endTalk('No speech captured. Tap the lion to try again.');
   };
   r.onend=()=>{
    if(mic.current!==r)return;
    mic.current=null;clearTimeout(idle.current);status('Ready');
    if(!spoken)return endTalk('Nothing heard. Tap the lion to try again.');
    if(spoken.length>350)return endTalk('Message too long. Try a shorter question.');
    sendVoice.current(spoken);
   };
   if(session.current){
    idle.current=setTimeout(()=>{if(mic.current===r)endTalk('Conversation timed out.')},20000);
    r.onspeechstart=()=>{if(mic.current===r)clearTimeout(idle.current)};
   }
   status('Listening');r.start();
  }catch{endTalk('Microphone unavailable. Use keyboard dictation.')}
 }
 function load(){
  function failed(){release();tell('On-device AI unavailable. Your built-in commands still work.')}
  try{
   const urls=[workerSource].map(source=>URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
   const w=new Worker(urls[0]);worker.current=w;w.urls=urls;
   w.onerror=failed;
   w.onmessage=({data:r})=>{
    if(worker.current!==w)return;
    if(r.failed)return failed();
    if(r.ready){showModel('Ready');clearTimeout(timer.current)}
    if(r.progress!=null)showModel('Loading '+r.progress+'%');
    if(r.answer){wait(false);clearTimeout(timer.current);setChat(old=>[...old.slice(-11),{message:r.answer,ai:true,conversation:awaitingAI.current==='talk'}])}
   };
   showModel('Loading');tell('');timer.current=setTimeout(failed,600000);w.postMessage({load:true,runtime});
  }catch{failed()}
 }
 const sendVoice=useRef(null);
 useEffect(()=>{sendVoice.current=text=>submit(text,true)});
 function submit(raw,spoken=false){
  const q=raw.trim();if(!q||busy)return;
  stopAudio();if(!spoken)type('');tell('');
  if(session.current&&standDown(q))return endTalk('Standing down. Microphone off.');
  const item=(session.current&&followUp(q,latest,props.quests))||dispatch(q,props);
  if(item)return reply({...item,q});
  if(model!=='Ready')return reply({q,message:'I can brief you, review your day, check quests or plan overtime. For other questions, enable local AI in settings.'});
  const messages=[{role:'system',content:'You are LEGION, a concise, supportive planning assistant. Give a practical next step in two sentences. No medical advice or invented records. You cannot change data. Current status: '+p.rank+', level '+p.level+', '+p.activity+' activity XP today. '+p.boss.hp+' boss HP.'},
   ...chat.slice(-4).filter(m=>m.message).flatMap(m=>[...(m.q?[{role:'user',content:m.q}]:[]),{role:'assistant',content:m.message}]),{role:'user',content:q}];
  awaitingAI.current=session.current?'talk':'single';
  setChat(old=>[...old.slice(-11),{q,message:''}]);wait(true);
  timer.current=setTimeout(()=>{release();tell('The model timed out. Try a built-in command.')},90000);
  worker.current.postMessage({messages});
 }
 function apply(){
  const item=dispatch(latest.q,props);
  if(item?.hours!==latest.hours||item.day!==todayKey||latest.day!==todayKey||item.summary!==latest.summary){reply({message:'The plan changed. Ask again to preview the new times.'});return}
  if(commit({...data,overtime:{...data.overtime,[todayKey]:item.hours}})){
   reply({message:'Saved for today. '+item.summary,tab:'schedule',label:'Check schedule'});
  }
 }
 return <div className="legion">
  <div className="line"><button onClick={()=>go('home')}>‹ Home</button><small>{p.rank} · Level {p.level}</small></div>
  <section className={'console '+(mode!=='Ready'||busy?'active':'')}>
   <button type="button" className="orb" disabled={busy} onClick={toggleLion}
    aria-label={mode==='Listening'?'Finish and send':'Talk to LEGION'}>
    <img src={picture} alt="" draggable="false"/>
   </button>
   <div><h1>LEGION</h1><small role="status">{busy?'Thinking':mode} · {model==='Ready'?'Local AI':'Commands'}</small>
    <div className="lionHint"><Signal/>{busy?'Thinking…':mode==='Listening'?'Pause to send':'Tap lion to talk'}</div>
   </div>
  </section>
  {talking?<div className="talkSession">
   <button onClick={()=>endTalk()}>End conversation</button>
   <p className="privacy">I’ll listen again after each reply. Say “Stand down, Legion” while I’m listening to finish.</p>
  </div>:mode==='Ready'&&!busy&&<button className="startTalk" onClick={startTalk}>Start conversation</button>}
  {!talking&&mode==='Listening'&&<button className="cancelVoice" onClick={stopAudio}>Cancel voice message</button>}
  {hint&&<p role="status">{hint}</p>}
  <div className="transcript"  ref={log} role="log" aria-label="Conversation">
   {chat.map((m,i)=><div key={i}>{m.q&&<p className="ask">{m.q}</p>}
    {m.message&&<div className="answer"><small>LEGION{m.ai?' · Local AI':''}</small><p>{m.message}</p>
     {i===chat.length-1&&m.hours!==undefined&&<div className="approve">
      <button onClick={apply}>Apply today</button><button onClick={()=>reply({message:'Cancelled. Today’s plan is unchanged.'})}>Cancel</button></div>}
     {m.tab&&<button className="jump" onClick={()=>go(m.tab)}>{m.label} ›</button>}
    </div>}
   </div>)}
   {busy&&<p>Thinking on this device…</p>}
  </div>
  {neural&&<p className="privacy">First spoken reply loads about 105 MB. Preview voices below before downloading.</p>}
  {!talking&&<div className="audio-line"><button onClick={()=>mode==='Ready'?read(latest.message):stopAudio()} disabled={busy||!latest.message}>{mode==='Ready'?'Read aloud':mode==='Listening'?'Cancel':'Stop'}</button>
   <label><input type="checkbox" checked={voice} onChange={e=>{speakBack(e.target.checked);if(!e.target.checked)stopAudio();else if(neural){try{unlock().catch(()=>{})}catch{}}}}/> Speak replies</label></div>}
  <div className="shortcuts">{shortcuts.map(t=><button key={t} disabled={busy} onClick={()=>submit(t)}>{t}</button>)}</div>
  <form onSubmit={e=>{e.preventDefault();submit(question)}}>
   <input aria-label="Message LEGION" maxLength={350} value={question} onChange={e=>type(e.target.value)} enterKeyHint="send" placeholder={mode==='Listening'?'Listening…':'Ask LEGION…'}/>
   <button disabled={!question.trim()||busy||mode==='Listening'}>Send</button>
  </form>
  <p className="privacy">Try “I worked two hours overtime.” Voice messages send automatically when you finish speaking. Browser speech services may process audio online.</p>
  <fieldset className="talkSettings" hidden={talking}><details className="control voicePanel"><summary>LEGION voice · {neural?speakers[sound].split(' ')[0]:'Phone'}</summary>
   <label>Voice
    <select value={sound} onChange={e=>tune(e.target.value)}>
     <optgroup label="Male voices · on device">
      {Object.entries(speakers).map(([key,name])=><option key={key} value={key}>{name}</option>)}
     </optgroup>
     {!neural&&!chosen&&<option value={sound} disabled>Unavailable</option>}
     <optgroup label="Phone voices">
      {voices.map((v,i)=><option key={i} value={voiceId(v)}>{v.name} · {v.lang}{v.localService?'':' · Online'}</option>)}
     </optgroup>
    </select>
   </label>
   <p>{neural?'Sample each voice at natural speed. Previews are under 100 KB. Spoken replies use the on-device model.':'Phone voices use your system settings. Online voices may send text to a speech service.'}</p>
   <button className="primary" disabled={busy||mode==='Listening'} onClick={preview}>{mode==='Preparing voice'?'Preparing voice… Tap to cancel':mode==='Speaking'?'Stop audio':'Preview voice'}</button>
  </details>
  <details className="control"><summary>Settings · Local AI {model}</summary>
   <p>Built-in commands work without a model. Open chat downloads Qwen2.5 0.5B and supporting files from Hugging Face and jsDelivr. Allow about 600 MB and use Wi-Fi. Older phones may struggle.</p>
   <p>Model replies run on this device and may be inaccurate. Only built-in commands can offer schedule changes. Leaving LEGION clears the conversation and stops the model. Downloaded files may stay cached.</p>
   <button className="primary" onClick={model==='Off'?load:release}>{model==='Off'?'Download & enable local AI':'Turn off local AI'}</button>
  </details></fieldset>
 </div>
}
