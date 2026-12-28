import {useState,useRef,useEffect} from 'react';
import {dispatch} from './legion';
import workerSource from './coach.worker.js?raw';
import runtime from 'legion-runtime';
import './legion.css';

const shortcuts=['Brief me','Next quest','Boss tactics','Schedule','My XP','Evening review'];
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
const synth=window.speechSynthesis;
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
 const [voice,speakBack]=useState(false);
 const [mode,status]=useState('Ready');
 const [hint,tell]=useState('');
 const [model,showModel]=useState('Off');
 const [busy,wait]=useState(false);
 const reader=useRef(null),mic=useRef(null),worker=useRef(null),log=useRef(null),timer=useRef(null);
 const latest=chat.at(-1);
 function stopAudio(){
  if(reader.current){reader.current=null;synth?.cancel()}
  if(mic.current){const r=mic.current;mic.current=null;r.abort()}
  status('Ready');
 }
 function release(){
  clearTimeout(timer.current);
  const w=worker.current;
  if(w){w.terminate();w.urls.forEach(url=>URL.revokeObjectURL(url))}
  worker.current=null;showModel('Off');wait(false);
 }
 useEffect(()=>()=>{stopAudio();release()},[]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[chat,busy]);
 function read(message){
  stopAudio();tell('');
  if(!synth||!window.SpeechSynthesisUtterance){tell('Read aloud is unavailable in this browser.');return}
  const u=new SpeechSynthesisUtterance(message.replaceAll('·',', '));
  reader.current=u;
  u.lang='en-US';u.pitch=.82;u.rate=.97;
  const voices=synth.getVoices().filter(v=>v.lang.startsWith('en'));
  u.voice=voices.find(v=>v.localService&&/david|daniel|mark|alex|guy|james/i.test(v.name))||voices.find(v=>v.localService)||voices[0]||null;
  const finish=()=>{if(reader.current===u){reader.current=null;status('Ready')}};
  u.onend=finish;
  u.onerror=()=>{if(reader.current===u)tell('Could not play this voice. Check your device’s speech settings.');finish()};
  status('Speaking');synth.speak(u);
 }
 function reply(item){
  setChat(old=>[...old.slice(-11),item]);
  if(voice)read(item.message);
 }
 useEffect(()=>{if(latest.ai&&voice)read(latest.message)},[latest]);
 function toggleLion(){
  if(!mic.current)return listen();
  // Let recognition return any final words before closing the mic.
  try{mic.current.stop()}catch{stopAudio()}
 }
 function listen(){
  stopAudio();tell('');
  if(!Recognition){tell('Use the microphone on your keyboard to dictate.');return}
  try{
   const r=new Recognition();mic.current=r;r.lang='en-US';r.continuous=false;
   r.onresult=e=>{if(mic.current===r)type(e.results[0][0].transcript.slice(0,350))};
   r.onerror=()=>{if(mic.current===r)tell('No speech captured. Try keyboard dictation or type below.')};
   r.onend=()=>{if(mic.current===r){mic.current=null;status('Ready')}};
   status('Listening');r.start();
  }catch{stopAudio();tell('Microphone unavailable. Use keyboard dictation.')}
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
    if(r.answer){wait(false);clearTimeout(timer.current);setChat(old=>[...old.slice(-11),{message:r.answer,ai:true}])}
   };
   showModel('Loading');tell('');timer.current=setTimeout(failed,600000);w.postMessage({load:true,runtime});
  }catch{failed()}
 }
 function submit(raw){
  const q=raw.trim();if(!q||busy)return;
  stopAudio();type('');tell('');
  const item=dispatch(q,props);
  if(item)return reply({...item,q});
  if(model!=='Ready')return reply({q,message:'I can brief you, review your day, check quests or plan overtime. For other questions, enable local AI in settings.'});
  const messages=[{role:'system',content:'You are LEGION, a concise, supportive planning assistant. Give a practical next step in two sentences. No medical advice or invented records. You cannot change data. Current status: '+p.rank+', level '+p.level+', '+p.activity+' activity XP today. '+p.boss.hp+' boss HP.'},
   ...chat.slice(-4).filter(m=>m.message).flatMap(m=>[...(m.q?[{role:'user',content:m.q}]:[]),{role:'assistant',content:m.message}]),{role:'user',content:q}];
  setChat(old=>[...old,{q,message:''}]);wait(true);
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
    aria-label={mode==='Listening'?'Stop listening':'Talk to LEGION'}>
    <img src={picture} alt="" draggable="false"/>
   </button>
   <div><h1>LEGION</h1><small role="status">{busy?'Thinking':mode} · {model==='Ready'?'Local AI':'Commands'}</small>
    <div className="lionHint"><Signal/>{busy?'Thinking…':mode==='Listening'?'Tap to stop':'Tap lion to talk'}</div>
   </div>
  </section>
  <div className="transcript" ref={log} role="log" aria-label="Conversation">
   {chat.map((m,i)=><div key={i}>{m.q&&<p className="ask">{m.q}</p>}
    {m.message&&<div className="answer"><small>LEGION{m.ai?' · Local AI':''}</small><p>{m.message}</p>
     {i===chat.length-1&&m.hours!==undefined&&<div className="approve">
      <button onClick={apply}>Apply today</button><button onClick={()=>reply({message:'Cancelled. Today’s plan is unchanged.'})}>Cancel</button></div>}
     {m.tab&&<button className="jump" onClick={()=>go(m.tab)}>{m.label} ›</button>}
    </div>}
   </div>)}
   {busy&&<p>Thinking on this device…</p>}
  </div>
  <div className="audio-line"><button onClick={()=>mode==='Ready'?read(latest.message):stopAudio()} disabled={busy||!latest.message}>{mode==='Ready'?'Read aloud':'Stop'}</button>
   <label><input type="checkbox" checked={voice} onChange={e=>{speakBack(e.target.checked);if(!e.target.checked)stopAudio()}}/> Speak replies</label></div>
  <div className="shortcuts">{shortcuts.map(t=><button key={t} disabled={busy} onClick={()=>submit(t)}>{t}</button>)}</div>
  <form onSubmit={e=>{e.preventDefault();submit(question)}}>
   <input aria-label="Message LEGION" maxLength={350} value={question} onChange={e=>type(e.target.value)} placeholder={mode==='Listening'?'Listening…':'Ask LEGION…'}/>
   <button disabled={!question.trim()||busy||mode==='Listening'}>Send</button>
  </form>
  {hint&&<p role="status">{hint}</p>}
  <p className="privacy">Try “I worked two hours overtime.” Review dictation before sending. Browser speech services may process audio online.</p>
  <details className="control"><summary>Settings · Local AI {model}</summary>
   <p>Built-in commands work without a model. Open chat downloads Qwen2.5 0.5B and supporting files from Hugging Face and jsDelivr. Allow about 600 MB and use Wi-Fi. Older phones may struggle.</p>
   <p>Model replies run on this device and may be inaccurate. Only built-in commands can offer schedule changes. Leaving LEGION clears the conversation and stops the model. Downloaded files may stay cached.</p>
   <button className="primary" onClick={model==='Off'?load:release}>{model==='Off'?'Download & enable local AI':'Turn off local AI'}</button>
  </details>
 </div>
}
