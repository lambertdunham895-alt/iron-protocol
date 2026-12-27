let pipe;
self.onmessage=async({data})=>{
 try{
  if(data.load){
   const {pipeline,env}=await import(URL.createObjectURL(new Blob([data.runtime],{type:'text/javascript'})));
   env.allowLocalModels=false;
   env.backends.onnx.wasm.numThreads=1;
   pipe=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{
    device:'wasm',dtype:'q8',progress_callback:e=>{
     if(e.status==='progress'&&e.file?.endsWith('.onnx'))self.postMessage({progress:Math.round(e.progress)});
    }
   });
   self.postMessage({ready:true});
   return;
  }
  const result=await pipe(data.messages,{max_new_tokens:96,do_sample:false,return_full_text:false});
  const value=result[0].generated_text;
  const answer=typeof value==='string'?value:value.at(-1).content;
  if(!answer?.trim())throw Error();
  self.postMessage({answer});
 }catch(e){console.warn('LEGION:',e.message);self.postMessage({failed:true})}
};
