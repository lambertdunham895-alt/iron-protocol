import * as ort from 'onnxruntime-web/wasm';
import mjs from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url';
import {phonemize} from 'phonemizer';
import wasm from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url';
import michael from '../node_modules/kokoro-js/voices/am_michael.bin?url';
import fenrir from '../node_modules/kokoro-js/voices/am_fenrir.bin?url';
import george from '../node_modules/kokoro-js/voices/bm_george.bin?url';
import shard0 from '../node_modules/kokoro-q8-shards/kokoro-q8.part0.bin?url';
import shard1 from '../node_modules/kokoro-q8-shards/kokoro-q8.part1.bin?url';
import shard2 from '../node_modules/kokoro-q8-shards/kokoro-q8.part2.bin?url';
import shard3 from '../node_modules/kokoro-q8-shards/kokoro-q8.part3.bin?url';
import shard4 from '../node_modules/kokoro-q8-shards/kokoro-q8.part4.bin?url';
import shard5 from '../node_modules/kokoro-q8-shards/kokoro-q8.part5.bin?url';
// Kokoro-82M v1 phoneme IDs from hexgrad/Kokoro-82M config.json (Apache 2.0).
const vocab={";":1,":":2,",":3,".":4,"!":5,"?":6,"—":9,"…":10,"\"":11,"(":12,")":13,"“":14,"”":15," ":16,"̃":17,"ʣ":18,"ʥ":19,"ʦ":20,"ʨ":21,"ᵝ":22,"ꭧ":23,"A":24,"I":25,"O":31,"Q":33,"S":35,"T":36,"W":39,"Y":41,"ᵊ":42,"a":43,"b":44,"c":45,"d":46,"e":47,"f":48,"h":50,"i":51,"j":52,"k":53,"l":54,"m":55,"n":56,"o":57,"p":58,"q":59,"r":60,"s":61,"t":62,"u":63,"v":64,"w":65,"x":66,"y":67,"z":68,"ɑ":69,"ɐ":70,"ɒ":71,"æ":72,"β":75,"ɔ":76,"ɕ":77,"ç":78,"ɖ":80,"ð":81,"ʤ":82,"ə":83,"ɚ":85,"ɛ":86,"ɜ":87,"ɟ":90,"ɡ":92,"ɥ":99,"ɨ":101,"ɪ":102,"ʝ":103,"ɯ":110,"ɰ":111,"ŋ":112,"ɳ":113,"ɲ":114,"ɴ":115,"ø":116,"ɸ":118,"θ":119,"œ":120,"ɹ":123,"ɾ":125,"ɻ":126,"ʁ":128,"ɽ":129,"ʂ":130,"ʃ":131,"ʈ":132,"ʧ":133,"ʊ":135,"ʋ":136,"ʌ":138,"ɣ":139,"ɤ":140,"χ":142,"ʎ":143,"ʒ":147,"ʔ":148,"ˈ":156,"ˌ":157,"ː":158,"ʰ":162,"ʲ":164,"↓":169,"→":171,"↗":172,"↘":173,"ᵻ":177};
const parts=[shard0,shard1,shard2,shard3,shard4,shard5];
const styles={michael,fenrir,george};
ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths={mjs:new URL(mjs,self.location.href).href,wasm:new URL(wasm,self.location.href).href};
let session,voice,style,current;
async function bytes(url){
 const response=await fetch(url,{cache:'force-cache'});
 if(!response.ok)throw Error('Voice download failed');
 return response.arrayBuffer();
}
async function load(){
 const files=await Promise.all(parts.map(bytes));
 const model=new Uint8Array(files.reduce((n,x)=>n+x.byteLength,0));
 let start=0;
 for(const file of files){model.set(new Uint8Array(file),start);start+=file.byteLength}
 files.length=0;
 return ort.InferenceSession.create(model,{executionProviders:['wasm'],enableCpuMemArena:false});
}
async function speak({id,name,message}){
 session??=await load();
 if(current!==id)return;
 if(voice!==name){
  style=new Float32Array(await bytes(styles[name]));
  voice=name;
 }
 const text=message.replace(/·/g,', ').replace(/\n+/g,'. ').replace(/\b(XP|HP|AM|PM)\b/g,s=>s.split('').join(' '))
 .replace(/(\d+):([0-5]\d)/g,(_,h,m)=>h+(m==='00'?'':m.startsWith('0')?' oh '+m[1]:' '+m))
 .replace(/’/g,"'").replace(/\s+/g,' ').trim();
 const pieces=[];
 for(const sentence of text.match(/[^.!?]+[.!?]*/g)||[]){
  let part='';
  for(const word of sentence.trim().split(' ')){
   if(part.length+word.length>104&&part){pieces.push(part);part=''}
   part+=(part?' ':'')+word;
  }
  if(part)pieces.push(part);
 }
 for(const part of pieces){
  if(current!==id)return;
  const phonemes=(await phonemize(part,name==='george'?'en':'en-us')).join(', ').replace(/r/g,'ɹ').replace(/ʲ/g,'j');
  const tokens=Array.from(phonemes,c=>vocab[c]).filter(Boolean);
  if(!tokens.length)continue;
  tokens.push(vocab[part.at(-1)]||4);
  for(let i=0;i<tokens.length;i+=500){
   if(current!==id)return;
   const ids=tokens.slice(i,i+500),offset=ids.length*256;
   const output=await session.run({
    input_ids:new ort.Tensor('int64',BigInt64Array.from([0,...ids,0],BigInt),[1,ids.length+2]),
    style:new ort.Tensor('float32',style.slice(offset,offset+256),[1,256]),
    speed:new ort.Tensor('float32',Float32Array.of(1),[1])
   });
   const samples=output.waveform.data.slice();
   self.postMessage({id,samples},[samples.buffer]);
  }
 }
 self.postMessage({id,done:true});
}
let queue=Promise.resolve();
self.onmessage=({data})=>{
 current=data.id;
 if(data.message)queue=queue.then(()=>current===data.id&&speak(data)).catch(error=>{
  console.error(error);self.postMessage({id:data.id,error:true});
 });
};
