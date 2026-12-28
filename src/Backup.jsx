import {useState} from 'react';
import {validate, previous, dateKey} from './records';

export default function Backup({data,restore}) {
  const [message,show]=useState('');
  const [canUndo,setUndo]=useState(()=>{try{return !!localStorage.getItem(previous)}catch{return false}});
  function download() {
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    a.download='Iron-Protocol-'+dateKey()+'.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  async function load(file) {
    try {
      if(file && file.size>5000000) throw Error();
      const next=validate(JSON.parse(file ? await file.text() : localStorage.getItem(previous)));
      if(!confirm('Replace records on this device? Backup contains '+Object.keys(next.habits).length+' habit days and '+Object.keys(next.bodyWeight).length+' weigh-ins. Your current records will be kept for undo.'))return;
      if(restore(next)){
        setUndo(true);
        show('Records restored.');
      }else show('Unable to restore. Original records unchanged.');
    }catch{show('Cannot read this backup. Choose a valid Iron Protocol 2 file.');}
  }
  return <section className="backup">
    <h2>Backup & restore</h2>
    <p>Records stay in this browser. Save a private copy before changing devices or clearing browser data. The file includes your weight, activity history, journal and revenue entries.</p>
    <button onClick={download}>Download backup</button>
    <label>Restore from file<input type="file" accept=".json,application/json" onChange={e=>{
      const file=e.target.files[0];e.target.value='';if(file)load(file);
    }}/></label>
    {canUndo && <button onClick={()=>load(null)}>Undo last restore</button>}
    <div role="status">{message}</div>
  </section>
}
