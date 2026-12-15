import {useState,useEffect} from 'react';
import { WESTERN_NOTES } from '../music/sargam';
import { CHORD_QUALITIES } from '../music/chords';
import {soundEngine} from '../audio/soundEngine';

const tuning=[40,45,50,55,59,64];
const open:Record<string,string>={
 C:'x32010',C7:'x32310',Cmaj7:'x32000',Csus2:'x30013',Csus4:'x33011',
 D:'xx0232',Dm:'xx0231',D7:'xx0212',Dmaj7:'xx0222',Dm7:'xx0211',Dsus2:'xx0230',Dsus4:'xx0233',D5:'xx023x',
 E:'022100',Em:'022000',E7:'020100',Emaj7:'021100',Em7:'020000',Esus2:'024400',Esus4:'022200',E5:'022xxx',
 Fmaj7:'xx3210',G:'320003',G7:'320001',Gmaj7:'320002',Gsus2:'3x0233',Gsus4:'3x0013',G5:'3x0033',
 A:'x02220',Am:'x02210',A7:'x02020',Amaj7:'x02120',Am7:'x02010',Asus2:'x02200',Asus4:'x02230',A5:'x022xx',
 B7:'x21202',Bm7:'x20202',B5:'x2440x'
};
const movable:Record<string,string[]>={
 maj:['022100','x02220'],min:['022000','x02210'],'7':['020100','x02020'],
 maj7:['x02120'],m7:['020000','x02010'],sus2:['x02200'],sus4:['022200','x02230'],'5':['022x00','x022x0']
};
export function shapes(name:string){
 const match=/^([A-G])([#♯b♭]?)(.*)$/.exec(name.trim());
 if(!match)return;
 const root=(WESTERN_NOTES.findIndex(n=>n===match[1])+(/[#♯]/.test(match[2])?1:/[b♭]/.test(match[2])?-1:0)+12)%12;
 const q=CHORD_QUALITIES.find(q=>q.suffix===match[3]);
 if(!q)return;
 const options=Object.keys(open).filter(k=>k.slice(1)===q.suffix).map(k=>({code:open[k],offset:(root-WESTERN_NOTES.findIndex(n=>n===k[0])+12)%12,label:k})).sort((a,b)=>a.offset-b.offset);
 const bars=movable[q.id].map(code=>({code,offset:(root-(code.startsWith('x')?9:4)+11)%12+1,label:name})).sort((a,b)=>a.offset-b.offset);
 return [options[0],bars[0]].map(({code,offset,label},idx)=>{
 const frets=Array.from(code,c=>c==='x'?-1:Number(c)+(idx?offset:0));
 const notes=frets.flatMap((f,i)=>f<0?[]:[tuning[i]+f+(idx?0:offset)]);
 return {frets,notes,label,offset,base:idx?offset:1};
 });
}
export function Pair({name}:{name:string}){
 const pair=shapes(name);
 if(!pair)return <small>Shape unavailable for {name}</small>;
 return <div style={{width:'100%',color:'#f6f4ff'}}>
 <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8}}>
 {pair.map(({frets,notes,label,offset,base},i)=>{
 const color=i?'#64ead7':'#ffce70';
 return <button key={i} style={{background:'#121627',border:'1px solid #454963',borderRadius:14,padding:'10px 2px',color,fontWeight:750,fontSize:14,cursor:'pointer'}} onClick={()=>soundEngine.playChord(notes,'guitar','strum')}>
 {i?'Barre · '+offset+'fr':offset?'Capo '+offset+' · '+label:'Open · '+name}
 <svg style={{display:'block',maxWidth:179,width:'100%',margin:'auto'}} viewBox="0 0 160 144" aria-label={frets.map(f=>f<0?'mute':f).join(' ')}>
 {[0,1,2,3,4].map(j=><path key={j} d={'M25 '+(26+j*24)+'h110'} stroke="#858ca5" strokeWidth={!j&&!i?4:1}/>)}
 {i===1&&<path d={'M'+(frets[0]<0?47:25)+' 38H135'} stroke={color} strokeWidth="14" strokeLinecap="round" opacity=".55"/>}
 {frets.map((f,j)=><g key={j} transform={'translate('+(25+j*22)+' 0)'} textAnchor="middle" fontSize="12" fill="#fff">
 <path d="M0 26v96" stroke="#aeb4cd"/><text y="16">{f<0?'×':f||'○'}</text>
 {f>0&&<circle cy={38+24*(f-base)} r={7} fill={color}/>}<text y="138">{'EADGBe'[j]}</text></g>)}
 </svg>▶ Hear {name}</button>
 })}
 </div>
 <div style={{fontSize:13,lineHeight:1.6,marginTop:8,color:'#d9daed'}}>× Skip · ○ Ring open · Numbers show frets{pair[0].offset?' from the capo on the left. Remove it for the barre.':'.'} Lay your index across strings {pair[1].frets[0]<0?5:6}–1 at fret {pair[1].offset} for the barre.</div>
 </div>
}

export const lessons:[string,string,number,string,string,string][]=[
 ['Steady pulse','4/4',2,'D-D-D-D-','C G Am F','Count 1 & 2 & 3 & 4 &. Brush down on each number. Move up through air on &. Change chords only on 1.'],
 ['Two-way strum','4/4',2,'DUDUDUDU','Em G D A','Touch only the two or three thin strings on the way up. Keep both halves equally long. Make 2 and 4 a little stronger.'],
 ['Pop syncopation','4/4',2,'D-DU-UDU','G D Em C','Let the upstroke after 2 ring through beat 3. Swing down silently on 3. This gap makes the next upstroke stand out.'],
 ['Waltz','3/4',2,'B-D-DU','C Am Dm G','Count ONE two three. Pick the lowest sounding string on 1, then brush the upper notes softly on 2 and 3.'],
 ['Dadra feel','6/8',3,'B-UD-U','Am G F E','Count two groups of three. Lean on 1 and 4. Say dha dhin na, dha tin na before adding the upstrokes.'],
 ['Keharwa feel','8 beats',1,'BDUDB-UD','Am G F E','Count 1 2 3 4 | 5 6 7 8. Make the second group lighter. Play the root on 1 and 5, then sing the top note.'],
 ['Fingerpicking','4/4',2,'B3212321','C G Am Em','Thumb plays bass. Assign index, middle and ring to strings 3, 2 and 1. Keep the chord down so the notes overlap.'],
 ['A singing top line','4/4',2,'B-12321-','Em G D C','Listen for E, G, F♯, E on string 1. Sing it first. Then play the other strings at half volume so someone can hear the tune without vocals.'],
 ['Offbeat chops','4/4',2,'-U-U-U-U','Am Dm G C','Tap your foot on the numbers. Brush up between taps, then stop the sound with the side of the picking hand.'],
 ['Shuffle','12/8',3,'D-UD-UD-UD-U','E7 A7 E7 B7','Divide each beat into three. Let the downstroke last two spaces and the upstroke one. Keep the third space short and relaxed.'],
 ['Sixteenth-note funk','4/4',4,'D-XU-UX-DUXU-DXU','Em7 A7 Dmaj7 Gmaj7','Say 1 e & a. Your hand keeps moving through every gap. On X, lightly touch the strings without pressing a fret and brush for a click.'],
 ['Alternating bass','4/4',2,'B32D4312','C Am G Em','Keep your thumb on the pulse. Alternate the lowest note with string 4 on beat 3. Isolate those two notes until they are even.'],
 ['Rupak grouping','7 beats',1,'B21DUDU','Am G F E','Group 3 + 2 + 2. Start with a quiet bass. Clap on 4 and 6 before adding the guitar. Land on 1 again without a pause.'],
 ['Five in a bar','5/4',2,'B-DUD-B-DU','Dm7 G7 Cmaj7 Am','Group 3 + 2 beats. Mark the group starts with bass on 1 and 4. Reverse to 2 + 3 on your own.'],
 ['Three against two','6/8',3,'1-1-1-','C Am Em G','Tap your foot on counts 1 and 4 while plucking on 1, 3 and 5. The two rhythms meet again on the next 1.'],
 ['Chord melody study','4/4',4,'B-32-12-4-31-2U-','Cmaj7 Am7 Dm7 G7','Learn one bar at a time. Bring out string 1 over a quiet bass. Play four loops, then invent a two-note answer in the last two spaces and resolve to C.']
];
const symbols:Record<string,string>={D:'↓',U:'↑','-':'·',X:'×'};
function Rhythm(){
 const [id,select]=useState(0),[tempo,speed]=useState(68),[run,start]=useState(false),[tick,setTick]=useState(0);
 const [done,save]=useState<number[]>(()=>{try{const a=JSON.parse(localStorage.sgRhythm||'[]');return Array.isArray(a)?a:[]}catch{return []}});
 const [,meter,division,pattern,line,tip]=lessons[id];
 const bars=line.split(' '),step=tick%pattern.length,bar=Math.floor(tick/pattern.length)%bars.length;
 function choose(n:number){start(false);setTick(0);select(n)}
 useEffect(()=>{
   if(!run)return;
   let i=0,timer=0,target=performance.now();
   function play(){
     const pos=i%pattern.length,stroke=pattern[pos],name=line.split(' ')[Math.floor(i/pattern.length)%4];
     const shape=shapes(name)![0],notes=shape.notes;
     setTick(i++);
     if(stroke==='D'||stroke==='U'){
       const group=stroke==='D'?notes:notes.slice(-3).reverse();
       group.forEach((m,j)=>soundEngine.playNote(m,'guitar',.29,j===0?.18:.085));
     }else if(stroke==='X') soundEngine.playNote(43,'guitar',.045,.17);
     else if(stroke!=='-') soundEngine.playNote(stroke==='B'?notes[0]:tuning[6-Number(stroke)]+shape.frets[6-Number(stroke)]+shape.offset,'guitar',.56,stroke==='1'?.42:.26);
     target=Math.max(target+60000/tempo/division,performance.now()+20);
     timer=window.setTimeout(play,target-performance.now());
   }
   play();return ()=>clearTimeout(timer)
 },[run,line,pattern,tempo,division]);
 return <section className="studio-card" style={{maxWidth:850,margin:'auto',background:'linear-gradient(130deg,#242047,#101728 65%)',color:'#f3f5ff',lineHeight:1.55}}>
 <div style={{display:'flex',justifyContent:'space-between',color:'#78edcf',fontWeight:700}}><span>{['Beginner','Builder','Advanced','Expert'][Math.floor(id/4)]} · {meter}</span>{done.length}/16 complete</div>
 <h2 style={{margin:'8px 0'}}>Melodic rhythm</h2>
 <select className="studio-text-input" aria-label="Rhythm lesson" style={{width:'100%',background:'#101728',color:'white'}} value={id} onChange={e=>choose(+e.target.value)}>
 {lessons.map(([t],i)=><option key={t} value={i}>{i+1}. {t} {done.includes(i)?'✓':''}</option>)}</select>
 <p style={{margin:'14px 0'}}>{tip}</p>
 <div style={{display:'flex',gap:6}}>{bars.map((c,j)=><strong key={j} style={{flex:1,textAlign:'center',padding:7,borderRadius:9,color:j===bar?'#121627':'white',background:j===bar?'#ffca62':'#363755'}}>{c}</strong>)}</div>
 <div style={{display:'grid',gridTemplateColumns:'repeat('+Math.min(pattern.length,8)+',1fr)',gap:4,margin:'12px 0'}}>
 {Array.from(pattern,(s,k)=><div key={k} style={{textAlign:'center',background:run&&k===step?'#79f1d1':'#111426',color:run&&k===step?'#101220':'#ecf0ff',borderRadius:8,padding:'6px 0'}}>
 <small>{division===3?k+1:k%division===0?1+Math.floor(k/division):division===2?'&':' e&a'[k%4]}</small><div style={{fontSize:22,fontWeight:800}}>{symbols[s]||s}</div></div>)}</div>
 <div style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}><button className="btn-amber" onClick={()=>start(!run)}>{run?'■ Stop':'▶ Loop'}</button>
 <input type="range" aria-label="Tempo" min="40" max="140" style={{flex:1,minWidth:80,accentColor:'#76eccd'}} value={tempo} onChange={e=>speed(+e.target.value)}/>{tempo} BPM</div>
 <p style={{fontSize:14,margin:'14px 0',color:'#d2d9ef'}}>↓ Down · ↑ Up · B Bass · × Mute · Dot = skip<br/>Numbers in the lower row are strings. 1 is the thinnest. Use the barre for any chord that needs a capo change.</p>
 <details><summary style={{cursor:'pointer',color:'#ffcd70'}}>See all four chord shapes</summary>{bars.map((c,i)=><div key={i}><h3>{c}</h3><Pair name={c}/></div>)}</details>
 <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:15}}>
 <button className="mini-chip-btn" disabled={!id} onClick={()=>choose(id-1)}>Back</button>
 <button className="btn-amber btn-sm" onClick={()=>{const a=[...new Set([...done,id])];save(a);try{localStorage.sgRhythm=JSON.stringify(a)}catch{}choose((id+1)%lessons.length)}}>{id===15?'Finish course':'Complete & next →'}</button>
 </div></section>
}
export function Courses({children}:{children:React.ReactNode}){
 const [rhythm,set]=useState(true);
 return <><div className="seg-group" style={{margin:'0 auto 14px',display:'flex',width:'fit-content'}}>
 {['Melodic rhythm','Chord course'].map((label,i)=><button key={label} className={'seg-btn '+(rhythm===(i===0)?'active':'')} onClick={()=>set(i===0)}>{label}</button>)}</div>
 {rhythm?<Rhythm/>:children}</>
}

import {findChanges} from '../music/songHarmony';
export function VideoListener(){
 const [on,setOn]=useState(false),[history,update]=useState<string[]>([]),[message,say]=useState('');
 useEffect(()=>{
   if(!on)return;
   const controller=new AbortController();
   let context:AudioContext|undefined,stream:MediaStream|undefined,timer=0;
   const stop=()=>{
     controller.abort();clearTimeout(timer);
     stream?.getTracks().forEach(track=>track.stop());
     context?.close().catch(()=>{});
   };
   async function listen(){
     say('Waiting for microphone…');
     try{
       context=new AudioContext();
       await context.resume();
       if(controller.signal.aborted)return;
       stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
       if(controller.signal.aborted){stream.getTracks().forEach(t=>t.stop());return}
       const node=context.createAnalyser();
       node.fftSize=32768;
       context.createMediaStreamSource(stream).connect(node);
       const raw=new Float32Array(node.fftSize),block=new Float32Array(5200);
       const ratio=context.sampleRate/8000;
       say('Listening for a chord…');
       async function check(){
         if(controller.signal.aborted)return;
         node.getFloatTimeDomainData(raw);
         for(let i=0;i<block.length;i++){
           const from=Math.max(0,Math.floor(raw.length-(block.length-i)*ratio));
           const to=Math.max(from+1,Math.floor(raw.length-(block.length-i-1)*ratio));
           let sum=0;
           for(let j=from;j<to;j++)sum+=raw[j];
           block[i]=sum/(to-from);
         }
         const cues=await findChanges(block,controller.signal);
         if(controller.signal.aborted)return;
         const chord=cues[0]?.name;
         say(chord?'Now ≈ '+chord:'No clear chord · play through speakers');
         if(chord)update(old=>old[old.length-1]===chord?old:[...old.slice(-7),chord]);
         timer=window.setTimeout(check,340);
       }
       timer=window.setTimeout(check,650);
     }catch{if(!controller.signal.aborted){say('Mic unavailable. Check permission or use a local recording.');setOn(false)}}
   }
   listen();return stop;
 },[on]);
 return <div style={{margin:'10px 0',lineHeight:1.6}}>
 <button className="btn-amber btn-sm" onClick={()=>{if(!on)update([]);else say('');setOn(!on)}}>{on?'Stop chord mic':'Listen for chords'}</button>
 <strong style={{marginLeft:10,color:'#ffcf71'}}>{message}</strong>
 <div style={{fontSize:14}}>Play the video through speakers. The mic estimates major and minor chords on this device with a short delay. Stop before playing along.</div>
 {history.length>0&&<SongShapes names={history}/>}
 </div>
}
export function SongShapes({names,now}:{names:string[],now?:string}){
 const [chosen,pick]=useState('');
 return <>
 <div style={{display:'flex',flexWrap:'wrap',gap:6,margin:'8px 0'}}>
 {names.map((name,i)=><button key={i} className={now===name||chosen===name?'btn-amber btn-sm':'mini-chip-btn'} style={{minHeight:40,fontSize:17}} aria-expanded={chosen===name} onClick={()=>pick(name===chosen?'':name)}>{name}</button>)}</div>
 {chosen&&names.includes(chosen)?<Pair name={chosen}/>:<small>Tap a chord for both shapes and sound.</small>}
 </>
}
