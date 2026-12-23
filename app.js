const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Unavailable controls: say why, once, for every surface. Use whyOff(reason) in place of the
// `disabled` attribute. The control stays focusable (aria-disabled) so hover, keyboard focus and touch
// can all show the reason; a click on it does nothing except show the reason.
const whyReasons=new Map();
function whyOff(reason){
 reason=String(reason??'').trim();if(!reason)throw Error('Every unavailable control needs a reason');
 let id=whyReasons.get(reason);
 if(!id){id='why'+(whyReasons.size+1);whyReasons.set(reason,id);$('whyReasons').innerHTML=[...whyReasons].map(([t,i])=>'<span id="'+i+'">'+esc(t)+'</span>').join('')}
 return ' aria-disabled="true" data-why="'+esc(reason)+'" title="'+esc(reason)+'" aria-describedby="'+id+'"';
}
const whyIf=(unavailable,reason)=>unavailable?whyOff(reason):'';
let whyTimer=0;
document.addEventListener('click',e=>{
 const el=e.target.closest?.('[aria-disabled="true"][data-why]');if(!el)return;
 e.preventDefault();e.stopImmediatePropagation();
 const r=el.getBoundingClientRect();showRemainingHover(el,r.left+r.width/2,r.bottom);
 clearTimeout(whyTimer);whyTimer=setTimeout(()=>{if(hoverSource===el)hideRemainingHover()},4000);
},true);
// One live message for the whole app: what just happened, in plain words, with an optional Undo.
// It replaces popups (confirm/alert), which a browser can block without showing anything.
let toastAction=null,toastTimer=0;
function hideToast(){const el=$('appToast');if(el)el.hidden=true;toastAction=null;clearTimeout(toastTimer)}
function showToast(text,action=null){
 const el=$('appToast');if(!el)return;
 el.innerHTML='<span class="app-toast-text">'+esc(text)+'</span>'+(action?'<button type="button" class="primary" data-toast-action>'+esc(action.label)+'</button>':'')+'<button type="button" class="quiet" data-toast-close aria-label="Dismiss this message">Close</button>';
 el.hidden=false;toastAction=action;clearTimeout(toastTimer);toastTimer=setTimeout(hideToast,30000);toastTimer.unref?.();
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('#appToast button');if(!b)return;
 const run=b.hasAttribute('data-toast-action')?toastAction?.run:null;hideToast();run?.();
});
let p;try{const r=await fetch('./project.json',{cache:'no-cache'});if(!r.ok)throw Error(r.status);p=await r.json()}catch(e){$('panel').textContent='Could not load project: '+e.message;throw e}
let saved={};try{saved=JSON.parse(localStorage.getItem('mb-miniature-v1')||'{}')}catch{}
saved.edits??={};saved.cut??={};saved.done??={};saved.assemblySteps??={};saved.hingeSteps??={};saved.hingeDoor??={};saved.visualPhase??={};saved.collected??={};saved.distressSorted??={};saved.work??={};saved.work.steps??={};saved.work.availability??={};if(saved.glueContextRevision!==2){saved.visualPhase={};saved.glueContextRevision=2;}
// Changed cut coordinates invalidate drawing checklists, not historical cut/progress records.
if(saved.layoutVersion!==p.version){if(p.version===11&&saved.layoutVersion===10){/* Independent board; preserve existing progress and layouts. */}else if(p.version===10&&saved.layoutVersion===9){saved.protocol??={};for(const k of Object.keys(saved.protocol))if(k.startsWith('baseBoard:')||k.startsWith('walls:'))delete saved.protocol[k]}else if(p.version===9&&saved.layoutVersion===8){saved.assemblySteps.O=0;saved.assemblySteps.W=0;}else if([6,7].includes(saved.layoutVersion)&&[7,8].includes(p.version)){saved.protocol??={};for(const k of Object.keys(saved.protocol))if(k.startsWith('thinSmall:')||k.startsWith('thinLarge:'))delete saved.protocol[k]}else saved.protocol={};saved.layoutVersion=p.version;try{localStorage.setItem('mb-miniature-v1',JSON.stringify(saved))}catch{}}
if(saved.buildGuideRevision!==p.buildGuide.revision){if(saved.buildGuideRevision===2&&p.buildGuide.revision===3){if(saved.assemblySteps.D>6)saved.assemblySteps.D++;}else if(saved.assemblySteps.D>2)saved.assemblySteps.D=3;saved.buildGuideRevision=p.buildGuide.revision;try{localStorage.setItem('mb-miniature-v1',JSON.stringify(saved))}catch{}}
if(saved.backCounterDoorRevision!==p.buildGuide.backCounterDoorRevision){const old={...saved.work.steps},map={7:7,8:8,9:9,10:16};for(let i=7;i<=16;i++)delete saved.work.steps['B:'+i];for(const [from,to] of Object.entries(map)){const v=old['B:'+from];if(!v)continue;const copy={...v};if(Number(from)===7||Number(from)===9){copy.done=!!v.partial;delete copy.partial;}saved.work.steps['B:'+to]=copy;if(Number(from)===8&&v.done){saved.work.steps['B:11']={done:true};saved.work.steps['B:14']={done:true};}}const i=saved.assemblySteps.B;if(i>=7){saved.assemblySteps.B=map[i]??7;saved.visualPhase.B={step:saved.assemblySteps.B,phase:0};}saved.backCounterDoorRevision=p.buildGuide.backCounterDoorRevision;try{localStorage.setItem('mb-miniature-v1',JSON.stringify(saved))}catch{}}
if(saved.joineryRevision!==p.joinery.revision){const prior={...saved.work.steps};for(const [id,map] of Object.entries(p.joinery.legacyIndex)){for(const k of Object.keys(saved.work.steps))if(k.startsWith(id+':'))delete saved.work.steps[k];for(const [from,to] of Object.entries(map)){const v=prior[id+':'+from];if(v)saved.work.steps[id+':'+to]=v;}for(const [i,s] of p.buildGuide.guides[id].entries())if(s.catchLanding||s.parts.includes('B12'))saved.work.steps[id+':'+i]??={done:false};const cur=saved.assemblySteps[id];if(cur!==undefined&&map[cur]!==undefined){saved.assemblySteps[id]=map[cur];saved.visualPhase[id]={step:map[cur],phase:0};}}if(saved.done.B){for(const [i,s] of p.buildGuide.guides.B.entries())if(['B7','B8'].includes(s.doorPart)&&(/Hang/.test(s.title)||s.magnets))saved.work.steps['B:'+i]??={done:false};}saved.joineryRevision=p.joinery.revision;try{localStorage.setItem('mb-miniature-v1',JSON.stringify(saved))}catch{}}
if((saved.sinkRevision??0)<2){const prior={...saved.work.steps},map={0:0,1:1,2:2,5:10,6:12,7:13,8:14,9:16};for(const k of Object.keys(saved.work.steps))if(k.startsWith('S:'))delete saved.work.steps[k];for(const [from,to] of Object.entries(map)){const v=prior['S:'+from];if(v)saved.work.steps['S:'+to]=v;}if(prior['S:5']?.done)saved.work.steps['S:11']={done:true};if(saved.done.S){for(const n of [0,1,2,10,11,12,13,14,16])saved.work.steps['S:'+n]??={done:true};delete saved.done.S;}const cur=saved.assemblySteps.S;if(cur!==undefined){saved.assemblySteps.S=map[cur]??3;saved.visualPhase.S={step:saved.assemblySteps.S,phase:0};}saved.sinkRevision=2;try{localStorage.setItem('mb-miniature-v1',JSON.stringify(saved))}catch{}}
if(saved.sinkRevision!==p.sink.revision){const history=Object.fromEntries(Object.entries(saved.work.steps).filter(([k])=>k.startsWith("S:")));saved.historicalSinkProgress??={steps:history,done:saved.done.S,assemblyStep:saved.assemblySteps.S,revision:saved.sinkRevision};for(const k of Object.keys(history))if(![0,1,2,10,11,12].includes(Number(k.split(":")[1])))delete saved.work.steps[k];delete saved.done.S;saved.assemblySteps.S=0;saved.visualPhase.S={step:0,phase:0};saved.sinkRevision=p.sink.revision;}
// Stamps for "this scrap was marked used" (confirmedAt) and "this scrap was freed again" (scrapFreed).
// The later one wins, so a scrap freed by an Undo stays free when another tab's older copy is merged in.
function latestStamps(a,b){const o={...(a||{})};for(const [k,v] of Object.entries(b||{}))if(!(o[k]>v))o[k]=v;return o}
function latestUsage(a,b){const o={...(a||{})};for(const [k,v] of Object.entries(b||{}))if(!((o[k]?.confirmedAt||'')>(v?.confirmedAt||'')))o[k]=v;return o}
function stampAfter(prev=''){const t=Date.now(),p=prev?Date.parse(prev):NaN;return new Date(Number.isFinite(p)?Math.max(t,p+1):t).toISOString()}
const save=()=>{try{const stored=JSON.parse(localStorage.getItem('mb-miniature-v1')||'{}');if(stored.scrapUsage)saved.scrapUsage=latestUsage(stored.scrapUsage,saved.scrapUsage);if(stored.scrapFreed)saved.scrapFreed=latestStamps(stored.scrapFreed,saved.scrapFreed);localStorage.setItem('mb-miniature-v1',JSON.stringify(saved));return true}catch{return false}};
// CUT-20 (2026-12-22): the CUT-18 rule froze any sheet holding a checked-off piece, even one
// cut long ago from other wood. Natalie has printed nothing and cut from no scrap, so every
// sheet starts unfrozen and every scrap available; the saved layouts stay under Previous
// layouts. Piece cut marks and all other progress are untouched.
if(!(saved.remainingFreezeRevision>=2)){
 for(const [kind,plan] of Object.entries(saved.remainingPlans||{})){
  if(!plan?.sheets?.length)continue;
  saved.remainingHistory??={};(saved.remainingHistory[kind]??=[]).unshift(JSON.parse(JSON.stringify(plan)));
  for(const s of plan.sheets){delete s.printedAt;delete s.cutFrom}delete plan.retiredStock;
 }
 delete saved.scrapUsage;saved.remainingFreezeRevision=2;
 try{localStorage.setItem('mb-miniature-v1',JSON.stringify(saved))}catch{}
}
// CUT-21 (2026-12-22): under CUT-20 a list check counted as cut-from for a sheet that one
// table check had already started, so Scrap H read "all cut" though nothing was cut from it.
// Natalie cut from no sheet, so every check-derived cut-from record (no "I cut from") goes;
// the layout as it was stays under Previous layouts. Cut marks and PDF records are untouched.
if(saved.remainingFreezeRevision<3){
 for(const [kind,plan] of Object.entries(saved.remainingPlans||{})){
  if(!plan?.sheets?.some(s=>s.cutFrom&&!s.cutFrom.scrap))continue;
  saved.remainingHistory??={};(saved.remainingHistory[kind]??=[]).unshift(JSON.parse(JSON.stringify(plan)));
  for(const s of plan.sheets)if(s.cutFrom&&!s.cutFrom.scrap)delete s.cutFrom;
 }
 saved.remainingFreezeRevision=3;
 try{localStorage.setItem('mb-miniature-v1',JSON.stringify(saved))}catch{}
}
// Import the confirmed physical build once. Preserve all other device records and later edits.
if(saved.architectureSnapshot!=='2026-12-21-liner-2'){
 const report=p.architecture.buildSnapshot;
 saved.architectureDone??={};saved.architectureSkip??={};
 const seen=saved.architectureSnapshot==='2026-12-21-inset-door-1';
 for(const i of (seen?[46,47,50,51]:report.completedSteps)){saved.architectureDone[i]=true;saved.architectureSkip[i]=false;}
 for(const k of (seen?['M:BD1']:report.confirmedCutKeys))saved.cut[k]=true;
 saved.architectureSnapshot='2026-12-21-liner-2';save();
}
// The new confirmation is for the C1 trace/fold only; preserve every other record.
if(saved.cardstockFoldSnapshot!=='2026-12-21-c1-fold-1'){(saved.architectureDone??={})[55]=true;(saved.architectureSkip??={})[55]=false;saved.cardstockFoldSnapshot='2026-12-21-c1-fold-1';save();}
// Record confirmed rear flap trim only, preserving every other device record.
if(saved.cardstockRearFlapSnapshot!=='2026-12-21-c1-rear-1'){(saved.architectureDone??={})[60]=true;(saved.architectureSkip??={})[60]=false;saved.cardstockRearFlapSnapshot='2026-12-21-c1-rear-1';save();}
// Confirmed kitchen face gluing only; preserve later device edits and all layouts.
if(saved.cardstockKitchenFaceSnapshot!=='2026-12-21-c1-c2-glue-1'){(saved.architectureDone??={})[56]=true;(saved.architectureSkip??={})[56]=false;saved.cut['C:C1']=true;saved.cut['C:C2']=true;saved.cardstockKitchenFaceSnapshot='2026-12-21-c1-c2-glue-1';save();}
// All wall wallpaper reported glued; dry fit and structural joints remain unconfirmed.
if(saved.wallpaperSnapshot!=='2026-12-22-wallpaper-1'){for(const i of [57,59]){(saved.architectureDone??={})[i]=true;(saved.architectureSkip??={})[i]=false;}saved.cut['C:C3']=true;saved.wallpaperSnapshot='2026-12-22-wallpaper-1';save();}
// Kitchen shell and kitchen floor confirmed attached. Apply once, without touching garden, door, cut or layout records.
if(saved.kitchenShellSnapshot!=='2026-12-22-shell-1'){
 const done=saved.architectureDone??={}, skip=saved.architectureSkip??={};
 for(const i of [58,33,34,35,61]){done[i]=true;skip[i]=false;}
 saved.kitchenShellSnapshot='2026-12-22-shell-1';save();
}
const units=()=>p.units.map(u=>({...u,...saved.edits[u.id]})),by=id=>units().find(u=>u.id===id);
let page='full',wall='back',board='structure',sheet=0,row='all',unit='all',angle=-25,tilt=32,zoom=1,mode='cutaway',labels=true,doors=false,finish='#a8bfaa';
let sceneSelection='',guideMode='';
let structureView=false, structureFloors='lifted', structureWalls='full';
const buildNumber=id=>(p.buildGuide?.projectOrder||p.buildGuide.order.map(id=>({id}))).findIndex(v=>v.id===id)+1;
const nextBuild=()=> (p.buildGuide?.order||[]).find(id=>!unitBuilt(id));
const tabs=[['full','Full miniature'],['remaining','Pieces to cut'],['print','Print batch'],['work','What can I do now?'],['floor','Floor plan'],['elev','Front views'],['cut','Cutting plans'],['pieces','All pieces'],['distress','Distress & sort'],['edit','Design & fit'],['progress','Progress'],['notes','Design notes'],['drawers','Drawer build']];
const toolTabs=tabs.filter(([k])=>!['build','full','remaining','pieces','cut','print'].includes(k));
const buttons=(a,key,v)=>'<div class="controls">'+a.map(([k,t])=>'<button data-key="'+key+'" data-value="'+esc(k)+'" class="'+(String(v)===String(k)?'active':'')+'">'+esc(t)+'</button>').join('')+'</div>';
const rect=(x,y,w,h,c,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" fill="'+c+'" stroke="#817b6d" stroke-width=".55" '+extra+'/>';
const line=(x,y,X,Y,c='#596e60',w=1)=>'<path d="M'+x+' '+y+' L'+X+' '+Y+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
const txt=(x,y,t,size=7)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" fill="#34483d">'+esc(t)+'</text>';
const circ=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="#71876e" stroke-width=".4"/>';
const svg=(v,b,id='')=>'<svg id="'+id+'" viewBox="'+v+'" role="img">'+b+'</svg>';
const color=u=>u.id==='AC'?'#91aa8d':u.id==='J'?'#c8dce7':u.id==='F'?'#b8d2c4':u.id==='O'?'#aab5bb':u.x<200?'#ba9b73':finish;
const counterFinish=p.finishes?.countertops;
const hasMarble=u=>counterFinish?.unitIds.includes(u.id);
function marblePattern(id,transform=''){
 if(!counterFinish)return '';
 const {base,vein}=counterFinish;
 // A deterministic, light marble pattern: broad cloudy veins and thin branching lines.
 return '<defs><pattern id="'+id+'" patternUnits="userSpaceOnUse" width="43" height="37"'+(transform?' patternTransform="'+transform+'"':'')+'><rect width="43" height="37" fill="'+esc(base)+'"/><g fill="none" stroke="'+esc(vein)+'" stroke-linecap="round"><path d="M-3 33 C5 28 7 17 17 13 S34 9 46 -4 M-3 70 C5 65 7 54 17 50 S34 46 46 33" stroke-width="3.2" opacity=".12"/><path d="M-3 33 C5 28 7 17 17 13 S34 9 46 -4 M-3 70 C5 65 7 54 17 50 S34 46 46 33" stroke-width=".55" opacity=".72"/><path d="M8 21 Q14 24 23 19 T39 15 M17 13 Q20 6 15 -2 M33 8 Q35 17 45 22 M-2 22 Q1 24 8 21" stroke-width=".28" opacity=".58"/><path d="M-4 6 Q5 4 10 1 M24 38 Q31 29 43 27" stroke-width=".85" opacity=".21"/></g></pattern></defs>';
}
const fw=u=>u.face==='front'?u.w:u.d,fd=u=>u.face==='front'?u.d:u.w;
const locked=u=>['F','O','P','AC'].includes(u.id);
const o=p.openings.shared,win=p.architecture.finishToday.preview.window; // nominal preview only
const bg=p.architecture.base.geometry,baseW=p.architecture.base.example[0],baseD=p.architecture.base.example[1];
function floor(){let s=marblePattern('marble-plan')+rect(bg.x,bg.y,baseW,baseD,'#d9c1a0')+rect(bg.gardenX,0,bg.gardenW,bg.gardenDepth,'#c4d4aa')+rect(bg.kitchenX,0,bg.originalKitchenW,bg.depth,'#c49164')+rect(bg.kitchenX+bg.originalKitchenW,0,bg.extensionW,bg.depth,'#c49164')+rect(bg.dividerX,0,3,bg.depth,'#eee8d9');
s+='<defs><pattern id="stone" width="14" height="12" patternUnits="userSpaceOnUse"><rect width="14" height="12" fill="#c4c3b8"/><path d="M0 1 L8 0 L14 6 L8 11 L0 7Z M0 8 L8 12 H0" fill="#a5a69e" stroke="#e2e0d8" stroke-width=".8"/></pattern></defs><path d="M197 5 Q156 25 132 60 Q104 110 112 150 H197Z" fill="url(#stone)"/>';
for(let x=bg.kitchenX;x<bg.rightWallX;x+=7)s+=line(x,0,x,bg.depth,'#9f7048',.35);
for(const u of units()){if(u.id==='P')s+=circ(u.x+u.w/2,u.y+u.d/2,u.w/2,'#86a86b');else{s+=rect(u.x,u.y,u.w,u.d,u.id==='S'?'#f4f2eb':hasMarble(u)?'url(#marble-plan)':color(u),u.id==='W'?'stroke-dasharray="2 2"':'');if(u.id==='S'){const o=p.sink.opening;s+=rect(u.x+o.y,u.y+u.d-o.x-o.w,o.d,o.w,'#f0f0eb')+circ(u.x+15,u.y+u.d-22.5,1.5,'#92999d')+circ(u.x+p.sink.faucet.y,u.y+u.d-p.sink.faucet.x,1.5,'#71868e');}if(u.id==='O')for(const a of [.25,.75])for(const b of [.28,.72])s+=circ(u.x+a*u.w,u.y+b*u.d,5,'#56636a');if(u.id==='G')for(let a=7;a<u.w-3;a+=14)for(let b=7;b<u.d-3;b+=15)s+=circ(u.x+a,u.y+b,4,'#86a46a')}if(labels)s+=txt(u.x+u.w/2,u.y+u.d/2+2,u.name,6)}
const f=by('F'),b=p.architecture.finishToday.preview.bird;s+=rect(bg.backWallX,-3,bg.backWallW,3,'#eee8d9')+rect(bg.rightWallX,0,3,bg.depth,'#eee8d9')+rect(bg.dividerX,0,3,b.start,'#eee8d9')+rect(bg.dividerX,b.start+b.width,3,bg.depth-b.start-b.width,'#eee8d9')+(doors?line(bg.dividerX,b.start,bg.dividerX-58,b.start,'#799582',4):line(bg.dividerX+1.5,b.start,bg.dividerX+1.5,b.start+b.width,'#5ab0c8',4))+line(bg.backWallX+win.start,0,bg.backWallX+win.start+win.width,0,'#5ab0c8',4)+rect(bg.gardenX-3,-3,3,bg.gardenDepth+3,'#a8d2df')+rect(bg.gardenX,-3,bg.gardenW,3,'#a8d2df')+circ(f.x,f.y,2,'#41664f');if(doors)s+=line(f.x,f.y,f.x-f.d,f.y,'#41664f',2);else s+=line(f.x,f.y,f.x,f.y+f.d,'#41664f',2);
return svg('-24 -23 456 205',s+txt(95,-12,'Garden · ~'+bg.gardenW+' mm',9)+txt(310,-12,'Kitchen · ~220 mm extended',9)+txt(200,169,'17 × 6½ in BASE · OPEN FRONT',8)+txt(431,75,'~'+bg.depth+' mm',7))}
// Split overlapping polygons by their actual planes instead of sorting whole
// faces by average depth. Large walls/floors no longer cover nearer furniture.
function depthOrder(faces){
 const EPS=1e-5, out=[];
 const plane=f=>{const a=f.q[0];for(let i=1;i<f.q.length-1;i++){const b=f.q[i].map((v,j)=>v-a[j]),c=f.q[i+1].map((v,j)=>v-a[j]);let n=[b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]],l=Math.hypot(...n);if(l>EPS){n=n.map(v=>v/l);if(n[2]<0)n=n.map(v=>-v);return {n,d:n.reduce((v,k,j)=>v+k*a[j],0)}}}return null};
 const dist=(q,p)=>q[0]*p.n[0]+q[1]*p.n[1]+q[2]*p.n[2]-p.d;
 function walk(fs,depth=0){if(!fs.length)return;if(fs.length===1){out.push(fs[0]);return}if(depth>450){out.push(...fs.sort((a,b)=>a.d-b.d));return}
 let pivot=null,best=Infinity;
 for(let i=0;i<fs.length;i+=Math.max(1,Math.floor(fs.length/12))){const p=plane(fs[i]);if(!p)continue;let near=0,far=0,cross=0;for(const f of fs){let a=false,b=false;for(const q of f.q){let d=dist(q,p);if(d>EPS)a=true;if(d< -EPS)b=true}if(a&&b)cross++;else if(a)near++;else if(b)far++}const score=cross*6+Math.abs(near-far);if(score<best){best=score;pivot=p}}
 if(!pivot){out.push(...fs);return}
 const near=[],far=[],same=[];
 for(const f of fs){const ds=f.q.map(q=>dist(q,pivot)),a=ds.some(d=>d>EPS),b=ds.some(d=>d< -EPS);if(!a&&!b){same.push(f);continue}if(!a){far.push(f);continue}if(!b){near.push(f);continue}const plus=[],minus=[];for(let i=0;i<f.q.length;i++){const j=(i+1)%f.q.length,q=f.q[i],n=f.q[j],d=ds[i],e=ds[j];if(d>=-EPS)plus.push(q);if(d<=EPS)minus.push(q);if((d>EPS&&e< -EPS)||(d< -EPS&&e>EPS)){const t=d/(d-e),m=q.map((v,k)=>v+(n[k]-v)*t);plus.push(m);minus.push(m)}}if(plus.length>=3)near.push({...f,q:plus,split:true});if(minus.length>=3)far.push({...f,q:minus,split:true})}
 walk(far,depth+1);out.push(...same);walk(near,depth+1);
 }
 walk(faces);return out;
}
function scene(installId=''){const structural=structureView&&!installId;const A=angle*Math.PI/180,T=tilt*Math.PI/180,C=Math.cos(A),S=Math.sin(A),ct=Math.cos(T),st=Math.sin(T);const project=([x,y,z])=>{x-=200;y-=75;const a=x*C-y*S,b=x*S+y*C;return [a*zoom,(b*st-z*ct)*zoom,b*ct+z*st]};let faces=[],tags=[],owner='gardenFloor',layer='';
const shade=(hex,k)=>'#'+hex.slice(1).match(/../g).map(c=>Math.min(255,Math.round(parseInt(c,16)*k)).toString(16).padStart(2,'0')).join('');
const poly=(v,c)=>{const q=v.map(project),normal=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);if(normal<=0)return;faces.push({q,c,owner,layer,d:q.reduce((s,a)=>s+a[2],0)/q.length})};
function box(x,y,z,w,d,h,c,top=c){if(Math.min(w,d,h)<=0)return;const a=[x,y,z],b=[x+w,y,z],e=[x+w,y+d,z],f=[x,y+d,z],A=[x,y,z+h],B=[x+w,y,z+h],E=[x+w,y+d,z+h],F=[x,y+d,z+h];poly([a,b,B,A],shade(c,.88));poly([b,e,E,B],shade(c,.82));poly([e,f,F,E],shade(c,.95));poly([f,a,A,F],shade(c,.9));poly([A,B,E,F],top)}
function front(u,a,z,w,h,c){if(u.face==='front')box(u.x+a,u.y+u.d,z,w,.7,h,c);else if(u.face==='left')box(u.x-.7,u.y+a,z,.7,w,h,c);else box(u.x+u.w,u.y+u.d-a-w,z,.7,w,h,c)}
if(structural){
 for(const q of structureShapes()){owner=q.owner;layer=q.kind;if(q.profile)shapeGeometry(q,(v,i)=>poly(v,shade(q.palette[0],[.88,.95,1][i])));else box(q.x,q.y,q.z,...q.size,q.palette[0]);}
 if(labels){
  const tag=(id,t,x,y,z,number=false)=>tags.push({id,t,at:project([x,y,z]),n:number?buildNumber(id):0});
  tag('mainBase','Wood base',bg.x+baseW*.7,bg.y+baseD,-4,true);
  tag('mainBase','Backing card',bg.x+baseW*.35,bg.y+baseD,structureFloors==='lifted'?-20:-7);
  tag('M:M1','M1 divider',197,36,135,true);
  tag('M:M2','M2 back',350,-3,135,true);
  if(structureWalls==='full'){tag('M:M3','M3 right',bg.rightWallX,110,137,true);tag('gardenLeft','Garden left',-9,75,135,true);}
  tag('gardenBack','Garden back',90,-3,135,true);
  if(structureFloors!=='hidden'){
   const z=structureFloors==='lifted'?46:1;
   tag('gardenFloor','Garden floor',85,110,z,true);tag('kitchenFloor','Kitchen floor',300,110,z,true);
  }
  tag('M:M1','Wall / floor liners',190,143,4);
  tag('M:M2','Corner card',202,3,70);
 }
}else{
owner='mainBase';box(bg.x,bg.y,-7.5,baseW,baseD,1.5,'#aa947c');box(bg.x,bg.y,-6,304,baseD,3,'#c7a57c');box(bg.x+304,bg.y,-6,128,baseD,3,'#d4b48a');owner='gardenFloor';box(bg.gardenX,0,-3,bg.gardenW,bg.gardenDepth,3,'#b3c594');owner='kitchenFloor';box(bg.kitchenX,0,-3,bg.originalKitchenW,bg.depth,3,'#bd9166');box(bg.kitchenX+bg.originalKitchenW,0,-3,bg.extensionW,bg.depth,3,'#be946b');
for(let x=bg.kitchenX;x<bg.rightWallX;x+=7)for(let y=0;y<bg.depth;y+=30)box(x,y,0,Math.min(6.8,bg.rightWallX-x),Math.min(29.8,bg.depth-y),.2,['#bc885b','#cd9a6c','#b58153'][Math.floor((x+y)%3)]);
owner='gardenFloor';for(let y=3;y<bg.gardenDepth;y+=9)for(let x=115;x<bg.dividerX;x+=9)if(x>112+80*Math.pow(1-y/bg.gardenDepth,2.4))box(x,y,.1,8,8,.3,'#b2b3a9');
if(mode!=='none'&&p.architecture.finishToday){for(const q of finishShell(22)){if(mode==='cutaway'&&(q.owner==='M:M3'||q.owner==='gardenLeft'))continue;if(q.kind==='base'||q.kind==='floor'||q.kind==='card')continue;owner=q.owner;if(q.profile){shapeGeometry(q,(v,i)=>poly(v.map(([x,y,z])=>[x,y,z-3]),shade(q.palette[0],[.88,.95,1][i])));}else box(q.x,q.y,q.z-3,...q.size,q.palette[0]);}}else if(mode!=='none'){owner='M:M2';box(197,-3,-3,win.start+3,3,138,p.architecture.palette.wall);box(200+win.start+win.width,-3,-3,205-win.start-win.width,3,138,p.architecture.palette.wall);box(200+win.start,-3,-3,win.width,3,win.sill+3,p.architecture.palette.wall);box(200+win.start,-3,win.sill+win.height,win.width,3,135-win.sill-win.height,p.architecture.palette.wall);owner='kitchenWindow';for(const x of [200+win.start,200+win.start+win.width-2])box(x,-3,win.sill,2,3,win.height,p.architecture.palette.trim);for(const z of [win.sill,win.sill+win.height-2])box(202+win.start,-3,z,win.width-4,3,2,p.architecture.palette.trim);box(198+win.start,-3.3,win.sill-2,win.width+4,.3,win.height+4,p.architecture.palette.glass);owner='M:M1';const shared=(y,z,d,h,c)=>box(197,y,z,3,d,h,c);shared(0,-3,o.bird.start,138,p.architecture.palette.wall);if(mode==='full'){shared(o.bird.start,-3,o.bird.width,o.bird.sill+3,p.architecture.palette.wall);shared(o.bird.start,o.bird.sill+o.bird.height,o.bird.width,135-o.bird.sill-o.bird.height,p.architecture.palette.wall);shared(o.bird.start+o.bird.width,-3,o.door.start-o.bird.start-o.bird.width,138,p.architecture.palette.wall);shared(o.door.start,o.door.height,o.door.width,135-o.door.height,p.architecture.palette.wall);shared(o.door.start+o.door.width,-3,150-o.door.start-o.door.width,138,p.architecture.palette.wall);owner='M:M3';box(402,0,-3,3,150,138,p.architecture.palette.wall)}
owner='birdWindow';for(const y of [o.bird.start,o.bird.start+o.bird.width-2])shared(y,o.bird.sill,2,o.bird.height,p.architecture.palette.trim);for(const z of [o.bird.sill,o.bird.sill+o.bird.height-2])shared(o.bird.start+2,z,o.bird.width-4,2,p.architecture.palette.trim);shared(o.bird.start+24,o.bird.sill+6,12,o.bird.height-12,'#54b4ce');
owner='gardenDoor';for(const y of [o.door.start,o.door.start+o.door.width-2])shared(y,0,2,o.door.height,p.architecture.palette.trim);shared(o.door.start+2,o.door.height-2,o.door.width-4,2,p.architecture.palette.trim);if(doors)box(197-39,o.door.start+3,1,39,3,111,p.architecture.palette.door);else if(mode==='full')shared(o.door.start+3,1,39,111,p.architecture.palette.door);}
for(const u of units()){const {x,y,w,d,h,id}=u,c=color(u);owner=id;if(id==='P'){box(x+w*.45,y+d*.45,0,w*.1,d*.1,h*.65,'#987752');for(const [a,b,z,k] of [[.15,.2,.55,.7],[.05,.1,.7,.8],[.25,.25,.8,.6]])box(x+w*a,y+d*b,h*z,w*k,d*k,h*.2,'#88aa70')}
else if(id==='G'){box(x,y,0,w,d,h,'#b8976d');box(x+3,y+3,h,w-6,d-6,.5,'#796448');for(let a=8;a<w-4;a+=14)for(let b=8;b<d-4;b+=15)box(x+a,y+b,h,5,5,7,'#83a36b')}
else {
 const sh=assemblyShapes(id),W=fw(u),D=fd(u),zOffset=id==='W'?(u.z||72)-9:0;
 const hinges=p.hinges?.doors[id]||[],lookup=new Map(sh.map(q=>[q.key,q]));
 function mapped(v,q){
  let [a,b,z]=v;const target=q.target||q.key;
  if(doors){
   const joint=hinges.find(k=>k.part===target||(id==='O'&&k.part==='G4'&&/^G[1-5]$/.test(target)));
   if(joint&&!joint.blocked){
    const leaf=lookup.get(joint.part);
    if(joint.side==='bottom'){const py=leaf.y,pz=leaf.z,dy=b-py,dz=z-pz;b=py+dz;z=pz-dy}
    else{const right=joint.side==='right',px=leaf.x+(right?leaf.size[0]:0),py=leaf.y+(id==='B'?leaf.size[1]:0),dx=a-px,dy=b-py,s=right?-1:1;a=px-s*dy;b=py+s*dx}
   }
   if(id==='D'&&(/^(DX[1-3]-|D[6-8]$)/.test(target)))b+=u.drawer.extension;
  }
  if(u.face==='front')return [x+a,y+b,z+zOffset];
  if(u.face==='left')return [x+D-b,y+a,z+zOffset];
  return [x+b,y+W-a,z+zOffset];
 }
 for(const q of sh){const isTop=hasMarble(u)&&q.key===id+'4';let base=id==='S'&&(q.key==='SC1'||/^SN[3-6]$/.test(q.key))?'#f4f2eb':q.hardware?(q.shape==='knob'?(id==='O'?'#414a50':'#a68a50'):q.shape==='burner'?'#414a50':'#899ba1'):q.shape==='glass'?'#badbe2':id==='O'?(q.key.startsWith('K')?'#9eafb4':q.key.startsWith('G')?'#6f7d82':c):['T','E','W'].includes(id)?'#c5a27b':(hinges.some(v=>v.part===q.key)||/^(D[6-8]|L6|B9)$/.test(q.key))?'#c5d6c4':c;
  shapeGeometry(q,(v,i)=>poly(v.map(pt=>mapped(pt,q)),isTop&&i===2?'url(#marble-scene)':shade(base,[.86,.96,1][i])));
 }

}
if(labels||buildNumber(id)){const st=sceneProgress(id);tags.push({at:project([x+w/2,y+d/2,id==='W'?(u.z||72)+34:h+5]),t:(labels?u.name:'')+(st.text?' · '+st.text:''),id,n:buildNumber(id),progress:st})}}
if(labels&&!installId){const bird=p.architecture.finishToday.preview.bird,archTags=[['mainBase',200,162,-3],['kitchenFloor',300,135,1],['gardenFloor',80,135,1],['facade',300,0,142],['M:M2',370,0,135],['M:M1',198,5,135],['M:M3',bg.rightWallX,75,137],['gardenLeft',-9,75,135],['gardenBack',90,-3,135],['gardenFrame',bg.gardenX,-3,70],['kitchenWindow',bg.backWallX+win.start+win.width/2,0,win.sill+win.height],['gardenDoor',198,105,110],['birdWindow',bg.dividerX,bird.start+bird.width/2,bird.height/2],['roof',bg.x+baseW/2,75,145]];for(const [id,x,y,z] of archTags){if(mode==='none'&&!id.endsWith('Floor')&&id!=='facade'&&id!=='mainBase')continue;
 // Cutaway removes these walls; keep their numbered label at the wall's base line so every build number stays findable.
 const cut=mode==='cutaway'&&(id==='M:M3'||id==='gardenLeft');const st=sceneProgress(id);tags.push({at:project([x,y,cut?0:z]),t:sceneObject(id).name+' · '+st.text,id,n:buildNumber(id),progress:st})}}
}
const origin=project([0,0,45+p.material.thickness]),px=project([1,0,45+p.material.thickness]),py=project([0,1,45+p.material.thickness]);
 const ord=depthOrder(faces),drawFace=(f,active=false)=>'<polygon data-scene-object="'+esc(f.owner)+'"'+(f.layer?' data-structure-layer="'+esc(f.layer)+'"':'')+' points="'+f.q.map(v=>v.slice(0,2).join(',')).join(' ')+'" fill="'+(active?'#e6b16b':f.c)+'" stroke="'+(active||sceneSelection===f.owner?'#b65b27':'#746d5f')+'" stroke-width="'+(f.split?0:active||sceneSelection===f.owner?1:.25)+'"/>';
 let s=marblePattern('marble-scene','matrix('+[px[0]-origin[0],px[1]-origin[1],py[0]-origin[0],py[1]-origin[1],origin[0],origin[1]].join(' ')+')')+ord.filter(f=>!installId||f.owner!==installId).map(f=>drawFace(f)).join('');
 if(installId){const u=by(installId),z=installId==='W'?(u.z||72):0,foot=[[u.x,u.y,z],[u.x+u.w,u.y,z],[u.x+u.w,u.y+u.d,z],[u.x,u.y+u.d,z]].map(project),a=project([u.x,u.y,z]),b=project([u.x+(u.face==='left'?-25:u.face==='right'?25:0),u.y+(u.face==='front'?25:0),z+(installId==='W'?30:0)]);
 s+='<polygon points="'+foot.map(v=>v.slice(0,2).join(',')).join(' ')+'" fill="#ffe4b6" fill-opacity=".45" stroke="#a95b22" stroke-width="1.2" stroke-dasharray="3 2"/><g data-install-moving="'+esc(installId)+'">'+ord.filter(f=>f.owner===installId).map(f=>drawFace(f,true)).join('')+'<animateTransform attributeName="transform" type="translate" values="'+(b[0]-a[0])+' '+(b[1]-a[1])+';0 0" dur="1.8s" fill="freeze"/></g>';}
 const occupied=[];for(const t of tags.filter(t=>!installId||t.id===installId||p.buildGuide.installation[installId]?.neighbors.includes(t.id))){const x=t.at[0],y=t.at[1]-4,w=t.t.length*(structural?4.7:3.1)+(t.n?(structural?22:17):7);let yy=y;while(occupied.some(b=>Math.abs(b.x-x)<(b.w+w)/2+3&&Math.abs(b.y-yy)<(structural?20:15)))yy-=structural?20:15;occupied.push({x,y:yy,w});s+='<g data-scene-object="'+esc(t.id)+'" data-build-number="'+(t.n||0)+'">'+(t.id===sceneSelection||Math.abs(yy-y)>1?'<path d="M'+t.at[0]+' '+t.at[1]+' L'+x+' '+(yy+3)+'" stroke="#a95b22" stroke-width="1.3"/><circle cx="'+t.at[0]+'" cy="'+t.at[1]+'" r="1.8" fill="#a95b22"/>':'')+'<rect x="'+(x-w/2)+'" y="'+(yy-6.4)+'" width="'+w+'" height="'+(structural?13:t.progress?.total?12:9.5)+'" rx="3" fill="'+(sceneSelection===t.id?'#ffe0ba':t.progress?.done?'#e0f1df':t.progress?.count?'#fff1d6':'#fffaf0')+'" opacity=".95"/>'+(t.n?'<circle cx="'+(x-w/2+5)+'" cy="'+(yy-1.6)+'" r="4.1" fill="'+(t.progress?.done?'#287343':t.progress?.count?'#b5792e':'#67746b')+'"/><text x="'+(x-w/2+5)+'" y="'+(yy+.1)+'" fill="white" font-size="4.9" font-weight="700" text-anchor="middle">'+(t.n)+'</text>':'')+txt(x+(t.n?4:0),structural?yy+2:yy,t.t,structural?8:5.3)+(t.progress?.total?'<rect x="'+(x-w/2+3)+'" y="'+(yy+2.6)+'" width="'+(w-6)+'" height="2" rx="1" fill="#d3ded3"/><rect x="'+(x-w/2+3)+'" y="'+(yy+2.6)+'" width="'+((w-6)*t.progress.count/t.progress.total)+'" height="2" rx="1" fill="#31744c"/>':'')+'</g>'}const all=faces.flatMap(f=>f.q);const bounds=all.reduce((b,q)=>[Math.min(b[0],q[0]/zoom),Math.min(b[1],q[1]/zoom),Math.max(b[2],q[0]/zoom),Math.max(b[3],q[1]/zoom)],[Infinity,Infinity,-Infinity,-Infinity]);if(zoom<=1)for(const b of occupied){bounds[0]=Math.min(bounds[0],b.x-b.w/2);bounds[1]=Math.min(bounds[1],b.y-8);bounds[2]=Math.max(bounds[2],b.x+b.w/2);bounds[3]=Math.max(bounds[3],b.y+(structural?10:7))}const pad=24;return svg([bounds[0]-pad,bounds[1]-pad,bounds[2]-bounds[0]+2*pad,bounds[3]-bounds[1]+2*pad].join(' '),s,installId?'installation-scene':'scene')}
// Preview only: the real box and cardstock determine every cut.
function linerShapes(walls='full',baseZ=0,phase=3){
 const out=[],c='#78bad5',t=.5,d=bg.depth,H=p.architecture.finishToday.nominal.H,b=p.architecture.finishToday.preview.bird;
 const add=(key,owner,x,y,z,size)=>{if(size.every(v=>v>0))out.push({key,owner,x,y,z,size,kind:'card',palette:[c,c,c]});};
 const face=(x,owner)=>{add('M1 liner rear',owner,x,0,baseZ+t,[t,b.start,H-t]);add('M1 liner front',owner,x,b.start+b.width,baseZ+t,[t,d-b.start-b.width,H-t]);add('M1 liner header',owner,x,b.start,baseZ+b.height,[t,b.width,H-b.height]);};
 face(bg.dividerX-t,'M:M1');face(bg.kitchenX,'M:M1');
 add('Garden floor backing','gardenFloor',bg.gardenX,0,baseZ,[bg.gardenW,bg.gardenDepth,t]);
 const width=bg.rightWallX-bg.kitchenX,split=Math.floor(width/2);
 add('C1 · kitchen backing','M:M1',bg.kitchenX,0,baseZ,[split,d,t]);
 if(phase>=3){
  add('C2 · even kitchen backing','kitchenFloor',bg.kitchenX+split,0,baseZ,[width-split,d,t]);
  if(walls==='full')add('M3 kitchen liner','M:M3',bg.rightWallX-t,0,baseZ+t,[t,d,H-t]);
 }
 if(phase>=2){
  add('C4 · rear tie (example)','M:M2',bg.kitchenX,0,baseZ+t,[20,t,Math.min(H-t,45)]);
  if(walls==='full')add('C4 · rear tie (example)','M:M2',bg.rightWallX-20,0,baseZ+t,[20,t,Math.min(H-t,45)]);
 }
 return out;
}
function structureShapes(floors=structureFloors,walls=structureWalls){
 const out=[],card='#78bad5',th=.5,baseZ=-3;
 const add=(key,owner,x,y,z,size,kind,color)=>out.push({key,owner,x,y,z,size,kind,palette:[color,color,color]});
 const lift=floors==='lifted'?45:0, backingDrop=floors==='lifted'?14:0;
 add('Cardstock backing','mainBase',bg.x,bg.y,-7.5-backingDrop,[baseW,baseD,1.5],'backing',card);
 add('BASE1','mainBase',bg.x,bg.y,-6,[304,baseD,3],'base','#c7a57c');
 add('BASE2','mainBase',bg.x+304,bg.y,-6,[baseW-304,baseD,3],'base','#d4b48a');
 for(const q of finishShell(22)){
  if(['base','floor','card','roof'].includes(q.kind)||walls==='open'&&['M:M3','gardenLeft'].includes(q.owner))continue;
  out.push({...q,z:q.z+baseZ});
 }
 // A single flat layer beneath each floor, folded up the side walls. 
 out.push(...linerShapes(walls,baseZ,3));
 if(floors!=='hidden'){
  add('Garden floor','gardenFloor',bg.gardenX,0,baseZ+th+lift,[bg.gardenW,bg.gardenDepth,bg.floorThickness],'floor','#a6bc8c');
  add('Kitchen floor','kitchenFloor',bg.kitchenX,0,baseZ+th+lift,[bg.originalKitchenW,bg.depth,bg.floorThickness],'floor','#bf976c');add('Craft-stick floor extension','kitchenFloor',bg.kitchenX+bg.originalKitchenW,0,baseZ+th+lift,[bg.extensionW,bg.depth,bg.floorThickness],'floor','#c9a175');
 }
 return out;
}
function structureControls(){
 const choices=(items,key,value)=>'<div class="controls">'+items.map(([v,label])=>'<button data-key="'+key+'" data-value="'+v+'" aria-pressed="'+(v===value)+'" class="'+(v===value?'active':'')+'">'+esc(label)+'</button>').join('')+'</div>';
 return choices([['furnished','Full miniature'],['structure','Walls & floors']],'structureView',structureView?'structure':'furnished')+
 (structureView?'<div class="structure-options">'+choices([['lifted','Lift floors & backing'],['hidden','Hide floors'],['fitted','Floors in place']],'structureFloors',structureFloors)+choices([['full','All walls'],['open','Open sides']],'structureWalls',structureWalls)+'</div>':'');
}
function structureLegend(){
 return '<div class="structure-legend"><span><i style="background:#78bad5"></i> Cardstock</span><span><i style="background:#c7a57c"></i> Wood base and walls</span><span><i style="background:#bf976c"></i> Kitchen floor</span><span><i style="background:#a6bc8c"></i> Garden floor</span></div><p class="muted scene-key">Blue shows proposed off-white wall liners and a single even layer under the loose floors. C1 and C2 meet edge-to-edge (seam is illustrative); C1 is folded; its lost rear wrap needs a separate tie to M2. Fit before trimming. Lift or hide floors to see the liners. The original backing stays beneath the wood base. The right-side craft-stick extension is already made. Its width (shown ~18 mm), exact window size and doorway position are estimates.</p>';
}
function elevation(){const group=wall==='back'?['L','O','B']:wall==='left'?['S']:wall==='right'?['D','F','R']:wall==='garden'?['P','G','E','T','AC']:[wall];const whole=['back','left','right','garden'].includes(wall);let W=whole?(wall==='garden'?group.reduce((n,id)=>n+fw(by(id)),0):wall==='back'?bg.kitchenW:bg.depth):fw(by(wall)),H=whole?137:Math.max(80,by(wall).h+15),s=whole?rect(0,0,W,H,'#eee6d7'):'';
function cab(u,x){let w=fw(u),h=u.h,y=H-h,b=rect(x,y,w,h,color(u));if(u.id==='W'){return rect(x,H-55,w,u.h,'#c6a37a')+rect(x,H-25,w,u.h,'#c6a37a')}
if(u.id==='P')return rect(x+w*.45,H-h*.6,w*.1,h*.6,'#96734e')+circ(x+w/2,H-h*.7,w*.48,'#87a96d');
if(u.id==='AC'){b='';for(const a of [3,34])b+=rect(x+a,H-27,3,27,'#91aa8d');for(const q of assemblyShapes('AC').filter(q=>/^AC-B[1-5]$/.test(q.key)))b+=rect(x+q.x,H-q.z-q.size[2]*.96,q.size[0],q.size[2]*.96,'#91aa8d');b+=rect(x+6,H-21,28,2,'#a7b99d')+rect(x,H-30,8,3,'#91aa8d')+rect(x+32,H-30,8,3,'#91aa8d');return b}if(u.id==='T'||u.id==='E'){b='';for(const a of [0,w-3])b+=rect(x+a,y,3,h,'#b99b76');for(const z of u.id==='T'?[0]:[0,h/2,h-3])b+=rect(x,y+z,w,3,'#d1b28c');return b}
if(u.id==='O'){b+=rect(x,y-9,w,9,'#aab5bb');for(const k of p.hardware.O.filter(v=>v.kind==='knob'))b+=circ(x+k.x,y-4.5,k.w/2,'#56636a');b+=rect(x+3,y+1,w-6,h-13,'#65767a')+line(x+4,y+h-25,x+w-4,y+h-25,'#a4b7be',1.5);if(!doors)b+=rect(x,y,w,6,'#6f7d82')+rect(x,y+6,5,h-18,'#6f7d82')+rect(x+w-5,y+6,5,h-18,'#6f7d82')+rect(x,y+h-17,w,5,'#6f7d82');b+=rect(x,y+h-12,w,12,'#aab5bb')+line(x+w/2-6,y+h-6,x+w/2+6,y+h-6,'#697b80',1.3);if(!doors)b+=line(x+w/2-12.5,y+3,x+w/2+12.5,y+3,'#697b80',1.3);return b}
if(u.id==='F'){b+=rect(x+1,y+1,w-2,h*.3-1,'#c3dbcc')+rect(x+1,y+h*.3+1,w-2,h*.7-2,doors?'#eee8d8':'#c3dbcc');b+=line(x+w-5,y+8,x+w-5,y+19)+line(x+w-5,y+h*.3+8,x+w-5,y+h*.3+20);return b}
b+=rect(x,y,w,3,hasMarble(u)?'url(#marble-elev)':'#c4a17a');if(u.id==='R'){b+=rect(x+3,y+4,w-6,h-7,'#7d9280')+rect(x+3,y+h/2,w-6,3,finish)}else{const panels=u.id==='L'?[[.25,32,true],[w-16.25,16,false]]:u.id==='B'?[[.25,25,false],[25.75,25,false],[51.25,25,false],[w-32.25,32,true]]:u.id==='S'?[[.25,(w-1)/2,false],[w-(w-1)/2-.25,(w-1)/2,false]]:[];if(u.id==='D'){for(let i=0;i<3;i++){const yy=y+3+i*14.6;b+=rect(x+.5,yy,w-1,14,doors?'#dac6a5':'#c5d6c4')+circ(x+w/2,yy+7,1,'#a68a50')}}else for(const [index,[a,pw,fixed]] of panels.entries()){b+=rect(x+a,y+3,pw,h-4,doors&&!fixed?'#7d9280':'#c5d6c4');if(doors&&!fixed)b+=rect(x+a,y+3,1.8,h-4,'#c5d6c4');else if(!fixed){const part=u.id==='L'?'L7':u.id==='S'?'S'+(6+index):'B'+(6+index),k=p.hardware[u.id]?.find(v=>v.target===part);if(k)b+=circ(x+a+k.x,y+10,k.w/2,'#a68a50')}if(doors&&u.id==='B'&&!fixed)b+=line(x+a+2,y+h/2,x+a+pw-2,y+h/2,'#c5cdb7',1.8)}}if(u.id==='S'){if(doors)b+=rect(x+3,y+3,39,17,'#f4f2eb')+line(x+22.5,y+20,x+22.5,y+36,'#899ba4',2.6)+line(x+22.5,y+36,x+16,y+36,'#899ba4',2.6);b+=line(x+23,y,x+23,y-10,'#889da4',2);}return b}
if(wall==='back'){const x=bg.backWallX-bg.kitchenX+win.start,y=H-win.sill-win.height;s+=rect(x-3,y-3,win.width+6,win.height+6,'#8ca591')+rect(x+3,y+3,win.width-6,win.height-6,'#aac7be')+rect(0,H-win.sill+3,bg.kitchenW,6,'#edc768');for(const z of [72,100])s+=rect(by('W').x-bg.kitchenX,H-z,by('W').w,by('W').h,'#c5a17b')}
if(wall==='left'){const b=p.architecture.finishToday.preview.bird,x=bg.depth-b.start-b.width+1,y=H-109;s+=rect(x,y,58,108,'#8ca591')+'<path d="M'+(x+8)+' '+(y+83)+' V'+(y+29)+' Q'+(x+8)+' '+(y+8)+' '+(x+29)+' '+(y+8)+' Q'+(x+50)+' '+(y+8)+' '+(x+50)+' '+(y+29)+' V'+(y+83)+' Z" fill="#69b6c9" stroke="#527b8c"/>'+txt(x+29,y+98,'Bird door',5)}
let gardenX=0;for(const id of group){const u=by(id);let x=wall==='back'?u.x-200:wall==='right'?u.y:wall==='left'?bg.depth-u.y-u.d:wall==='garden'?gardenX:0;s+=cab(u,x)+txt(x+fw(u)/2,H+8,u.name,4.8)+txt(x+fw(u)/2,H+15,fw(u)+' mm',4.5);gardenX+=fw(u)}return svg('-8 -8 '+(W+16)+' '+(H+30),marblePattern('marble-elev')+s)}
const rnd=n=>Math.round(n*100)/100;
const boardTypes=[['spacers','Reusable scrap spacer kit'],['structure','~3 mm furniture'],['rework','~3 mm — remake legs/uprights'],['joinery','~3 mm — new hinge & catch supports'],['sinkUpgrade','Big sink · 3 mm scrap'],['sinkFrame','Old sink S4 · reference only'],['thinSmall','2 · Small thin sheets (~1.5 mm)'],['chairThick','Adirondack · 3 mm offcut'],['chairThin','Adirondack · thin sheet'],['baseBoard','Main base · 12-inch balsa + card'],['walls','~3 mm walls'],['wallTrim','Bird door blank · 3 mm scrap'],['fridge','Fridge — already cut'],['oven','Oven — already cut']];
function stock(){return (board==='sinkUpgrade'?p.sink.upgradeBoard.stock:board==='sinkFrame'?p.sink.frame.stock:null)||(board==='baseBoard'?p.architecture.base.stock:null)||(board==='wallTrim'?p.architecture.stock:null)||p.chair?.boards[board]?.size|| (board==='spacers'?p.buildGuide.jigs.stock:board==='joinery'?p.joinery.stock:board==='rework'?p.cutReports.structure.replacementStock.size:board==='thinSmall'?p.material.thinBalsa.small:board==='thinLarge'?p.material.thinBalsa.large:p.material.board)}
function rawParts(){
 if(board==='spacers'){
  const u={id:'J',name:'Reusable spacers',x:200},items=p.buildGuide.jigs.parts.filter(v=>!['J01','J20'].includes(v[0])).flatMap(([id,name,w,h,count,note])=>Array.from({length:count},(_,i)=>({key:'J:'+id+'-'+(i+1),id:id+(count>1?'-'+(i+1):''),name,w,h,t:'any',note,u,originalW:w,originalH:h,grain:{axis:h>=w?'y':'x',priority:Math.min(w,h)<=5?'critical':'preferred',reason:'For wood, align along the longer dimension; card is also suitable.'}})));
  const rows=[['J27','J13','J02','J03','J3R'],['J09','J12']].map(ids=>ids.flatMap(id=>items.filter(v=>v.key.startsWith('J:'+id+'-')).map(v=>v.key)));
  const [bw,bh]=stock(),packed=packCutRows(items,bw,bh,1,rows);
  if(!packed)throw Error('Spacer board dimensions do not fit');
  return {out:packed.out.map(v=>({...v,sheet:0})),sheets:[{y:packed.y,gap:1}],unfit:[]};
 }
 const [bw,bh]=stock(),wallUnit={id:'M',name:'Walls & openings',x:200};
 const list=['walls','wallTrim','baseBoard'].includes(board)?[{...wallUnit,parts:p.wallParts}]:board==='fridge'?[by('F')]:board==='oven'?[by('O')]:board==='joinery'?p.units:p.units.filter(u=>!['F','P'].includes(u.id)&&u.status!=='existing'&&!u.partsHistorical);
 let items=list.flatMap(u=>u.parts.filter(a=>(board==='fridge'||board==='oven')?!a[6]:(board==='rework'?reworkKeys.has(u.id+':'+a[0]):a[6]===board)).map(([id,name,w,h,t,note])=>({key:u.id+':'+id,id,name,w,h,t:t??'?',note,u})));
 if(board==='sinkUpgrade'){items=items.map(a=>({...a,originalW:a.w,originalH:a.h,grain:p.grain[a.key]}));const packed=packCutRows(items,bw,bh,1,p.sink.upgradeBoard.rows);if(!packed)throw Error('Big sink scrap does not fit');return {out:packed.out.map(a=>({...a,sheet:0})),sheets:[{y:packed.y,grain:'x',name:'Big sink',gap:1}],unfit:[]};}
 if(board==='sinkFrame'){items=items.map(a=>({...a,originalW:a.w,originalH:a.h,grain:p.grain[a.key],...(p.grain[a.key].axis==='y'?{w:a.h,h:a.w,grainRotated:true}: {})}));const packed=packCutRows(items,bw,bh,1,p.sink.frame.rows);if(!packed)throw Error('Sink frame scrap does not fit');return {out:packed.out.map(a=>({...a,sheet:0})),sheets:[{y:packed.y,grain:'x',name:'S4 countertop',gap:1}],unfit:[]};}
 if(p.chair?.boards[board]){
 const spec=p.chair.boards[board];items=items.map(a=>({...a,grain:p.grain[a.key],originalW:a.w,originalH:a.h}));
 const packed=packCutRows(items,bw,bh,1);if(!packed)throw Error('Chair stock does not fit');
 return {out:packed.out.map(a=>({...a,sheet:0})),sheets:[{y:packed.y,grain:spec.grain,name:spec.name,gap:1}],unfit:[]};
 }
 // Grain is stored in the original part coordinate system; rotate only the
 // layout rectangle, never the part dimensions in the project data.
 if(board==='thinSmall'&&p.thinSheetPlan){const lookup=new Map(items.map(a=>[a.key,a])),out=[],sheets=[];for(const [sheet,plan] of p.thinSheetPlan.entries()){let y=0;for(const [r,keys] of plan.rows.entries()){let x=0,h=0;for(const key of keys){const a=lookup.get(key);if(!a)throw Error('Unknown thin piece '+key);out.push({...a,grain:p.grain[key],originalW:a.w,originalH:a.h,x,y,r,sheet});x=rnd(x+a.w+(plan.gap??1));h=Math.max(h,a.h)}y=rnd(y+h+(plan.gap??1))}sheets.push({y,grain:plan.grain,name:plan.name,gap:plan.gap??1})}const assigned=new Set(out.map(a=>a.key));return {out,sheets,unfit:items.filter(a=>!assigned.has(a.key))}}
 const isHistorical=['fridge','oven'].includes(board),aligned=board!=='rework'&&!isHistorical&&saved.grainLayout?.[board]==='aligned',axis=saved.grainAxis?.[board]||'x';
 items=items.map(a=>{const grain=p.grain?.[a.key]||{axis:'x',priority:'preferred',reason:'Along the panel span.'};return {...a,grain,originalW:a.w,originalH:a.h}});
 if(aligned)items=items.map(a=>a.grain.axis===axis?a:{...a,w:a.h,h:a.w,grainRotated:true});
 // Straight-cut layout: one exact height per row, skinny strips together.
 const historical=['fridge','oven'].includes(board),groups=new Map(),sheets=[],out=[],unfit=[];
 for(const a of items){const strip=board==='structure'&&!aligned&&a.w<=5;const key=(strip?'strip:':'panel:')+a.h;if(!groups.has(key))groups.set(key,{strip,h:a.h,items:[]});groups.get(key).items.push(a)}
 const ordered=[...groups.values()].sort((a,b)=>Number(a.strip)-Number(b.strip)||b.h-a.h);
 if(historical){let x=0,y=0,r=0,mh=0;for(const a of items){if(x+a.w>bw){x=0;y=rnd(y+mh+1);mh=0;r++}if(y+a.h>bh){unfit.push(a);continue}out.push({...a,x,y,r,sheet:0});x=rnd(x+a.w+1);mh=Math.max(mh,a.h)}sheets.push({rows:[],y:y+mh});}
 else{
 const rows=[];
 for(const g of ordered){let rr={h:g.h,items:[],width:0,strip:g.strip};for(const a of g.items.sort((a,b)=>b.w-a.w||a.id.localeCompare(b.id,undefined,{numeric:true}))){if(a.w>bw||a.h>bh){unfit.push(a);continue}if(rr.items.length&&rr.width+1+a.w>bw+1e-6){rows.push(rr);rr={h:g.h,items:[],width:0,strip:g.strip}}const x=rr.items.length?rnd(rr.width+1):0;rr.items.push({...a,x});rr.width=rnd(x+a.w)}if(rr.items.length)rows.push(rr)}
 // Keep the full panel rows contiguous before isolated panels and narrow strips.
 if(board==='structure')rows.sort((a,b)=>Number(a.strip)-Number(b.strip)||Number(a.items.length===1)-Number(b.items.length===1)||b.h-a.h);
 // Use the empty area beside R5 for two columns of horizontal sticks.
 // Keep their long dimensions parallel; no cuts through the R5 rectangle.
 if(board==='structure'&&!aligned){
  const base=rows.find(rr=>rr.items.length===1&&rr.items[0].id==='R5'),strips=rows.filter(rr=>rr.strip);
  if(base&&strips.length){let x=rnd(base.width+1);const blocks=[];for(const sr of strips){const width=sr.h,height=rnd(sr.items.length*3+(sr.items.length-1));blocks.push({sr,x,width,height});x=rnd(x+width+1)}
   if(x-1<=bw&&blocks.every(b=>b.height<=base.h)){
    for(const {sr,x} of blocks)sr.items.forEach((a,i)=>base.items.push({...a,w:a.h,h:a.w,x,dy:rnd(i*(a.w+1)),rotated:true,grainRotated:true,note:(a.note?a.note+' ':'')+'Rotated on sheet. Keep the grain along the stick.'}));
    base.width=rnd(x-1);base.mixed=true;
    for(let i=rows.length-1;i>=0;i--)if(rows[i].strip)rows.splice(i,1);
   }
  }
 }
 for(const rr of rows){let k=sheets.findIndex(sh=>sh.y+rr.h<=bh+1e-6);if(k<0){k=sheets.length;sheets.push({rows:[],y:0})}const sh=sheets[k],y=sh.y,r=sh.rows.length;for(const a of rr.items)out.push({...a,y:rnd(y+(a.dy||0)),r,sheet:k});sh.rows.push(rr);sh.y=rnd(y+rr.h+1)}
 }
 return {out,sheets,unfit}
}

function packCutRows(items,bw,bh,gap,requested){
 const byKey=new Map(items.map(a=>[a.key,a]));
 const pack=rows=>{
  let y=0,out=[],width=0;
  for(let i=0;i<rows.length;i++){
   const rr=rows[i].map(k=>byKey.get(k));if(!rr.length||rr.some(a=>!a||!Number.isInteger(a.w)||!Number.isInteger(a.h)||Math.min(a.w,a.h)<2))return null;
   let x=0;for(const a of rr){if(x+a.w>bw||y+a.h>bh)return null;out.push({...a,x,y,r:i});width=Math.max(width,x+a.w);x+=a.w+gap;}y+=Math.max(...rr.map(a=>a.h))+gap;
  }
  if(out.length!==items.length||new Set(out.map(a=>a.key)).size!==items.length)return null;
  const xs=new Set(out.flatMap(a=>[a.x,a.x+a.w]).filter(x=>x!==0&&x!==bw));
  const ys=new Set(out.flatMap(a=>[a.y,a.y+a.h]).filter(y=>y!==0&&y!==bh));
  const top=out.filter(a=>a.y===0).reduce((n,a)=>n+a.w,0);
  return {out,rows,y:Math.max(0,y-gap),score:[xs.size+ys.size+rows.length*2+out.filter(a=>a.h<Math.max(...out.filter(v=>v.r===a.r).map(v=>v.h))).length,-top,Math.max(0,y-gap),width]};
 };
 if(requested)return pack(requested);
 let best=null;
 const better=(a,b)=>{if(!b)return true;for(let i=0;i<a.score.length;i++){if(a.score[i]!==b.score[i])return a.score[i]<b.score[i];}return false};
 for(const order of [1,-1,0,2,3]){
  const groups=new Map();for(const a of items){const key=order>=2?0:a.h;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(a)}
  const rows=[];
  for(const group of groups.values()){
   group.sort((a,b)=>order===2?b.h-a.h||b.w-a.w:order===3?b.w-a.w||b.h-a.h:order?order*(b.w-a.w)||a.key.localeCompare(b.key):a.x-b.x||a.key.localeCompare(b.key));
   const bins=[];
   for(const a of group){let bin=bins.filter(b=>b.width+gap+a.w<=bw).sort((a,b)=>b.width-a.width)[0];if(!bin){bin={keys:[],width:0};bins.push(bin)}bin.width+=a.w+(bin.keys.length?gap:0);bin.keys.push(a.key)}
   rows.push(...bins.map(b=>b.keys));
  }
  const span=rr=>rr.reduce((n,k)=>n+byKey.get(k).w,0);
  rows.sort((a,b)=>span(b)-span(a)||byKey.get(a[0]).h-byKey.get(b[0]).h);
  // Try equal-length pieces first in each row so repeated endpoints can align.
  for(const rr of rows)rr.sort((a,b)=>byKey.get(b).w-byKey.get(a).w||a.localeCompare(b));
  let candidate=pack(rows);if(!candidate)continue;
  for(let pass=0;pass<2;pass++)for(let i=0;i<rows.length;i++)for(let j=0;j<rows[i].length-1;j++){
   const rr=rows[i];[rr[j],rr[j+1]]=[rr[j+1],rr[j]];const trial=pack(rows);
   if(trial&&better(trial,candidate))candidate=trial;else [rr[j],rr[j+1]]=[rr[j+1],rr[j]];
  }
  candidate=pack(rows.map(rr=>[...rr]));if(candidate&&better(candidate,best))best=candidate;
 }
 return best;
}
let layoutPreview=false,layoutPreviewGap=1,layoutEditing=false,layoutDrag=null,layoutSuppressClick=0;
const layoutKey=(b=board,k=sheet)=>b+':'+k;
const layoutEligible=()=>!['structure','fridge','oven'].includes(board);
const layoutMarked=k=>Object.entries(saved.protocol||{}).some(([key,v])=>(key===layoutKey(board,k)||key.startsWith(layoutKey(board,k)+':'))&&Object.values(v).some(Boolean));
const layoutFrozen=(items,k)=>items.some(isCut)||layoutMarked(k)||!!saved.cutLayoutLocks?.[layoutKey(board,k)];
// The spacing preference affects only explicit new layouts. Each saved sheet retains its own gap.
const cutGaps=p.material.allowedGaps||[1,2,3];
const normalizeGap=v=>cutGaps.includes(Number(v))?Number(v):p.material.gap;
const preferredGap=()=>normalizeGap(saved.cutGapPreference);
function setPreferredGap(gap){saved.cutGapPreference=normalizeGap(gap);save()}
function gapSelector(label='Gap for next repack'){return '<label class="cut-gap-option">'+label+' <select data-cut-gap aria-label="'+label+'">'+cutGaps.map(g=>'<option value="'+g+'" '+(preferredGap()===g?'selected':'')+'>'+g+' mm</option>').join('')+'</select></label>'}

const layoutSignature=items=>items.map(a=>[a.key,a.w,a.h,a.grainRotated?1:0].join('/')).sort().join('|');
// Dedicated offcut plans specify a required working rectangle, not an assumed physical scrap.
const scrapBoard=()=>['spacers','rework','joinery','sinkUpgrade','chairThick','chairThin','wallTrim'].includes(board);
const sheetSize=sh=>sh?.size||stock();
const footprint=items=>[Math.max(2,...items.map(a=>a.x+a.w)),Math.max(2,...items.map(a=>a.y+a.h))];
const rowKeys=items=>[...new Set(items.map(a=>a.r))].sort((a,b)=>a-b).map(r=>items.filter(a=>a.r===r).sort((a,b)=>a.x-b.x).map(a=>a.key));
function planScrap(items,gap,size,rows){
 // Keep a compact layout if it fits the former rectangle. Otherwise retain the
 // row arrangement and expand only as far as the selected spacing requires.
 const clean=items.map(a=>({...a,rotated:false,dy:0}));
 let result=packCutRows(clean,...size,gap);
 if(!result)result=packCutRows(clean,Infinity,Infinity,gap,rows||rowKeys(items));
 if(!result)return null;
 return {...result,size:footprint(result.out)};
}
function inchAtLeast(mm){
 const n=Math.ceil(mm*16/25.4-1e-9),whole=Math.floor(n/16);let numerator=n%16,denominator=16;
 while(numerator&&numerator%2===0){numerator/=2;denominator/=2}
 return (whole?String(whole)+(numerator?' ':''):'')+(numerator?numerator+'/'+denominator:whole?'':'0');
}
function scrapSizeText(size){return size.join(' × ')+' mm (at least '+size.map(inchAtLeast).join(' × ')+' in)'}

function parts(){
 const original=rawParts();if(!layoutEligible()&&!(layoutPreview&&page==='cut'))return original;
 const baseSize=stock();let out=[];
 if(board==='thinSmall')for(const a of original.out){const to=saved.cutSheetMoves?.[a.key];if(Number.isInteger(to)&&original.sheets[to]?.grain===original.sheets[a.sheet]?.grain)a.sheet=to;}
 for(let k=0;k<original.sheets.length;k++){
  const items=original.out.filter(a=>a.sheet===k),sh=original.sheets[k],record=saved.cutLayouts?.[layoutKey(board,k)];
  const preview=layoutPreview&&page==='cut',gap=preview?layoutPreviewGap:normalizeGap(record?.gap),sig=layoutSignature(items);
  const custom=scrapBoard()&&record?.sig===sig&&Array.isArray(record.size)&&record.size.length===2&&validSize(...record.size)?record.size:null;
  const size=custom||baseSize;
  if(!items.length){original.sheets[k]={...sh,y:0,gap,optimized:true,layoutRows:[],layoutSig:'',...(custom?{size:custom}:{})};continue}
  let result=null;
  if(preview){const clean=items.map(a=>({...a,rotated:false,dy:0}));result=scrapBoard()?planScrap(clean,gap,size,record?.sig===sig?record.rows:undefined):packCutRows(clean,...size,gap);}
  else if(record?.sig===sig&&!record.original)result=packCutRows(items,...size,gap,record.rows);
  else if(!record&&!layoutFrozen(items,k)&&!items.some(a=>a.rotated))result=packCutRows(items,...size,gap,board==='sinkUpgrade'?p.sink.upgradeBoard.rows:undefined);
  if(result){
   const actualSize=result.size||custom;
   original.sheets[k]={...sh,y:result.y,gap,optimized:true,layoutRows:result.rows.map(rr=>[...rr]),layoutSig:sig,...(actualSize?{size:actualSize}:{})};
   out.push(...result.out.map(a=>({...a,sheet:k})));
  }else out.push(...items);
 }
 return {...original,out};
}
function rememberCutLayout(){
 const {sheets}=parts(),sh=sheets[sheet];if(layoutPreview||!sh?.optimized)return;
 saved.cutLayouts??={};const key=layoutKey();
 if(!saved.cutLayouts[key]||saved.cutLayouts[key].gap!==sh.gap){saved.cutLayouts[key]={sig:sh.layoutSig,gap:sh.gap,rows:sh.layoutRows,...(sh.size?{size:sh.size}:{})};save()}
}
function layoutState(){
 const g=parts(),items=g.out.filter(a=>a.sheet===sheet),sh=g.sheets[sheet];
 return {items,sh,editable:!layoutPreview&&layoutEligible()&&!!sh?.optimized&&!layoutFrozen(items,sheet)};
}

const cloneLayout=v=>JSON.parse(JSON.stringify(v));
function layoutSnapshot(){
 const g=parts(),records={};for(let i=0;i<g.sheets.length;i++){const sh=g.sheets[i],k=layoutKey(board,i);if(sh.optimized)records[k]={sig:sh.layoutSig,gap:sh.gap,rows:sh.layoutRows,...(sh.size?{size:sh.size}:{})};else if(saved.cutLayouts?.[k])records[k]=saved.cutLayouts[k];}
 return cloneLayout({records,moves:board==='thinSmall'?saved.cutSheetMoves||{}:{}});
}
function layoutHistory(){
 saved.cutLayoutHistory??={};return saved.cutLayoutHistory[board]??={undo:[],redo:[]};
}
function layoutCheckpoint(){const h=layoutHistory();h.undo.push(layoutSnapshot());if(h.undo.length>30)h.undo.shift();h.redo=[];}
function restoreLayoutHistory(which){
 const h=layoutHistory(),prev=h[which].at(-1);if(!prev)return;
 const current=layoutSnapshot(),g=parts();
 for(let i=0;i<g.sheets.length;i++){const key=layoutKey(board,i);if(JSON.stringify(prev.records[key])!==JSON.stringify(current.records[key])&&layoutFrozen(g.out.filter(a=>a.sheet===i),i)){alert('Undo/redo would move a protected sheet. No changes made.');return}}
 h[which].pop();h[which==='undo'?'redo':'undo'].push(current);
 saved.cutLayouts??={};for(const k of Object.keys(saved.cutLayouts))if(k.startsWith(board+':'))delete saved.cutLayouts[k];
 Object.assign(saved.cutLayouts,prev.records);if(board==='thinSmall')saved.cutSheetMoves=prev.moves;
 save();row='all';render();
}
function transferTargets(g=parts()){
 if(board!=='thinSmall')return [];
 return g.sheets.map((sh,i)=>({sh,i})).filter(({sh,i})=>i!==sheet&&sh.grain===g.sheets[sheet]?.grain&&sh.optimized&&!layoutFrozen(g.out.filter(a=>a.sheet===i),i));
}
function moveCutPiece(to){
 const g=parts(),from=g.sheets[sheet],dest=g.sheets[to],a=g.out.find(v=>v.sheet===sheet&&v.key===selectedPart);
 if(!a||!layoutState().editable||!transferTargets(g).some(v=>v.i===to))return;
 const [bw,bh]=stock(),sourceItems=g.out.filter(v=>v.sheet===sheet&&v.key!==a.key),destItems=[...g.out.filter(v=>v.sheet===to),a];
 const sourceGap=normalizeGap(from.gap),destGap=Math.max(sourceGap,normalizeGap(dest.gap));
 const source=packCutRows(sourceItems,bw,bh,sourceGap),target=packCutRows(destItems,bw,bh,destGap);
 if(!source||!target){alert('The selected piece cannot fit on that sheet with safe gaps. Nothing moved.');return}
 layoutCheckpoint();saved.cutLayouts??={};saved.cutSheetMoves??={};saved.cutSheetMoves[a.key]=to;
 for(const [i,items,packed,gap] of [[sheet,sourceItems,source,sourceGap],[to,destItems,target,destGap]])saved.cutLayouts[layoutKey(board,i)]={sig:layoutSignature(items),gap,rows:packed.rows};
 sheet=to;row='all';save();render();
}

function consolidateCutSheets(){
 if(board!=='thinSmall')return;
 const g=parts(),[bw,bh]=stock(),pool=g.sheets.map((sh,i)=>({sh,i,items:g.out.filter(a=>a.sheet===i)}));
 const available=pool.filter(q=>q.sh.optimized&&!layoutFrozen(q.items,q.i));
 const moves={},records={};let merged=0;
 for(const source of [...available].reverse()){
  if(!source.items.length)continue;
  const candidates=available.filter(q=>q.i<source.i&&q.sh.grain===source.sh.grain&&q.items.length).map(target=>{
   const items=[...target.items,...source.items],gap=Math.max(normalizeGap(target.sh.gap),normalizeGap(source.sh.gap)),packed=packCutRows(items,bw,bh,gap);return {target,items,gap,packed}
  }).filter(q=>q.packed).sort((a,b)=>a.packed.score[0]-b.packed.score[0]||a.target.i-b.target.i);
  if(!candidates.length)continue;
  const best=candidates[0];for(const a of source.items)moves[a.key]=best.target.i;
  best.target.items=best.items;best.target.sh={...best.target.sh,gap:best.gap};source.items=[];merged++;
  records[layoutKey(board,source.i)]={sig:'',gap:normalizeGap(source.sh.gap),rows:[]};
  records[layoutKey(board,best.target.i)]={sig:layoutSignature(best.items),gap:best.gap,rows:best.packed.rows};
 }
 if(!merged){alert('No complete unmarked sheets can be combined at the safe spacing.');return}
 if(!confirm('Consolidate '+merged+' unmarked sheet(s)? Existing physical marks must not be changed.'))return;
 layoutCheckpoint();saved.cutSheetMoves??={};saved.cutLayouts??={};Object.assign(saved.cutSheetMoves,moves);Object.assign(saved.cutLayouts,records);save();row='all';render();
}

function wrapCutRows(rows,items,bw,gap){
 const map=new Map(items.map(a=>[a.key,a])),out=[];
 for(const rr of rows){let next=[],w=0;for(const k of rr){const a=map.get(k);if(!a)return rows;if(next.length&&w+gap+a.w>bw){out.push(next);next=[];w=0}w+=a.w+(next.length?gap:0);next.push(k)}if(next.length)out.push(next)}
 return out;
}

function layoutToolbar(){
 const gap=preferredGap(),preview='<button data-layout-action="preview">'+(layoutPreview?'Return to actual cut records':'Preview at '+gap+' mm (including cut pieces)')+'</button>';
 const controls='<div class="cut-toolbar">'+gapSelector()+preview+'</div>';
 if(layoutPreview)return controls+'<p class="notice">Reference only — does not change your actual cut records or authorize recutting. '+(parts().sheets[sheet]?.optimized?'Preview: '+layoutPreviewGap+' mm gaps.':'No safe repack fits at '+layoutPreviewGap+' mm; original arrangement shown.')+'</p>'+ (gap!==layoutPreviewGap?'<button data-layout-action="refresh-preview">Update preview to '+gap+' mm</button>':'');
 if(!layoutEligible()||board==='sinkFrame')return controls+'<p class="cut-hint">Original marks retained. Preview only.</p>';
 const {items,sh,editable}=layoutState(),key=layoutKey(),locked=!!saved.cutLayoutLocks?.[key];
 const summary='<p class="cut-hint">'+(sh?.optimized?'Current sheet: '+normalizeGap(sh.gap)+' mm gaps.':'Original marks retained.')+' Changing the gap does not move pieces.</p>';
 const repack='<button data-layout-action="auto">'+(scrapBoard()?'Repack scrap':'Repack this sheet')+' at '+gap+' mm</button>';
 const h=saved.cutLayoutHistory?.[board],historyButtons='<button data-layout-action="undo"'+whyIf(!h?.undo.length,'Nothing to undo yet.')+'>Undo</button><button data-layout-action="redo"'+whyIf(!h?.redo.length,'Nothing to redo yet.')+'>Redo</button>';
 if(locked)return controls+summary+'<p class="cut-hint">Layout locked.</p><button data-layout-action="unlock">Unlock layout</button>';
 if(!editable)return controls+summary+(layoutFrozen(items,sheet)?'<p class="cut-hint">Layout protected: cut or marked pieces. Use preview only.</p>':items.length?repack+historyButtons:'');
 const targets=transferTargets(),picked=items.find(a=>a.key===selectedPart);
 return controls+summary+'<div class="cut-toolbar"><button data-layout-action="edit" class="'+(layoutEditing?'active':'')+'">'+(layoutEditing?'Done editing':'Edit layout')+'</button>'+repack+(board==='thinSmall'?'<button data-layout-action="consolidate">Combine unmarked sheets</button>':'') +historyButtons+'<button data-layout-action="lock">Lock layout</button></div><p class="cut-hint">'+(layoutEditing?'Drag a row label to reorder. Drag a piece onto a row or empty space; pieces snap and wrap automatically.':'Optimized for verified board edges and shared measurements. '+sh.gap+' mm waste gaps. Review before marking.')+'</p>'+(layoutEditing?'<div class="cut-toolbar">'+(picked&&targets.length?'<label>Move '+esc(picked.id)+' to <select id="layoutDestination">'+targets.map(({sh,i})=>'<option value="'+i+'">Sheet '+(i+1)+' · '+esc(sh.name)+'</option>').join('')+'</select></label><button data-layout-action="transfer">Move piece</button>':'<small>Tap a piece to select it for transfer to a compatible unmarked sheet.</small>')+(!Object.keys(saved.cutSheetMoves||{}).length?'<button data-layout-action="original">Keep original marks</button>':'')+'</div>':'');
}
function repackOriginalSheet(gap=preferredGap()){
 const {items,sh}=layoutState();
 if(layoutPreview||!layoutEligible()||board==='sinkFrame'||!items.length||layoutFrozen(items,sheet))return false;
 gap=normalizeGap(gap);
 const size=sheetSize(sh),result=scrapBoard()?planScrap(items,gap,size,sh.layoutRows):packCutRows(items.map(a=>({...a,rotated:false,dy:0})),...size,gap);
 if(!result){alert('This sheet does not fit with '+gap+' mm gaps. Nothing moved. Use Pieces to cut to repack on fresh stock.');return false}
 layoutCheckpoint();saved.cutLayouts??={};
 saved.cutLayouts[layoutKey()]={sig:layoutSignature(items),gap,rows:result.rows,...(result.size?{size:result.size}:{})};
 layoutEditing=false;row='all';save();render();return true;
}
function commitCutRows(rows){
 const {items,sh,editable}=layoutState();if(!editable)return false;
 const [bw,bh]=sheetSize(sh),result=packCutRows(items,bw,bh,sh.gap,wrapCutRows(rows,items,bw,sh.gap));
 if(!result){alert('That arrangement does not fit on this board. No pieces were moved.');return false}
 layoutCheckpoint();saved.cutLayouts??={};const key=layoutKey();
 saved.cutLayouts[key]={sig:sh.layoutSig,gap:sh.gap,rows:result.rows,...(sh.size?{size:sh.size}:{})};
 save();row='all';render();return true;
}
function editCutDrop(d,x,y){
 const {items,sh,editable}=layoutState();if(!editable)return;
 const rows=sh.layoutRows.map(rr=>[...rr]),src=rows.findIndex(rr=>rr.includes(d.key));
 if(src<0)return;
 const hit=items.find(a=>x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h);
 let target=hit?.r??items.find(a=>y>=a.y&&y<=a.y+a.h)?.r;
 if(d.row){const moving=rows.splice(src,1)[0];if(target===undefined)target=rows.length;rows.splice(target,0,moving);}
 else {
  const a=items.find(a=>a.key===d.key);if(hit?.key===d.key)return;
  const targetRow=target===undefined?null:rows[target];
  rows[src].splice(rows[src].indexOf(d.key),1);
  if(targetRow&&targetRow.length){
   let at=targetRow.findIndex(k=>{const v=items.find(a=>a.key===k);return x<v.x+v.w/2});if(at<0)at=targetRow.length;targetRow.splice(at,0,d.key);
  }else{const at=target===undefined?rows.length:target+1;rows.splice(at,0,[d.key]);}
  for(let i=rows.length-1;i>=0;i--)if(!rows[i].length)rows.splice(i,1);
 }
 commitCutRows(rows);
}
function installCutEditor(){
 const panel=$('panel');
 panel.addEventListener('click',e=>{
  if(Date.now()<layoutSuppressClick&&e.target.closest('#cutBoard')){e.stopImmediatePropagation();e.preventDefault();return}
  const btn=e.target.closest('[data-layout-action]');if(!btn)return;
  e.stopImmediatePropagation();const {items,sh,editable}=layoutState();
  const action=btn.dataset.layoutAction,key=layoutKey();
  if(action==='preview'){layoutPreview=!layoutPreview;layoutPreviewGap=preferredGap();layoutEditing=false;row='all';render();return}
  if(action==='refresh-preview'){layoutPreviewGap=preferredGap();row='all';render();return}
  if(action==='unlock'){delete saved.cutLayoutLocks[key];save();render();return}
  if(action==='auto'){repackOriginalSheet();return}
  if((action==='undo'||action==='redo')&&!layoutPreview&&layoutEligible()&&!layoutFrozen(items,sheet)){restoreLayoutHistory(action);return}
  if(!editable)return;
  if(action==='lock'){rememberCutLayout();saved.cutLayoutLocks??={};saved.cutLayoutLocks[key]=true;layoutEditing=false;save();render();return}
  if(action==='original'){if(confirm('Restore the original row marks? Only do this if you have not used the new layout.')){layoutCheckpoint();saved.cutLayouts??={};saved.cutLayouts[key]={sig:sh.layoutSig,original:true};layoutEditing=false;save();render()}return}
  if(action==='transfer'){moveCutPiece(Number($('layoutDestination').value));return}
  if(action==='consolidate'){consolidateCutSheets();return}
  if(action==='edit'){layoutEditing=!layoutEditing;row='all';render();return}
 },true);
 panel.addEventListener('change',e=>{if(e.target.dataset.cutGap!==undefined){e.stopImmediatePropagation();setPreferredGap(e.target.value);if(page==='remaining'){scheduleRemainingRepack();refreshRemaining()}else render();return}if(e.target.dataset.cut||e.target.dataset.protocol!==undefined){if(layoutPreview){e.stopImmediatePropagation();render();return}rememberCutLayout()}},true);
 panel.addEventListener('pointerdown',e=>{
  if(!layoutEditing||page!=='cut'||!e.isPrimary||e.button!==0||!e.target.closest('#cutBoard')||!layoutState().editable)return;
  const part=e.target.closest('[data-part]'),label=e.target.closest('[data-layout-row]');
  const key=part?.dataset.part||layoutState().sh.layoutRows[Number(label?.dataset.layoutRow)]?.[0];if(!key)return;
  layoutDrag={key,row:!!label,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  panel.setPointerCapture(e.pointerId);
 });
 panel.addEventListener('pointermove',e=>{if(layoutDrag?.pointer!==e.pointerId)return;if(Math.hypot(e.clientX-layoutDrag.x,e.clientY-layoutDrag.y)>5){layoutDrag.moved=true;panel.style.cursor='grabbing';const svg=$('cutBoard'),m=svg?.getScreenCTM();if(m){const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());let guide=svg.querySelector('[data-drop-guide]');if(!guide){guide=document.createElementNS('http://www.w3.org/2000/svg','circle');guide.setAttribute('data-drop-guide','');guide.setAttribute('r','2');guide.setAttribute('fill','#b54f26');guide.setAttribute('pointer-events','none');svg.append(guide)}guide.setAttribute('cx',pt.x);guide.setAttribute('cy',pt.y)}}});
 panel.addEventListener('pointerup',e=>{
  if(layoutDrag?.pointer!==e.pointerId)return;
  const d=layoutDrag;layoutDrag=null;panel.style.cursor='';$('cutBoard')?.querySelector('[data-drop-guide]')?.remove();
  if(!d.moved){if(!d.row){layoutSuppressClick=Date.now()+300;selectedPart=d.key;render()}return}
  layoutSuppressClick=Date.now()+300;
  const svg=$('cutBoard'),m=svg?.getScreenCTM();if(!m)return;
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
  editCutDrop(d,pt.x,pt.y);
 });
 for(const event of ['pointercancel','lostpointercapture'])panel.addEventListener(event,()=>{layoutDrag=null;panel.style.cursor='';$('cutBoard')?.querySelector('[data-drop-guide]')?.remove()});
}

let cutZoom=5,cutFit=true,cutLabel='names',selectedPart='',cutGuides=true,showGrain=true;
saved.grainAxis??={};saved.grainLayout??={};
const reportedCuts=new Set(Object.values(p.cutReports||{}).flatMap(r=>r.pieceKeys||[]));
const reworkKeys=new Set(p.cutReports?.structure?.reworkKeys||[]);saved.rework??={};
const isCut=a=>reworkKeys.has(a.key)?!!saved.rework[a.key]:saved.cut[a.key]??(reportedCuts.has(a.key)||(p.architecture.reportedCutKeys||[]).includes(a.key)||(['F','O'].includes(a.u.id)&&!a.u.parts.find(v=>v[0]===a.id)?.[6]));
saved.protocol??={};
// Derive all board references from the current cutting layout, never a duplicate list.
const sceneExtras={
 mainBase:{name:'Main base board',filter:'mainBase'},
 facade:{name:'Finish today · build the box',filter:'facade'},
 'M:M1':{name:'Shared garden / kitchen wall',filter:'M:M1'},
 'M:M2':{name:'Kitchen back wall',filter:'M:M2'},
 'M:M3':{name:'Kitchen right wall',filter:'M:M3'},
 kitchenWindow:{name:'Kitchen window',filter:'kitchenWindow'},
 birdWindow:{name:'Bird artwork (see garden door)',filter:'gardenDoor'},
 gardenFrame:{name:'Garden wooden frame',filter:'gardenFrame'},
 gardenLeft:{name:'Garden left plastic wall',filter:'gardenLeft'},
 gardenBack:{name:'Garden back plastic wall',filter:'gardenBack'},
 roof:{name:'Optional removable top',filter:'roof'},
 gardenDoor:{name:'Working stained-glass bird door',filter:'gardenDoor'},
 gardenFloor:{name:'Garden floor / cobblestones',filter:'gardenFloor'},
 kitchenFloor:{name:'Kitchen floor',filter:'kitchenFloor',note:'Two craft sticks glued to extend the right edge; width shown approximately 18 mm. Both floors are still loose.'}
};
function sceneObject(id){const u=by(id);return sceneExtras[id]||{name:u?.name||(id==='M'?'Wall blanks':'Object'),filter:id,note:u?.status==='existing'?'Already built — no new cutting plan.':u?.parts?.length?'': 'No cutting-board pieces assigned.'}}
function unitMatches(a,id){return id==='all'||a.u.id===id||a.key===id||(a.u.id==='M'&&p.architecture.groups[id]?.includes(a.id))}
function objectBoards(id){
 const obj=sceneObject(id),original=board,groups=[];
 if(!obj.filter)return groups;
 try{for(const [b,label] of boardTypes){board=b;const {out,sheets}=parts();for(const [n,sh] of sheets.entries()){const all=out.filter(a=>a.sheet===n),hit=all.filter(a=>unitMatches(a,obj.filter)&&!(a.u.id==='S'&&/superseded/i.test(a.name)));if(!hit.length)continue;
 const title=b==='thinSmall'?'Small thin sheet '+(n+1)+' · '+sh.name+' '+(sh.grain==='x'?'↔':'↕'):b==='structure'?'Thick furniture · original cut':b==='rework'?'Remake scrap · 3 mm':b==='walls'?'Thick wall sheet':label;
 groups.push({board:b,sheet:n,filter:obj.filter,title:title+(b!=='thinSmall'&&sheets.length>1?' · sheet '+(n+1):''),all,hit,size:sheetSize(sh)});
 }}}finally{board=original}
 return groups;
}
function objectPicker(){
 const ordered=p.buildGuide.projectOrder.map(({id})=>[id,buildNumber(id)+' · '+sceneObject(id).name]);const known=new Set(ordered.map(([id])=>id));const opts=[...ordered,...units().filter(u=>!known.has(u.id)).map(u=>[u.id,u.name]),...Object.entries(sceneExtras).filter(([id])=>!known.has(id)).map(([id,v])=>[id,v.name])];
 return '<label for="scenePicker">Find by build number or name <select id="scenePicker"><option value="">Choose a numbered component…</option>'+opts.map(([id,name])=>'<option value="'+esc(id)+'" '+(id===sceneSelection?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
}
// Schematic 3D assembly geometry, derived from canonical cut-piece sizes.
function assemblyShapes(id,view='main'){
 if(id==='AC')return p.chair.geometry.map(q=>({...q,move:[0,0,20],shape:'box',paintUnit:'AC'}));
 const u=by(id),parts=new Map(u.parts.map(v=>[v[0],v])),sh=[],get=k=>parts.get(k),th=k=>get(k)[4]??3;
 function add(k,x,y,z,o='xy',move=[0,0,24],shape='box'){
  const v=get(k);if(!v)throw Error('Unknown assembly piece '+id+':'+k);
  const [w,h,t]=[v[2],v[3],th(k)],size=o==='xz'?[w,t,h]:o==='yz'?[t,w,h]:o==='zx'?[h,t,w]:o==='yx'?[h,w,t]:[w,h,t];
  sh.push({key:k,x,y,z,size,move,shape,paintUnit:id});
 }
 const W=fw(u),D=fd(u),t=3,thin=p.material.thinBalsa.thickness;
 if(id==='S'&&view==='sinkFrame'){for(const [i,k] of p.sink.frame.parts.entries()){const [x,y]=p.sink.frame.positions[i];add(k,x,y,45,'xy',[[0,-12,0],[0,12,0],[-12,0,0],[12,0,0]][i]);}return sh;}
 function drawers(n,local){const k='DX'+n+'-',x=local?0:(W-get(k+'B')[2])/2,y=local?0:D-2-26,z=local?0:u.drawer.boxBaseZ[n-1],w=get(k+'B')[2],d=get(k+'B')[3],bt=th(k+'B'),m=local?[0,0,22]:[0,34,0];
  add(k+'B',x,y,z,'xy',m);add(k+'L',x,y,z+bt,'yz',local?[-18,0,0]:m);add(k+'R',x+w-bt,y,z+bt,'yz',local?[18,0,0]:m);add(k+'K',x+bt,y,z+bt,'xz',local?[0,-18,0]:m);add(k+'F',x+bt,y+d-bt,z+bt,'xz',local?[0,18,0]:m);
 }
 function ovenFrame(x,y,z,move){add('G1',x,y,z,'zx',move);add('G2',x+35,y,z,'zx',move);add('G3',x+5,y,z+31,'xz',move);add('G4',x+5,y,z,'xz',move);add('G5',x+3,y-.3,z+3,'xz',move,'glass')}
  function ovenRack(x,y,z,move){add('K1',x,y+22,z,'xy',move);add('K2',x,y,z,'xy',move);add('K3',x,y+3,z,'yx',move);add('K4',x+31,y+3,z,'yx',move);for(let i=0;i<5;i++)add('K'+(i+5),x+6+i*5,y+3,z,'yx',move)}
  if(view==='ovenDoor'){ovenFrame(0,0,0,[0,20,0]);return sh}
  if(view==='ovenRack'){ovenRack(0,0,0,[0,0,16]);return sh}
 function integratedSink(){
  add('SN1',3,3,28,'xy',[0,0,20]);add('SN2',3,27,31,'xz',[0,16,0]);
  add('SN3',0,0,45,'xy',[0,0,15]);add('SN4',0,27,45,'xy',[0,0,15]);
  add('SN5',0,3,45,'yx',[0,0,15]);add('SN6',42,3,45,'yx',[0,0,15]);
  sh.push({key:'SC1',x:3,y:3,z:32,size:[39,24,16],shape:'clayBowl',hardware:true,move:[0,0,12],palette:['#e2e1dc','#e8e7e2','#faf9f6']});
 }
 if(view.startsWith('drawer')){drawers(Number(view.slice(6)),true);return sh}
 if(['R','L','S','B','D'].includes(id)){
  add(id+'5',t,t,0,'xy',[0,0,-15]);add(id+'2',0,t,0,'yz',[-22,0,0]);add(id+'3',W-t,t,0,'yz',[22,0,0]);add(id+'1',0,0,0,'xz',[0,-25,0]);if(id!=='S')add(id+'4',0,0,45,'xy',[0,0,25]);
  if(id==='R')add('R6',t,t,t+u.shelfSupportHeight,'xy',[0,26,0]);
  if(id==='L'){add('L6',.25,30,.5,'xz',[0,25,0]);add('L7',W-16.25,30,.5,'xz',[0,25,0])}
  if(id==='S'){integratedSink();add('S6',.25,30,.5,'xz',[0,25,0]);add('S7',W-22.25,30,.5,'xz',[0,25,0])}
  if(id==='B'){add('B11',W-32-1,t,3,'yz',[0,25,0]);add('B10',t,t,t+u.shelfSupportHeight,'xy',[0,25,0]);for(let n=6;n<=8;n++)add('B'+n,.25+(n-6)*25.5,30,.5,'xz',[0,28,0]);add('B9',W-32.25,30,.5,'xz',[0,28,0])}
  if(id==='D'){add('D9',t,t,16,'xy',[0,28,0]);add('D10',t,t,30,'xy',[0,28,0]);for(let n=1;n<=3;n++){drawers(n,false);add('D'+(5+n),.5,D-2,1+(n-1)*15,'xz',[0,26,0])}}
 }else if(id==='F'){
  const w=get('A')[2],d=get('B')[2],h=get('A')[3];
  add('A',0,0,0,'xz',[0,-25,0]);add('B',0,3,0,'yz',[-20,0,0]);add('C',w-3,3,0,'yz',[20,0,0]);add('G',3,3,0,'xy',[0,0,-15]);add('F',3,3,h-3,'xy',[0,0,25]);add('H',3,3,62,'xy',[0,25,0]);add('I',3,3,40,'xy',[0,25,0]);add('J',3,3,21,'xy',[0,25,0]);add('K',3,3,79,'xy',[0,25,0]);add('D',.5,d+3,.5,'xz',[0,30,0]);add('E',.5,d+3,63,'xz',[0,30,0]);
 }else if(id==='O'){
  const w=get('A')[2],d=get('B')[2];
  add('E',3,3,0,'xy',[0,0,-15]);add('B',0,3,0,'yz',[-20,0,0]);add('C',w-3,3,0,'yz',[20,0,0]);add('A',0,0,0,'xz',[0,-25,0]);add('F',3,3,12,'xy',[0,25,0]);add('D',3,3,46,'xy',[0,0,24]);add('I',0,0,49,'xz',[0,-25,0]);add('K10',3,4,24,'yx',[15,8,5]);add('K11',w-6,4,24,'yx',[-15,8,5]);ovenRack(3.5,4,25.5,[0,25,0]);ovenFrame(.5,d+3,12,[0,27,0]);add('H',.5,d+3,0,'xz',[0,27,0]);
 }else if(id==='T'){
  const w=get('T1')[2],d=get('T1')[3],h=get('TL1')[3],xs=[2,w-5],ys=[2,d-5];
  for(let n=0;n<4;n++)add('TL'+(n+1),xs[n%2],ys[Math.floor(n/2)],0,'xz',[n%2?16:-16,Math.floor(n/2)?12:-12,0]);
  add('TA1',5,2,h-5,'xz',[0,-20,0]);add('TA2',5,d-2-th('TA2'),h-5,'xz',[0,20,0]);add('TA3',2,5,h-5,'yz',[-20,0,0]);add('TA4',w-2-th('TA4'),5,h-5,'yz',[20,0,0]);add('T1',0,0,h,'xy',[0,0,26]);
 }else if(id==='E'){
  const w=get('ES1')[2],d=get('ES1')[3],h=get('E1')[3];
  for(let n=0;n<4;n++)add('E'+(n+1),n%2?w-3:0,Math.floor(n/2)?d-3:0,0,'xz',[n%2?15:-15,Math.floor(n/2)?12:-12,0]);
  for(let n=1;n<=3;n++)add('ES'+n,0,0,[0,(h-thin)/2,h-thin][n-1],'xy',[0,0,18],'notch');add('EB1',3,0,h-9,'xz',[0,-20,0]);add('EB2',3,0,5,'xz',[0,-20,0]);
 }else if(id==='W'){
  const w=get('W1')[2];for(let n=5;n<=8;n++)add('WB'+n,n%2?5:w-5-th('WB'+n),0,n<=6?0:28,'yz',[0,0,-16],'bracket');add('W1',0,0,9,'xy',[0,0,20]);add('W2',0,0,37,'xy',[0,0,20]);
 }
 for(const v of p.joinery?.geometry[id]||[]){add(v.key,v.x,v.y,v.z,v.o,[0,20,0]);if(id==='B'&&v.key==='B13'){const q=sh.at(-1),top=sh.find(q=>q.key==='B4');q.size[2]=Math.min(q.size[2],top.z-q.z);q.fitNote='Nominal rendering only; actual B13 already cut 20 mm; do not shorten';}}
 for(const item of p.hardware?.[id]||[]){
 const q=sh.find(q=>q.key===item.target);if(!q)continue;
 const [w,dd,h]=q.size,top=item.kind==='burner';
 if(item.kind==='sinkpipe'){sh.push({key:item.id,target:item.target,x:21,y:6,z:10,size:[3,10.5,22.3],move:[0,0,-12],shape:'sinkpipe',hardware:true});continue;}
 if(item.kind==='faucet'){sh.push({key:item.id,target:item.target,x:item.x-1.5,y:item.z-1.5,z:q.z+h,size:[3,7.5,10],move:[0,0,15],shape:'faucet',hardware:true});continue;}
 const size=top?[item.w,item.h,.5]:[item.w,item.kind==='knob'?1.8:2.5,item.h];
 sh.push({key:item.id,target:item.target,x:q.x+item.x-size[0]/2,y:top?q.y+item.z-size[1]/2:q.y+dd,z:top?q.z+h:q.z+item.z-size[2]/2,size,move:top?[0,0,12]:[0,15,0],shape:item.kind,hardware:true});
 }
 return sh;
}
function chairPoint(q,v,inverse=false){
 if(!q.rotation)return v;
 const [c,s]=q.rotation,dy=v[1]-q.y,dz=v[2]-q.z;
 return [v[0],q.y+c*dy+(inverse?s:-s)*dz,q.z+(inverse?-s:s)*dy+c*dz];
}
function shapeGeometry(q,emit){
 if(q.profile){const {x,y,z,size}=q,swap=q.profileAxis==='x',th=swap?size[0]:size[1];const at=(p,h)=>swap?[x+h,y+p[0],z+p[1]]:[x+p[0],y+h,z+p[1]];const v=q.profile.map(p=>at(p,0)),w=q.profile.map(p=>at(p,th));emit(v,0);emit([...v].reverse(),0);emit(w,1);emit([...w].reverse(),1);for(let i=0;i<v.length;i++){const j=(i+1)%v.length,face=[v[i],v[j],w[j],w[i]];emit(face,2);emit([...face].reverse(),2);}return;}

 if(q.rotation){const base={...q,rotation:null};return shapeGeometry(base,(v,i)=>emit(v.map(p=>chairPoint(q,p)),i));}

 if(q.ribbon){for(const v of q.ribbon){emit(v,1);emit([...v].reverse(),1)}return;}
 const {x,y,z,size:[w,d,h]}=q;
 function bx(a,b,c,W,D,H){if(Math.min(W,D,H)<=0)return;const A=[a,b,c],B=[a+W,b,c],C=[a+W,b+D,c],E=[a,b+D,c],F=[a,b,c+H],G=[a+W,b,c+H],I=[a+W,b+D,c+H],J=[a,b+D,c+H];emit([A,B,G,F],0);emit([B,C,I,G],0);emit([C,E,J,I],1);emit([E,A,F,J],1);emit([F,G,I,J],2);emit([E,C,B,A],0)}
 if(q.shape==='clayBowl'){
  const ring=(inset,r,Z)=>{const l=x+inset,t=y+inset,R=x+w-inset,B=y+d-inset;return [[R-r,t+r,-Math.PI/2],[R-r,B-r,0],[l+r,B-r,Math.PI/2],[l+r,t+r,Math.PI]].flatMap(([cx,cy,a])=>Array.from({length:5},(_,i)=>{const b=a+i*Math.PI/8;return [cx+r*Math.cos(b),cy+r*Math.sin(b),Z]}))};
  const rings=[ring(3,3,z),ring(1.5,3,z+1),ring(1,3,z+3),ring(1,3,z+h)];emit(rings[0],2);for(let j=0;j<rings.length-1;j++)for(let i=0;i<rings[j].length;i++){const k=(i+1)%rings[j].length;emit([rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k]],j===0?2:1)}
 }else if(q.shape==='sinkpipe'){bx(x,y+d-3,z+2,w,3,16);bx(x,y,z+2,w,d,3);bx(x,y,z+2,w,3,7);bx(x-.5,y+d-3.5,z+22.05,4,4,.25)}
 else if(q.shape==='sinktop'){const o=p.sink.opening;bx(x,y,z,w,o.y,h);bx(x,y+o.y+o.d,z,w,d-o.y-o.d,h);bx(x,y+o.y,z,o.x,o.d,h);bx(x+o.x+o.w,y+o.y,z,w-o.x-o.w,o.d,h)}
 else if(q.shape==='faucet'){bx(x,y,z,3,3,1);bx(x+1,y+1,z+1,1,1,9);bx(x+1,y+1,z+9,1,6.5,1);bx(x+1,y+6.5,z+7,1,1,2)}
 else if(q.shape==='notch'){bx(x+3,y,z,w-6,d,h);bx(x,y+3,z,3,d-6,h);bx(x+w-3,y+3,z,3,d-6,h)}
 else if(q.shape==='bracket'){const a=[x,y,z],b=[x,y,z+h],c=[x,y+d,z+h],A=[x+w,y,z],B=[x+w,y,z+h],C=[x+w,y+d,z+h];emit([a,b,c],0);emit([A,C,B],0);emit([a,A,B,b],1);emit([b,B,C,c],2);emit([c,C,A,a],1)}
 else if(q.shape==='knob'||q.shape==='burner'){
 const horizontal=q.shape==='burner',n=12,ring=(far)=>Array.from({length:n},(_,i)=>{const t=i*2*Math.PI/n;return horizontal?[x+w/2+w/2*Math.cos(t),y+d/2+d/2*Math.sin(t),z+(far?h:0)]:[x+w/2+w/2*Math.cos(t),y+(far?d:0),z+h/2+h/2*Math.sin(t)]});
 const a=ring(false),b=ring(true);if(horizontal){emit([...a].reverse(),0);emit(b,2);for(let i=0;i<n;i++){let j=(i+1)%n;emit([a[i],a[j],b[j],b[i]],1)}}else{emit(a,0);emit([...b].reverse(),2);for(let i=0;i<n;i++){let j=(i+1)%n;emit([a[j],a[i],b[i],b[j]],1)}}
 }
 else if(q.shape==='handleH'){const r=1;bx(x,y,z+(h-r)/2,r,d,r);bx(x+w-r,y,z+(h-r)/2,r,d,r);bx(x,y+d-r,z+(h-r)/2,w,r,r)}
 else if(q.shape==='handleV'){const r=1;bx(x+(w-r)/2,y,z,r,d,r);bx(x+(w-r)/2,y,z+h-r,r,d,r);bx(x+(w-r)/2,y+d-r,z,r,r,h)}
 else bx(x,y,z,w,d,h);
}
function assemblyJigs(id,step,sh){
 const find=k=>sh.find(v=>v.key===k),out=[];
 function add(key,x,y,z,size,move=[0,0,10]){out.push({key,x,y,z,size,move,shape:'box',temporary:true})}
 function support(key,q,z,h,x=q.x+1,y=q.y+2){add(key,x,y,z,[Math.min(3,q.size[0]),Math.min(10,q.size[1]-2),h])}
 if(id==='O'&&step.parts.length===1&&step.parts[0]==='F'){const H=find('H'),F=find('F'),E=find('E'),z=E.z+E.size[2],h=F.z-z;add('H gauge',H.x,H.y,H.z,H.size,[0,19,0]);add('DX1-L',F.x+1,F.y+.5,z,[1.5,26,h],[0,18,0]);add('DX1-R',F.x+F.size[0]-2.5,F.y+.5,z,[1.5,26,h],[0,18,0]);}
 if(id==='O'&&step.parts.includes('K10')){const z=find('F').z+find('F').size[2];for(const [i,k] of ['K10','K11'].entries()){const q=find(k);add(i?'DX1-R':'DX1-L',q.x+(i?1.5:0),3.5,z,[1.5,26,q.z-z],[0,18,0])}}
 if((id==='B'&&step.parts.includes('B10'))||(id==='R'&&step.parts.includes('R6'))){const q=find(id==='B'?'B10':'R6'),w=20,z=3,y=q.y+(q.size[1]-w)/2,h=q.z-z;if(id==='B'){add('J20-A',q.x+2,y,z,[w,w,h]);add('J20-B',q.x+q.size[0]-w-2,y,z,[w,w,h])}else add('J20',q.x+(q.size[0]-w)/2,y,z,[w,w,h])}
 if(id==='B'&&step.parts.includes('B11')){const q=find('B10');add('B10 gauge',q.x,q.y,3,q.size,[0,18,0])}
 if(id==='D'&&step.parts.some(k=>k==='D9'||k==='D10')){const upper=step.parts.includes('D10'),q=find(upper?'D10':'D9'),z=upper?find('D9').z+find('D9').size[2]:3,k=upper?'J12':'J13';add(k+'-A',q.x+2,q.y+4,z,[3,10,q.z-z],[0,18,0]);add(k+'-B',q.x+q.size[0]-5,q.y+4,z,[3,10,q.z-z],[0,18,0]);}
 if(id==='E'&&step.parts.includes('ES2')){const q=find('ES2'),base=find('ES1').size[2];add('J27-A',q.x+4,q.y+3,base,[3,10,q.z-base]);add('J27-B',q.x+q.size[0]-7,q.y+3,base,[3,10,q.z-base]);}
 if(id==='W'&&step.parts.some(k=>/^W[12]$/.test(k))){const q=find(step.parts[0]),z=q.z;add('J03',q.x,q.y,z-1.5,[5,Math.min(10,q.size[1]),1.5],[0,8,0])}
 if(id==='T'&&step.aids?.ids.includes('J02')){const q=find('T1');add('J02-A',q.x,q.y,q.z-1.5,[2,15,1.5],[0,-12,0]);add('J02-B',q.x+q.size[0]-2,q.y,q.z-1.5,[2,15,1.5],[0,-12,0])}
 if(step.aids?.ids.includes('J01')&&!step.installation&&!/Hang/.test(step.title)){
 if(id==='B'&&step.parts.includes('B12')){const a=find('B7'),b=find('B8');add('Seam card',a.x+a.size[0],a.y,a.z+12,[b.x-a.x-a.size[0],5,15],[0,12,0]);}
 else if(id==='L'||id==='B'){const q=find(id==='L'?'L6':'B9'),l=find(id==='L'?'L7':'B8'),x=id==='L'?q.x+q.size[0]:l.x+l.size[0],gap=id==='L'?l.x-x:q.x-x;add('Gap card',x,q.y,q.z+10,[gap,5,15],[0,12,0]);}
 if(id==='D'&&step.parts.includes('D6'))for(const k of ['D6','D7']){const q=find(k);add('J01-'+k,q.x+10,q.y,q.z+q.size[2],[15,5,1],[0,12,0]);}
 }

 if(id==='O'&&step.scene==='ovenRack'&&step.parts.includes('K5')){const q=find('K5');add('J3R',q.x+q.size[0],q.y+2,q.z,[3,15,1.5],[0,0,10])}
 return out;
}
const glueFaceNames={'x-':'left end / edge','x+':'right end / edge','y-':'rear end / edge','y+':'front face / edge','z-':'underside','z+':'top face / edge','notches':'corner notch contacts'};
function glueGuide(id,step){
 const plan=step.glue||[];
 if(!plan.length)return '<p class="cut-hint"><strong>Glue:</strong> '+esc(step.glueInstruction||'No glue in this step.')+'</p>';
 const sh=assemblyShapes(id,step.scene),groups=new Map();
 for(const a of plan){if(!groups.has(a.piece))groups.set(a.piece,[]);groups.get(a.piece).push(a)}
 const card=(key,faces)=>{
 const q=sh.find(v=>v.key===key);if(!q)return '<p>'+esc(key)+' — '+esc(faces.map(f=>f.where).join('; '))+'</p>';
 const w=q.size[0],d=q.size[1],h=q.size[2],sc=92/Math.max(w,d,h),W=w*sc,D=d*sc,H=h*sc; 
 // Three orthographic views: dashed hidden contacts are described, partial surfaces are never fully colored.
 const panels=[{a:W,b:H,x:12,y:20,front:'y+',back:'y-',edges:['x-','x+','z+','z-'],name:'Front / back'},{a:W,b:D,x:124,y:20,front:'z+',back:'z-',edges:['x-','x+','y-','y+'],name:'Top / underside'},{a:D,b:H,x:236,y:20,front:'x+',back:'x-',edges:['y-','y+','z+','z-'],name:'Right / left'}];
 let a='';
 for(const v of panels){const x=v.x+(92-v.a)/2,y=v.y+(92-v.b)/2,l=x,r=x+v.a,t=y,b=y+v.b;const has=k=>faces.some(f=>f.face===k);a+='<rect x="'+x+'" y="'+y+'" width="'+Math.max(v.a,.7)+'" height="'+Math.max(v.b,.7)+'" fill="#ead7b4" stroke="#9a8058" stroke-width=".8"/>';
 const lines=[[l,t,l,b],[r,t,r,b],[l,t,r,t],[l,b,r,b]];
 for(let i=0;i<4;i++)if(has(v.edges[i])){const [x1,y1,x2,y2]=lines[i];a+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#c53e36" stroke-width="3" stroke-linecap="round"/>'}
 for(const [k,back] of [[v.front,false],[v.back,true]])if(has(k)){const specific=faces.find(f=>f.face===k);const msg=specific.where;const full=!/only|footprint|contact strip|U-shaped|feet|overlap|if it|notch/i.test(msg);
 if(full)a+='<rect x="'+(x+.5)+'" y="'+(y+.5)+'" width="'+Math.max(.2,v.a-1)+'" height="'+Math.max(.2,v.b-1)+'" fill="#c53e36" fill-opacity=".38" stroke="#c53e36" '+(back?'stroke-dasharray="3 2"':'')+'/>';
 else a+='<circle cx="'+(x+v.a/2)+'" cy="'+(y+v.b/2)+'" r="3" fill="#c53e36"/><text x="'+(v.x+46)+'" y="119" text-anchor="middle" font-size="8" fill="#9b2923">Partial · see text</text>';
 }
 if(faces.some(f=>f.face==='notches')&&v.front==='z+')for(const [cx,cy] of [[l,t],[l,b],[r,t],[r,b]])a+='<circle cx="'+cx+'" cy="'+cy+'" r="3" fill="#c53e36"/>';
 a+='<text x="'+(v.x+46)+'" y="12" text-anchor="middle" font-size="9" fill="#34483d">'+v.name+'</text>';
 }
 return '<div class="cut-detail"><strong>'+esc(key)+'</strong><svg viewBox="0 0 340 124" role="img" aria-label="'+esc(key+' glue faces')+'">'+a+'</svg>'+faces.map(f=>'<p><strong>'+esc(glueFaceNames[f.face])+' — </strong>'+esc(f.where)+'</p>').join('')+'</div>';
 };
 return '<div class="cut-detail"><strong>Before assembly: apply glue to these pieces</strong><p>Red marks show the receiving edge/face. A red dot on a face means a partial contact: follow the exact text, not the whole face. Dashed means hidden opposite face. Use a toothpick and a thin film.</p>'+[...groups].map(([k,v])=>card(k,v)).join('')+'</div>';
}
function gluePracticeGuide(){const g=p.buildGuide.gluePractice;return '<details class="cut-fold"><summary>How to glue balsa cleanly · UHU and wood glue</summary><p>'+esc(g.note)+'</p><ol>'+g.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><p>References: '+g.sources.map(([name,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(name)+'</a>').join(' · ')+'</p></details>';}

const mmLabel=n=>String(Math.round(n*100)/100)+' mm';
function partAxes(q){return [0,1,2].sort((a,b)=>q.size[b]-q.size[a]||a-b).slice(0,2)}
function dimLine(a,b,label,center,offset=8,color='#385d70'){
 const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<.1)return '';
 let nx=-dy/L,ny=dx/L,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if((mx-center[0])*nx+(my-center[1])*ny<0){nx=-nx;ny=-ny}
 const A=[a[0]+nx*offset,a[1]+ny*offset],B=[b[0]+nx*offset,b[1]+ny*offset],M=[(A[0]+B[0])/2+nx*5,(A[1]+B[1])/2+ny*5],tick=p=>'M'+(p[0]-nx*3)+' '+(p[1]-ny*3)+' L'+(p[0]+nx*3)+' '+(p[1]+ny*3);
 return '<g data-edge-length="'+esc(label)+'"><path d="M'+a.join(' ')+' L'+A.join(' ')+' M'+b.join(' ')+' L'+B.join(' ')+' M'+A.join(' ')+' L'+B.join(' ')+' '+tick(A)+' '+tick(B)+'" fill="none" stroke="'+color+'" stroke-width="1"/><text x="'+M[0]+'" y="'+(M[1]+3)+'" text-anchor="middle" font-size="10" font-weight="700" fill="'+color+'" stroke="#fffdf6" stroke-width="3" paint-order="stroke">'+esc(label)+'</text></g>';
}
function isGapShim(q){return q.temporary&&/^(Gap card|Seam card|J01(?:\b|-))/i.test(q.key)}
function partDimensionLines(q,P,offset=8){
 if(q.rotation){const project=P;P=v=>project(chairPoint(q,v));}
 if(isGapShim(q)||q.fitNote)return '';
 const o=[q.x,q.y,q.z],s=q.size,center=P(o.map((v,i)=>v+s[i]/2));let art='';
 for(const axis of partAxes(q)){const others=[0,1,2].filter(i=>i!==axis),options=[];
 for(const u of [0,1])for(const v of [0,1]){const a=o.slice();a[others[0]]+=u*s[others[0]];a[others[1]]+=v*s[others[1]];const b=a.slice();b[axis]+=s[axis];const A=P(a),B=P(b),m=[(A[0]+B[0])/2,(A[1]+B[1])/2],L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<.1)continue;const dist=Math.abs((m[0]-center[0])*(B[1]-A[1])-(m[1]-center[1])*(B[0]-A[0]))/L;options.push({A,B,score:dist+(axis===partAxes(q)[0]?-m[1]:m[1])*.001});}
 options.sort((a,b)=>b.score-a.score);if(options.length)art+=dimLine(options[0].A,options[0].B,mmLabel(s[axis]),center,offset);
 }return art;
}
function dimensionThumbnail(q,project){
 const {points:pts,faces}=projectedScene([q],project,(q,v,i)=>({c:(q.temporary?['#6997b2','#91bad0','#bdd8e8']:q.ghost?['#779581','#a1b9a4','#c1d1b8']:['#c68a43','#dfad66','#f0cd94'])[i]}));
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),sc=Math.min(72/Math.max(1,maxX-minX),51/Math.max(1,maxY-minY)),ox=65-(minX+maxX)*sc/2,oy=43-(minY+maxY)*sc/2,xy=v=>[ox+v[0]*sc,oy+v[1]*sc],P=v=>xy(project(v));
 const art=depthOrder(faces).map(f=>'<polygon points="'+f.q.map(xy).map(v=>v.join(',')).join(' ')+'" fill="'+f.c+'" stroke="#746b54" stroke-width=".6"/>').join('');
 const label=isGapShim(q)?'Paper/card · fit actual gap':q.fitNote?'Actual cut: 6 × 20 mm':partAxes(q).map(i=>Math.round(q.size[i]*100)/100).join(' × ')+' mm';
 return '<svg class="dimension-key-piece" data-dimension-piece="'+esc(q.key)+'"'+(shapePieceRef(q)?' data-piece-face="'+esc(shapePieceRef(q))+'"':'')+' viewBox="0 0 130 108" role="img" aria-label="'+esc(q.key+' '+label)+'">'+art+partDimensionLines(q,P,7)+'<text x="65" y="89" text-anchor="middle" font-size="11" font-weight="700" fill="#30483a">'+esc(q.key)+'</text><text x="65" y="102" text-anchor="middle" font-size="9" fill="#385d70">'+esc(label)+'</text></svg>';
}
function dimensionKey(items,project){if(!items.length)return '';return '<details class="dimension-fold"><summary>Piece dimensions · '+items.length+'</summary><div class="dimension-key" aria-label="Piece dimensions in the same orientation">'+items.map(q=>dimensionThumbnail(q,project)).join('')+'</div></details>'}
function patchDimensions(patch,P,offset=0,color='#8f2924'){
 const v=patch.v,a=v[0],b=v[1],c=v[2],e=v[3],len=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i])),u=len(a,b),w=len(b,c),center=P(v.reduce((s,p)=>s.map((n,i)=>n+p[i]/4),[0,0,0])),mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
 return u>=w?dimLine(P(mid(a,e)),P(mid(b,c)),mmLabel(u),center,offset,color):dimLine(P(mid(a,b)),P(mid(e,c)),mmLabel(w),center,offset,color);
}
// Finish classification lives in furniture-local coordinates, never screen directions.
const paintFaceNames={'x-':'Left','x+':'Right','y-':'Back','y+':'Front','z-':'Bottom','z+':'Top',diagonal:'Sloping edge',notch:'Notch contact'};
const paintSwatches={finish:'#448c83',bare:'#ead0a5',conditional:'#b7a1d2',glass:'#b8d8df'};
function paintFace(q,vertices){
 if(q.rotation)vertices=vertices.map(v=>chairPoint(q,v,true));
 const o=[q.x,q.y,q.z],s=q.size,axis=['x','y','z'],eps=.0001;
 for(let j=0;j<3;j++){if(vertices.every(v=>Math.abs(v[j]-o[j])<eps))return axis[j]+'-';if(vertices.every(v=>Math.abs(v[j]-o[j]-s[j])<eps))return axis[j]+'+'}
 return q.shape==='bracket'?'diagonal':q.shape==='notch'?'notch':null;
}
function paintSpec(q){return !q.temporary&&!q.hardware&&q.paintUnit?p.finishes?.paintOrientation?.pieces[q.paintUnit+':'+q.key]:null}
function paintFaceLabel(q,face){const label=paintFaceNames[face]||face;if(face==='diagonal'||face==='notch')return label;const i=['x','y','z'].indexOf(face[0]);if(i<0)return label;const dims=q.size.map((v,j)=>({v,j})).sort((a,b)=>a.v-b.v);if(Math.abs(dims[0].v-dims[1].v)<.001&&dims[2].v>dims[1].v)return label+(i===dims[2].j?' end':' long face');return label+(i===dims[0].j?' broad face':' edge');}
function paintState(q,face){const spec=paintSpec(q);if(!spec)return null;if(q.shape==='glass')return 'glass';return spec.finished.includes(face)?'finish':spec.conditional.includes(face)?'conditional':'bare'}
function paintFill(q,vertices,i,fallback){const state=paintState(q,paintFace(q,vertices));if(!state)return fallback;const palettes={finish:['#367c75','#448c83','#65aaa0'],bare:['#c9a979','#e0c298','#f3dbb3'],conditional:['#9983b4','#b7a1d2','#d0bee5'],glass:['#b8d8df','#b8d8df','#cce7eb']};return palettes[state][i]}
function paintLegend(){return '<div class="paint-legend"><span><i style="background:#448c83"></i> Finished face</span><span><i style="background:#ead0a5"></i> Bare wood</span><span><i style="background:#b7a1d2"></i> Finish if exposed / optional</span><span><i style="background:#c43c34"></i> Glue/contact</span><span><i style="background:#91bad0"></i> Temporary guide</span></div>'}
function paintDiagram(q,reverse){
 const A=(reverse?148:-32)*Math.PI/180,T=(reverse?-33:33)*Math.PI/180,C=Math.cos(A),S=Math.sin(A),ct=Math.cos(T),st=Math.sin(T);
 const P=([x,y,z])=>{const a=x*C-y*S,b=x*S+y*C;return [a,b*st-z*ct,b*ct+z*st]},faces=[],pts=[];
 shapeGeometry(q,(v,i)=>{const ps=v.map(P);pts.push(...ps);const n=(ps[1][0]-ps[0][0])*(ps[2][1]-ps[0][1])-(ps[1][1]-ps[0][1])*(ps[2][0]-ps[0][0]);if(n>0)faces.push({q:ps,c:paintFill(q,v,i,'#ead0a5'),face:paintFace(q,v),d:ps.reduce((n,v)=>n+v[2],0)/ps.length})});
 const xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),sc=Math.min(114/Math.max(1,x1-x0),65/Math.max(1,y1-y0)),ox=76-(x0+x1)*sc/2,oy=43-(y0+y1)*sc/2,XY=v=>[ox+v[0]*sc,oy+v[1]*sc];
 const art=depthOrder(faces).map(f=>'<polygon points="'+f.q.map(XY).map(v=>v.join(',')).join(' ')+'" fill="'+f.c+'" stroke="#5f6e60" stroke-width=".6"><title>'+esc((f.face?paintFaceLabel(q,f.face):'Contact')+' · '+(paintState(q,f.face)||'unknown'))+'</title></polygon>').join('');
 const seen=[...new Set(faces.map(f=>paintFaceNames[f.face]).filter(Boolean))];
 return '<svg viewBox="0 0 152 94" role="img" aria-label="'+esc(q.key+' '+seen.join(', ')+' view')+'">'+art+'<text x="76" y="88" text-anchor="middle" font-size="10" font-weight="700" fill="#34483d">'+esc(reverse?'Back / right / bottom':'Front / left / top')+'</text></svg>';
}
function paintOrientationPanel(id,step,frame,open=true){
 if(step.installation)return '';
 const shapes=assemblyShapes(id,step.scene),keys=new Set(step.parts);
 for(const f of frame.items||[])keys.add(f.piece);
 if(frame.door){if(id==='O')for(const k of ['G1','G2','G3','G4','G5'])keys.add(k);else keys.add(frame.door.part)}
 // For glue frames, also show the receiving piece even when already assembled.
 const groups=new Map();
 for(const q of shapes.filter(q=>keys.has(q.key)&&paintSpec(q))){const spec=paintSpec(q),sig=JSON.stringify([q.size,q.shape,spec]);if(!groups.has(sig))groups.set(sig,{q,ids:[]});groups.get(sig).ids.push(q.key)}
 if(!groups.size)return '';
 const all=['x-','x+','y-','y+','z-','z+'];
 const grouped=[...groups.values()];const cards=grouped.map(({q,ids},idx)=>{const s=paintSpec(q),names=arr=>arr.map(k=>paintFaceLabel(q,k)).join(', '),valid=q.shape==='bracket'?all.filter(k=>k!=='y+'&&k!=='z-').concat(['diagonal']):all,bare=valid.filter(k=>!s.finished.includes(k)&&!s.conditional.includes(k));const v=by(id).parts.find(v=>v[0]===q.key);
 return '<div class="paint-card" data-paint-card="'+idx+'" '+(idx?'hidden':'')+'><strong>'+esc(ids.join(' · '))+'</strong><small>'+v[2]+' × '+v[3]+' × '+(v[4]??3)+' mm</small><div class="paint-views">'+paintDiagram(q,false)+paintDiagram(q,true)+'</div>'+(q.shape==='glass'?'<p>Clear plastic — no paint.</p>':'<div class="paint-lines">'+(s.finished.length?'<span><i style="background:#448c83"></i><b>Finish:</b> '+esc(names(s.finished))+'</span>':'')+(s.conditional.length?'<span><i style="background:#b7a1d2"></i><b>Optional:</b> '+esc(names(s.conditional))+'</span>':'')+(bare.length?'<span><i style="background:#ead0a5"></i><b>Bare:</b> '+esc(names(bare))+'</span>':'')+'</div>')+'<p>'+esc(s.extra)+(q.shape==='notch'?' Notch contact edges stay bare.':'')+'</p></div>'});
 return '<details class="paint-orientation" '+(open?'open':'')+'><summary><strong>Paint faces &amp; edges · '+grouped.reduce((n,v)=>n+v.ids.length,0)+' pieces</strong></summary>'+(grouped.length>1?'<label class="paint-pick">Piece <select data-paint-pick>'+grouped.map(({ids},idx)=>'<option value="'+idx+'">'+esc(ids.join(' · '))+'</option>').join('')+'</select></label>':'')+'<div class="paint-grid">'+cards.join('')+'</div><p class="paint-mask muted">Furniture-relative directions. Keep glue, hinge, catch, glazing and sliding contacts bare.</p></details>';
}

function assemblyDrawing(id,steps,index,phase='place'){
 const step=steps[index],current=new Set(step.parts),visible=new Set(steps.slice(0,index+1).filter(s=>s.scene===step.scene).flatMap(s=>s.parts)),sh=assemblyShapes(id,step.scene);const jigs=assemblyJigs(id,step,sh);const tempIds=new Set(jigs.map(j=>j.key));for(const j of jigs){sh.push(j);visible.add(j.key);current.add(j.key)}const motion=new Set();if(id==='B'&&(step.parts.includes('B9')||step.parts.includes('B12'))&&['setup','cure','place'].includes(phase)){for(const k of ['B6','B7','B8'])visible.add(k)}if(phase==='setup'){for(const k of step.parts)visible.delete(k);for(const j of jigs)motion.add(j.key);if(id==='T'&&step.aids?.ids.includes('J02'))visible.add('T1')}else if(phase==='place'){for(const k of step.parts)motion.add(k);if(id==='T'&&step.aids?.ids.includes('J02'))visible.add('T1')}else if(phase==='remove'){for(const j of jigs)motion.add(j.key)}else if(phase==='finished'){for(const j of jigs)visible.delete(j.key)}
 const upside=id==='S'&&step.scene==='sinkTop'&&step.parts.includes('SB1')||id==='T'&&/Connect|Attach the tabletop/.test(step.title)||id==='W'&&/Attach the .* shelf/.test(step.title);const baseProject=sceneProjection(-32+(guideCameraActive?guideCameraAngle:0),Math.max(-80,Math.min(80,34+(guideCameraActive?guideCameraTilt:0))));
 const project=([x,y,z])=>baseProject(upside?[x,-y,-z]:[x,y,z]);
 const colors=q=>q.temporary?['#6997b2','#91bad0','#bdd8e8']:current.has(q.key)?['#c68a43','#dfad66','#f0cd94']:['#779581','#a1b9a4','#c1d1b8'];
 const {faces}=projectedScene(sh.filter(q=>visible.has(q.key)),project,(q,v,i)=>{
  const pending=id==='B'&&(step.parts.includes('B9')||step.parts.includes('B12'))&&['B6','B7','B8'].includes(q.key);
  return {c:paintFill(q,v,i,q.shape==='glass'?['#b8d8df','#b8d8df','#cce7eb'][i]:q.hardware&&!current.has(q.key)?['#54616a','#718087','#a0aeb3'][i]:colors(q)[i]),ref:shapePieceRef(q,id),moving:motion.has(q.key),temporary:!!q.temporary,active:current.has(q.key),pending,ghost:pending,move:project(q.move)};
 });
 const shown=sh.filter(q=>visible.has(q.key)),bound=(shown.length?shown:sh).flatMap(q=>{const pts=[];for(const a of [0,q.size[0]])for(const b of [0,q.size[1]])for(const c of [0,q.size[2]]){pts.push(project([q.x+a,q.y+b,q.z+c]));if(motion.has(q.key))pts.push(project([q.x+a+q.move[0],q.y+b+q.move[1],q.z+c+q.move[2]]))}return pts});
 const xs=bound.map(v=>v[0]),ys=bound.map(v=>v[1]),x0=Math.min(...xs)-6,y0=Math.min(...ys)-6,w=Math.max(...xs)-x0+6,h=Math.max(...ys)-y0+6;
 const orderedFaces=depthOrder(faces);
 const art=orderedFaces.map(f=>'<polygon data-assembly-piece="'+esc(f.key)+'"'+(f.ref?' data-piece-face="'+esc(f.ref)+'"':'')+' class="'+(f.moving?(phase==='remove'?'assembly-removing':'assembly-moving'):'')+'" '+(f.moving?'style="--dx:'+f.move[0]+'px;--dy:'+f.move[1]+'px"':'')+' points="'+f.q.map(v=>v.slice(0,2).join(',')).join(' ')+'" fill="'+f.c+'" stroke="'+(f.active&&!f.temporary?'#986025':'#526b58')+'" stroke-width="'+(f.split?0:f.active?.65:.35)+'" '+(f.pending?'stroke-dasharray="2 1.5"':'')+' '+(f.ghost?'opacity=".35"':'')+'><title>'+esc(f.key)+'</title></polygon>').join('');
 // Keep labels in two clear gutters rather than shrinking text onto narrow parts.
 // Leaders follow the same motion as the pieces and stay above all model faces.
 const labelKeys=saved.assemblyAllIds?visible:new Set([...current,...(id==='T'&&step.aids?.ids.includes('J02')?['T1']:[])]);
 const canvasW=360,modelW=232,scale=Math.min(modelW/w,250/h),modelH=h*scale;
 const items=sh.filter(q=>labelKeys.has(q.key)&&visible.has(q.key));
 const canvasH=Math.max(225,modelH+16,Math.ceil(items.length/2)*22+24);
 const ox=(canvasW-w*scale)/2-x0*scale,oy=(canvasH-h*scale)/2-y0*scale;
 const pointIn=(x,y,poly)=>{let inside=false;for(let k=0,j=poly.length-1;k<poly.length;j=k++){const a=poly[k],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside};
 const area=poly=>Math.abs(poly.reduce((n,a,k)=>{const b=poly[(k+1)%poly.length];return n+a[0]*b[1]-b[0]*a[1]},0))/2;
 const centroid=poly=>[poly.reduce((n,v)=>n+v[0],0)/poly.length,poly.reduce((n,v)=>n+v[1],0)/poly.length];
 const hiddenIds=[];const anchors=items.map(q=>{
  const candidates=orderedFaces.map((f,j)=>({f,j})).filter(v=>v.f.key===q.key).sort((a,b)=>area(b.f.q)-area(a.f.q));
  // Prefer the center of a face that is not covered by another final-position face.
  const exposed=candidates.map(({f,j})=>{const c=centroid(f.q),samples=[c,...f.q.map(v=>[c[0]*.35+v[0]*.65,c[1]*.35+v[1]*.65])];const pt=samples.find(([x,y])=>!orderedFaces.slice(j+1).some(g=>g.key!==q.key&&pointIn(x,y,g.q)));return pt?{f,pt}:null}).find(Boolean);
  if(!exposed){hiddenIds.push(q.key);return null}const pt=exposed.pt;
  const move=project(q.move);return {key:q.key,x:ox+pt[0]*scale,y:oy+pt[1]*scale,dx:move[0]*scale,dy:move[1]*scale,active:current.has(q.key),moving:motion.has(q.key)};
 }).filter(Boolean).sort((a,b)=>a.x-b.x||a.y-b.y);
 const split=anchors.length===1?(anchors[0].x<canvasW/2?1:0):Math.ceil(anchors.length/2);
 const reduceMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const labels=[anchors.slice(0,split),anchors.slice(split)].map((group,side)=>{
  const sorted=group.sort((a,b)=>a.y-b.y),spacing=22,min=13,max=canvasH-13;
  const ys=sorted.map((a,j)=>Math.max(min+j*spacing,Math.min(max-(sorted.length-1-j)*spacing,a.y)));
  for(let j=1;j<ys.length;j++)ys[j]=Math.max(ys[j],ys[j-1]+spacing);
  return sorted.map((a,j)=>{
   const y=ys[j],x=side?canvasW-32:32,boxW=Math.max(34,a.key.length*8.1+12),edge=x+(side?-1:1)*boxW/2;
   const temp=jigs.some(j=>j.key===a.key),stroke=temp?'#416e89':a.active?'#986025':'#65786a',fill=temp?'#d7edf7':a.active?'#fff0ce':'#f4f7f3',ink=temp?'#244d67':a.active?'#4b2a09':'#334e3d';
   const anim=(attribute,from,to)=>a.moving&&phase!=='remove'&&!reduceMotion?'<animate attributeName="'+attribute+'" values="'+from+';'+from+';'+to+'" keyTimes="0;.12;1" calcMode="spline" keySplines="0 0 1 1;.25 .7 .25 1" dur="1.5s" fill="freeze"/>':'';
   return '<g data-assembly-label="'+esc(a.key)+'" class="assembly-label'+(temp&&phase==='remove'?' jig-label-removing':'')+'"'+(hasPieceRef(id+':'+a.key)?pieceRefAttrs(id+':'+a.key,a.key):' pointer-events="none"')+'><line x1="'+edge+'" y1="'+y+'" x2="'+a.x+'" y2="'+a.y+'" stroke="#fffdf6" stroke-width="3.4">'+anim('x2',a.x+a.dx,a.x)+anim('y2',a.y+a.dy,a.y)+'</line><line x1="'+edge+'" y1="'+y+'" x2="'+a.x+'" y2="'+a.y+'" stroke="'+stroke+'" stroke-width="1.4">'+anim('x2',a.x+a.dx,a.x)+anim('y2',a.y+a.dy,a.y)+'</line><circle cx="'+a.x+'" cy="'+a.y+'" r="2.4" fill="'+stroke+'">'+anim('cx',a.x+a.dx,a.x)+anim('cy',a.y+a.dy,a.y)+'</circle><rect x="'+(x-boxW/2)+'" y="'+(y-9)+'" width="'+boxW+'" height="18" rx="5" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".9"/><text x="'+x+'" y="'+(y+4.6)+'" text-anchor="middle" font-size="13" font-weight="750" fill="'+ink+'">'+esc(a.key)+'</text></g>';
  }).join('');
 }).join('');
 let gaugeArt='';
 if(id==='O'&&step.parts.length===1&&step.parts[0]==='F'&&phase!=='remove'&&phase!=='finished'){
 const H=sh.find(q=>q.key==='H gauge'),F=sh.find(q=>q.key==='F'),P=v=>{const p=project(v);return [ox+p[0]*scale,oy+p[1]*scale]};
 const a=P([F.x,F.y+F.size[1],F.z]),b=P([F.x+F.size[0],F.y+F.size[1],F.z]),c=P([H.x,H.y+H.size[1],H.z+H.size[2]]),e=P([H.x+H.size[0],H.y+H.size[1],H.z+H.size[2]]);
 gaugeArt='<g data-gauge-alignment="H-F"><path d="M'+a.join(' ')+' L'+b.join(' ')+' M'+c.join(' ')+' L'+e.join(' ')+'" stroke="#376c98" stroke-width="2.2" stroke-dasharray="4 2" fill="none"/><text x="180" y="'+(canvasH-5)+'" text-anchor="middle" font-size="10" font-weight="700" fill="#376c98" stroke="#fffdf6" stroke-width="3" paint-order="stroke">Top of H = underside of F</text></g>';
 }
 return '<svg class="assembly-drawing" viewBox="0 0 '+canvasW+' '+canvasH+'" role="img" aria-label="'+esc(step.title+' — piece IDs label the moving parts')+'"><g transform="translate('+ox+' '+oy+') scale('+scale+')">'+art+'</g>'+gaugeArt+labels+'</svg>'+(hiddenIds.length?'<div class="hidden-assembly-ids"><strong>Hidden behind other pieces (no pointer):</strong> '+hiddenIds.map(k=>pieceText(k,id)).join(' · ')+'</div>':'')+dimensionKey(items.filter(q=>!q.hardware&&(current.has(q.key)||saved.assemblyAllIds||q.key==='T1')),project);
}
function guideIndex(id){const n=p.buildGuide?.guides[id]?.length||0;return Math.max(0,Math.min(n-1,Number(saved.assemblySteps[id])||0))}
// Close-ups use a flat open joint and an edge-on swing view, not a new cut plan.
function hingeState(id){const doors=p.hinges?.doors[id]||[],door=doors.find(d=>d.part===saved.hingeDoor[id])||doors[0];return {doors,door,n:door?Math.max(0,Math.min(3,Number(saved.hingeSteps[id+':'+door.part])||0)):0}}
function hingeDrawing(id,door,n){
 const fixedId=({'F:D':'B','F:E':'B','O:G4':'F','L:L7':'L3','S:S6':'S2','S:S7':'S3','B:B6':'B2'})[id+':'+door.part],fixed=(door.side==='bottom'?'Fixed lower sill':'Fixed inner side')+(fixedId?' · '+fixedId:''),dlabel=(door.side==='bottom'?'Door inside':'Back of door')+' · '+door.part;
 const base='<rect x="22" y="35" width="123" height="132" rx="2" fill="#d6e1d2" stroke="#738d78"/><g class="'+(n===0?'hinge-align':'')+'"><rect x="153" y="35" width="123" height="132" rx="2" fill="#ead7b4" stroke="#aa8c64"/></g><path d="M149 31V172" stroke="#8b7760" stroke-dasharray="3 3" fill="none"/>';
 let art='';
 const text=(x,y,s,size=10)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" fill="#30483a">'+esc(s)+'</text>';
 if(n<3){
  const tabs=[63,132].map(y=>{
   if(n===0)return '<rect x="124" y="'+(y-7)+'" width="50" height="14" rx="2" fill="none" stroke="#467d9f" stroke-width="1.3" stroke-dasharray="4 3"/>';
   const glue='<rect x="124" y="'+(y-7)+'" width="20" height="14" rx="1" fill="#eab466"/>'+(n===2?'<rect class="hinge-glue-enter" x="154" y="'+(y-7)+'" width="20" height="14" rx="1" fill="#eab466"/>':'');
   return glue+'<g class="'+(n===1?'hinge-tab-enter':'')+'"><rect x="124" y="'+(y-5)+'" width="50" height="10" rx="1" fill="#7fa8c5" stroke="#426b8b" stroke-width=".7"/><path d="M145 '+(y-5)+'v10 M153 '+(y-5)+'v10" stroke="#fff" stroke-dasharray="2 2" opacity=".9"/></g>'+(n===1?'<rect x="154" y="'+(y-5)+'" width="20" height="10" fill="#fff" opacity=".30"/>':'');
  }).join('');
  art=text(84,22,fixed)+text(214,22,dlabel)+base+tabs+text(149,184,'Gap / flexible bridge (no glue)',10)+(n===0?text(149,102,'~1 mm starting gap',9):text(149,102,n===1?'Only fixed end glued':'Both ends glued',10));
  if(n>0)art+='<rect x="37" y="196" width="11" height="8" fill="#7fa8c5"/>'+text(89,204,'Fabric tape',9)+'<rect x="160" y="196" width="11" height="8" fill="#eab466"/>'+text(216,204,'Spot for glue',9);
 }else{
  // Open: both inner faces coplanar. Closed: door swings toward interior,
  // with hinge axis at the inner front corner. The door leaf stays attached.
  art=text(150,19,door.side==='bottom'?'Side section · oven door lowers to open':'Top section · '+door.side+' hinge',11)+
   '<rect x="27" y="110" width="109" height="13" fill="#d6e1d2" stroke="#738d78"/>'+
   '<rect x="115" y="105" width="21" height="5" fill="#7fa8c5"/>'+
   '<rect x="149" y="110" width="104" height="9" fill="none" stroke="#b3a185" stroke-dasharray="3 3"/>'+
   
   '<g transform="rotate(-90 142 110)" opacity=".3"><rect x="149" y="110" width="104" height="9" fill="#ead7b4" stroke="#aa8c64" stroke-dasharray="3 3"/></g>'+
   '<g class="hinge-swing"><rect x="149" y="110" width="104" height="9" rx="1" fill="#ead7b4" stroke="#aa8c64"/><path d="M142 108Q146 105 149 105H169" stroke="#4a83ac" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="190" y="90" width="34" height="17" rx="4" fill="#fff0ce" stroke="#986025"/><text x="207" y="102" font-size="12" font-weight="750" fill="#4b2a09" text-anchor="middle">'+esc(door.part)+'</text></g>'+
   '<path d="M136 107Q139 105 142 108" stroke="#4a83ac" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="142" cy="110" r="3" fill="#426b8b"/>'+
   '<path d="M213 99 A72 72 0 0 0 151 38" fill="none" stroke="#a27643" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M151 38l8 -2 -4 8z" fill="#a27643"/>'+
   text(82,139,fixed)+text(206,139,'OPEN')+text(166,32,'CLOSED')+text(150,171,'Tape bends at the joint',11)+text(150,188,'No glue on the flexible bridge',10);
 }
 return '<svg class="hinge-drawing" viewBox="0 0 300 216" role="img" aria-label="'+esc(p.hinges.steps[n].title+'; '+door.side+' hinge schematic')+'">'+art+'</svg>';
}
function hingeGuide(id,open=false){
 const {doors,door,n}=hingeState(id);if(!door)return '';
 const step=p.hinges.steps[n];
 return '<details class="hinge-guide" id="hingeGuide" '+(open?'open':'')+'><summary>Fabric-tape hinge installation · '+doors.length+' '+(doors.length===1?'door':'doors')+'</summary><div class="hinge-content"><label>Door <select id="hingeDoor">'+doors.map(d=>'<option value="'+esc(d.part)+'" '+(d.part===door.part?'selected':'')+'>'+esc(d.part+' · '+by(id).parts.find(v=>v[0]===d.part)[1]+' · '+d.side+' hinge')+'</option>').join('')+'</select></label><p><strong>'+esc(door.side==='bottom'?'Bottom hinge':door.side+' hinge (viewed from front)')+'</strong> · 2 fabric tabs, about '+door.tab[0]+' × '+door.tab[1]+' mm each (across joint × along hinge).</p><p class="'+(door.blocked?'notice compact-notice':'cut-hint')+'">'+esc(door.mount)+'</p><div class="assembly-header"><strong>Hinge step '+(n+1)+' / 4 · '+esc(step.title)+'</strong></div>'+(id==='B'?backCounterLayers(door,'locator'):doorLocator(id,door,'hinge'))+contextualHinge(id,door,n)+'<div class="assembly-controls"><button data-hinge-step="-1"'+whyIf(n===0,'This is the first step.')+'>← Previous</button><button data-hinge-replay>↻ Replay</button><button class="active" data-hinge-step="1"'+whyIf(n===3,'This is the last step.')+'>Next →</button></div><p>'+esc(step.text)+'</p>'+'<details class="cut-fold"><summary>Tape, glue & gap</summary><p>'+esc(p.hinges.material)+'</p><p>'+esc(p.hinges.adhesive)+'</p><p>'+esc(p.hinges.gap)+'</p><p><a href="'+esc(p.hinges.source)+'" target="_blank" rel="noopener">Your fabric bonding tape</a></p></details></div></details>';
}
function refreshHinge(){const g=$('hingeGuide');if(g)g.outerHTML=hingeGuide(sceneSelection,true)}
function magnetGuide(id,open=false){
 const pairs=p.magnets?.doors[id]||[];if(!pairs.length)return '';
 return '<details class="hinge-guide" '+(open?'open':'')+'><summary>Magnetic catches · '+pairs.length+' pairs</summary><p>'+esc(p.magnets.note)+'</p>'+pairs.map(v=>'<details class="cut-fold"><summary>'+esc(v.part+' → '+v.fixedPart)+'</summary><p>'+esc(v.landing)+'</p>'+contextualMagnet(id,v,0)+(id==='O'?'':contextualMagnet(id,v,1)+contextualMagnet(id,v,3))+'</details>').join('')+'</details>';
}

function setupGuide(step){
 const s=step.setup;if(!s)return '';
 let art='';
 const label=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="11" fill="#34483d">'+esc(t)+'</text>';
 if(s.diagram==='divider'){
 art='<svg viewBox="0 0 300 124" role="img" aria-label="Top view: temporary B10 sets the position of B11"><rect x="20" y="22" width="260" height="72" fill="#f3e6ce" stroke="#927955"/><rect x="20" y="22" width="260" height="7" fill="#91ae99"/><rect x="20" y="29" width="7" height="65" fill="#91ae99"/><rect x="273" y="29" width="7" height="65" fill="#91ae99"/><rect x="27" y="29" width="174" height="62" fill="#c9dce6" stroke="#517f9a" stroke-dasharray="4 2"/>'+label(114,55,'B10 · temporary gauge')+label(114,70,'73 mm')+'<g><rect x="201" y="29" width="7" height="65" fill="#e5ae61" stroke="#986025"/><animateTransform attributeName="transform" type="translate" from="32 0" to="0 0" dur="1.5s" fill="freeze"/></g>'+label(232,53,'B11')+label(232,67,'glue')+label(150,15,'B1 · rear fence')+label(16,105,'B2')+label(150,113,'OPEN FRONT · top view')+'</svg>';
 }else if(s.diagram==='shelf20pair'||s.diagram==='shelf20single'){
 const pair=s.diagram==='shelf20pair',w=pair?73:32,sc=3,x=150-w*sc/2,y=106,top=y-20*sc,blocks=pair?[x+6,x+w*sc-66]:[150-30];art='<svg viewBox="0 0 300 133" role="img" aria-label="20 mm blocks beneath shelf"><rect x="'+(x-9)+'" y="16" width="9" height="99" fill="#91ae99"/><rect x="'+(x+w*sc)+'" y="16" width="9" height="99" fill="#91ae99"/><rect x="'+x+'" y="'+y+'" width="'+(w*sc)+'" height="9" fill="#91ae99"/>'+blocks.map(b=>'<rect x="'+b+'" y="'+top+'" width="60" height="60" fill="#c9dce6" stroke="#517f9a" stroke-dasharray="3 2"/>'+label(b+30,top+33,'20 mm')).join('')+'<rect x="'+x+'" y="'+(top-7)+'" width="'+(w*sc)+'" height="7" fill="#e5ae61" stroke="#986025"/>'+label(150,24,pair?'Two matching blocks':'One centered block')+label(150,128,'Remove blue blocks after the glue sets')+'</svg>';
 }else if(s.diagram==='shelf'||s.diagram==='drawer'){
 const drawer=s.diagram==='drawer',levels=drawer?[48,78]:[63];
 art='<svg viewBox="0 0 300 133" role="img" aria-label="Front view of matched temporary spacers supporting a shelf"><rect x="24" y="16" width="10" height="100" fill="#91ae99"/><rect x="266" y="16" width="10" height="100" fill="#91ae99"/><rect x="34" y="106" width="232" height="10" fill="#91ae99"/>'+levels.map((y,i)=>'<rect x="45" y="'+(y+5)+'" width="30" height="'+((i===levels.length-1?106:levels[i+1])-y-5)+'" fill="#c9dce6" stroke="#517f9a" stroke-dasharray="3 2"/><rect x="225" y="'+(y+5)+'" width="30" height="'+((i===levels.length-1?106:levels[i+1])-y-5)+'" fill="#c9dce6" stroke="#517f9a" stroke-dasharray="3 2"/><rect x="34" y="'+y+'" width="232" height="5" fill="#e5ae61" stroke="#986025"/>').join('')+label(150,29,drawer?'Same story marks both sides':'Shelf rests on equal spacers')+label(150,97,drawer?'16 / 30 mm from base':'Temporary blocks')+label(150,128,'Reference from base; remove blue spacers')+'</svg>';
 }
 return '<div class="cut-detail"><strong>Set up before gluing</strong><p>'+esc(s.tool)+'</p>'+art+'<p><strong>Glue:</strong> '+esc(s.glue)+'</p><p><strong>Check:</strong> '+pieceText(s.check,'M')+'</p></div>';
}
function placementMap(id){
 const u=by(id),info=p.buildGuide.installation?.[id];if(!info)return '';
 const garden=u.x<200,origin=garden?0:200;
 const label=(x,y,t,size=7)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" fill="#34483d">'+esc(t)+'</text>';
 let art='<rect width="200" height="150" fill="#f2e5cf" stroke="#897c66"/><path d="M0 0H200 M0 0V150 M200 0V150" fill="none" stroke="#897c66" stroke-width="2"/>';
 for(const v of units().filter(v=>(v.x<200)===garden&&(v.id!=='W'||id==='W'))){const active=v.id===id,neighbor=info.neighbors.includes(v.id),x=v.x-origin,y=v.y;art+='<rect x="'+x+'" y="'+y+'" width="'+v.w+'" height="'+v.d+'" fill="'+(active?'#e6b16b':neighbor?'#c1d3bd':'#dcded5')+'" stroke="'+(active?'#a95b22':'#849080')+'" stroke-width="'+(active?1.6:.65)+'"/>'+label(x+v.w/2,y+v.d/2+2,buildNumber(v.id)||v.id,8);if(active){const cx=x+v.w/2,cy=y+v.d/2;art+='<path d="M'+cx+' '+cy+' l'+(v.face==='left'?-v.w*.4:v.face==='right'?v.w*.4:0)+' '+(v.face==='front'?v.d*.4:0)+'" stroke="#9b5322" stroke-width="2"/>';}}
 return '<svg viewBox="-8 -8 216 176" role="img" aria-label="'+esc(info.location)+'">'+art+label(100,162,'OPEN FRONT')+'</svg><p><strong>Amber: '+esc(buildNumber(id)+' · '+u.name)+'</strong> — '+esc(info.location)+'</p><small>Green: '+esc(info.neighbors.map(k=>by(k).name).join(' · '))+'</small>';
}
function installationDrawing(id){
 const old={angle,tilt,zoom,mode,doors,labels,sceneSelection};let drawing;
 try{angle=-18+(guideCameraActive?guideCameraAngle:0);tilt=Math.max(8,Math.min(85,35+(guideCameraActive?guideCameraTilt:0)));zoom=1;mode='cutaway';doors=false;labels=true;sceneSelection=id;drawing=scene(id)}finally{({angle,tilt,zoom,mode,doors,labels,sceneSelection}=old)}
 return '<div class="cut-detail"><strong>'+esc(by(id).name)+'</strong>'+drawing+'<p>'+esc(p.buildGuide.installation[id].location)+'</p><details class="cut-fold"><summary>Placement reference &amp; fit check</summary>'+placementMap(id)+'<p>'+esc(p.buildGuide.installation[id].check)+'</p></details></div>';
}
function jigKit(){
 const rows=p.buildGuide.jigs.parts;let x=0,y=0,rowH=0,art='',used=[];
 for(const [id,name,w,h,count] of rows){if(id==='J20'||id==='J01')continue;for(let i=0;i<count;i++){if(x+w>80){x=0;y+=rowH+1;rowH=0}art+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#c8dce7" stroke="#527e96" stroke-width=".35"/>'+ (w>=5?'<text x="'+(x+w/2)+'" y="'+(y+h/2+1)+'" font-size="2.5" text-anchor="middle" fill="#34483d">'+id+'</text>':'');used.push([id,x,y,w,h]);x+=w+1;rowH=Math.max(rowH,h)}}
 return '<details class="cut-fold"><summary>Reusable scrap spacer kit · '+rows.length+' sizes</summary><p>'+esc(p.buildGuide.jigs.note)+'</p><svg viewBox="-2 -2 84 '+(y+rowH+4)+'" role="img" aria-label="Spacer scrap cutting plan">'+art+'</svg><p><small>Reference only. Open Cutting plans → Scrap · Reusable spacers for ruler marks and individual cut checkboxes. J01 is paper/card only; no wood cutting. J02 may also be card.</small></p><table><tr><th>ID</th><th>Cut (mm)</th><th>Qty</th><th>Use</th></tr>'+rows.map(v=>'<tr><td>'+esc(v[0])+'</td><td>'+(v[0]==='J20'?'Existing · 20 mm high':v[0]==='J01'?'Paper/card · fit gap':v[2]+' × '+v[3])+'</td><td>'+v[4]+'</td><td>'+esc(v[1])+'</td></tr>').join('')+'</table></details>';
}
function aidGuide(step){
 if(!step.aids)return '';
 const rows=p.buildGuide.jigs.parts.filter(v=>step.aids.ids.includes(v[0]));
 let a='<div class="cut-detail"><strong>Temporary guides — NEVER glue</strong><p>'+esc(step.aids.borrow)+'</p>';
 if(rows.length)a+=rows.map(v=>'<p><strong>'+esc(v[0])+'</strong> · '+esc(v[1])+' · '+(v[0]==='J20'?'20 mm high · '+(step.parts.includes('R6')?'1':'2')+' needed · no cuts':v[0]==='J01'?'Paper/card · fit actual gap · no wood cuts':v[2]+' × '+v[3]+' mm · '+v[4]+' needed')+'</p>').join('');
 return a+jigKit()+'</div>';
}
function doorLocator(id,door,kind){
 const u=by(id),sh=assemblyShapes(id),W=fw(u),H=id==='F'?90:id==='O'?58:48,s=Math.min(230/W,120/H),x0=(300-W*s)/2,X=x=>x0+x*s,Y=z=>20+(H-z)*s;
 const text=(x,y,t,n=10)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+n+'" fill="#34483d">'+esc(t)+'</text>';
 let a='<rect x="'+X(0)+'" y="20" width="'+W*s+'" height="'+H*s+'" fill="#d6e1d2" stroke="#738d78"/>';
 const ids=id==='F'?['D','E']:id==='O'?['G1','G2','G3','G4','H','I']:id==='L'?['L6','L7']:id==='S'?['S6','S7']:['B6','B7','B8','B9'];let b;
 for(const k of ids){const q=sh.find(v=>v.key===k);if(!q)continue;const [w,dd,h]=q.size,active=k===door.part||(id==='O'&&/^G[1-4]$/.test(k));a+='<rect x="'+X(q.x)+'" y="'+Y(q.z+h)+'" width="'+w*s+'" height="'+h*s+'" fill="'+(active?'#f1cd95':'#bccdbb')+'" stroke="#879786"/>';if(id!=='O'||k==='H'||k==='I')a+=text(X(q.x+w/2),Y(q.z+h/2)+3,k,9);if(active)b=b?[Math.min(b[0],q.x),Math.min(b[1],q.z),Math.max(b[2],q.x+w),Math.max(b[3],q.z+h)]:[q.x,q.z,q.x+w,q.z+h];}
 if(!b)return '';const [l,low,r,t]=b,left=door.side==='left',bottom=door.side==='bottom',coords=kind==='hinge'?(bottom?[[l+(r-l)*.16,low],[r-(r-l)*.16,low]]:[[left?l:r,low+(t-low)*(door.tabAt?.[0]??.18)],[left?l:r,low+(t-low)*(door.tabAt?.[1]??.82)]]):bottom?[[(l+r)/2,t-2]]:[[left?r-2:l+2,id==='S'?25:id==='F'&&door.part==='E'?low+3:t-4]];
 if(bottom)a+=text(X((l+r)/2),Y((low+t)/2),'G5 window')+text(X((l+r)/2),Y(low+2),'G4',8);
 for(const [x,z] of coords)a+='<circle cx="'+X(x)+'" cy="'+Y(z)+'" r="5" fill="'+(kind==='hinge'?'#477fa5':'#756e98')+'" stroke="white" stroke-width="1.3"/>';
 return '<svg viewBox="0 0 300 '+(H*s+54)+'" role="img" aria-label="'+esc(u.name+' '+door.part+' '+kind+' position')+'">'+text(150,11,u.name+' · FRONT VIEW')+a+text(150,H*s+35,kind==='hinge'?'Blue = tape tabs on inside':'Purple = magnet pair behind door')+text(150,H*s+48,'Amber = selected door',9)+'</svg>';
}

function visualFrames(id,index){
 const step=p.buildGuide.guides[id][index],sh=assemblyShapes(id,step.scene),jigs=assemblyJigs(id,step,sh),frames=[];
 const add=(kind,title,sub='',extra={})=>frames.push({kind,title,sub,...extra});
 if(id==='S'&&step.sinkAction==='upgradeFit'){add('sinkFit','Fit SN1 and SN2','39 × 27 mm divider · no glue');return frames;}
 if(id==='S'&&step.sinkAction==='divider'){add('sinkDivider','Turn cabinet upside down','Two equal 14 mm (9/16 in) supports · keep dry',{n:0});for(const f of step.glue){add('contact','Check '+f.where,'No glue yet',{items:[f],face:f.face});add('glue','Glue '+f.where,'Only red contact',{items:[f],face:f.face});}add('sinkDivider','Lower SN1 onto supports','Glue only its three edges',{n:1});add('sinkDivider','Wait; turn upright and remove supports','Do not move until glue sets',{n:2});return frames;}
 if(step.sinkAction==='clay'){add('sinkClay','Seal the wood','Test sealer and clay on scrap; dry first',{n:0});add('sinkClay','Press thin clay into bowl','About 1–2 mm · round the corners',{n:1});add('sinkClay','Let clay fully dry','Follow the clay label; work elsewhere while waiting',{n:2});return frames;}
 if(step.sinkAction==='pipe'){add('sinkPipe','Mark the drain above SN1','Paint a tiny drain dot; do not drill',{n:0});add('sinkPipe','Attach pipe under SN1','Glue top end only · red contact',{n:1});add('sinkPipe','Check doors close','Pipe stays inside lower cupboard',{n:2});return frames;}
 if(step.sinkAction==='ceramic'){add('sinkClay','Paint the dry bowl glossy white','Protect cabinet and bare hardware areas',{n:3});return frames;}
 if(step.installation){
  if(id==='F'||id==='O')add('fit','Test the real appliance without glue','41 mm historical width · 40 mm planned bay');
  if(id==='W'&&step.glue?.length){add('install','Find the wall position','Wait until wall/window are ready');for(const f of step.glue){add('contact','Fit '+f.piece+' to the wall without glue','Verify wall surface first',{items:[f],face:f.face});add('glue','Glue '+f.piece+' rear edge','Only wall contact',{items:[f],face:f.face});}add('install','Seat both shelves','Hold level until the glue sets');add('install','Hold level · let the glue set','Advance only when secure',{still:true});}
  else add('install','Slide into position','Test without glue · keep nearby furniture separate');
  return frames;
 }
 if(/Hang/.test(step.title)){
  for(const door of (p.hinges.doors[id]||[]).filter(v=>!step.doorPart||v.part===step.doorPart)){add('locator','Find hinge · '+door.part,door.side==='bottom'?'Bottom edge':door.side+' edge',{door,hardware:'hinge'});if(door.blocked){add('blocked','Stop · fixed support missing',door.part+' — do not glue',{door});continue}add('doorclosed','Dry-fit '+door.part+' CLOSED','Check gap + fixed support before glue',{door});add('hinge','Dry-fit '+door.part,id==='B'?'Mock both tabs · check closed clearance before glue':'J01 gap · support the open door',{door,n:0});add('hinge','Glue fixed ends','Thin film · leave bridge dry',{door,n:1});add('hinge','Let fixed ends cure','Support tabs · keep bridge dry',{door,n:1,still:true});add('hinge','Glue door ends','Keep gap dry',{door,n:2});add('hinge','Wait for glue to cure','Keep door supported',{door,n:2,still:true});add('hinge','Test the swing','Open and close gently',{door,n:3});}
  return frames;
 }
 if(step.magnets&&id==='O'){const door=p.magnets.doors.O[0];add('magnet','Check oven catch clearance','Optional · do not force internal magnets',{door,n:0});return frames;}
 if(step.magnets){
  for(const door of (p.magnets.doors[id]||[]).filter(v=>!step.doorPart||v.part===step.doorPart)){add('locator','Find catch · '+door.part,'Inside · opposite hinge',{door,hardware:'magnet'});if(door.blocked){add('blocked','Stop · fixed support missing',door.part+' — do not glue',{door});continue}add('magnet','Test the magnets without glue','Check where the fixed magnet touches and the gap',{door,n:0});add('magnet','Glue fixed magnet','Glue the back only · let it set',{door,n:1});add('magnet','Let fixed magnet cure','Leave other magnet loose',{door,n:1,still:true});add('magnet','Match polarity / mark door','Magnets attract · no glue yet',{door,n:2});add('magnet','Glue door magnet','Glue its back · keep door open',{door,n:3});add('magnet','Let cure before closing','Do not glue magnets together',{door,n:3,still:true});add('magnet','Test closing gently','Remove if pull is too strong',{door,n:4});}
  return frames;
 }
 if(jigs.length)add('setup',id==='O'&&step.parts.length===1&&step.parts[0]==='F'?'Position H + two supports':'Place temporary guides',id==='O'&&step.parts.length===1&&step.parts[0]==='F'?'H bottom flush with base · blue stays dry':'Blue · never glue');
 if(id==='B'&&step.parts.includes('B12'))add('fit','Test both doors before gluing posts','Mock fabric · closed / halfway / open · adjust actual setback');
 if(step.referenceOnly){add('fit',step.title,step.visualNote);return frames}
 if(step.fitCheck){add('fit',step.title,step.visualNote);return frames}
 if(step.catchLanding&&id==='O'){add('catchfit','Check real oven catch clearance','Optional; no glue until full magnet footprint fits');return frames;}
 if(step.catchLanding)add('catchfit','Set block using actual magnet pair','Door closed flush · mark stationary landing');
 else if(step.glue?.length)add('fit','Dry-fit before glue',step.visualNote||'Check actual contact and orientation');
 const groups=new Map();
 for(const f of step.glue||[]){const q=sh.find(s=>s.key===f.piece);if(!q)continue;const ctx=glueContext(id,step,q,f,sh),ids=ctx.mates.map(v=>v.key).join(' / ');if(!ctx.mates.length||(!ctx.regions.length&&!ctx.notches)){add('contact','Stop · '+q.key,'No confirmed contact; dry-fit actual pieces',{items:[f],face:f.face});continue}
 groups.set(f.piece+':'+f.face,[f]);
 add('contact','Dry-fit · '+q.key+' with '+ids,'Match edges before glue',{items:[f],face:f.face});
 add('glue','Glue '+q.key,'Only where '+ids+' touches',{items:[f],face:f.face});
 }
 const hasGlue=groups.size>0;
 if(step.parts.length)add('place',hasGlue?'Join pieces':step.title,hasGlue?'Match dry-fit contacts · press gently':(step.glue?.length?'Do not glue until physical contact is confirmed':step.visualNote||'No glue in this step'));
 else add('check',step.title,'Check the actual fit');
 if(hasGlue)add('cure','Hold · let cure','Follow glue label · wait until secure');
 if(jigs.length)add('remove','Remove blue guides','Return borrowed parts · reuse spacers');
 return frames;
}
function visualIndex(id,stepIndex){
 const f=visualFrames(id,stepIndex),n=saved.visualPhase[id];
 return n?.step===stepIndex?Math.max(0,Math.min(f.length-1,Number(n.phase)||0)):0;
}
function advanceVisual(id,delta){
 const i=guideIndex(id),n=visualIndex(id,i),f=visualFrames(id,i);let next=i,phase=n+delta;
 if(phase<0||phase>=f.length){const other=adjacentGuideStep(id,i,delta);if(other!==undefined){next=other;phase=delta<0?visualFrames(id,next).length-1:0;}else if(delta>0){returnToChecklist();return;}else phase=0;}
 goGuideStep(id,next,phase);
}
const faceAxes={'x-':[1,2,0,-1],'x+':[1,2,0,1],'y-':[0,2,1,-1],'y+':[0,2,1,1],'z-':[0,1,2,-1],'z+':[0,1,2,1]};
const coords=q=>[q.x,q.y,q.z];
function glueRegions(id,step,q,f,sh){
 const face=f.face,axes=faceAxes[face];if(!axes)return {regions:[],conditional:true};
 const [a,b,c,dir]=axes,size=q.size,full=[0,0,size[a],size[b]],msg=f.where;
 const contact=/U-shaped|footprint|contact strips|overlap|feet|notch|if it touches|if it meets|where it meets|verify actual fit/i.test(msg);
 if(/feet/.test(msg))return {regions:q.shape==='handleV'?[[Math.max(0,(size[a]-1)/2),0,1,1],[Math.max(0,(size[a]-1)/2),size[b]-1,1,1]]:[[0,Math.max(0,(size[b]-1)/2),1,1],[size[a]-1,Math.max(0,(size[b]-1)/2),1,1]]};
 if(q.shape==='faucet')return {regions:[[0,0,3,3]]};
 if(q.shape==='knob')return {regions:[[size[a]*.35,size[b]*.35,size[a]*.3,size[b]*.3]],dot:true};
 if(q.shape==='burner')return {regions:[[size[a]*.2,size[b]*.2,size[a]*.6,size[b]*.6]],dot:true};
 if(!contact)return {regions:[full]};
 const origin=coords(q),plane=origin[c]+(dir===1?size[c]:0),regions=[];
 for(const v of sh){
  if(v.key===q.key||v.hardware||v.temporary)continue;
  if(q.key==='G5'&&!/^G[1-4]$/.test(v.key))continue;
  if(/^[LB]([69])$/.test(q.key)&&/fixed contact strips/i.test(msg)&&/^(L7|B[678])$/.test(v.key))continue;
  if(id==='O'&&q.key==='H'&&/^G[1-5]$/.test(v.key))continue;
  if(id==='D'&&/^D[6-8]$/.test(q.key)&&v.key!=='DX'+(Number(q.key.slice(1))-5)+'-F')continue;
  const o=coords(v),s=v.size,other=dir===1?o[c]:o[c]+s[c];
  if(Math.abs(plane-other)>.11)continue;
  const l=Math.max(origin[a],o[a]),r=Math.min(origin[a]+size[a],o[a]+s[a]),lo=Math.max(origin[b],o[b]),hi=Math.min(origin[b]+size[b],o[b]+s[b]);
  if(r-l>.05&&hi-lo>.05)regions.push([l-origin[a],lo-origin[b],r-l,hi-lo]);
 }
 // A partial area with no confirmed physical contact must never be colored as a full face.
 return {regions,conditional:!regions.length||/if it|verify|confirmed|fixed contact/i.test(msg)};
}

// One projection/face pipeline for guides, expected results and installed highlights.
function sceneProjection(angle,tilt=33){
 const A=angle*Math.PI/180,T=tilt*Math.PI/180,C=Math.cos(A),S=Math.sin(A),ct=Math.cos(T),st=Math.sin(T);
 return ([x,y,z])=>{const a=x*C-y*S,b=x*S+y*C;return [a,b*st-z*ct,b*ct+z*st]};
}
function projectedScene(objects,project,style){
 const faces=[],points=[];
 for(const obj of objects)shapeGeometry(obj,(vertices,i)=>{
  const q=vertices.map(project);points.push(...q);
  const n=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);
  if(n>0)faces.push({q,key:obj.key,part:obj,d:q.reduce((v,a)=>v+a[2],0)/q.length,...style(obj,vertices,i)});
 });
 return {faces,points};
}
function isoView(objects,{angle=-35,tilt=34,patches=[],marks=[],title='',footer='',selected=[],animateTool=false,moves={},links=[],dimensioned=false,contactLengths=false,matePatches=[],allLabels=saved.assemblyAllIds}={}){
 if(guideCameraActive){angle+=guideCameraAngle;tilt=Math.max(-80,Math.min(80,tilt+guideCameraTilt));}
 const proj=sceneProjection(angle,tilt);
 const {faces,points:pts}=projectedScene(objects,proj,(q,v,i)=>{
  const palette=q.palette||(q.temporary?['#6997b2','#91bad0','#bdd8e8']:q.hardware?['#778791','#a1b1b9','#c0cdd2']:q.shape==='glass'?['#b8d8df','#b8d8df','#cce7eb']:selected.includes(q.key)?['#c68a43','#dfad66','#f0cd94']:['#779581','#a1b9a4','#c1d1b8']);
  return {ghost:!!q.ghost,c:paintFill(q,v,i,palette[i]),ref:shapePieceRef(q)};
 });
 // One callout per physical piece, even if a wall is drawn in several sections.
 const named=new Map();
 for(const q of objects.filter(q=>allLabels||selected.includes(q.key)||q.showLabel)){
  const ref=shapePieceRef(q),key=ref||q.key;
  if(!named.has(key))named.set(key,{ref,label:ref?ref.split(':').at(-1):q.key,parts:[]});
  named.get(key).parts.push(q);
 }
 const labelCount=named.size,canvasH=Math.max(236,Math.ceil(labelCount/2)*23+65);
 const canvasW=Math.max(360,244+2*Math.max(58,...[...named.values()].map(v=>v.label.length*6.2+18)));
 const all=pts.concat(patches.flatMap(p=>p.v.map(proj)),marks.map(m=>proj(m.p))),minX=Math.min(...all.map(v=>v[0])),maxX=Math.max(...all.map(v=>v[0])),minY=Math.min(...all.map(v=>v[1])),maxY=Math.max(...all.map(v=>v[1])),scale=Math.min(244/Math.max(1,maxX-minX),160/Math.max(1,maxY-minY)),ox=canvasW/2-(minX+maxX)/2*scale,oy=canvasH/2-(minY+maxY)/2*scale;
 const XY=v=>[ox+v[0]*scale,oy+v[1]*scale],P=v=>XY(proj(v)),str=vs=>vs.map(v=>v.join(',')).join(' '),text=(x,y,t,size=12,color='#30483a')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" fill="'+color+'">'+esc(t)+'</text>';
 let art='';
 for(const f of depthOrder(faces)){const m=moves[f.key]?proj(moves[f.key]):null;art+='<polygon data-visual-part="'+esc(f.key)+'"'+(f.ref?' data-piece-face="'+esc(f.ref)+'"':'')+' points="'+str(f.q.map(XY))+'" fill="'+f.c+'" stroke="#596c5a" stroke-width=".7" '+(f.ghost?'opacity=".26" stroke-dasharray="3 2"':'')+'>'+(m?'<animateTransform attributeName="transform" type="translate" values="'+(m[0]*scale)+' '+(m[1]*scale)+';0 0" dur="1.5s" fill="freeze"/>':'')+'</polygon>'}
 for(const link of links){const a=P(link.from),b=P(link.to);art+='<path d="M'+a.join(' ')+' L'+b.join(' ')+'" stroke="#8b6f4e" stroke-dasharray="3 2" stroke-width="1.2" fill="none"/>';}for(const patch of patches){art+='<polygon data-glue-face="'+esc(patch.key||'contact')+'" points="'+str(patch.v.map(P))+'" fill="#c43c34" fill-opacity=".85" stroke="#c43c34" stroke-width=".9"/>'}
 if(contactLengths){for(const patch of patches)art+=patchDimensions(patch,P,0);for(const patch of matePatches){art+='<polygon points="'+str(patch.v.map(P))+'" fill="none" stroke="#385d70" stroke-width="1.5" stroke-dasharray="3 2"/>';art+=patchDimensions(patch,P,3,'#385d70')}}
 if(dimensioned&&objects.length===1)art+=partDimensionLines(objects[0],P,10);
 if(animateTool&&patches.length){const q=patches[0].v.map(P),a=q[0],b=q[1],c=q[2],e=q[3],start=[(a[0]+e[0])/2,(a[1]+e[1])/2],end=[(b[0]+c[0])/2,(b[1]+c[1])/2];art+='<g transform="translate('+start.join(' ')+')"><path d="M0 0l29 -29" stroke="#b18a51" stroke-width="4" stroke-linecap="round"/><circle r="2.8" fill="#c43c34"/><animateTransform attributeName="transform" type="translate" values="'+start.join(' ')+';'+end.join(' ')+'" dur="1.6s" fill="freeze"/></g>';}
 for(const m of marks){const [x,y]=P(m.p);art+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+(m.color||'#477fa5')+'" stroke="white" stroke-width="1.3"/>';}
 const labs=[...named.values()].map(v=>({...v,p:P(v.parts.reduce((a,q)=>a.map((n,i)=>n+([q.x,q.y,q.z][i]+q.size[i]/2)/v.parts.length),[0,0,0]))})).sort((a,b)=>a.p[0]-b.p[0]);
 const half=Math.ceil(labs.length/2),ordered=[...labs.slice(0,half).sort((a,b)=>a.p[1]-b.p[1]),...labs.slice(half).sort((a,b)=>a.p[1]-b.p[1])];
 for(const [i,{ref,label,p}] of ordered.entries()){
  const w=Math.max(36,label.length*6.2+10),x=i<half?w/2+5:canvasW-w/2-5,y=42+(i%Math.max(1,half))*23;
  art+='<g class="visual-piece-label"'+(ref?pieceRefAttrs(ref,label):'')+'><path d="M'+x+' '+y+' L'+p.join(' ')+'" stroke="#72532f" stroke-width="1.2"/><rect x="'+(x-w/2)+'" y="'+(y-9)+'" width="'+w+'" height="18" rx="4" fill="#fff7e5" stroke="#a58b63"/>'+text(x,y+4,label,11)+'</g>';
 }
 return '<svg class="visual-svg" viewBox="0 0 '+canvasW+' '+canvasH+'" role="img" aria-label="'+esc(title+' '+footer)+'">'+text(canvasW/2,18,title,Math.min(13,620/Math.max(1,title.length)))+art+text(canvasW/2,canvasH-10,footer,Math.min(11,650/Math.max(1,footer.length)))+'</svg>'+(dimensioned?dimensionKey(objects.filter(q=>!q.hardware&&(saved.assemblyAllIds||selected.includes(q.key)||q.showLabel)),proj):'');
}
function facePatch(q,face,r){const [a,b,c,dir]=faceAxes[face],o=coords(q),[l,lo,w,h]=r,plane=dir===1?q.size[c]+.025:-.025;return [[l,lo],[l+w,lo],[l+w,lo+h],[l,lo+h]].map(([u,v])=>{const p=o.slice();p[a]+=u;p[b]+=v;p[c]+=plane;return p});}
const glueCamera={'x-':[-65,30],'x+':[65,30],'y-':[145,30],'y+':[-30,30],'z-':[-35,-55],'z+':[-35,55],'notches':[-35,55]};

function glueContext(id,step,q,f,sh){
 if(id==='AC'){const patches=(p.chair.contacts[q.key+':'+f.face]||[]).filter(v=>f.mates?.includes(v.mate));return {mates:patches.map(v=>sh.find(q=>q.key===v.mate)),regions:patches.map(v=>[0,0,...v.size]),patches,conditional:false};}
 const steps=p.buildGuide.guides[id],i=steps.indexOf(step),allowed=new Set(steps.slice(0,i+1).filter(s=>s.scene===step.scene).flatMap(s=>s.parts));
 const candidates=sh.filter(v=>allowed.has(v.key)&&v.key!==q.key&&!v.temporary&&!v.hardware);
 const direct=(p.hardware?.[id]||[]).find(h=>h.id===q.key);
 if(direct){const mate=sh.find(v=>v.key===direct.target);return {mates:mate&&allowed.has(mate.key)?[mate]:[],regions:mate&&allowed.has(mate.key)?glueRegions(id,step,q,f,sh).regions:[],conditional:!mate||!allowed.has(mate.key)}}
 if(step.installation&&id==='W'){const wall={key:'M2 wall',x:0,y:-3,z:0,size:[49,3,47],shape:'box'};return {mates:[wall],regions:[[0,0,q.size[0],q.size[2]]],conditional:true}}
 if(f.face==='notches'){const mates=candidates.filter(v=>/^E[1-4]$/.test(v.key));return {mates,regions:[],notches:true,conditional:mates.length!==4}}
 const axes=faceAxes[f.face];if(!axes)return {mates:[],regions:[],conditional:true};
 const [a,b,c,dir]=axes,o=coords(q),size=q.size,plane=o[c]+(dir===1?size[c]:0),mates=[],regions=[],conditional=/if it|verify|confirmed|fixed contact/i.test(f.where);
 for(const v of candidates){
  if(q.key==='G5'&&!/^G[1-4]$/.test(v.key))continue;
  if(id==='O'&&q.key==='H'&&/^G[1-5]$/.test(v.key))continue;
  if((id==='L'&&q.key==='L6'||id==='B'&&q.key==='B9')&&/^(L7|B[678])$/.test(v.key))continue;
  if(id==='D'&&/^D[6-8]$/.test(q.key)&&v.key!=='DX'+(Number(q.key.slice(1))-5)+'-F')continue;
  const r=coords(v),s=v.size,other=dir===1?r[c]:r[c]+s[c];
  if(Math.abs(plane-other)>.11)continue;
  const l=Math.max(o[a],r[a]),rr=Math.min(o[a]+size[a],r[a]+s[a]),lo=Math.max(o[b],r[b]),hi=Math.min(o[b]+size[b],r[b]+s[b]);
  if(rr-l>.05&&hi-lo>.05){mates.push(v);regions.push([l-o[a],lo-o[b],rr-l,hi-lo]);}
 }
 return {mates,regions,conditional:conditional||!regions.length};
}
function contextPatches(q,f,ctx){
 if(ctx.notches){
  const {x,y,z,size:[w,dd,h]}=q,patches=[];
  for(const [xx,yy,sx,sy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+dd,1,-1],[x+w,y+dd,-1,-1]]){const a=xx+3*sx,b=yy+3*sy;
   patches.push({key:q.key,v:[[a,yy,z],[a,b,z],[a,b,z+h],[a,yy,z+h]]},{key:q.key,v:[[xx,b,z],[a,b,z],[a,b,z+h],[xx,b,z+h]]});
  }return patches;
 }
 return ctx.regions.map(r=>({key:q.key,v:facePatch(q,f.face,r)}));
}
function glueContextView(id,step,frame){
 if(id==='AC')return chairGlueView(step,frame);
 const sh=assemblyShapes(id,step.scene),f=frame.items[0],q=sh.find(v=>v.key===f.piece);if(!q)return '';
 const ctx=glueContext(id,step,q,f,sh),[angle,tilt]=glueCamera[f.face]||[-35,34],patches=contextPatches(q,f,ctx),axes=faceAxes[f.face];
 const name=by(id).parts.find(v=>v[0]===q.key)?.[1]||p.hardware?.[id]?.find(v=>v.id===q.key)?.name||q.key;
 const ids=ctx.mates.map(v=>v.key).join(' / '),stage=frame.kind;
 // Use an exploded view of the receiving surface. Ghosted mates pull away along the actual face normal.
 // Label the destination and the ghost parts rather than inventing a measured strip.
 const delta=[0,0,0];if(axes)delta[axes[2]]=axes[3]*Math.max(7,Math.min(16,Math.max(...q.size)*.24));
 const objects=[q,...ctx.mates.map(v=>({...v,showLabel:true,ghost:true,x:v.x+delta[0],y:v.y+delta[1],z:v.z+delta[2]}))];
 const marks=ctx.regions.map(r=>{const v=facePatch(q,f.face,r);return v.reduce((a,b)=>a.map((n,i)=>n+b[i]/4),[0,0,0])});
 const links=ctx.regions.map((r,i)=>({from:marks[i],to:marks[i].map((v,j)=>v+delta[j]),key:ctx.mates[i]?.key||''}));
 const stop=!ctx.mates.length||(!patches.length&&!ctx.notches);
 const measured=!q.hardware&&!ctx.notches&&!(step.installation&&id==='W');const matePatches=measured?patches.map(p=>({...p,v:p.v.map(v=>v.map((n,i)=>n+delta[i]))})):[];
 if(stop)return isoView([q],{angle,tilt,selected:[q.key],title:q.key+' · '+name,dimensioned:true,footer:'STOP · check where the pieces touch first'})+'<div class="visual-key">Test the real pieces together before gluing. No red area is authorized.</div>';
 if(stage==='contact')return isoView([q,...ctx.mates.map(v=>({...v,showLabel:true,ghost:true}))],{angle,tilt,patches,selected:[q.key],title:q.key+' touches '+ids,footer:'Dry-fit · red is the contact footprint',links:[],dimensioned:true,contactLengths:measured});
 if(stage==='join')return isoView([q,...ctx.mates.map(v=>({...v,showLabel:true}))],{angle,tilt,selected:[q.key],title:q.key+' joins '+ids,footer:'Match the same edges · press gently',moves:Object.fromEntries(ctx.mates.map(v=>[v.key,delta]))});
 return isoView(objects,{angle,tilt,patches,selected:[q.key],links,title:q.key+' · '+name,footer:ctx.conditional?'Dry-fit first · red contacts only':'Thin film on red only',animateTool:true,dimensioned:true,contactLengths:measured,matePatches})+'<div class="visual-key"><span class="key-red"></span> Glue '+esc(q.key)+' Meets '+esc(ids)+'</div>'+(measured?'<div class="joint-sizes">'+ctx.regions.map((r,i)=>'<span data-joint-pair="'+esc(q.key+' / '+ctx.mates[i].key)+'">'+esc(q.key+' ↔ '+ctx.mates[i].key)+' · '+mmLabel(Math.max(r[2],r[3]))+' contact</span>').join('')+'</div>':'');
}
function visualGlue(id,step,frame){return glueContextView(id,step,frame)}
function doorModel(id,door,kind){
 const sh=assemblyShapes(id),keys=id==='O'?['G1','G2','G3','G4','G5']:[door.part],leaf=sh.filter(q=>keys.includes(q.key)),x=Math.min(...leaf.map(q=>q.x)),z=Math.min(...leaf.map(q=>q.z)),r=Math.max(...leaf.map(q=>q.x+q.size[0])),t=Math.max(...leaf.map(q=>q.z+q.size[2])),y=Math.min(...leaf.map(q=>q.y));
 const fixed=door.fixedParts?.join(' / ')||({'F:D':'B','F:E':'B','O:G4':'F','L:L7':'L3','S:S6':'S2','S:S7':'S3','B:B6':'B2'})[id+':'+door.part],bottom=door.side==='bottom',left=door.side==='left';
 const at=kind==='hinge'?(bottom?[[x+(r-x)*.16,y,z],[r-(r-x)*.16,y,z]]:[[left?x:r,y,z+(t-z)*(door.tabAt?.[0]??.18)],[left?x:r,y,z+(t-z)*(door.tabAt?.[1]??.82)]]):bottom?[[(x+r)/2,y,t-2]]:[[left?r-2:x+2,y,id==='S'?25:id==='F'&&door.part==='E'?z+3:t-4]];
 return {sh,leaf,keys,x,z,r,t,y,fixed,bottom,left,at};
}
function visualDoorLocator(id,door,kind){const m=doorModel(id,door,kind);return isoView(m.sh,{selected:m.keys.filter(k=>k!=='G5'),marks:m.at.map(([x,y,z])=>({p:[x,y+3,z],color:kind==='hinge'?'#477fa5':'#756e98'})),title:by(id).name+' · '+door.part,footer:kind==='hinge'?'Blue = tape positions on inside':'Purple = catch on inside'});}
function visualHinge(id,door,n,still=false){
 const m=doorModel(id,door,'hinge'),fixed=m.fixed||'Fixed landing',bottom=m.bottom,left=m.left,span=door.tab[0],along=door.tab[1],gap=.7,L=span*.44,blue=['#477fa5','#6997b2','#91bad0'];
 // Schematic cutaway: two coplanar inside landing surfaces, actual hinge side and named parts. Not a claim of measured fit.
 const length=Math.max(22,along*4),fw=10,leafw=14;let a,b,tabs=[],patches=[],moves={};
 if(bottom){a={key:fixed,x:0,y:0,z:0,size:[length,fw,2],showLabel:true};b={key:door.part,x:0,y:fw+gap,z:0,size:[length,leafw,2],showLabel:true};for(let i=0;i<2;i++)tabs.push({key:'Tape '+(i+1),x:length*(i?.72:.28)-along/2,y:fw+gap/2-span/2,z:2,size:[along,span,.35],palette:blue});}
 else{const ax=left?0:leafw+gap,bx=left?fw+gap:0,seam=left?fw:leafw;a={key:fixed,x:ax,y:0,z:0,size:[fw,length,2],showLabel:true};b={key:door.part,x:bx,y:0,z:0,size:[leafw,length,2],showLabel:true};for(let i=0;i<2;i++)tabs.push({key:'Tape '+(i+1),x:seam+gap/2-span/2,y:length*(i?.72:.28)-along/2,z:2,size:[span,along,.35],palette:blue});}
 for(const t of tabs){const w=t.size[0],dd=t.size[1],first=bottom?[0,0,w,L]:left?[0,0,L,dd]:[w-L,0,L,dd],second=bottom?[0,dd-L,w,L]:left?[w-L,0,L,dd]:[0,0,L,dd];
 if(n===1||n===2)patches.push({key:t.key,v:facePatch(t,'z+',n===1?first:second)});
 if(!still&&n===1)moves[t.key]=[0,0,6];}
 if(n===3)return isoView(m.sh,{selected:m.keys.filter(k=>k!=='G5'),marks:m.at.map(p=>({p,color:'#477fa5'})),title:door.part+' · test swing',footer:'Gently open and close after cure'});
 return isoView([a,b,...tabs],{selected:[b.key],patches,moves,title:door.part+' · '+['dry-fit tape','glue fixed ends','glue door ends'][n],footer:n===0?'Inside joint · gap and support first':'Red = glue end · center bridge dry',animateTool:n>0&&!still})+'<div class="visual-key">Schematic inside joint · '+door.tab.join(' × ')+' mm tabs · verify actual landing</div>';
}
function visualMagnet(id,door,n,still=false){
 const m=doorModel(id,door,'magnet'),[x,y,z]=m.at[0],fixed=({F:'C',O:'D catch',L:'L6 catch',S:'SN1 underside catch',B:'B4 catch'})[id]||'catch',leaf=id==='O'?'G3':door.part;
 // Schematic section only, the dimensions of the real magnets and catch are unknown.
 const a={key:fixed,x:0,y:0,z:0,size:[12,9,2],showLabel:true},b={key:leaf,x:18,y:0,z:0,size:[12,9,2],showLabel:true},ma={key:'M1',x:6,y:3,z:2,size:[3,3,1],shape:'burner',hardware:true,showLabel:true},mb={key:'M2',x:23,y:3,z:2,size:[3,3,1],shape:'burner',hardware:true,showLabel:true},patches=[],moves={};
 if(n===1)patches.push({key:'M1',v:facePatch(ma,'z-',[0,0,3,3])});if(n===3)patches.push({key:'M2',v:facePatch(mb,'z-',[0,0,3,3])});
 if(!still&&n===1)moves.M1=[0,0,6];if(!still&&n===3)moves.M2=[0,0,6];
 if(n===4)return isoView(m.sh,{selected:m.keys.filter(k=>k!=='G5'),marks:[{p:[x,y+3,z],color:'#756e98'}],title:door.part+' · test closure',footer:'Only after cure · gentle pull'});
 if(n===2){mb.x=ma.x;mb.z=ma.z+1;if(!still)moves.M2=[10,0,0];}
 return isoView([a,b,...(n===0||n>=2?[ma,mb]:[ma])],{angle:-35,tilt:n===1||n===3?-48:42,selected:[leaf],patches,moves,title:door.part+' · '+['dry fit','fixed magnet','match polarity','door magnet'][n],footer:['Verify actual catch & thickness','Red = glue on back of M1','Match attracting faces; mark door','Red = glue on back of M2'][n],animateTool:n===1||n===3})+'<div class="visual-key">Schematic catch · test your real magnets</div>';
}
// B6 is an overlay door. Open position is a dry-fit illustration, not a specified rigid hinge axis.
// Back-counter teaching views: never render a transparent front over the hidden hinge supports.
function backCounterLayers(door,stage='closed',phase='fit'){
 const sh=assemblyShapes('B'),get=k=>sh.find(q=>q.key===k),active=door?.part;
 const shell=['B1','B2','B3','B4','B5','B10','B11'],jambs=['B12','B13'],fronts=['B6','B7','B8','B9'];
 const model=(ids,highlight,title,footer,angle=-25,extra=[])=>isoView([...ids.map(get).map(q=>({...q,paintUnit:null,showLabel:highlight.includes(q.key)})),...extra],{angle,tilt:21,selected:highlight,allLabels:saved.assemblyAllIds,title,footer});
 const card=(left,right)=>{const l=get(left),r=get(right),x=l.x+l.size[0],w=r.x-x;return {key:'J01 card',x,y:l.y,z:l.z+12,size:[w,5,15],temporary:true,showLabel:true}};
 const front=(ids,title,markEdge=false)=>{
  const X=x=>19+x*2.95,Y=z=>161-z*2.95;
  let art='';
  for(const k of ids){const q=get(k),[w,d,h]=q.size,hot=k===active||jambs.includes(k),fill=hot?'#e5b46c':k==='B9'?'#a6b49c':'#dce4d8';
   art+='<rect x="'+X(q.x)+'" y="'+Y(q.z+h)+'" width="'+w*2.95+'" height="'+h*2.95+'" fill="'+fill+'" stroke="#526754" stroke-width=".8"/>';
   if(jambs.includes(k)){const cy=Y(q.z+h/2);art+='<path d="M'+X(q.x+w)+' '+cy+'h14" stroke="#83571d"/><text x="'+(X(q.x+w)+17)+'" y="'+(cy+4)+'" font-size="11" fill="#83571d">'+k+'</text>';}else if(w>10&&h>7)art+='<text x="'+X(q.x+w/2)+'" y="'+(Y(q.z+h/2)+4)+'" text-anchor="middle" font-size="12" fill="#24382a">'+k+'</text>';
  }
  if(active&&markEdge){const q=get(active),x=door.side==='left'?q.x:q.x+q.size[0];art+='<path d="M'+X(x)+' '+Y(q.z)+'V'+Y(q.z+q.size[2])+'" stroke="#477fa5" stroke-width="2.5" stroke-dasharray="4 2"/>';}
  return '<svg class="visual-svg" viewBox="0 0 360 186" role="img" aria-label="'+esc(title)+'"><text x="180" y="13" text-anchor="middle" font-size="12" fill="#30483a">'+esc(title)+'</text>'+art+'<text x="19" y="177" font-size="10" fill="#30483a">OVEN / LEFT</text><text x="341" y="177" text-anchor="end" font-size="10" fill="#30483a">FIXED CORNER / RIGHT</text></svg>';
 };
 const labels='<div class="visual-key">B12 lower: B5 → B10 underside. B13 upper: B10 top → B4 underside. Both already cut: 6 × 20 mm. Upper 19 mm shown in nominal model is a model discrepancy, not a cut instruction.</div>';
 const seam='Center behind B7/B8 seam · front ends flush with sides.';
 const assembled=[...shell,...(active==='B6'?[]:jambs),'B9'];
 if(stage==='jamb'){
  if(phase==='setup'||phase==='fit')return model([...shell,...fronts],['B7','B8'],'Mark the center seam with doors loose','Blue card = removable gap gauge',-25,[card('B7','B8')])+model([...shell,'B9',...jambs],jambs,'Remove loose doors · fit both posts','One below and one above B10 · still loose')+labels+'<div class="visual-key">'+seam+' Use your already-cut 20 mm posts. Mock both doors with actual fabric BEFORE gluing posts. Set setback using fabric as a removable gauge; remove card before glue.</div>';
  return model([...shell,'B9',...jambs],jambs,'B12 / B13 in their final positions',phase==='cure'?'Hold posts until cured':'Fixed posts, no glue on side faces')+front(['B5','B2','B3','B11','B10','B4','B12','B13'],'Front view · the shelf separates the posts')+labels+'<div class="visual-key">'+seam+'</div>';
 }
 if(stage==='locator')return model(assembled,door.fixedParts||jambs,'Fixed cabinet · doors removed','Find the stationary hinge support',door.side==='left'?28:-28)+front(['B5','B2','B3','B4',...fronts],'Closed front · blue = hinge edge',true)+'<div class="visual-key">'+esc(active+' hinges to '+(door.fixedParts||[]).join(' + '))+'. Other moving doors are not hinge supports.</div>';
 const dry=stage!=='swingclosed',gap=active==='B8'||active==='B7'?card('B7','B8'):card('B6','B7');
 return model([...shell,...(active==='B6'?[]:jambs),...fronts],[active],dry?'Dry-fit '+active+' closed':active+' · closed position',dry?'Blue card stays loose · no glue':'Gap card removed · check flush closing',door.side==='left'?22:-22,dry?[gap]:[])+front(['B5','B2','B3','B4',...fronts],'Front reference · blue = hinge edge',true);
}
function backCounterClosed(door){return backCounterLayers(door);}
// Place the moving landing beyond the stationary post's closed footprint.
// Nominal offset is for the drawing only: transfer the real post edge to the door rear.
function backHingeOffset(leaf,f,left){
 const edge=left?leaf.x:leaf.x+leaf.size[0],inner=left?f.x+f.size[0]:f.x;
 return Math.max(.4,(left?inner-edge:edge-inner)+.5);
}
// Same front-corner pivot as the full miniature. The dry bridge wraps around
// the moving rear hinge corner before reaching the rear landing; a straight
// chord can pass through the leaf on B7/B8.
function backHingeRoute(leaf,f,left,angle=90){
 const sign=left?1:-1,edge=left?leaf.x:leaf.x+leaf.size[0],t=leaf.size[1],front=leaf.y+t,fx=left?f.x+f.size[0]:f.x,fy=f.y+f.size[1],offset=backHingeOffset(leaf,f,left),a=angle*Math.PI/180;
 const rear=d=>[edge+sign*(d*Math.cos(a)+t*Math.sin(a)),front+d*Math.sin(a)-t*Math.cos(a)];
 return {fixed:[fx,fy],corner:rear(0),start:rear(offset),end:rear(offset+3),offset};
}
// A shared post is behind the door, not between the doors. Show the pinch zone explicitly.
function backCounterJointSection(door,n,still){
 const sh=assemblyShapes('B'),q=sh.find(v=>v.key===door.part),left=door.side==='left',f=sh.find(v=>v.key===door.fixedParts[0]),edge=left?q.x:q.x+q.size[0],fx=left?f.x+f.size[0]:f.x,t=q.size[1],front=q.y+t,ox=left?edge+t:edge-t,sign=left?1:-1,land=3,offset=backHingeOffset(q,f,left);
 const X=x=>180+(x-fx)*10,Y=y=>145-(y-q.y)*10,rect=(x,y,w,d,fill)=>'<rect x="'+X(x)+'" y="'+Y(y+d)+'" width="'+w*10+'" height="'+d*10+'" fill="'+fill+'" stroke="#526754"/>';
 const line=(pts,color,width,dash='')=>'<polyline points="'+pts.map(([x,y])=>X(x)+','+Y(y)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" '+dash+'/>';
 const fixed=rect(f.x,q.y-6,f.size[0],6,'#a6c1ad'),route=backHingeRoute(q,f,left),path=[[fx,q.y-land],route.fixed,route.corner,route.start,route.end],free=n===1||n===2&&!still;
 let art=fixed+rect(left?edge:edge-t,front,t,Math.max(8,offset+land+.5),'#e5b46c');
 if(n===0){art+=line(path.slice(0,2),'#477fa5',3,'stroke-dasharray="3 2"')+line(path.slice(3),'#477fa5',3,'stroke-dasharray="3 2"');}
 else {const lifted=free?[path[0],path[1],path[2],[ox+sign*2,front+offset],[ox+sign*2,front+offset+land]]:path;art+=line(lifted,'#477fa5',4);if(!still&&n<3)art+=line(n===1?path.slice(0,2):path.slice(3),'#c43c34',3);}
 const fixedLabel=left?78:282,doorLabel=left?282:78;
 const svg=(title,body,footer)=>'<svg class="visual-svg" viewBox="0 0 360 225" role="img" aria-label="'+esc(title)+'"><g font-size="11" fill="#30483a" text-anchor="middle"><text x="180" y="15">'+esc(title)+'</text><text x="180" y="32">↑ KITCHEN / FRONT</text><text x="180" y="216">CABINET INTERIOR ↓</text>'+body+'<text x="180" y="198">'+esc(footer)+'</text></g></svg>';
 const open=svg('TOP SECTION · door open outward',art+'<g fill="none" stroke="#596c5a"><path d="M'+fixedLabel+' 165 L'+X(f.x+f.size[0]/2)+' '+Y(q.y-4)+'"/><path d="M'+doorLabel+' 78 L'+X(left?edge+t/2:edge-t/2)+' '+Y(front+3)+'"/></g><text x="'+fixedLabel+'" y="159">'+esc(door.fixedParts.join(' / '))+' fixed</text><text x="'+doorLabel+'" y="69">'+esc(door.part)+' moving</text>','Blue = fabric · red = glue');
 if(n!==0&&n!==3)return open;
 const w=8,lo=left?edge:edge-w,hi=lo+w,overlapL=Math.max(lo,f.x),overlapR=Math.min(hi,f.x+f.size[0]),closed=fixed+rect(lo,q.y,w,t,'#e5b46c')+(overlapR>overlapL?line([[overlapL,q.y],[overlapR,q.y]],'#c43c34',5):'')+line([[edge+sign*offset,q.y],[edge+sign*(offset+land),q.y]],'#477fa5',4);
 return open+svg('TOP SECTION · closed clearance check',closed,'Red = potential pinch area, NOT glue')+'<div class="visual-key">Red = overlap: no glued fabric here. Blue = rear landing. The loose bridge must fold into the open bay, not get trapped behind the post. Test at closed, halfway and open with BOTH temporary tabs before trimming or gluing.</div>';
}

// Contextual joinery: actual stationary wood, actual leaf, continuous tape.
function hingeRibbon(key,path,z0,along,bottom=false){
 const faces=path.slice(1).map((p,i)=>{const q=path[i];return bottom?[[z0,q[0],q[1]],[z0,p[0],p[1]],[z0+along,p[0],p[1]],[z0+along,q[0],q[1]]]:[[q[0],q[1],z0],[p[0],p[1],z0],[p[0],p[1],z0+along],[q[0],q[1],z0+along]]});
 const a=faces.flat(),lo=[0,1,2].map(i=>Math.min(...a.map(v=>v[i]))),hi=[0,1,2].map(i=>Math.max(...a.map(v=>v[i])));
 return {key,x:lo[0],y:lo[1],z:lo[2],size:hi.map((v,i)=>v-lo[i]),ribbon:faces,palette:['#477fa5','#6997b2','#91bad0']};
}
function contextualHinge(id,door,n,still=false){
 const sh=assemblyShapes(id),leaf=sh.find(q=>q.key===door.part),fixed=door.fixedParts.map(k=>({...sh.find(q=>q.key===k),...(id==='B'?{paintUnit:null}:{}),showLabel:true})),bottom=door.side==='bottom',left=door.side==='left',front=leaf.y+leaf.size[1],t=leaf.size[1],patches=[],marks=[],tabs=[];
 const open=bottom?{...leaf,y:front,z:leaf.z,size:[leaf.size[0],leaf.size[2],t],paintUnit:null,showLabel:true,palette:['#c9a979','#448c83','#65aaa0']}:{...leaf,x:left?leaf.x:leaf.x+leaf.size[0]-t,y:front,size:[t,leaf.size[0],leaf.size[2]],paintUnit:null,showLabel:true,palette:['#c9a979','#448c83','#65aaa0']};
 // Sink: ghost SN1/SN2 so it is clear why both tabs sit in the lower cupboard.
 const context=id==='B'?[]:bottom?sh.filter(q=>['A','B','C','H','D'].includes(q.key)).map(q=>({...q,ghost:true})):sh.filter(q=>q.key===(id==='F'?'A':id+'5')||id==='S'&&(q.key==='SN1'||q.key==='SN2')).map(q=>({...q,ghost:true}));
 const parts=bottom?sh.filter(q=>/^G[1-5]$/.test(q.key)&&q.key!==leaf.key).map(q=>({...q,y:front+(q.z-leaf.z),z:leaf.z+(q.y-leaf.y),size:[q.size[0],q.size[2],q.size[1]],paintUnit:null,ghost:true})):[];
 for(let i=0;i<2;i++){
 const f=fixed[Math.min(i,fixed.length-1)],along=Math.min(door.tab[1],bottom?leaf.size[0]/5:leaf.size[2]/8),land=bottom?2.5:id==='B'?3:Math.min(3.5,door.tab[0]/3),free=n===1||n===2&&!still;
 if(bottom){const x=leaf.x+leaf.size[0]*(i?.78:.22)-along/2,fy=f.y+f.size[1],fz=f.z+f.size[2],oy=open.y,oz=open.z+open.size[2];
 if(n===1&&!still)patches.push({key:f.key+' fixed end '+(i+1),v:facePatch(f,'z+',[x-f.x,fy-f.y-land,along,land])});if(n===2&&!still)patches.push({key:leaf.key+' rear end '+(i+1),v:facePatch(open,'z+',[x-open.x,.2,along,land])});
 if(n===0){marks.push({p:[x+along/2,fy-land/2,fz+.1]},{p:[x+along/2,oy+land/2,oz+.1]});}else tabs.push(hingeRibbon('Fabric tab '+(i+1),[[fy-land,fz+.06],[fy,fz+.06],[oy+.2,oz+.06+(free?2:0)],[oy+.2+land,oz+.06+(free?2:0)]],x,along,true));
 }else{const z0=leaf.z+leaf.size[2]*(door.tabAt?.[i]??(i?.8:.2))-along/2,face=left?'x+':'x-',fx=f.x+(left?f.size[0]:0),ox=open.x+(left?open.size[0]:0),fy=f.y+f.size[1],oy=open.y,sign=left?1:-1,offset=id==='B'?backHingeOffset(leaf,f,left):.4;
 if(n===1&&!still)patches.push({key:f.key+' fixed end '+(i+1),v:facePatch(f,face,[fy-f.y-land,z0-f.z,land,along])});if(n===2&&!still)patches.push({key:leaf.key+' rear end '+(i+1),v:facePatch(open,face,[offset,z0-open.z,land,along])});
 if(n===0){marks.push({p:[fx+sign*.1,fy-land/2,z0+along/2]},{p:[ox+sign*.1,oy+offset+land/2,z0+along/2]});}else{const off=free?2:0;tabs.push(hingeRibbon('Fabric tab '+(i+1),[[fx+sign*.06,fy-land],[fx+sign*.06,fy],...(id==='B'?[[ox+sign*.06,oy]]:[]),[ox+sign*(.06+off),oy+offset],[ox+sign*(.06+off),oy+offset+land]],z0,along));}
 }}
 const title=[door.part+' · dry-fit open',door.fixedParts.join(' / ')+' · '+(still?'fixed ends cure':'glue fixed ends'),door.part+' · '+(still?'door ends cure':'glue rear ends'),door.part+' · test outward swing'][n];
 const art=isoView([...context,...fixed,open,...parts,...tabs],{angle:bottom?-32:left?42:-42,tilt:bottom?44:25,allLabels:id==='B'?saved.assemblyAllIds:false,selected:[leaf.key],patches,marks,animateTool:n>0&&n<3&&!still,title,footer:n===0?'Support door open · check actual gap':n===1?'Fixed wood only · bridge dry':n===2?'Bare rear only · bridge dry':'Open gently after full cure'});
 return (id==='B'?art+backCounterJointSection(door,n,still)+(n===3?backCounterLayers(door,'swingclosed'):''):n===3?'<div class="door-swing-views">'+visualDoorLocator(id,door,'hinge')+art+'</div>':art)+'<div class="visual-key">Stationary wood: '+esc(door.fixedParts.join(' + '))+' · '+(id==='B'?'Two 4 mm-high tabs; fit their length to the actual joint.': 'Two tabs '+door.tab.join(' × ')+' mm nominal.')+' '+(bottom?'Support lowered door; keep glazing and H dry. Fit tabs to actual bare rail.':'Keep bridge dry; test real overlay and tape. Open pose is schematic; do not pull the bridge taut.')+'</div>';
}
function contextualMagnet(id,door,n,still=false){
 const sh=assemblyShapes(id),block=sh.find(q=>q.key===door.fixedPart),leaf=sh.find(q=>q.key===(id==='O'?'G3':door.part)),fixedId=id==='F'?'C':id==='O'?'D':id==='S'?'SN1':id+'4',support={...sh.find(q=>q.key===fixedId),ghost:true},x=block.x+block.size[0]/2,z=block.z+block.size[2]/2,y=block.y+block.size[1],part={...leaf,y:leaf.y+10,showLabel:true},b={...block,showLabel:true},size=2,patches=[],marks=[];
 if(id==='O')return isoView([support,b,{...leaf,ghost:true,showLabel:true},...sh.filter(q=>q.key==='G5').map(q=>({...q,ghost:true,showLabel:true}))],{allLabels:false,selected:[block.key],title:'OC1 · check actual G3 clearance',footer:'Do not glue to G5 or force magnets'})+'<p class="notice">Internal catch is optional. The overlap of G3, glazing G5 and cooktop D leaves a narrow landing. Confirm the FULL real magnet footprint on bare wood and actual gap first. If it does not fit, skip this catch or use an external fabric keeper on solid wood. No nominal glue map is safe here.</p>';
 const m1={key:'Fixed magnet',x:x-size/2,y:y+.05,z:z-size/2,size:[size,1,size],shape:'knob',hardware:true,showLabel:true},m2={key:'Door magnet',x:x-size/2,y:part.y-1,z:z-size/2,size:[size,1,size],shape:'knob',hardware:true,showLabel:true};
 if(n===1&&!still)patches.push({key:block.key+' front',v:facePatch(b,'y+',[x-block.x-1,z-block.z-1,2,2])});if(n===3&&!still)patches.push({key:leaf.key+' rear',v:facePatch(part,'y-',[x-leaf.x-1,z-leaf.z-1,2,2])});
 if(n===2){m2.y=m1.y+1;m2.z=m1.z;m2.x=m1.x;}
 if(n===0||n===4)marks.push({p:[x,y+.5,z],color:'#756e98'});
 const objects=n===3?[part,...(still?[m2]:[])]:[support,b,...(n===0?[part,m1,m2]:n===1?(still?[m1]:[]):n===2?[m1,m2]:[m1,{...leaf,ghost:true}])];
 return isoView(objects,{angle:n===3?145:-30,tilt:25,allLabels:false,selected:[leaf.key,block.key],patches,marks,animateTool:!still&&(n===1||n===3),title:['Dry-fit actual pair · '+block.key,'Glue fixed magnet · '+block.key,'Match attracting faces','Glue door magnet · '+leaf.key,'Test flush closing'][n],footer:n===3?'Rear face · glue bare wood only':'Fixed landing: '+block.key+' · real pair sets depth'})+'<div class="visual-key">Magnet sizes and setback schematic; actual pair sets fit. No glue between magnets.</div>';
}

function chairGlueView(step,frame){
 const sh=assemblyShapes('AC'),f=frame.items[0],q=sh.find(v=>v.key===f.piece),ctx=glueContext('AC',step,q,f,sh);
 if(!ctx.patches.length)return '<p class="notice">Stop: no verified contact.</p>';
 const axis='xyz'.indexOf(f.face[0]),sign=f.face[1]==='+'?1:-1,n=[0,0,0];n[axis]=sign;const end=chairPoint(q,[q.x+n[0],q.y+n[1],q.z+n[2]]),delta=end.map((v,i)=>(v-[q.x,q.y,q.z][i])*12);
 const exploded=frame.kind==='glue',patches=ctx.patches.map(p=>({key:q.key,v:p.vertices.map(v=>v.map((n,i)=>n+delta[i]*.002))})),mates=ctx.mates.map(v=>({...v,showLabel:true,ghost:true,x:v.x+(exploded?delta[0]:0),y:v.y+(exploded?delta[1]:0),z:v.z+(exploded?delta[2]:0)}));
 const [angle,tilt]=glueCamera[f.face]||[-35,34];const links=exploded?ctx.patches.map(p=>{const from=p.vertices.reduce((a,v)=>a.map((n,i)=>n+v[i]/p.vertices.length),[0,0,0]);return {from,to:from.map((v,i)=>v+delta[i])}}):[];
 return isoView([q,...mates],{angle,tilt,patches,selected:[q.key],title:q.key+' meets '+ctx.mates.map(v=>v.key).join(' / '),footer:exploded?'Glue red only · thin film':'Dry-fit before applying glue',links,dimensioned:true,animateTool:exploded})+'<div class="joint-sizes">'+ctx.patches.map(v=>'<span>'+esc(q.key+' ↔ '+v.mate)+' · '+mmLabel(v.size[0])+' × '+mmLabel(v.size[1])+' footprint bounds · '+Math.round(v.area*10)/10+' mm² actual contact</span>').join('')+'</div>';
}
function chairProfile(){
 const sh=assemblyShapes('AC'),wanted=['K1','R1','M1','F1','SR1','BU1','A1'].map(k=>'AC-'+k),side=sh.filter(q=>wanted.includes(q.key));
 const p=([x,y,z])=>[y,50-z],outline=q=>[[q.x,q.y,q.z],[q.x,q.y+q.size[1],q.z],[q.x,q.y+q.size[1],q.z+q.size[2]],[q.x,q.y,q.z+q.size[2]]].map(v=>p(chairPoint(q,v)).join(',')).join(' ');
 return '<details class="cut-fold" open><summary>Matching side profile · paper guide</summary><svg viewBox="-5 -5 60 62" role="img" aria-label="Side profile with millimeter grid and 7 to 24 slope"><defs><pattern id="chairGrid" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="#a9c4d2" stroke-width=".08"/></pattern></defs><rect width="48" height="50" fill="url(#chairGrid)" stroke="#658ba3" stroke-width=".2"/>'+side.map(q=>'<polygon points="'+outline(q)+'" fill="#9ec0d2" fill-opacity=".4" stroke="#315d79" stroke-width=".25"><title>'+esc(q.key)+'</title></polygon>').join('')+'<path d="M14 44H38V37Z" fill="none" stroke="#a34b32" stroke-width=".35" stroke-dasharray="1 .6"/><text x="26" y="47" font-size="2.2" fill="#a34b32" text-anchor="middle">24 mm</text><text x="39" y="40" font-size="2.2" fill="#a34b32">7</text><text x="0" y="54" font-size="2">REAR</text><text x="48" y="54" font-size="2" text-anchor="end">FRONT</text></svg><p class="cut-hint">Transfer the 48 × 50 mm box to paper; grid is 1 mm. Rear foot spans Y 2–21; front leg Y 38–44; rear leg Y 15–21 above 3 mm foot. Rail begins at Y 14, Z 6 and rises 7 per 24 mm. Uprights are perpendicular to that slope. Use the same guide mirrored, keep it dry. Screen size is not actual size.</p></details>';
}
function visualBodyGeometry(id,steps,i,frame){
 const s=steps[i];
 if(id==='S'&&['sinkFit','sinkDivider','sinkClay','sinkPipe'].includes(frame.kind)){
  const sh=assemblyShapes('S'),base=sh.filter(q=>['S1','S2','S3','S5'].includes(q.key)),floor=sh.find(q=>q.key==='SN1'),front=sh.find(q=>q.key==='SN2'),bowl=sh.filter(q=>base.includes(q)||/^SN/.test(q.key)),clay=sh.find(q=>q.key==='SC1'),pipe=sh.find(q=>q.key==='SP1'),drain=[22.5,15,32.3];
  if(frame.kind==='sinkFit')return isoView([...base,{...floor,ghost:true},{...front,ghost:true}],{tilt:50,selected:['SN1','SN2'],title:'Fit SN1 and SN2',footer:'39 × 27 mm divider · no glue',dimensioned:true});
  if(frame.kind==='sinkDivider'){const flip=q=>({...q,x:q.x,y:32-q.y-q.size[1],z:45-q.z-q.size[2]});const supports=[{key:'Gauge A',x:6,y:8,z:0,size:[5,12,14],temporary:true,shape:'box'},{key:'Gauge B',x:34,y:8,z:0,size:[5,12,14],temporary:true,shape:'box'}];if(frame.n===2)return isoView([...base,floor],{tilt:48,selected:['SN1'],title:'Turn upright after glue sets',footer:'Remove both temporary supports',dimensioned:true});return isoView([...base.map(q=>({...flip(q),ghost:true})),...supports,...(frame.n===1?[flip(floor)]:[{...flip(floor),ghost:true,z:30}])],{tilt:35,selected:['SN1','Gauge A','Gauge B'],title:'Upside-down cabinet',footer:'Blue support tops locate SN1 · no glue',moves:frame.n===1?{SN1:[0,0,16]}:{},dimensioned:true});}
  if(frame.kind==='sinkClay')return isoView([...bowl.map(q=>frame.n===3&&/^SN[3-6]$/.test(q.key)?{...q,paintUnit:null,palette:['#dedbd1','#ebe7dd','#faf8f0']}:q),...(frame.n?[clay]:[])],{tilt:60,selected:frame.n?['SC1']:['SN1','SN2'],title:frame.n===0?'Seal all inner bowl faces':frame.n===1?'Smooth clay into rounded corners':frame.n===2?'Let the clay dry fully':'Glossy white ceramic finish',footer:frame.n===0?'Test on scrap · leave glue joints alone':'Keep clay and paint out of lower cupboard',moves:frame.n===1?{SC1:[0,0,12]}:{}});
  if(frame.kind==='sinkPipe'&&frame.n===0)return isoView([...bowl,clay],{tilt:55,marks:[{p:drain,color:'#59666c'}],title:'Paint a small center drain dot',footer:'No real hole or water'});
  if(frame.kind==='sinkPipe'&&frame.n===1)return isoView([{...floor,ghost:true},pipe],{tilt:-45,selected:['SP1','SN1'],patches:[{key:'pipe top meets SN1',v:facePatch(floor,'z-',[18,10.5,3,3])}],title:'Glue pipe to divider underside',footer:'Only red contact · center below drain dot',animateTool:true,moves:{SP1:[0,0,-12]}});
  return isoView([...base,floor,front,pipe],{tilt:17,selected:['SP1'],title:'Pipe below the false floor',footer:'Test door and catch clearance'});
 }
 if(frame.kind==='install')return installationDrawing(id);
 if(frame.kind==='glue'||frame.kind==='contact'||frame.kind==='join')return glueContextView(id,s,frame);
 if(frame.kind==='catchfit'){const doors=p.magnets.doors[id].filter(v=>!s.doorPart||v.part===s.doorPart);return doors.map(v=>contextualMagnet(id,v,0)).join('')}
 if(frame.kind==='doorclosed')return id==='B'?backCounterClosed(frame.door):visualDoorLocator(id,frame.door,'hinge');if(frame.kind==='locator')return id==='B'&&frame.hardware==='hinge'?backCounterLayers(frame.door,'locator'):visualDoorLocator(id,frame.door,frame.hardware);
 if(frame.kind==='blocked')return '<div class="notice">Fixed jamb not confirmed. Leave this door loose. Do not glue to another door.</div>'+(id==='B'?backCounterLayers(frame.door,'locator'):visualDoorLocator(id,frame.door,'hinge'));
 if(frame.kind==='hinge')return contextualHinge(id,frame.door,frame.n,frame.still);
 if(frame.kind==='magnet')return contextualMagnet(id,frame.door,frame.n,frame.still);
 if(id==='B'&&s.parts.includes('B12')&&['setup','place','cure','finished','fit','remove'].includes(frame.kind))return backCounterLayers(null,'jamb',frame.kind);
 if(frame.kind==='fit')return s.installation?installationDrawing(id):assemblyDrawing(id,steps,i,'cure');
 if(frame.kind==='check'){const m=resultModel(id,i);return m.sh.length?isoView(m.sh,{angle:m.angle,tilt:m.tilt,selected:[...m.current],title:'Check the actual fit',footer:'Compare to the pieces you have · no new cut'}):assemblyDrawing(id,steps,i,'finished');}
 return assemblyDrawing(id,steps,i,frame.kind);
}

function assemblyFrontReference(id,step,frame){
 const u=by(id),sh=assemblyShapes(id),fronts=({B:['B6','B7','B8','B9'],L:['L6','L7'],S:['S6','S7'],D:['D6','D7','D8'],F:['D','E'],O:['G1','G2','G3','G4','H'],R:[]})[id];
 if(!fronts||step.scene!=='main'||step.installation)return '';
 const back=({F:'A',O:'A'})[id]||id+'1';
 const info=id==='B'?'Oven on LEFT · drawer counter on RIGHT. B9 is the fixed right corner; B7 right hinge / B8 left hinge → opposite sides of fixed B12/B13.':id==='L'?'Fixed L6 on LEFT · opening L7 on RIGHT.':id==='S'?'Left and right are as seen standing in front of the doors.':id==='R'?'Open shelf faces the kitchen.':id==='D'?'Drawer fronts face the kitchen; D6 bottom, D7 middle, D8 top.':id==='F'?'Freezer E above fridge D.':'Glazed oven door above fixed lower front H.';
 let view='Front-facing view (looking into the furniture)';
 if(['glue','contact','join'].includes(frame.kind)){const face=frame.items?.[0]?.face;if(face==='y-')view='Rear-facing close-up (looking at the back)';else if(face==='x-'||face==='x+')view=(face==='x-'?'Left':'Right')+'-side close-up (front-relative)';else if(face==='z-')view='Underside close-up (looking from below)';else if(face==='z+'||face==='notches')view='Top / contact close-up';}
 if(frame.kind==='doorclosed'||frame.kind==='locator'&&id==='B')view='FRONT — door closed / dry-fit';if(frame.kind==='hinge'||frame.kind==='magnet')view='Inside-joint close-up / schematic (not front elevation)';
 let strip='';
 if(['B','L','S'].includes(id)){
 const panels=fronts.map(k=>sh.find(q=>q.key===k)).sort((a,b)=>a.x-b.x);
 strip='<div class="front-reference-panels" aria-label="Front elevation from left to right">'+panels.map(q=>'<span style="flex:'+q.size[0]+'" class="'+(/^(B9|L6)$/.test(q.key)?'front-fixed':'')+'">'+esc(q.key)+(/^(B9|L6)$/.test(q.key)?' fixed':'')+'</span>').join('')+'</div>';
 }
 return '<div class="front-reference"><strong>'+esc(view)+'</strong><span> FRONT = '+esc(id==='R'?'open shelf':'door / handle side')+' · BACK = '+esc(back)+' (wall side).</span>'+strip+'<small>'+esc(info)+'</small></div>';
}
function visualBody(id,steps,i,frame){const s=steps[i],panel=paintOrientationPanel(id,s,frame,false);return (id==='AC'&&s.aids?.ids.includes('chairTemplate')?'<details class="cut-fold"><summary>Chair angle template</summary>'+chairProfile()+'</details>':'')+(assemblyFrontReference(id,s,frame)?'<details class="cut-fold"><summary>Which side is the front?</summary>'+assemblyFrontReference(id,s,frame)+'</details>':'')+'<div class="animation-body"><div class="animation-main" data-guide-art>'+withPieceScope(id,()=>withGuideCamera(()=>visualBodyGeometry(id,steps,i,frame)))+'</div>'+(s.installation?'':'<details class="visual-legend-fold"><summary>What the colors mean</summary>'+paintLegend()+'</details>')+panel+'</div>';}
let guideCameraAngle=0,guideCameraTilt=0,guideCameraActive=false;
function resetGuideCamera(){guideCameraAngle=guideCameraTilt=0}
function withGuideCamera(draw){const old=guideCameraActive;guideCameraActive=true;try{return draw()}finally{guideCameraActive=old}}
function cameraControls(){return '<div class="camera-bar" role="group" aria-label="Rotate 3D view"><span>3D view</span><button data-camera="left" title="Rotate model left" aria-label="Rotate left">↶</button><button data-camera="right" title="Rotate model right" aria-label="Rotate right">↷</button><button data-camera="up" title="Look down from above" aria-label="Tilt up">↑</button><button data-camera="down" title="Look from below" aria-label="Tilt down">↓</button><button data-camera="reset" title="Return to the recommended angle">Reset view</button><small>Drag the drawing to rotate</small></div>'}
function redrawGuideCamera(){
 hideRemainingHover(); const art=$('assemblyGuide')?.querySelector('[data-guide-art]');if(!art||!sceneSelection)return;
 const id=sceneSelection;if(p.architecture.groups[id]&&guideMode==='architecture'){const i=saved.architectureStep[id];art.innerHTML=withGuideCamera(()=>architectureVisual(i));}
 else if(p.buildGuide.guides[id]&&guideMode){const i=guideIndex(id),f=visualFrames(id,i)[visualIndex(id,i)];art.innerHTML=withPieceScope(id,()=>withGuideCamera(()=>visualBodyGeometry(id,p.buildGuide.guides[id],i,f)));}
 else return;
 art.dataset.rotating='';for(const svg of art.querySelectorAll('svg')){svg.setCurrentTime?.(2);svg.pauseAnimations?.();}
}
$('panel').addEventListener('click',e=>{const c=e.target.closest('button[data-camera]')?.dataset.camera;if(!c)return;if(c==='reset')resetGuideCamera();else if(c==='left'||c==='right')guideCameraAngle=(guideCameraAngle+(c==='left'?-30:30))%360;else guideCameraTilt=Math.max(-100,Math.min(100,guideCameraTilt+(c==='up'?15:-15)));redrawGuideCamera()});
let cameraDrag=null;
$('panel').addEventListener('pointerdown',e=>{const art=e.target.closest?.('#assemblyGuide [data-guide-art]');if(!art||!e.target.closest('svg')||e.target.closest('button,[data-piece-ref]')||e.button!==0)return;cameraDrag={art,id:e.pointerId,x:e.clientX,y:e.clientY,angle:guideCameraAngle,tilt:guideCameraTilt};art.setPointerCapture?.(e.pointerId)});
$('panel').addEventListener('pointermove',e=>{const d=cameraDrag;if(!d||d.id!==e.pointerId)return;if(Math.abs(e.clientX-d.x)+Math.abs(e.clientY-d.y)<5)return;guideCameraAngle=(d.angle+(e.clientX-d.x)*.65)%360;guideCameraTilt=Math.max(-100,Math.min(100,d.tilt+(d.y-e.clientY)*.5));redrawGuideCamera()});
for(const name of ['pointerup','pointercancel','lostpointercapture'])$('panel').addEventListener(name,e=>{if(cameraDrag?.id===e.pointerId)cameraDrag=null});
let animationFocus=false;
function animationStage(title,controls=''){return '<div class="animation-stage '+(animationFocus?'is-focused':'')+'">'+controls+'<div class="animation-stage-head"><strong>'+esc(title)+'</strong><button data-animation-focus aria-pressed="'+animationFocus+'">'+(animationFocus?'Exit focus':'Focus · Fit on screen')+'</button></div>';}
function toggleAnimationFocus(){animationFocus=!animationFocus;rememberPlace();const el=$('panel').querySelector('.animation-stage');if(el){el.classList.toggle('is-focused',animationFocus);const b=el.querySelector('[data-animation-focus]');b.textContent=animationFocus?'Exit focus':'Focus · Fit on screen';b.setAttribute('aria-pressed',String(animationFocus));}}

// Canonical part lookup, with read-only assembly previews.
let catalogQuery='',catalogUnit='all',catalogKey='',catalogStep=-1,catalogAction=0,catalogAngle=-32;
function catalogItems(){
 return p.units.flatMap(u=>u.parts.map(v=>({uid:u.id,unit:u.name,status:u.status,v}))).concat(p.wallParts.map(v=>({uid:'M',unit:'Walls',status:'draft',v}))).map(a=>{const [id,name,w,h,t,note,stock]=a.v;return {...a,id,name,w,h,t:t??3,note,stock,key:a.uid+':'+id,retired:/superseded/i.test(name)}});
}
function catalogMatches(items,query,uid){
 const q=query.toLowerCase().trim(),terms=q.split(/\s+/).filter(Boolean),rank=a=>a.key.toLowerCase()===q?0:a.id.toLowerCase()===q?1:q&&a.id.toLowerCase().startsWith(q)?2:3;
 return items.filter(a=>uid==='all'||a.uid===uid).filter(a=>terms.every(t=>[a.key,a.id,a.unit,a.name,a.w+'x'+a.h,a.w+' × '+a.h,a.uid==='F'?'refrigerator freezer':a.uid==='O'?'stove range':a.uid==='D'?'drawer cabinet':a.uid==='E'?'outdoor shelf':a.uid==='T'?'table':a.uid==='W'?'wall shelf brackets':''].join(' ').toLowerCase().includes(t))).sort((a,b)=>rank(a)-rank(b)||a.unit.localeCompare(b.unit)||a.id.localeCompare(b.id,undefined,{numeric:true}));
}
function catalogResults(){
 const all=catalogItems(),hits=catalogMatches(all,catalogQuery,catalogUnit);
 if(catalogKey&&!hits.some(a=>a.key===catalogKey)){catalogKey='';catalogStep=-1;catalogAction=0}
 return '<p class="catalog-count" aria-live="polite">'+hits.length+' of '+all.length+' pieces</p>'+(hits.length?'<div class="catalog-results">'+hits.map(a=>'<button class="catalog-hit '+(a.key===catalogKey?'active':'')+'" data-catalog-piece="'+esc(a.key)+'" aria-pressed="'+(a.key===catalogKey)+'"><strong>'+esc(a.id)+'</strong><span>'+esc(a.name)+'</span><small>'+esc(a.unit)+' · '+a.w+' × '+a.h+' mm'+(a.retired?' · superseded':'')+'</small></button>').join('')+'</div>':'<p>No matches. Try an ID, furniture name or part name.</p>');
}
function catalogProjection(deg){
 return sceneProjection(deg);
}
function catalogGeometry(a){if(a.uid==='S'&&p.sink.frame.parts.includes(a.id))return assemblyShapes('S','sinkFrame').find(q=>q.key===a.id);return !a.retired&&p.buildGuide.guides[a.uid]?assemblyShapes(a.uid).find(q=>q.key===a.id):null}
function catalogContext(a,interactive=true){
 const controls=interactive?'<div class="controls"><button data-catalog-rotate="-45">↶ Rotate</button><button data-catalog-rotate="45">Rotate ↷</button></div>':'';
 if(a.uid==='S'&&p.sink.frame.parts.includes(a.id))return isoView(assemblyShapes('S','sinkFrame'),{selected:[a.id],title:'S4 frame · '+a.id,footer:'Retired old frame · do not cut',dimensioned:true});
 if(a.retired)return '<p class="notice">Old plan only. Do not cut or install this part.</p>';
 if(a.uid==='M'){
  // Use exactly the same installed geometry as the cutting and print previews.
  // A close view makes each rail visible; the optional full box shows its position.
  const frame=/^(GL|GB)[1-4]$/.test(a.id);
  const location=remainingLocation(a,catalogAngle+(frame&&a.id.startsWith('GL')?-30:0));
  if(!location.svg)return '<p>No exact installed location is recorded for this piece.</p>';
  const context=frame?pieceLocationSvg(finishShell(18,false).filter(q=>['base','floor','wall','frame','glass','trim'].includes(q.kind)),q=>q.kind==='frame'&&q.key===a.id&&q.owner===architectureObject(a.id),a.key,a.name+' in the miniature',catalogAngle):'';
  return location.svg+controls+(context?'<details class="catalog-frame-context"><summary>See '+esc(a.id)+' in the full box</summary>'+context+'</details>':'');
 }
 if(a.uid==='G')return '<p>Already-built garden bed. '+esc(a.name)+' is a historical draft piece; individual installed geometry is not verified. Do not dismantle or recut.</p>';
 const target=catalogGeometry(a);if(!target)return '<p>No individual installed geometry recorded.</p>';
 return remainingLocation(a,catalogAngle).svg+controls;
}
// Shared installed-piece view. Draw the selected part LAST, in its actual
// model position, so a rear upright or buried shelf never disappears.
function pieceLocationSvg(objects,selected,key,label,angle=-32){
 const P=catalogProjection(angle),{faces}=projectedScene(objects,P,(q,v,i)=>({highlight:selected(q),c:['#c68a43','#dfad66','#f0cd94'][i]}));
 const hit=faces.filter(f=>f.highlight);if(!hit.length)return '';
 const pts=faces.flatMap(f=>f.q),xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),scale=Math.min(254/Math.max(1,x1-x0),184/Math.max(1,y1-y0)),ox=180-(x0+x1)*scale/2,oy=123-(y0+y1)*scale/2;
 const xy=v=>[ox+v[0]*scale,oy+v[1]*scale],path=f=>f.q.map(v=>xy(v).join(',')).join(' '),hp=hit.flatMap(f=>f.q),center=xy([(Math.min(...hp.map(v=>v[0]))+Math.max(...hp.map(v=>v[0])))/2,(Math.min(...hp.map(v=>v[1]))+Math.max(...hp.map(v=>v[1])))/2]),lx=center[0]<180?56:304,id=key.split(':').at(-1),w=Math.max(52,Math.min(165,id.length*8+16)),labelX=Math.max(w/2+5,Math.min(355-w/2,lx));
 const art=faces.filter(f=>!f.highlight).map(f=>'<polygon points="'+path(f)+'" fill="#b6c6b7" fill-opacity=".11" stroke="#8ba096" stroke-opacity=".65" stroke-width=".65"/>').join('')+depthOrder(hit).map(f=>'<polygon data-catalog-highlight="'+esc(key)+'" data-location-part="'+esc(f.key)+'" points="'+path(f)+'" fill="'+f.c+'" stroke="#87551f" stroke-width="1.2"/>').join('');
 return '<svg class="catalog-context" viewBox="0 0 360 244" role="img" aria-label="'+esc(label)+'">'+art+'<path d="M'+center.join(' ')+' L'+labelX+' 25" stroke="#985c25" stroke-width="1.5" fill="none"/><circle cx="'+center[0]+'" cy="'+center[1]+'" r="2.6" fill="#985c25"/><rect x="'+(labelX-w/2)+'" y="14" width="'+w+'" height="22" rx="5" fill="#fff0ce" stroke="#985c25"/><text x="'+labelX+'" y="29" text-anchor="middle" font-size="'+Math.min(13,155/id.length)+'" font-weight="700" fill="#4b2a09">'+esc(id)+'</text></svg>';
}
function catalogBoards(a){
 const result=[],original=board;
 try{for(const [b,label] of boardTypes){board=b;const {out,sheets}=parts();for(const hit of out.filter(v=>v.key===a.key)){
 const sh=sheets[hit.sheet],name=b==='thinSmall'?'Small thin sheet '+(hit.sheet+1)+' · '+sh.name:b==='rework'?'Replacement scrap':b==='structure'?'Thick furniture · original cut':b==='walls'?'Thick wall sheet':label;
 result.push({b,name,hit,size:sheetSize(sh),all:out.filter(v=>v.sheet===hit.sheet)});
 }}}finally{board=original}
 return result;
}
function catalogBoardCards(a){
 const matches=catalogBoards(a);
 if(!matches.length)return '<p>'+esc(a.stock==='fitOnSite'?'Final size from the garden floor. Cut it from the To cut layout; cut each matching pair together.':a.stock==='plastic'?'Cut separately from clear PET/acetate; no wood sheet.':a.status==='existing'?'Already built; no active cutting board.':a.retired?'Superseded — no active cutting board.':'No board assignment available.')+'</p>';
 return '<div class="catalog-boards">'+matches.map(g=>{const [w,h]=g.size,q=g.hit,art='<rect width="'+w+'" height="'+h+'" fill="#f3e6ce" stroke="#94836b"/>'+g.all.map(v=>'<rect x="'+v.x+'" y="'+v.y+'" width="'+v.w+'" height="'+v.h+'" fill="'+(v.key===a.key?'#dbab61':'#dedad2')+'" stroke="'+(v.key===a.key?'#985c25':'#b9b4a8')+'" stroke-width="'+(v.key===a.key?1.4:.3)+'"/>').join('');
 return '<button class="object-board" data-catalog-board="'+esc(g.b)+'" data-catalog-sheet="'+q.sheet+'" data-catalog-target="'+esc(a.key)+'"><svg viewBox="-3 -3 '+(w+6)+' '+(h+6)+'" aria-label="Highlighted cutting-board location">'+art+'</svg><span><strong>'+esc(g.name)+'</strong><small>Row '+(q.r+1)+' · X '+q.x+'–'+rnd(q.x+q.w)+' · Y '+q.y+'–'+rnd(q.y+q.h)+' mm</small><small>'+esc(g.b==='structure'&&reworkKeys.has(a.key)?'Original damaged cut; use remake':isCut(q)?'Cut':'Not marked cut')+'</small><span class="object-open">Open exact cutting plan →</span></span></button>';
 }).join('')+'</div>';
}
function catalogRelated(a){
 if(a.uid==='M')return [];
 if(a.retired)return [];
 const steps=p.buildGuide.guides[a.uid]||[],door=a.uid==='O'&&/^G[1-5]$/.test(a.id)?'G4':a.id;
 return steps.map((s,i)=>({s,i,primary:s.parts.includes(a.id),catchStep:!!s.magnets&&(!s.doorPart||s.doorPart===door)&&!!p.magnets?.doors[a.uid]?.some(v=>v.part===door)})).filter(({s,primary,catchStep})=>primary||catchStep||(s.doorPart&&p.hinges.doors[a.uid]?.find(v=>v.part===s.doorPart)?.fixedParts?.includes(a.id))||(s.magnets&&p.magnets.doors[a.uid]?.some(v=>(!s.doorPart||s.doorPart===v.part)&&v.fixedPart===a.id))||(s.glue||[]).some(v=>v.piece===a.id)||(a.uid==='O'&&a.id==='H'&&s.parts.includes('F'))||(a.uid==='S'&&a.id==='S4'&&/sink opening|four-piece countertop/i.test(s.title)));
}
function catalogAssembly(a){
 if(a.uid==='M'&&a.retired)return '<p>Old plan only. Do not use this piece.</p><button data-architecture-open="facade">Open Finish today →</button>';
 if(a.uid==='M')return '<button data-architecture-open="'+esc(architectureObject(a.id))+'">Open wall / opening build guide →</button>';
 const related=catalogRelated(a),steps=p.buildGuide.guides[a.uid]||[];
 if(!related.length)return '<p>'+esc(a.retired?'Not used in current assembly.':a.status==='existing'?'Already assembled; no step-by-step guide recorded.':a.uid==='M'?'You can build the walls later.':'No matching assembly step recorded.')+'</p>';
 if(!related.some(v=>v.i===catalogStep)){catalogStep=(related.find(v=>v.primary)||related[0]).i;catalogAction=0}
 const s=steps[catalogStep],frames=visualFrames(a.uid,catalogStep);
 if(!frames.length)return '<p>'+esc(s.text)+'</p>';
 catalogAction=Math.max(0,Math.min(frames.length-1,catalogAction));const f=frames[catalogAction];
 const controls='<div class="assembly-controls"><button data-catalog-action="-1"'+whyIf(catalogAction===0,'This is the first action.')+'>← Back</button><button data-catalog-replay>↻ Replay</button><button data-catalog-restart title="Return to the first assembly step for this cutout">Start over</button><button data-catalog-action="1"'+whyIf(catalogAction===frames.length-1,'This is the last action.')+'>Next →</button><small>Action '+(catalogAction+1)+' / '+frames.length+'</small></div>';
 return '<label for="catalogStep">Assembly step <select id="catalogStep">'+related.map(({s,i,primary,catchStep})=>'<option value="'+i+'" '+(i===catalogStep?'selected':'')+'>Step '+(i+1)+' · '+esc(s.title)+(primary?'':catchStep?' (catch)':' (related)')+'</option>').join('')+'</select></label><p class="muted">Reference preview — does not change saved assembly position.</p>'+animationStage(a.unit+' · '+a.id+' · Step '+(catalogStep+1))+controls+'<div class="visual-player"><div class="visual-prompt"><strong>'+esc(f.title)+'</strong><small>'+esc(f.sub||'')+'</small></div>'+visualBody(a.uid,steps,catalogStep,f)+'</div><button class="primary" data-work-open="'+esc(a.uid+':'+catalogStep)+'">Open full step guide →</button></div><details class="cut-fold"><summary>Instructions &amp; where to put glue</summary><p>'+esc(s.text)+'</p>'+glueGuide(a.uid,s)+setupGuide(s)+aidGuide(s)+'</details>';
}
function catalogDetail(){
 const a=catalogItems().find(v=>v.key===catalogKey);if(!a)return '<p class="muted">Select a result to see exactly where it goes.</p>';
 const grain=p.grain?.[a.key],finish=p.finishes?.distressActions?.pieces[a.key],exposure=p.finishes?.faceSorting?.pieces[a.key],labels={distress:'DISTRESS',check:'CHECK FIT FIRST',optional:'OPTIONAL PAINT WEAR',later:'LATER',skip:'NO DISTRESS'},status=a.retired?'Superseded — do not use':a.status==='existing'?'Already built':a.stock==='plastic'?'Clear plastic':reworkKeys.has(a.key)?'Use sound replacement only':a.stock==='joinery'?'New 3 mm scrap support':a.status==='partial'?'Fridge partly assembled — inspect first':a.uid==='M'?'Walls · test without glue first':'Balsa';
 const q=catalogGeometry(a)||{key:a.id,x:0,y:0,z:0,size:[a.w,a.h,a.t],shape:'box'};
 return '<div class="catalog-detail-card">'+pieceButton(a)+(!a.retired?printBatchButton(a.key):'')+'<h3>'+esc(a.unit+' · '+a.id)+'</h3>'+(!a.retired?'<label class="catalog-availability">Availability <select data-work-availability="'+esc(a.key)+'">'+[['present','Have it'],['missing','Missing'],['unknown','Not checked']].map(([k,t])=>'<option value="'+k+'" '+(workAvailability(a.key)===k?'selected':'')+'>'+t+'</option>').join('')+'</select></label>':'')+'<div class="catalog-overview">'+dimensionThumbnail(q,catalogProjection(-32))+'<div><strong>'+esc(a.name)+'</strong><p>'+a.w+' × '+a.h+' × '+a.t+' mm · '+esc(status)+'</p>'+(grain?'<p><strong>Grain:</strong> '+esc(grain.axis==='x'?'along first dimension ('+a.w+' mm)':'along second dimension ('+a.h+' mm)')+' · '+esc(grain.priority)+'</p>':'')+(a.note?'<small>'+esc(a.note)+'</small>':'')+'</div></div><h3>Where it goes</h3><div id="catalogContext">'+catalogContext(a)+'</div><h3>Where to find the cutout</h3>'+catalogBoardCards(a)+'<details class="cut-fold"><summary>How it attaches</summary><div id="catalogAssembly">'+catalogAssembly(a)+'</div></details><details class="cut-fold"><summary>Distress, exposed faces &amp; paint</summary>'+(finish?'<p><strong>'+esc(labels[finish.action])+'</strong> · '+esc(finish.note)+'</p>':'')+(exposure?'<p><strong>'+esc(exposure.faces===2?'Both faces / four long faces exposed':exposure.faces===1?'One broad face exposed':'Neither broad face exposed')+'</strong> · '+esc(exposure.note)+'</p>':'')+'<p>'+esc(p.finishes?.paintFaces?.[a.key]||'Check actual exposed faces.')+'</p></details></div>';
}
function catalogPage(){
 const list=p.units.filter(u=>u.parts.length).map(u=>[u.id,u.name]).concat([['M','Walls']]);
 return '<h2>All pieces</h2><div class="catalog-search"><label for="catalogSearch">Search pieces</label><input id="catalogSearch" type="search" placeholder="e.g. B11, fridge, drawer front" value="'+esc(catalogQuery)+'" autocomplete="off"><label for="catalogUnit">Furniture <select id="catalogUnit"><option value="all">All furniture</option>'+list.map(([k,v])=>'<option value="'+esc(k)+'" '+(k===catalogUnit?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label></div><div class="catalog-layout"><div id="catalogResults">'+catalogResults()+'</div><div id="catalogDetail">'+catalogDetail()+'</div></div>';
}
function refreshCatalogResults(){
 const el=$('catalogResults');if(el)el.innerHTML=catalogResults();
 if($('catalogDetail')&&!catalogKey)$('catalogDetail').innerHTML=catalogDetail();
 // Filtering is not a navigation event. If it clears the selection, keep
 // the current history entry and breadcrumb consistent with the visible list.
 if(page==='pieces'&&globalThis.history?.state?.mb){
  const next=routeSnapshot();history.replaceState({...history.state,mb:next},'',routeHash(next.route));
  refreshBreadcrumbs();
 }
}
function selectCatalogPiece(key){
 // The scrollable results and its focused button must survive selection.
 catalogKey=key;catalogStep=-1;catalogAction=0;catalogAngle=-32;
 for(const hit of $('catalogResults').querySelectorAll('[data-catalog-piece]')){
  const active=hit.dataset.catalogPiece===key;hit.classList.toggle('active',active);hit.setAttribute('aria-pressed',String(active));
 }
 $('catalogDetail').innerHTML=catalogDetail();syncRoute();
 const crumb=document.querySelector('.breadcrumb-bar');if(crumb)crumb.outerHTML=breadcrumbs();
 if(typeof matchMedia==='function'&&matchMedia('(max-width: 720px)').matches)$('catalogDetail').scrollIntoView({block:'start'});
}
function catalogListView(){
 const list=$('catalogResults')?.querySelector('.catalog-results');
 return $('catalogSearch')?{query:$('catalogSearch').value,unit:$('catalogUnit').value,top:list?.scrollTop||0}:undefined;
}
function restoreCatalogList(view){
 const list=$('catalogResults')?.querySelector('.catalog-results');if(!list)return;
 if(view&&Number.isFinite(view.top)){list.scrollTop=view.top;return;}
 // Bookmarked direct links should show the selected result, not the top of the list.
 const hit=list.querySelector('.catalog-hit.active');if(!hit)return;
 const a=hit.getBoundingClientRect(),b=list.getBoundingClientRect();
 if(a.top<b.top||a.bottom>b.bottom)list.scrollTop+=a.top-b.top;
}

let distressFilter='distress';
function distressGuide(){
 const plan=p.finishes?.faceSorting,actionPlan=p.finishes?.distressActions;if(!plan||!actionPlan)return '<h2>Distress & sort</h2><p>No surface sorting plan available.</p>';
 const items=p.units.flatMap(u=>u.parts.map(v=>({uid:u.id,unit:u.name,status:u.status,v}))).concat(p.wallParts.map(v=>({uid:'M',unit:'Walls',status:'draft',v}))).map(a=>{const key=a.uid+':'+a.v[0],f=plan.pieces[key],d=actionPlan.pieces[key];return {...a,key,faces:f?.faces,exposure:f?.note,action:d?.action,distress:d?.note}});
 const names={distress:'DISTRESS',check:'CHECK FIT FIRST',optional:'OPTIONAL PAINT WEAR',later:'LATER',skip:'NO DISTRESS'};
 const filters=[['distress','Needs distressing'],['check','Check fit first'],['optional','Appliance wear'],['later','Walls later'],['skip','No distress'],['all','All pieces']];
 const shown=items.filter(a=>distressFilter==='all'||a.action===distressFilter);
 const renderItem=a=>{const [id,name,w,h,t]=a.v,retired=/superseded/i.test(name),plastic=a.v[6]==='plastic',marble=hasMarble({id:a.uid})&&id===a.uid+'4',status=retired?'Superseded — do not use':plastic?'Plastic':marble?'Marble':a.status==='existing'?'Already built':a.status==='deferred'?'Walls · test without glue first':reworkKeys.has(a.key)?'Use sound replacement only':'';
 return '<label class="distress-piece"><input type="checkbox" data-distress-sort="'+esc(a.key)+'" '+(saved.distressSorted[a.key]?'checked':'')+'><span><strong class="distress-action '+esc(a.action||'skip')+'">'+esc(names[a.action]||'UNCLASSIFIED')+'</strong><strong data-card-link="'+esc(a.key)+'">'+esc(id)+' · '+esc(name)+' ↗</strong><small>'+w+' × '+h+' × '+(t??3)+' mm'+(status?' · '+esc(status):'')+'</small><span>'+esc(a.distress||'Check project data')+'</span><small>Exposure: '+esc(a.exposure||'Unknown')+'</small></span></label>'};
 const sub=(n,title)=>{const subset=shown.filter(a=>a.faces===n),units=[...new Set(subset.map(a=>a.unit))];if(!subset.length)return '';
 return '<section class="face-subgroup"><h3>'+esc(title)+' · '+subset.length+' pieces</h3>'+units.map(name=>'<h4>'+esc(name)+'</h4><div class="distress-grid">'+subset.filter(a=>a.unit===name).map(renderItem).join('')+'</div>').join('')+'</section>'};
 const pile=(title,ns)=>{const subset=shown.filter(a=>ns.includes(a.faces)),count=subset.filter(a=>saved.distressSorted[a.key]).length;if(!subset.length)return '';return '<details class="distress-group" open><summary><strong>'+esc(title)+'</strong> <small data-distress-count>'+count+' / '+subset.length+' sorted</small></summary>'+ns.map(n=>sub(n,n===2?'Both broad faces / four long faces':n===1?'One broad face':'Neither broad face / edge-only / unused')).join('')+'</details>'};
 const missing=items.filter(a=>![0,1,2].includes(a.faces)||!names[a.action]);
 return '<h2>Distress & sort</h2><p><strong>Start here: Needs distressing.</strong> Pull these wood pieces aside. Follow the bold action and surface instruction on each card; the two piles describe exposure, not how many faces must be distressed.</p>'+buttons(filters.map(([k,t])=>[k,t+' ('+items.filter(a=>k==='all'||a.action===k).length+')']),'distressFilter',distressFilter)+'<p class="sheet-meta">'+shown.length+' of '+items.length+' unique model cutout IDs · '+shown.filter(a=>a.action==='distress').length+' recommended for distressing in this view.</p><p class="notice">Keep glue, hinge, magnet, glazing, and sliding surfaces smooth and bare. Use light marks on balsa; do not carve marble, plastic or appliance surfaces.</p>'+(missing.length?'<p class="notice">Unclassified: '+missing.map(a=>esc(a.key)).join(', ')+'</p>':'')+pile('Pile 1 — Both sides exposed',[2])+pile('Pile 2 — One side or neither exposed',[1,0])+'<details class="distress-group"><summary>Exposure rules & temporary jigs</summary><p>'+esc(plan.definition)+'</p><p>'+esc(actionPlan.definition)+'</p><p>Replacement legs/uprights share their original IDs; hardware is not a cutout. Never distress temporary jigs: '+p.buildGuide.jigs.parts.map(v=>esc(v[0])).join(' · ')+'</p></details><p class="muted">All pieces shows the complete non-overlapping inventory. Sorting checks save independently of cutting and building progress.</p>';
}
function prepItems(id){
 const u=by(id),guides=p.buildGuide.guides[id]||[],meta=p.buildGuide.prep[id]||{},out=[];
 for(const v of u.parts){const [key,name,w,h,t]=v;if(/superseded/i.test(name)||id==='S'&&key==='S4')continue;
 out.push({key,name,w,h,t:t??3,group:v[6]==='joinery'?'New support · 3 mm scrap':id==='F'?'Existing fridge pieces · inspect first':v[6]==='plastic'?'Clear plastic':'Permanent wood pieces',shape:id==='W'&&/^WB/.test(key)?'triangle':id==='E'&&/^ES/.test(key)?'notch':'rect',note:v[6]==='sinkUpgrade'?v[5]:v[6]==='joinery'?v[5]:v[6]==='plastic'?'Not wood':id==='W'&&/^WB/.test(key)?'9 × 9 blank · cut diagonal':''});}
 for(const h of p.hardware?.[id]||[])out.push({key:h.id,name:h.name,w:h.w,h:h.h,group:'Hardware · proposed sizes',shape:h.kind,note:'Fits '+h.target});
 for(const door of p.hinges.doors[id]||[]){
 out.push({key:'Tape-'+door.part,name:'2 fabric tape tabs · '+door.part,w:door.tab[0],h:door.tab[1],group:'Hinges & magnetic catches',shape:'tape',note:'Fixed: '+door.fixedParts.join(' / ')+' · test actual tape'});
 out.push({key:'Magnets-'+door.part,name:'Magnet + staple contact · '+door.part,group:'Hinges & magnetic catches',shape:'magnets',note:'Fixed: '+(p.magnets.doors[id]||[]).find(v=>v.part===door.part)?.fixedPart+' · test thickness and pull'});
 }
 for(const [uid,key] of meta.borrow||[]){const v=by(uid).parts.find(v=>v[0]===key);if(v)out.push({key:uid+':'+key,name:'Borrow from '+by(uid).name,w:v[2],h:v[3],t:v[4]??3,group:'Temporary guides · never glue',shape:'rect',note:'Return after use'});}
 const aids=new Set(guides.flatMap(s=>s.aids?.ids||[]));if((p.hinges.doors[id]||[]).length)aids.add('J01');if(id==='W')aids.add('J27');
 for(const v of p.buildGuide.jigs.parts.filter(v=>aids.has(v[0])))out.push({key:v[0],name:v[1]+' · '+(v[0]==='J20'&&id==='R'?1:v[4])+' needed',w:v[0]==='J01'?null:v[2],h:v[0]==='J01'?null:v[3],group:'Temporary guides · never glue',shape:'rect',note:v[0]==='J20'?'Existing blocks; 20 mm height only; no cutting':id==='O'&&v[0]==='J09'?'Fallback only':v[0]==='J01'?'Paper/card only · use existing thickness or fold; no narrow cuts':'Reuse scrap/card'});
 if(id==='AC')out.push({key:'chairTemplate',name:'Matching paper side-profile and 1 mm card gap shim',group:'Temporary guides · never glue',shape:'rect',note:'Reuse the same mirrored profile; no narrow wood cuts.'});
 if(id==='S'){out.push({key:'SC1',name:'Air-dry clay, compatible sealer and white finish',group:'Basin materials · not wood',shape:'basin',note:'Thin liner only · test scrap, dry fully.'},{key:'SN-gauges',name:'Two equal-height supports',w:14,h:14,group:'Temporary guides · never glue',shape:'rect',note:'14 mm (9/16 in) tall; use scrap or folded card. Remove after glue sets.'});}
 return out;
}
function prepShape(v){
 const w=v.w||12,h=v.h||12,sc=Math.min(76/w,50/h),W=w*sc,H=h*sc,x=50-W/2,y=31-H/2,blue=v.group.startsWith('Temporary'),fill=blue?'#91bad0':v.shape==='tape'?'#8fbcce':'#e7c38d';let art='';
 if(v.shape==='triangle')art='<path d="M'+x+' '+y+' H'+(x+W)+' V'+(y+H)+' Z" fill="'+fill+'" stroke="#92744e"/><path d="M'+x+' '+y+' V'+(y+H)+' H'+(x+W)+'" fill="none" stroke="#92744e" stroke-dasharray="3 2"/>';
 else if(v.shape==='notch'){const n=3*sc;art='<path d="M'+(x+n)+' '+y+' H'+(x+W-n)+' v'+n+' h'+n+' V'+(y+H-n)+' h-'+n+' v'+n+' H'+(x+n)+' v-'+n+' h-'+n+' V'+(y+n)+' h'+n+' Z" fill="'+fill+'" stroke="#92744e"/>';}
 else if(v.shape==='magnets')art='<ellipse cx="39" cy="31" rx="12" ry="9" fill="#9baab1" stroke="#526674"/><ellipse cx="62" cy="31" rx="12" ry="9" fill="#b8c5cc" stroke="#526674"/>';
 else if(v.shape==='knob'||v.shape==='burner')art='<ellipse cx="50" cy="31" rx="'+(W/2)+'" ry="'+(H/2)+'" fill="#778791" stroke="#526674"/>';
 else if(v.shape==='handleH'||v.shape==='handleV')art='<rect x="'+x+'" y="'+y+'" width="'+W+'" height="'+H+'" rx="2" fill="#8d9da5" stroke="#526674"/>';
 else if(v.shape==='sinkpipe')art='<path d="M64 10V45H38V32" stroke="#748a95" stroke-width="8" fill="none" stroke-linejoin="round"/><circle cx="64" cy="10" r="7" fill="#9baab1" stroke="#526674"/>';
 else if(v.shape==='faucet')art='<path d="M38 52V17Q38 9 46 9H70V20" fill="none" stroke="#748a95" stroke-width="5" stroke-linejoin="round"/><rect x="31" y="52" width="15" height="5" rx="1" fill="#a8b8c1" stroke="#526674"/>'; 
 else if(v.shape==='basin')art='<rect x="16" y="15" width="68" height="38" rx="6" fill="#b7cdd5" stroke="#526674"/><rect x="22" y="21" width="56" height="26" rx="8" fill="#e3edf0" stroke="#526674"/><path d="M50 19 V9 H60 V15" fill="none" stroke="#526674" stroke-width="3"/>';
 else art='<rect x="'+x+'" y="'+y+'" width="'+W+'" height="'+H+'" fill="'+(v.group==='Clear plastic'?'#c2e1e9':fill)+'" stroke="#92744e" stroke-width=".8"/>';
 return '<svg viewBox="0 0 100 64" role="img" aria-label="'+esc(v.key+' '+v.name)+'">'+art+'</svg>';
}
function prepGuide(id,open){
 const items=prepItems(id),meta=p.buildGuide.prep[id]||{},groups=[...new Set(items.map(v=>v.group))],key=id+':',count=items.filter(v=>saved.collected[key+v.key]).length;
 return '<details class="prep-guide" '+(open?'open':'')+'><summary><strong data-prep-count="'+esc(id)+'">Gather pieces · '+count+' / '+items.length+'</strong></summary><p>Check as you collect. Already installed counts as collected. Sizes in mm.</p>'+groups.map(group=>'<h4>'+esc(group)+'</h4><div class="prep-grid">'+items.filter(v=>v.group===group).map(v=>'<label class="prep-piece" data-prep-piece="'+esc(v.key)+'"><input type="checkbox" data-collect="'+esc(key+v.key)+'" '+(saved.collected[key+v.key]?'checked':'')+'>'+prepShape(v)+(findItem(id+':'+v.key)?'<strong data-card-link="'+esc(id+':'+v.key)+'">'+esc(v.key)+' ↗</strong>':'<strong>'+esc(v.key)+'</strong>')+'<span>'+esc(v.name)+'</span>'+(v.w?'<small>'+v.w+' × '+v.h+' mm'+(v.t?' · '+v.t+' thick':'')+'</small>':'')+(v.note?'<small>'+esc(v.note)+'</small>':'')+'</label>').join('')+'</div>').join('')+(meta.extras||[]).map(v=>'<p class="cut-hint">'+esc(v)+'</p>').join('')+'<p><small>Also: glue, toothpick, flat surface, corner clamps and scrap card. Gathering checks are separate from cutting/build progress.</small></p></details>';
}
// Physical work records are independent of animation playback.
let workFilter='available';
const workReasons={piece:'Missing piece(s)',aid:'Missing spacer / tool / substitute',cure:'Waiting for glue to cure',later:'Prefer to do later',fit:'Fit / design issue'};
const workLabels={ready:'Ready',check:'Check supplies',blocked:'Blocked',partial:'B6 only',deferred:'Deferred',done:'Completed'};
const workRule=key=>p.adaptiveBuild.rules[key];
const workRecord=key=>saved.work.steps[key]||{};
function workRecordEdit(key){return saved.work.steps[key]??={}}
function workDone(key){const r=workRecord(key),rule=workRule(key);if(rule.hardBlock)return false;if(r.done!==undefined)return r.done===true;return !rule.partial&&!!saved.done[key.split(':')[0]]}
function workPiece(key){
 const [uid,id]=key.split(':'),u=by(uid),v=u?.parts.find(v=>v[0]===id),hardware=(p.hardware?.[uid]||[]).find(v=>v.id===id);
 return {key,uid,id,name:v?.[1]||hardware?.name||(id==='SC1'?'Air-dry clay, compatible sealer and white paint':id==='Basin'?'Actual sink basin':id.startsWith('Tape-')?'Fabric hinge tabs · '+id.slice(5):id.startsWith('Magnets-')?'Magnet + staple · '+id.slice(8):id),v,u};
}
function workAvailability(key){
 const value=saved.work.availability[key];if(value==='present'||value==='missing'||value==='unknown')return value;
 const {v,u,id}=workPiece(key);
 if(reworkKeys.has(key)&&!saved.rework[key])return 'unknown';
 if(saved.collected[key])return 'present';
 if(v&&u&&isCut({key,u,id}))return 'present';
 return 'unknown';
}
function workStatus(key){
 const rule=workRule(key),r=workRecord(key);
 const deps=rule.requires.filter(k=>!workDone(k)&&!(rule.acceptPartial?.includes(k)&&workRecord(k).partial));
 const omitted=rule.pieces.filter(k=>saved.remainingNotUsing?.[k]);
 const missing=rule.pieces.filter(k=>!omitted.includes(k)&&workAvailability(k)==='missing'),unknown=rule.pieces.filter(k=>!omitted.includes(k)&&workAvailability(k)==='unknown');
 const aids=rule.aids.filter(k=>!r.aids?.[k]);
 const base=workDone(key)?'done':rule.hardBlock?'blocked':rule.partial&&r.partial?'partial':deps.length||missing.length||omitted.length?'blocked':unknown.length||aids.length?'check':rule.partial?'partial':'ready';
 return {key,rule,r,deps,missing,unknown,omitted,aids,base,status:base==='done'?'done':r.deferred||rule.partial&&r.partial?'deferred':base};
}
function workAll(){return p.buildGuide.order.flatMap(id=>p.buildGuide.guides[id].map((s,i)=>workStatus(id+':'+i)))}
function workStepName(key){const [id,i]=key.split(':');return by(id).name+' · '+(Number(i)+1)+'. '+workRule(key).title}
function workDependents(key){return Object.keys(p.adaptiveBuild.rules).filter(k=>workRule(k).requires.includes(key)&&!workDone(k))}
function workNext(key){
 const [uid,i]=key.split(':'),current=Number(i);
 const all=workAll().filter(v=>v.key!==key&&!v.r.deferred&&!(v.base==='partial'&&v.r.partial)&&['ready','check','partial'].includes(v.base));
 const rank=v=>v.base==='ready'||v.base==='partial'?0:1;
 return all.sort((a,b)=>rank(a)-rank(b)||Number(b.key.startsWith(uid+':'))-Number(a.key.startsWith(uid+':'))||Number(Number(b.key.split(':')[1])>current)-Number(Number(a.key.split(':')[1])>current))[0]?.key;
}
function workStatusText(s){
 if(s.base==='done')return 'Recorded as physically completed.';
 if(s.rule.partial&&s.r.partial)return 'B6 recorded as finished. B7/B8 still blocked by unconfirmed fixed jambs.';
 const chunks=[];if(s.rule.hardBlock)chunks.push(s.rule.hardBlock);
 if(s.deps.length)chunks.push('Needs '+s.deps.map(workStepName).join('; ')+' first.');
 if(s.omitted?.length)chunks.push('Not using: '+s.omitted.map(k=>workPiece(k).id+' — '+saved.remainingNotUsing[k].reason).join('; ')+'. Review this step before glue.');
 if(s.missing.length)chunks.push('Missing: '+s.missing.map(k=>workPiece(k).id).join(', ')+'.');
 if(s.unknown.length)chunks.push('Confirm you have: '+s.unknown.map(k=>workPiece(k).id).join(', ')+'.');
 if(s.aids.length)chunks.push('Check '+s.aids.map(k=>p.adaptiveBuild.aids[k].name).join(', ')+'.');
 if(s.rule.partial)chunks.push(s.rule.partial+(s.r.partial?' B6 work recorded; remaining doors stay deferred.':''));
 if(s.r.deferred)chunks.unshift('Deferred: '+(workReasons[s.r.deferred]||s.r.deferred)+'.'+(['ready','partial'].includes(s.base)?' Ready to resume.':''));
 return chunks.join(' ')||'Supplies and earlier work confirmed. Dry-fit before glue.';
}
function workAidDetails(k,stepKey){
 const a=p.adaptiveBuild.aids[k],checked=workRecord(stepKey).aids?.[k];
 return '<details class="work-aid" data-work-section="aid-'+esc(k)+'"><summary><label><input type="checkbox" data-work-aid="'+esc(stepKey)+'" data-aid-key="'+esc(k)+'" '+(checked?'checked':'')+'> '+esc(a.name)+'</label><span class="muted">Why / substitute</span></summary><p><strong>Why:</strong> '+esc(a.why)+'</p><p><strong>Instead:</strong> '+esc(a.instead)+'</p></details>';
}
function workPanel(id,i){
 const key=id+':'+i,s=workStatus(key),r=s.rule,rec=s.r,next=workNext(key),deps=workDependents(key);
 const availableCount=r.pieces.filter(k=>workAvailability(k)==='present').length;
 const labels={present:'Have it',missing:'Missing',unknown:'Not checked'};
 const pieces=r.pieces.map(k=>{const v=workPiece(k),state=workAvailability(k);return '<div class="work-piece"><span><strong>'+esc(v.id)+'</strong> · '+esc(v.name)+'</span><select data-work-availability="'+esc(k)+'" aria-label="'+esc(v.id+' availability')+'">'+Object.entries(labels).map(([v,t])=>'<option value="'+v+'" '+(v===state?'selected':'')+'>'+t+'</option>').join('')+'</select></div>'}).join('');
 const canComplete=s.base==='ready'&&!rec.deferred,canPartial=s.base==='partial'&&!rec.partial&&!rec.deferred;
 const action=r.hardBlock?'':s.rule.partial&&rec.partial?'<button data-work-undo-partial="'+esc(key)+'">Undo B6 record</button>':s.base==='done'?'<button data-work-undo="'+esc(key)+'">Undo completion</button>':canComplete?'<button class="active" data-work-complete="'+esc(key)+'">Step done ✓</button>':canPartial?'<button class="active" data-work-partial="'+esc(key)+'">B6 only done ✓</button>':!r.partial?'<button data-work-record="'+esc(key)+'" title="Only record work that is already physically completed and cured">Already done?</button>':'<button data-work-record-partial="'+esc(key)+'">Already finished B6?</button>';
 return '<section class="work-panel '+esc(s.base)+'"><div class="work-summary"><strong>'+esc(workLabels[s.status])+'</strong><span>'+esc(workStatusText(s))+'</span></div>'+(s.base==='done'?'':'<details class="work-check" data-work-section="supplies" '+(s.base==='blocked'?'open':'')+'><summary>Supplies '+availableCount+'/'+r.pieces.length+' · positioning aids '+(r.aids.length-s.aids.length)+'/'+r.aids.length+'</summary>'+(r.pieces.length?'<div class="work-quick"><button data-work-have-all="'+esc(key)+'">I have all these pieces</button></div>'+pieces:'')+r.aids.map(k=>workAidDetails(k,key)).join('')+(r.aids.length?'<small>Check each aid when you have it or a safe substitute and have verified the fit. No need to cut a dedicated jig.</small><button data-work-aids-all="'+esc(key)+'" title="Confirm only after checking each aid or substitute">All aids ready</button>':'')+'</details><details class="work-check" data-work-section="defer"><summary>Can I skip this?</summary><p>'+esc(r.defer)+'</p>'+(deps.length?'<p><strong>Would block:</strong> '+esc(deps.map(workStepName).join('; '))+'</p>':'<p>No unfinished step directly depends on this operation.</p>')+'</details>')+'<div class="work-quick">'+action+(s.base!=='done'&&!rec.partial?(rec.deferred?'<button data-work-resume="'+esc(key)+'">Resume deferred step</button>':'<select data-work-reason="'+esc(key)+'" aria-label="Reason to defer">'+Object.entries(workReasons).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select><button data-work-defer="'+esc(key)+'">Skip / save for later</button>'):'')+(next?'<button data-work-open="'+esc(next)+'">Next available →</button>':'')+'<button data-work-queue>Work queue</button></div>'+(s.base==='blocked'||s.base==='check'||rec.deferred?'<small class="work-warning">Reference only until required parts, aids and earlier work are confirmed. Do not glue yet.</small>':s.rule.partial?'<small class="work-warning">B6 only. Never glue B7/B8 until fixed jambs are verified.</small>':'')+(r.defer.includes('bench')&&s.base==='ready'?'<small>'+esc(r.defer)+'</small>':'')+'</section>';
}
function workQueue(){
 const all=workAll(),active=all.filter(s=>s.base!=='done');
 const available=active.filter(s=>!s.r.deferred&&!(s.base==='partial'&&s.r.partial)&&['ready','check','partial'].includes(s.base));
 const deferred=active.filter(s=>s.r.deferred||s.base==='partial'&&s.r.partial);
 const blocked=active.filter(s=>!s.r.deferred&&s.base==='blocked');
 const done=all.filter(s=>s.base==='done');
 const lists={available,deferred,blocked,done,all},hits=lists[workFilter]||available;
 const stats=[['available','Do now / check supplies'],['deferred','Deferred'],['blocked','Blocked'],['done','Completed'],['all','All steps']];
 const groups=[...new Set(hits.map(s=>s.key.split(':')[0]))];
 return '<h2>What can I do now?</h2><p>Build around missing pieces, not around the animation order. Confirm actual supplies and cured joints. Missing pieces and skipped steps stay saved here.</p>'+buttons(stats.map(([k,t])=>[k,t+' ('+lists[k].length+')']),'workFilter',workFilter)+'<p class="muted">“Check supplies” means prerequisites are recorded but parts or aids still need confirmation. “Ready” means recorded requirements are met; always dry-fit.</p>'+(hits.length?groups.map(id=>'<details class="work-group" '+(workFilter==='available'||workFilter==='deferred'?'open':'')+'><summary><strong>'+esc(by(id).name)+'</strong> · '+hits.filter(s=>s.key.startsWith(id+':')).length+' steps</summary>'+hits.filter(s=>s.key.startsWith(id+':')).sort((a,b)=>Number(a.base!=='ready')-Number(b.base!=='ready')).map(s=>'<div class="work-row"><div><strong>'+esc((Number(s.key.split(':')[1])+1)+'. '+s.rule.title)+'</strong><span class="work-state '+esc(s.base)+'">'+esc(s.r.partial&&s.base==='partial'?'B6 done · B7/B8 waiting':workLabels[s.status])+'</span><small>'+esc(workStatusText(s))+'</small></div><button data-work-open="'+esc(s.key)+'">Open →</button></div>').join('')+'</details>').join(''):'<p>No steps in this view.</p>')+'<details class="work-group"><summary><strong>Missing pieces across all furniture</strong> · '+Object.keys(saved.work.availability).filter(k=>saved.work.availability[k]==='missing').length+'</summary>'+Object.keys(saved.work.availability).filter(k=>saved.work.availability[k]==='missing').map(k=>'<div class="work-piece"><span>'+esc(by(k.split(':')[0])?.name+' · '+workPiece(k).id)+'</span><button data-work-found="'+esc(k)+'">Found it ✓</button></div>').join('')+'</details>';
}
function actionableGuideStep(id,i){if(!p.buildGuide.guides[id]?.[i])return false;const s=workStatus(id+':'+i);return !s.r.deferred&&!s.r.partial&&['ready','check','partial'].includes(s.base)}
function nextFurnitureStep(id){const steps=p.buildGuide.guides[id]||[],current=guideIndex(id);return actionableGuideStep(id,current)?current:steps.findIndex((_,i)=>actionableGuideStep(id,i))}
// Physical eligibility drives recommendations, never the order of pages in the instructions.
function adjacentGuideStep(id,i,delta){const j=i+delta;return p.buildGuide.guides[id]?.[j]?j:undefined;}
function guideStepSelect(id,current){
 const options=p.buildGuide.guides[id].map((s,i)=>{const st=workStatus(id+':'+i),tag=st.base==='done'?' · done':st.r.deferred?' · saved for later':st.base==='blocked'?' · waiting':st.base==='check'?' · check supplies':'';return '<option value="'+i+'" '+(i===current?'selected':'')+'>'+esc((i+1)+'. '+s.title+tag)+'</option>'}).join('');
 return '<label class="guide-step-select">All steps <select data-guide-jump aria-label="Go to a step">'+options+'</select></label>';
}
function goGuideStep(id,i,phase=0){
 if(!p.buildGuide.guides[id]?.[i])return;resetGuideCamera();
 saved.assemblySteps[id]=i;saved.visualPhase[id]={step:i,phase};
 guideMode=workDone(id+':'+i)?'reference':'active';save();refreshAssembly(true);
}
function workOpen(key,keepFrame=false){
 resetGuideCamera();const [uid,i]=key.split(':');sceneSelection=uid;page='full';animationFocus=false;guideMode=workDone(key)?'reference':'active';const same=guideIndex(uid)===Number(i);saved.assemblySteps[uid]=Number(i);if(!keepFrame||!same)saved.visualPhase[uid]={step:Number(i),phase:0};save();render();window.scrollTo(0,0);
}
function returnToChecklist(){guideMode='';animationFocus=false;render();window.scrollTo(0,0)}
function workRefresh(){
 if(page==='full'&&guideMode==='reference'&&!workDone(sceneSelection+':'+guideIndex(sceneSelection)))guideMode='active';
 if(page==='full'&&guideMode==='active'&&p.buildGuide.guides[sceneSelection]){const s=workStatus(sceneSelection+':'+guideIndex(sceneSelection));if(s.base==='done'){returnToChecklist();return;}}
 if(page==='full'&&sceneSelection)syncDesk();
 if(page==='full'&&sceneSelection){const prior=$('assemblyGuide'),open=new Map([...(prior?.querySelectorAll('[data-work-section]')||[])].map(e=>[e.dataset.workSection,e.open]));refreshAssembly();for(const el of $('assemblyGuide')?.querySelectorAll('[data-work-section]')||[]){if(open.has(el.dataset.workSection))el.open=open.get(el.dataset.workSection);}}else if(page==='pieces'){const el=$('catalogDetail');if(el)el.innerHTML=catalogDetail()}else if(page==='progress')refreshProgressChecklist();else render();
}
function workDefer(key,reason){const r=workRecordEdit(key);r.deferred=reason;save()}
function workComplete(key,retrospective=false){
 const s=workStatus(key);if(s.rule.hardBlock||s.rule.partial||(!retrospective&&(s.base!=='ready'||s.r.deferred)))return false;
 const r=workRecordEdit(key);r.done=true;delete r.deferred;save();return true;
}
function workFurnitureDone(id){return p.buildGuide.guides[id].every((s,i)=>workRule(id+':'+i).prepOnly||workDone(id+':'+i))}
function unitBuilt(id){return by(id)?.status==='existing'||(p.buildGuide.guides[id]?workFurnitureDone(id):!!saved.done[id])}
function sceneProgress(id){if(p.architecture.groups[id]){const ids=architectureIndices(id).filter(i=>id==='roof'||!p.architecture.steps[i].optional),count=ids.filter(i=>saved.architectureDone?.[i]).length;return {done:ids.length>0&&count===ids.length,count,total:ids.length,text:ids.length&&count===ids.length?'✓ Done':count+'/'+ids.length}}const steps=p.buildGuide.guides[id];if(!steps)return {done:unitBuilt(id),count:0,text:unitBuilt(id)?'✓':''};const required=steps.map((_,i)=>i).filter(i=>!workRule(id+':'+i).prepOnly),count=required.filter(i=>workDone(id+':'+i)).length,done=unitBuilt(id);return {done,count,total:required.length,text:done?'✓ Done':count+'/'+required.length};}
function unpackLegacyDone(id){if(!saved.done[id])return;for(const [i] of p.buildGuide.guides[id].entries()){const k=id+':'+i,r=workRecordEdit(k);if(r.done===undefined&&!workRule(k).hardBlock&&!workRule(k).partial)r.done=true;}delete saved.done[id];}
function recordChecklistStep(key,value){const rule=workRule(key);if(!rule||value==='done'&&(rule.hardBlock||rule.partial))return false;unpackLegacyDone(key.split(':')[0]);const r=workRecordEdit(key);r.done=value==='done';delete r.deferred;if(value!=='done'&&value!=='not-done')r.deferred=value;if(value==='not-done'&&rule.partial)delete r.partial;save();return true;}

function assemblyGuide(id){
 if(p.architecture.groups[id])return architectureGuide(id);
 if(!by(id))return '';
 const steps=p.buildGuide?.guides[id];if(!steps)return prepGuide(id,true);
 const i=guideIndex(id),step=steps[i],frames=visualFrames(id,i),n=visualIndex(id,i),f=frames[n],finalAction=n===frames.length-1,last=finalAction&&adjacentGuideStep(id,i,1)===undefined,c=stepCoach(id,i);
 const map=new Map([...by(id).parts,...(p.hardware?.[id]||[]).map(v=>[v.id,v.name,v.w,v.h])].map(v=>[v[0],v]));
 const shortPieces=step.parts.map(k=>{const v=map.get(k);return '<span><b>'+esc(k+' · '+workPiece(id+':'+k).name)+'</b> '+(v&&k!=='SP1'&&v[2]!=null&&v[3]!=null?v[2]+' × '+v[3]+' mm ('+inch16(v[2])+' × '+inch16(v[3])+')':'')+'</span>'}).join('');
 const status=workStatus(id+':'+i),waiting=status.base!=='done'&&(status.base==='blocked'||status.base==='check'||status.r.deferred),warning='';
 const controls='<div class="assembly-controls stable-nav"><button data-visual-step="-1"'+whyIf(n===0&&i===0,'This is the first action of the first step.')+'>← Back</button><button class="quiet" data-assembly-replay title="Replay the current movement">↻ Replay</button><button class="quiet" data-assembly-restart title="Replay this step from the beginning">Start over</button><button class="primary" data-visual-step="1">'+(last?'Checklist →':'Next →')+'</button></div>';
 const actionStatus=status.base==='done'?'✓ Done':status.r.deferred?'Saved for later':status.base==='blocked'?'Waiting':status.base==='check'?'Check supplies':'Not done';
 return '<div class="assembly-guide redesigned-guide" id="assemblyGuide"><div class="assembly-header"><button class="quiet" data-guide-back>← '+esc(by(id).name)+' checklist</button><small>Step '+(i+1)+' of '+steps.length+(frames.length>1?' · Action '+(n+1)+' of '+frames.length:'')+'</small></div>'+guideStepSelect(id,i)+'<div class="guide-progress-line"><b class="status-tag '+esc(status.base)+'">'+esc(actionStatus)+'</b>'+progressMeter(id)+'</div><div class="animation-stage '+(animationFocus?'is-focused':'')+'">'+controls+'<div class="guide-task"><div><h2>'+esc(step.title)+'</h2>'+(c.why?'<p class="guide-why">'+esc(c.why)+'</p>':'')+'</div><button class="quiet" data-animation-focus aria-pressed="'+animationFocus+'">'+(animationFocus?'Exit focus':'Focus view')+'</button></div>'+warning+blockers(status)+
 '<div class="guide-workspace"><div class="guide-visual"><div class="visual-player" data-phase="'+esc(f.kind)+'"><div class="visual-prompt"><strong>'+esc(f.title)+'</strong>'+(f.sub?'<small>'+pieceText(f.sub,id)+'</small>':'')+'</div>'+cameraControls()+visualBody(id,steps,i,f)+(f.kind==='glue'?'<div class="visual-key"><span class="key-red"></span> Glue only red</div>':'')+'</div>'+
 '<div class="visual-tools"><label class="visual-label-toggle"><input type="checkbox" id="assemblyAllIds" '+(saved.assemblyAllIds?'checked':'')+'> Show all piece labels</label>'+(frames.length>1?'<div class="visual-dots" aria-label="Actions in this step">'+frames.map((v,k)=>'<button data-visual-jump="'+k+'" aria-label="'+esc(v.title)+'" title="'+esc(v.title)+'" '+(k===n?'aria-current="step" class="active"':'')+'>'+(k+1)+'</button>').join('')+'</div>':'')+'</div>'+
 '</div><aside class="guide-side">'+fitCoach(c)+pieceLinks(id,step,f)+guideCheckRow(id,i,status,step,c)+'</aside></div>'+
 '<details class="guide-result" '+(finalAction?'open':'')+'><summary>What it looks like when finished</summary>'+resultPreview(id,i)+'</details>'+
 '<details class="cut-fold" data-work-section="step-work"><summary>Supplies, step status &amp; skip options</summary>'+workPanel(id,i)+'</details>'+
 '<details class="cut-fold"><summary>Full instructions, exact sizes &amp; glue details</summary><p>'+pieceText(step.text,id)+'</p>'+glueGuide(id,step)+setupGuide(step)+aidGuide(step)+gluePracticeGuide()+'<div class="assembly-pieces">'+shortPieces+'</div><details class="cut-fold"><summary>Reusable bench setup</summary><p>'+esc(p.buildGuide.bench)+'</p></details>'+hingeGuide(id,false)+magnetGuide(id,false)+'</details>'+
 '<p class="guide-nav-note">'+(last?'End of the guide. Checklist shows what is left to build.':'Back and Next only show instructions. Check off a step after the physical work.')+'</p></div></div>';
}
function restartAssembly(id){if(!p.buildGuide.guides[id]?.length)return;resetGuideCamera(); const i=guideIndex(id);saved.visualPhase[id]={step:i,phase:0};save();refreshAssembly();}
function refreshAssembly(keepNav=false){hideRemainingHover();
 const g=$('assemblyGuide');if(!g)return;
 const nav=g.querySelector('[data-visual-step="1"]'),oldTop=nav?.getBoundingClientRect().top;
 const active=g.contains(document.activeElement)?document.activeElement:null,step=active?.dataset.visualStep;
 g.outerHTML=assemblyGuide(sceneSelection);
 if(page==='full'&&guideMode&&(p.buildGuide.guides[sceneSelection]||p.architecture.groups[sceneSelection])){syncRoute();const crumb=document.querySelector('.breadcrumb-bar');if(crumb)crumb.outerHTML=breadcrumbs();}
 const next=$('assemblyGuide')?.querySelector('[data-visual-step="1"]');
 if(keepNav&&next&&Number.isFinite(oldTop)&&!animationFocus){
  const delta=next.getBoundingClientRect().top-oldTop;if(Math.abs(delta)>.5)window.scrollBy({top:delta,behavior:'instant'});
 }
 if(keepNav&&step!==undefined){const button=$('assemblyGuide')?.querySelector('[data-visual-step="'+step+'"]');if(button&&button.getAttribute('aria-disabled')!=='true')button.focus({preventScroll:true});}
}
function objectDetails(){
 if(!sceneSelection)return '';
 const obj=sceneObject(sceneSelection),groups=objectBoards(sceneSelection);
 return '<div class="object-detail" id="objectDetails">'+(by(sceneSelection)&&!p.buildGuide.guides[sceneSelection]?'<button data-browse="'+sceneSelection+'">Pieces & progress</button>':'')+'<div class="object-title"><h3>'+esc((buildNumber(sceneSelection)?buildNumber(sceneSelection)+' · ':'')+obj.name)+'</h3>'+(by(sceneSelection)&&by(sceneSelection).parts.length&&by(sceneSelection).status!=='existing'?'<button data-print-furniture="'+esc(sceneSelection)+'" title="Adds pieces still to cut that have no printed template">Add remaining to print batch</button>':'')+'<button class="quiet" data-scene-clear aria-label="Back to miniature">← Miniature</button></div>'+furnitureDesk(sceneSelection,groups)+(p.buildGuide.installation?.[sceneSelection]?'<details class="cut-fold"><summary>Where this furniture goes</summary>'+placementMap(sceneSelection)+'</details>':'')+(p.buildGuide.guides[sceneSelection]?'':assemblyGuide(sceneSelection))+(obj.note?'<p class="cut-hint">'+esc(obj.note)+'</p>':'')+(groups.length?'<details class="cut-fold" data-board-fold><summary>Cutting boards · '+groups.length+'</summary><p class="cut-hint">Teal highlights pieces left to cut. Green marks completed cuts.</p><div class="object-boards">'+groups.map(g=>{
 const keys=new Set(g.hit.map(a=>a.key)),[w,h]=g.size;
 const art='<rect width="'+w+'" height="'+h+'" fill="#f3e6ce" stroke="#94836b" stroke-width=".6"/>'+g.all.map(a=>'<rect x="'+a.x+'" y="'+a.y+'" width="'+a.w+'" height="'+a.h+'" fill="'+(keys.has(a.key)?isCut(a)?'#dce4d6':'#5abdb6':'#e6e1d6')+'" stroke="'+(keys.has(a.key)?'#275b40':'#b9b4a8')+'" stroke-width="'+(keys.has(a.key)?.8:.3)+'"/>').join('');
 return '<button class="object-board" data-object-board="'+esc(g.board)+'" data-object-sheet="'+g.sheet+'" data-object-filter="'+esc(g.filter)+'"><svg viewBox="-2 -2 '+(w+4)+' '+(h+4)+'" aria-hidden="true">'+art+'</svg><span><strong>'+esc(g.title)+'</strong><small>'+g.hit.length+' pieces · '+g.hit.filter(isCut).length+' cut</small><small>'+esc(g.hit.map(a=>a.id).join(' · '))+'</small><span class="object-open">Open cutting plan →</span></span></button>';
 }).join('')+'</div></details>':(!obj.note?'<p>No active cutting-board pieces.</p>':'') )+'</div>';
}
function selectScene(id){resetGuideCamera();sceneSelection=id;guideMode='';animationFocus=false;render();if(id&&!p.buildGuide.guides[id])$('objectDetails')?.scrollIntoView?.({block:'start'});else window.scrollTo(0,0);}
function planChooser(){
 const original=board,stats={};
 // The packing function uses the selected material; restore it before rendering.
 try{for(const [id] of boardTypes){board=id;const g=parts();stats[id]={sheets:new Set(g.out.map(a=>a.sheet)).size,total:g.out.filter(a=>!(a.u.id==='S'&&/superseded/i.test(a.name))).length,cut:g.out.filter(a=>!(a.u.id==='S'&&/superseded/i.test(a.name))).filter(isCut).length,unfit:g.unfit.length}}}finally{board=original}
 const full=['structure','thinSmall','walls','baseBoard'],names={sinkUpgrade:'Scrap · Big clay sink',sinkFrame:'Old sink S4 · reference only',baseBoard:'Main base · 12-inch balsa + card',wallTrim:'Scrap · Bird door blank',chairThick:'Scrap · Adirondack chair',chairThin:'Thin · Adirondack chair',spacers:'Scrap · Reusable spacers',structure:'1 · Thick furniture',thinSmall:'2 · Small thin',walls:'3 · Walls',rework:'Scrap · Remake legs',joinery:'Scrap · Hinge & catch supports',fridge:'Fridge',oven:'Oven'};
 const physical=full.reduce((n,id)=>n+stats[id].sheets,0),remaining=full.filter(id=>id!=='structure').reduce((n,id)=>n+(stats[id].cut===stats[id].total?0:stats[id].sheets),0),remake=stats.rework.total-stats.rework.cut;
 function card(id){const s=stats[id],active=board===id,status=id==='sinkFrame'?'Retired · do not cut':id==='structure'?'Original cut':id==='rework'?remake+' left':s.cut===s.total?'Cut':(s.total-s.cut)+' pieces left';return '<button class="plan-card '+(active?'active':'')+'" data-key="board" data-value="'+id+'" aria-pressed="'+active+'"><strong>'+esc(names[id])+'</strong><small>'+esc(status)+(s.sheets>1?' · '+s.sheets+' sheets':'')+'</small></button>'}
 return '<details class="cut-fold" data-fold="choose-plan"><summary>Change board · '+esc(names[board]||board)+'</summary><div class="plan-overview"><p class="plan-count-line"><strong>'+physical+' full sheets</strong> · '+remaining+' left to cut · '+remake+' replacement pieces<br><small>12 × 8 thin sheet reserved — no cuts.</small></p><div class="plan-grid">'+[...full,'rework','joinery','sinkUpgrade','spacers','chairThick','chairThin','wallTrim'].map(card).join('')+'</div><details data-fold="historical" '+(['fridge','oven','sinkFrame'].includes(board)?'open':'')+'><summary>Historical plans</summary><div class="plan-grid">'+['fridge','oven','sinkFrame'].map(card).join('')+'</div></details></div></details>';
}
function stockSummary(){return '<div class="cut-detail"><strong>Stock inventory</strong><br>6 large sheets · ~3 mm planning thickness (assumed 12 × 12 in; verify size)<br>'+esc(p.material.thinBalsa.smallAvailability)+' (148 × 98 mm conservative working area)<br>Separate 12 × 8 in thin sheet · reserved for future projects.<br>Furniture and wall boards share the same six large sheets. Historical appliance cuts and the already-built garden bed are excluded from new stock requirements; check remaining uncut stock and offcuts.</div>'}
function cutting(){
 const {out,sheets,unfit}=parts();
 if(board==='wallTrim'&&!out.length)return '<h2>Old door and window parts</h2><p>These cuts are retired. Do not cut them. Use the real bird and kitchen artwork to make the new trim.</p><button data-architecture-open="facade">Open Finish today →</button>'+planChooser();
 sheet=Math.min(sheet,Math.max(0,sheets.length-1));
 const [bw,bh]=sheetSize(sheets[sheet]);
 const ps=out.filter(a=>a.sheet===sheet).sort((a,b)=>a.r-b.r||a.y-b.y||a.x-b.x),rs=[...new Set(ps.map(a=>a.r))];
 if(row!=='all'&&!rs.includes(Number(row)))row='all';
 const visible=ps.filter(a=>row==='all'||a.r===Number(row)),sel=visible.filter(a=>unitMatches(a,unit));
 const historical=['fridge','oven'].includes(board),fixedThin=(board==='thinSmall'&&!!p.thinSheetPlan)||['sinkFrame','sinkUpgrade'].includes(board)||!!p.chair?.boards[board],aligned=!fixedThin&&board!=='rework'&&!historical&&saved.grainLayout[board]==='aligned',sheetAxis=fixedThin?sheets[sheet].grain:board==='rework'?'y':saved.grainAxis[board]||p.cutReports?.[board]?.grainAxis||'unknown';
 const axisOf=a=>a.grainRotated?(a.grain.axis==='x'?'y':'x'):a.grain.axis;
 const mismatch=a=>!historical&&sheetAxis!=='unknown'&&axisOf(a)!==sheetAxis;
 const critical=ps.filter(a=>mismatch(a)&&a.grain.priority==='critical').length,preferred=ps.filter(a=>mismatch(a)&&a.grain.priority!=='critical').length;
 const arrowName=a=>axisOf(a)==='x'?'↔ horizontal':'↕ vertical';

 const relevant=[...new Map(out.map(a=>[a.u.id,a.u.name]))];if(unit.includes(':')&&out.some(a=>a.key===unit))relevant.push([unit,sceneObject(unit).name]);
 const start=row==='all'?0:Math.min(...visible.map(a=>a.y)),end=row==='all'?bh:Math.max(...visible.map(a=>a.y+a.h));
 let leftPad=5,topPad=5;const rightPad=17,bottomPad=2;
 let art=rect(0,start,bw,end-start,'#f3e6ce');
 for(const a of visible){
  const checked=isCut(a),picked=selectedPart===a.key,retired=a.u.id==='S'&&/superseded/i.test(a.name);
  const active=picked||layoutEditing||sel.includes(a)&&(!checked||saved.showFinishedCuts||unit==='all');
  const title=esc(a.id+' — '+a.name+(a.grainRotated?' (rotated)':'')+' · '+a.w+' × '+a.h+' mm · '+a.t+' mm thick · grain '+arrowName(a)+' · '+a.grain.reason),dims=a.w+' × '+a.h;
  const cy=a.y+a.h/2,cx=a.x+a.w/2;
  art+='<g role="button" tabindex="0" aria-label="'+title+'" data-part="'+esc(a.key)+'" opacity="'+(active?1:.22)+'" style="cursor:'+(layoutEditing?'grab':'pointer')+'"><title>'+title+'</title><rect x="'+a.x+'" y="'+a.y+'" width="'+a.w+'" height="'+a.h+'" fill="'+(retired?'#d8d6d1':checked?'#dce4d6':active&&unit!=='all'?'#90d9ce':color(a.u))+'" stroke="'+(picked?'#00736e':showGrain&&mismatch(a)?(a.grain.priority==='critical'?'#ad3f28':'#9a6a25'):'#465c50')+'" stroke-width="'+(picked?.7:showGrain&&mismatch(a)?.65:unit!=='all'&&active?.7:.25)+'"/>';
  if(a.u.id==='M'&&!p.architecture.finishToday&&p.architecture.openings[a.id])for(const h of p.architecture.openings[a.id]){
 const rotated=a.grainRotated||a.rotated,xx=rotated?a.x+a.originalH-h.y-h.h:a.x+h.x,yy=rotated?a.y+h.x:a.y+h.y;
 art+='<rect x="'+xx+'" y="'+yy+'" width="'+(rotated?h.h:h.w)+'" height="'+(rotated?h.w:h.h)+'" fill="#f8d8ca" stroke="#a94a32" stroke-width=".65" stroke-dasharray="2 1" pointer-events="none"/>';
 }
 const bracketBlank=a.u.id==='W'&&/^WB[5-8]$/.test(a.id);
  if(bracketBlank)art+='<path data-trim-cut="'+esc(a.key)+'" d="M'+a.x+' '+(a.y+a.h)+' L'+(a.x+a.w)+' '+a.y+'" stroke="#75431d" stroke-width=".42" stroke-dasharray="1.2 .7" fill="none" pointer-events="none"/>';
  // Keep labels inside the physical part; turn narrow vertical sticks to read along their length.
  if(cutLabel!=='none'){
   const slender=Math.min(a.w,a.h)<=5&&Math.max(a.w,a.h)>2*Math.min(a.w,a.h),turn=slender&&a.h>a.w;
   const shortUnit=({'L':'Left counter','B':'Back counter','S':'Sink','D':'Drawer counter','R':'Open shelf','W':'Wall shelves','G':'Garden bed','E':'Outdoor shelves','T':'Patio table','M':'Wall','F':'Fridge','O':'Oven'})[a.u.id]||a.u.name;
   const clean=retired?'Retired · do not cut':a.name.replace(/ \([^)]*\)/g,'');
   const lines=cutLabel==='ids'?[a.id]:cutLabel==='sizes'?[a.id,dims]:slender?[a.id+' · '+(a.u.id==='E'&&clean==='Upright'?'Shelf upright':a.u.id==='T'&&clean==='Leg'?'Table leg':clean)+' · '+dims]:[a.id+' · '+shortUnit,...clean.split(/ \/ /),dims];
   const wide=turn?a.h:a.w,high=turn?a.w:a.h,grainAtEnd=showGrain&&slender;
   const usableW=wide-(grainAtEnd?Math.min(9,wide*.27):0)-(showGrain&&!slender&&axisOf(a)==='y'?Math.min(4,a.w*.18):0)-1;
   const usableH=high-(showGrain&&!slender&&axisOf(a)==='x'?Math.min(4,a.h*.22):0)-.8;
   const fs=Math.max(.1,Math.min(3.6,usableW/(Math.max(...lines.map(t=>t.length))*.65),usableH/(lines.length*1.18)));
   const dx=grainAtEnd?Math.min(9,wide*.27)/2:showGrain&&!slender&&axisOf(a)==='y'?Math.min(4,a.w*.18)/2:0;
   const dy=showGrain&&!slender&&axisOf(a)==='x'?Math.min(4,a.h*.22)/2:0;
   art+='<g data-piece-label="'+esc(a.key)+'" pointer-events="none" transform="translate('+cx+' '+cy+')'+(turn?' rotate(90)':'')+'">';
   lines.forEach((t,i)=>{art+='<text x="'+dx+'" y="'+(dy+(i-(lines.length-1)/2)*fs*1.18+fs*.32)+'" text-anchor="middle" font-size="'+fs+'" font-weight="'+(i===0?700:500)+'" fill="#203c31"'+(bracketBlank?' paint-order="stroke" stroke="'+(checked?'#dce4d6':active&&unit!=='all'?'#90d9ce':color(a.u))+'" stroke-width=".38" stroke-linejoin="round"':'')+'>'+esc(t)+'</text>'});
   art+='</g>';
  }
  if(showGrain){
   const ax=axisOf(a),col=mismatch(a)?(a.grain.priority==='critical'?'#ad3f28':'#9a6a25'):'#315e52';
   // Keep grain arrow near the upper or left edge, clear of centered text.
   const slender=Math.min(a.w,a.h)<=5&&Math.max(a.w,a.h)>2*Math.min(a.w,a.h),len=Math.min(slender?5:10,(ax==='x'?a.w:a.h)*.58),tip=Math.min(1.15,len*.22,(ax==='x'?a.h:a.w)*.21);
   const gx=ax==='x'?(slender&&a.w>a.h?a.x+Math.min(4,a.w*.12):cx):a.x+Math.min(2.1,a.w*.2),gy=ax==='x'?a.y+Math.min(2.1,a.h*.2):(slender&&a.h>a.w?a.y+Math.min(4,a.h*.12):cy);
   const sw=Math.min(.35,tip*.45);
   const path=ax==='x'?'M'+(gx-len/2)+' '+gy+' H'+(gx+len/2)+' M'+(gx-len/2+tip)+' '+(gy-tip)+' L'+(gx-len/2)+' '+gy+' L'+(gx-len/2+tip)+' '+(gy+tip)+' M'+(gx+len/2-tip)+' '+(gy-tip)+' L'+(gx+len/2)+' '+gy+' L'+(gx+len/2-tip)+' '+(gy+tip):'M'+gx+' '+(gy-len/2)+' V'+(gy+len/2)+' M'+(gx-tip)+' '+(gy-len/2+tip)+' L'+gx+' '+(gy-len/2)+' L'+(gx+tip)+' '+(gy-len/2+tip)+' M'+(gx-tip)+' '+(gy+len/2-tip)+' L'+gx+' '+(gy+len/2)+' L'+(gx+tip)+' '+(gy+len/2-tip);
   art+='<path data-grain-arrow="'+esc(a.key)+'" d="'+path+'" stroke="'+col+'" stroke-width="'+sw+'" fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>';
  }
  art+='</g>';
 }
 const marks=arr=>[...new Set(arr.map(rnd))].sort((a,b)=>a-b);
 const chosen=visible.find(a=>a.key===selectedPart);
 const guideX=marks(visible.flatMap(a=>[a.x,a.x+a.w])),guideY=marks(visible.flatMap(a=>[a.y,a.y+a.h]));
 const pickedX=chosen?marks([chosen.x,chosen.x+chosen.w]):[],pickedY=chosen?marks([chosen.y,chosen.y+chosen.h]):[];
 function axisLabels(values,axis,picked){
  const lanes=Array(9).fill(-Infinity);let html='';
  for(const v of values){const hot=picked.includes(v),col=hot?'#b54f26':'#405d50',fs=2.8;
   const label=String(v),extent=axis==='x'?Math.max(4,label.length*1.65):4.2;
   let l=lanes.findIndex(last=>v-extent/2>last+.55);if(l<0)l=lanes.indexOf(Math.min(...lanes));lanes[l]=v+extent/2;
   if(axis==='x'){const yy=start-3.2-l*3.6;topPad=Math.max(topPad,start-yy+3.5);html+=line(v,start,v,yy+1,col,hot?.45:.16)+'<text x="'+v+'" y="'+yy+'" text-anchor="middle" font-size="'+fs+'" font-weight="'+(hot?800:500)+'" fill="'+col+'">'+v+'</text>'}
   else {const xx=-2.8-l*5.1;leftPad=Math.max(leftPad,-xx+label.length*1.8+1.5);html+=line(0,v,xx+1,v,col,hot?.45:.16)+'<text x="'+xx+'" y="'+(v+.9)+'" text-anchor="end" font-size="'+fs+'" font-weight="'+(hot?800:500)+'" fill="'+col+'">'+v+'</text>'}
  }return html;
 }
 const mixed=visible.some(a=>a.rotated);
 if(cutGuides){
  for(const r of rs){const rr=visible.filter(a=>a.r===r);if(!rr.length)continue;
   const y0=Math.min(...rr.map(a=>a.y)),y1=rnd(Math.max(...rr.map(a=>a.y+a.h))),strips=rr.filter(a=>a.rotated),panels=rr.filter(a=>!a.rotated);
   function horizontal(y,x1,x2){const hot=pickedY.includes(y);art+='<path d="M'+x1+' '+y+' H'+x2+'" stroke="'+(hot?'#b54f26':'#537568')+'" stroke-width="'+(hot?.38:.15)+'" stroke-dasharray="'+(hot?'1.6 1':'1 .9')+'" opacity="'+(hot?.95:.48)+'" pointer-events="none"/>'}
   function vertical(x,y,yEnd){const hot=chosen&&chosen.r===r&&pickedX.includes(x);art+='<path d="M'+x+' '+y+' V'+yEnd+'" stroke="'+(hot?'#b54f26':'#486d60')+'" stroke-width="'+(hot?.4:.17)+'" stroke-dasharray="1.4 .8" opacity="'+(hot?.95:.62)+'" pointer-events="none"/>'}
   if(!strips.length){horizontal(y0,0,bw);horizontal(y1,0,bw);for(const a of rr)if(a.y+a.h<y1)horizontal(a.y+a.h,a.x,a.x+a.w);for(const x of marks(rr.flatMap(a=>[a.x,a.x+a.w])))vertical(x,y0,y1)}
   else{const sx=Math.min(...strips.map(a=>a.x)),ex=rnd(Math.max(...strips.map(a=>a.x+a.w))),ey=rnd(Math.max(...strips.map(a=>a.y+a.h)));
    for(const yy of marks(panels.flatMap(a=>[a.y,a.y+a.h])))horizontal(yy,0,Math.max(...panels.map(a=>a.x+a.w)));
    for(const x of marks(panels.flatMap(a=>[a.x,a.x+a.w])))vertical(x,y0,y1);
    for(const yy of marks(strips.flatMap(a=>[a.y,a.y+a.h])))horizontal(yy,sx,ex);
    for(const x of marks(strips.flatMap(a=>[a.x,a.x+a.w])))vertical(x,y0,ey);
   }
  }
 }
 art+=axisLabels(guideX,'x',pickedX)+axisLabels(guideY,'y',pickedY);
 const vw=bw+leftPad+rightPad,vh=end-start+topPad+bottomPad;
 if(cutLabel!=='none'||layoutEditing)for(const r of rs){const rr=visible.filter(a=>a.r===r);if(!rr.length)continue;const y0=Math.min(...rr.map(a=>a.y)),y1=Math.max(...rr.map(a=>a.y+a.h)),ym=(y0+y1)/2;art+=line(bw,ym,bw+2,ym,'#536f5c',.3)+'<text x="'+(bw+3)+'" y="'+(ym+1.1)+'" font-size="3.2" font-weight="700" fill="#34483d" data-layout-row="'+r+'" style="cursor:'+(layoutEditing?'grab':'default')+'">Row '+(r+1)+'</text>'}

 if(chosen&&cutGuides&&!chosen.rotated){art+=line(chosen.x,start,chosen.x,chosen.y,'#b54f26',.27)+line(chosen.x+chosen.w,start,chosen.x+chosen.w,chosen.y,'#b54f26',.27)+line(0,chosen.y,chosen.x,chosen.y,'#b54f26',.27)+line(0,chosen.y+chosen.h,chosen.x,chosen.y+chosen.h,'#b54f26',.27)}
 const protocolSteps=['Confirm estimated sheet thickness, actual sheet width / height, and visible wood grain.','Use an intact, user-verified straight and square factory edge as the datum.','Choose the reference corner: X=0 at left, Y=0 at top. Keep this orientation throughout.','Use a metric ruler or verified metric story stick for distances; the inch L-ruler is for squareness only.','Mark all horizontal row boundaries from the original top edge. Draw these lines lightly first.','Select one row and mark its X coordinates from the original left edge, never from the previous cut.','Square the vertical lines through that row only. Keep the paired lines '+(sheets[sheet].gap??1)+' mm apart.','Verify grain arrows, opposite side lengths and both diagonals; use whole-mm marks and fit by comparison.','Write each piece ID and thickness on the wood; confirm against the piece list.','Cut in the waste gaps, using light passes with a sharp blade and a cutting mat. Keep fingers clear of the blade.','Sand gently to the pencil line; dry-fit each joint before gluing.'];
 const pk=board+':'+sheet+(aligned?':grain-'+sheetAxis:'');
 const checks=saved.protocol[pk]||{};
 const protocol='<details class="cut-protocol" data-fold="protocol"><summary><strong>Drawing protocol · '+protocolSteps.filter((_,i)=>checks[i]).length+'/'+protocolSteps.length+' complete</strong></summary><p>One reference corner. Horizontal lines first. One row at a time.</p>'+protocolSteps.map((t,i)=>'<label class="protocol-step"><input type="checkbox" data-protocol="'+i+'" '+(checks[i]?'checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'<button data-resetprotocol>Reset this sheet checklist</button></details>';
 const rowGuide=row!=='all'&&mixed?'Row '+(Number(row)+1)+': draw R5 separately from the stick block. Keep all horizontal stick cuts to the right of R5. Use the exact X/Y block markings below; the long direction of each stick must follow the wood grain.':row==='all'?'Choose a row to isolate its exact ruler marks. In whole-sheet view, the top ruler combines X marks from all rows; do not draw vertical lines across the entire sheet. Short-piece bottom lines stop at the piece edges.':'Row '+(Number(row)+1)+': from top edge mark '+start+' and '+rnd(end)+' mm. From the original left edge mark '+guideX.join(' · ')+' mm. Draw verticals only between these two horizontal lines. For shorter pieces, cut their bottom edge only between their own X marks; see the piece table.';

 const paint=a=>board==='spacers'?'None — temporary guide, never glue.':p.finishes?.paintFaces?.[a.key]||'Check exposed surfaces after dry fitting.';
 const detail=chosen?'<div class="cut-detail"><strong>'+esc(chosen.u.name+' · '+chosen.id+' '+chosen.name)+'</strong><br>'+chosen.w+' × '+chosen.h+' mm · '+(board==='spacers'?'any suitable thickness':chosen.t+' mm thick')+'<br>From left: '+chosen.x+' to '+rnd(chosen.x+chosen.w)+' mm · From top: '+chosen.y+' to '+rnd(chosen.y+chosen.h)+' mm'+'<br><strong>Grain: '+arrowName(chosen)+'</strong> · '+esc(chosen.grain.reason)+(mismatch(chosen)?'<br>Grain mismatch — rotate or switch layouts before marking.':'')+(chosen.note?'<br>'+esc(chosen.note):'')+'<br><strong>Paint:</strong> '+esc(paint(chosen))+'</div>'+ (chosen.u.id==='M'?architectureMarks(chosen.id):''):'';
 const tableRows=sel.filter(a=>unit==='all'||saved.showFinishedCuts||!isCut(a)||a.key===selectedPart||layoutEditing).map(a=>'<tr class="'+(selectedPart===a.key?'cut-selected':'')+'" data-part="'+esc(a.key)+'"><td><input type="checkbox" aria-label="Mark '+esc(a.id)+' cut" data-cut="'+esc(a.key)+'" '+((isCut(a))?'checked':'')+'></td><td><strong>'+esc(a.id)+'</strong> '+esc(a.name)+(reworkKeys.has(a.key)&&!isCut(a)?' <strong class="grain-mismatch">Remake</strong>':'')+(a.grainRotated?' <small>↻ rotated</small>':'')+'<br><small>'+esc(a.u.name)+'</small>'+(a.note?'<br><small>'+esc(a.note)+'</small>':'')+'<br><small><strong>Paint:</strong> '+esc(paint(a))+'</small></td><td>'+a.w+' × '+a.h+'</td><td>'+(board==='spacers'?'Any suitable':a.t+' mm')+'</td><td class="'+(mismatch(a)?'grain-mismatch':'')+'">'+arrowName(a)+'<br><small>'+esc(a.grain.priority)+(mismatch(a)?' · mismatch':'')+'</small></td><td>'+a.x+'–'+rnd(a.x+a.w)+'</td><td>'+a.y+'–'+rnd(a.y+a.h)+'</td></tr>').join('');
 const materialText=board==='sinkUpgrade'?'3 mm · big sink scrap':board==='sinkFrame'?'RETIRED · old countertop, do not cut':board==='chairThin'?'~1.5 mm · chair only':board==='chairThick'?'3 mm · chair offcut only':board==='spacers'?'Scrap wood or stiff card · no new furniture sheet':board==='joinery'?'3 mm scrap · example layout; fit to real stock':board==='rework'?'3 mm · grain vertical':board==='thinSmall'||board==='thinLarge'?'~1.5 mm':'~3 mm';
 const warning=board==='sinkFrame'?'Old sink plan only — do not cut or install.':board==='sinkUpgrade'?'Sizes match the original sink cabinet. Sand to fit if needed.':board==='spacers'?'J01: existing paper/card shims; J20: existing 20 mm blocks. Neither requires a wood cut. Check scrap size and fit before cutting.':unfit.length?'Does not fit: '+unfit.map(a=>a.id).join(', '):board==='rework'?'Grain must run along the legs. Cut the short ends first.':board==='structure'?'Original sheet cut. Use the scrap plan for replacements.':board==='joinery'?'Use sound 3 mm offcuts; measure actual shelf gaps and magnets before cutting.':historical?'':fixedThin?'':sheetAxis==='unknown'?'Check your sheet grain before cutting.':critical?critical+' critical grain mismatches — resolve before cutting.':board==='thinLarge'&&sheets.length>p.material.thinBalsa.largeCount?'Not enough recorded large thin stock.':board==='thinSmall'&&sheets.length>p.material.thinBalsa.smallCount?'Not enough recorded small thin stock.':'';
 const settings='<details class="cut-fold" data-fold="settings"><summary>View & layout settings</summary>'+buttons([['names','Names + sizes'],['sizes','IDs + sizes'],['ids','IDs only'],['none','No labels']],'cutLabel',cutLabel)+'<label><input id="showGrain" type="checkbox" '+(showGrain?'checked':'')+'> Grain arrows</label><label><input id="cutGuides" type="checkbox" '+(cutGuides?'checked':'')+'> Guide lines</label>'+(!fixedThin&&!historical&&!['structure','rework'].includes(board)?buttons([['straight','Straight cuts'],['aligned','Grain-aligned']],'grainLayout',aligned?'aligned':'straight')+'<small>Switching layout changes ruler marks. Choose before marking.</small>':'')+'<p class="muted">Brown = preferred grain mismatch. Red = critical mismatch. Screen zoom is not a physical ruler.</p>'+buttons([['all','All furniture'],...relevant],'unit',unit)+'</details>';
 return '<h2>Original cutting boards</h2><div class="links"><button data-key="page" data-value="remaining">Pieces left to cut / repack →</button></div>'+pieceButton(findItem(selectedPart))+(sceneSelection?'<button data-object-back>← Back to miniature</button>':'')+planChooser()+'<h3 class="selected-plan-heading">'+esc(boardTypes.find(([id])=>id===board)[1])+'</h3>'+(unit!=='all'?'<div class="object-filter"><strong>'+esc(findItem(unit)?.id||sceneObject(unit).name)+'</strong> · '+sel.filter(a=>!isCut(a)).length+' left <label><input id="remaining" type="checkbox" '+(!saved.showFinishedCuts?'checked':'')+'> Dim completed cuts</label> <button data-key="unit" data-value="all">Show all pieces</button></div>':'')+'<p class="sheet-meta">'+materialText+' · '+(scrapBoard()?'Layout area: ':'')+bw+' × '+bh+' mm · '+ps.filter(isCut).length+'/'+ps.length+' cut</p>'+(scrapBoard()&&ps.length?'<div class="cut-detail"><strong>Find a scrap at least '+scrapSizeText(footprint(ps))+'</strong><br>Use a larger piece if needed. Keep the same top-left corner, grain direction and cutting marks. Repack to change spacing.</div>':'')+(warning?'<p class="notice compact-notice">'+esc(warning)+'</p>':'')+(fixedThin?'<p class="sheet-meta"><strong>Use '+(sheetAxis==='x'?'horizontal ↔':'vertical ↕')+' grain stock.</strong> '+esc(sheets[sheet].name)+' · dry-fit before cutting.</p>'+(sheet===1&&!sheets[sheet].optimized?'<p class="cut-hint"><strong>Rows 3–5:</strong> repeat X marks 0 · 28 · 29 · 57 · 58 · 84 · 85 · 111 mm.</p>':'')+'':!historical&&!['structure','rework'].includes(board)?'<div class="grain-quick"><strong>Sheet grain</strong>'+buttons([['unknown','Not checked'],['x','↔ Horizontal'],['y','↕ Vertical']],'grainAxis',sheetAxis)+'</div>':'')+(sheets.length>1?buttons(sheets.map((sh,i)=>[i,fixedThin?(i+1)+' · '+(out.some(a=>a.sheet===i)?sh.name:'Unused sheet')+' '+(sh.grain==='x'?'↔':'↕'):'Sheet '+(i+1)+' of '+sheets.length]),'sheet',sheet):'')+buttons([['all','Whole sheet'],...rs.map(r=>[r,'Row '+(r+1)])],'row',row)+
 '<div class="cut-toolbar"><button data-key="cutFit" data-value="fit" class="'+(cutFit?'active':'')+'">Fit</button><button data-key="cutStep" data-value="-1" aria-label="Zoom out">−</button><label>Zoom <input id="cutZoom" type="range" min=".5" max="14" step=".1" value="'+cutZoom+'"></label><button data-key="cutStep" data-value="1" aria-label="Zoom in">+</button><strong id="cutZoomRead">'+(cutFit?'Fit':Math.round(cutZoom/5*100)+'%')+'</strong></div>'+

 '<div class="cut-viewport" id="cutViewport" tabindex="0" aria-label="Scrollable cutting board"><svg id="cutBoard" '+(layoutEditing?'class="layout-editing"':'')+' role="img" aria-label="Cutting board to scale" viewBox="'+[-leftPad,start-topPad,vw,vh].join(' ')+'" data-vwidth="'+vw+'" data-vheight="'+vh+'" width="'+(vw*cutZoom)+'" height="'+(vh*cutZoom)+'" style="width:'+(vw*cutZoom)+'px;height:'+(vh*cutZoom)+'px;min-width:'+(vw*cutZoom)+'px;max-height:none;max-width:none">'+art+'</svg></div>'+detail+'<details class="cut-fold" data-fold="layout-controls" '+(layoutEditing?'open':'')+'><summary>Edit or repack this board</summary>'+layoutToolbar()+'</details>'+(board==='spacers'?'':'<details class="cut-fold"><summary>Reusable spacers and templates</summary>'+jigKit()+'</details>')+
 (sel.some(a=>a.u.id==='W'&&/^WB[5-8]$/.test(a.id))?'<p class="cut-hint"><strong>WB5–WB8:</strong> Cut the dashed diagonals BEFORE freeing the tiny blanks from the sheet. Keep extra triangles as spares.</p>':'')+'<p class="muted cut-hint">Tap any piece for its paint faces. '+esc(row==='all'?'Choose a row for its exact marks. Do not draw vertical lines across the whole sheet.':rowGuide)+'</p><h3>Marks from top (mm)</h3><div class="notches">'+marks(visible.flatMap(a=>[a.y,a.y+a.h])).join(' · ')+'</div>'+
 '<details class="cut-fold" data-fold="marks" '+(row!=='all'?'open':'')+'><summary>Vertical ruler marks by row</summary>'+rs.filter(r=>row==='all'||r===Number(row)).map(r=>{const rr=ps.filter(a=>a.r===r);const strips=rr.filter(a=>a.rotated);const panels=rr.filter(a=>!a.rotated);const extra=strips.length?'<div class="cut-detail"><strong>R5 panel</strong> — X '+marks(panels.flatMap(a=>[a.x,a.x+a.w])).join(' · ')+'; Y '+marks(panels.flatMap(a=>[a.y,a.y+a.h])).join(' · ')+'<br><strong>Stick block</strong> — X '+marks(strips.flatMap(a=>[a.x,a.x+a.w])).join(' · ')+'; Y '+marks(strips.flatMap(a=>[a.y,a.y+a.h])).join(' · ')+'<br>Only draw these shorter horizontal lines within the stick block. Grain must run along the horizontal sticks.</div>':'';return '<div class="cut-row"><h3><button data-key="row" data-value="'+r+'">Row '+(r+1)+'</button> <small>Y '+rr[0].y+'–'+rnd(Math.max(...rr.map(a=>a.y+a.h)))+' mm</small></h3><div class="notches">'+marks(rr.flatMap(a=>[a.x,a.x+a.w])).join(' · ')+'</div><small>Vertical marks from original left edge</small>'+extra+'</div>'}).join('')+'</details>'+
 '<h3>Pieces · '+sel.filter(isCut).length+'/'+sel.length+' cut</h3><p class="muted cut-hint">'+esc(p.finishes.paintNote)+'</p><div class="scroller"><table class="cut-table"><tr><th>Cut</th><th>Piece</th><th>Size (mm)</th><th>Thickness</th><th>Grain direction</th><th>X start–end</th><th>Y start–end</th></tr>'+tableRows+'</table></div>'+settings+protocol+'<details class="cut-fold" data-fold="stock"><summary>Wood inventory & reference</summary>'+stockSummary()+'<p>Draft dimensions; dry-fit before gluing. Use whole-mm marks; new repacks use your selected gap (1, 2 or 3 mm). Keep old marks unchanged. Use a sharp blade. Cut on the waste side with light passes.</p></details>'
}
function fit(){let issues=[];const us=units().filter(u=>u.id!=='W');for(const u of us){const garden=u.id==='P'||['G','T','E','AC'].includes(u.id),min=garden?-6:200,max=garden?197:402;if(u.x<min||u.x+u.w>max||u.y<0||u.y+u.d>150)issues.push(u.name+' extends outside its floor.')}for(let i=0;i<us.length;i++)for(let j=i+1;j<us.length;j++){let a=us[i],b=us[j];if(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.d&&b.y<a.y+a.d)issues.push(a.name+' overlaps '+b.name)}return issues}
function render(){
 hideRemainingHover();rememberPlace();
 $('nav').innerHTML=primaryNav();
 updatePrintEntry();
 let s='';if(page==='full'&&p.architecture.groups[sceneSelection]){s=guideMode==='architecture'?architectureGuide(sceneSelection):objectDetails();}else if(page==='full'&&p.buildGuide.guides[sceneSelection]){if(guideMode==='active'&&workDone(sceneSelection+':'+guideIndex(sceneSelection)))guideMode=routeApplying?'reference':'';s=guideMode?assemblyGuide(sceneSelection):objectDetails();}
else if(page==='full'){s=(sceneSelection?'':nextTask())+structureControls()+'<details class="view-options"><summary>Rotate, zoom & view options</summary>'+(structureView?'':buttons([['cutaway','Cutaway'],['full','Full walls'],['none','No walls']],'mode',mode))+'<label>Rotation <input id="angle" type="range" min="-180" max="180" value="'+angle+'"></label><label>Tilt <input id="tilt" type="range" min="8" max="85" value="'+tilt+'"></label><label>Zoom <input id="zoom" type="range" min=".6" max="1.6" step=".05" value="'+zoom+'"></label><button data-resetview>Reset view</button><label><input id="labels" type="checkbox" '+(labels?'checked':'')+'> Labels</label>'+(structureView?'':'<label><input id="doors" type="checkbox" '+(doors?'checked':'')+'> Open doors and drawers</label><label>Cabinet color <input id="finish" type="color" value="'+finish+'"></label>')+'</details>'+objectPicker()+'<div id="drawing">'+scene()+'</div>'+(structureView?structureLegend():'<p class="muted scene-key">Numbered circles = suggested build order · fractions = completed / required steps · ✓ Done</p>')+objectDetails()+projectBuildOrder()}
else if(page==='floor')s='<h2>Floor plan</h2><label><input id="doors" type="checkbox" '+(doors?'checked':'')+'> Show door swings</label>'+floor();
else if(page==='elev')s='<h2>Front elevations</h2>'+buttons([['back','Back wall'],['left','Sink & bird wall'],['right','Right wall'],['garden','Garden lineup'],...units().map(u=>[u.id,u.name])],'wall',wall)+'<label><input id="doors" type="checkbox" '+(doors?'checked':'')+'> Open doors / storage preview</label>'+elevation()+(wall==='O'?'<p>Rear controls I; open grate K1–K9 on K10–K11. New door G1–G4 with plastic G5; old G is superseded. Dry-fit first.</p>':'');
else if(page==='cut')s=cutting();
else if(page==='remaining'){s=remainingPage();setTimeout(remainingAutoHeal,0)}
else if(page==='print')s=printBatchPage();
else if(page==='build')s=buildHome();
else if(page==='work')s=workQueue();
else if(page==='pieces')s=catalogPage();
else if(page==='distress')s=distressGuide();
else if(page==='drawers'){const d=by('D').drawer;const boxW=d.boxWidth,boxD=d.boxDepth,boxH=d.boxHeight,ct=p.material.thickness,t=p.material.thinBalsa.thickness,bt=d.boxThickness;let a=rect(0,0,38,48,'#b6c9b6')+rect(0,0,38,ct,'#c5a27b')+rect(ct,ct,d.openingWidth,48-2*ct,'#809784');for(const z of d.supportBottomZ)a+=rect(ct,48-z-t,d.openingWidth,t,'#e4c7a0');for(const z of d.boxBaseZ)a+=rect((38-boxW)/2,48-z-boxH,boxW,boxH,'#ddc7a2');a+=txt(19,54,'38 mm',4);let b=rect(0,0,boxW,boxD,'#ddc7a2')+rect(bt,bt,boxW-2*bt,boxD-2*bt,'#f1e3ca')+rect((boxW-37)/2,-t,37,t,'#b7cdb9')+txt(boxW/2,boxD+5,boxW+' × '+boxD+' mm box',3.5);
s='<h2>Three functional wooden drawers</h2><p>38 × 32 × 48 mm cabinet; planned 3 mm cabinet box; approximately 1.5 mm overlay fronts, slide surfaces and drawer boxes, from their assigned sheets. All measurements are draft pending a physical dry fit.</p><div class="two"><div><h3>Front, without fronts</h3>'+svg('-8 -4 54 62',a)+'</div><div><h3>Drawer box — top view</h3>'+svg('-8 -7 49 42',b)+'</div></div><table><tr><th>Measurement</th><th>mm</th></tr>'+[['Inside width',d.openingWidth],['Inside depth',d.openingDepth],['Compartment height (approx.)',d.compartmentHeight],['Box exterior (approx.)',boxW+' × '+boxD+' × '+boxH],['Side clearance',d.sideClearance],['Vertical clearance',d.verticalClearance],['Overlay front',d.frontWidth+' × '+d.frontHeight],['Drawer side cut',boxD+' × '+d.sideHeight],['Inner front/back cut blank','28 × 9; sand ends to fit'],['Divider underside marks','16 and 30 from bottom']].map(([k,v])=>'<tr><td>'+k+'</td><td>'+v+'</td></tr>').join('')+'</table><h3>Planned build steps</h3><p>1. Fit the cabinet box without glue and mark the bottom of each divider at 16 and 30 mm from the cabinet base. 2. Cut one 31 × 26 bottom, two 26 × 9 sides, and two 28 × 9 inner ends from the approximately 1.5 mm small sheets. Glue walls on top of the bottom; sand ends to fit the real side spacing. 3. Test sliding clearance; sand lightly. 4. Repeat for two more drawers using the first as a template. 5. Glue the 37 × 14 decorative fronts from the small thin stock after verifying fit, with 1 mm spacers.</p><button data-key="board" data-value="thinSmall" data-gocut>Show thin-wood cutting boards</button>'}
else if(page==='edit'){let issues=fit();s='<h2>Draft dimensions & placement</h2><p>Original furniture coordinate frame. Divider X 197–200; garden starts X −6; kitchen starts X 200. Changes save locally and affect model, plan and elevations. Cut lists remain draft and are not regenerated.</p><div class="notice">'+(issues.length?issues.map(esc).join('<br>'):'No rectangular footprint overlaps detected. Wall thickness, door swing, hardware, actual cut sizes and joinery still need checking.')+'</div><div class="scroller"><table><tr><th>Furniture</th><th>X</th><th>Y</th><th>Width X</th><th>Depth Y</th><th>Height</th></tr>'+units().map(u=>'<tr><td>'+esc(u.name)+' <small>'+esc(u.status)+'</small></td>'+['x','y','w','d','h'].map(k=>'<td><input type="number" min="'+(['w','d','h'].includes(k)?1:0)+'" step="1" data-edit="'+u.id+':'+k+'" value="'+u[k]+'"'+(locked(u)&&['w','d','h'].includes(k)?whyOff('Size is fixed to match the pieces already cut. Position can still change.')+' readonly':'')+'></td>').join('')+'</tr>').join('')+'</table></div><button data-resetedits>Reset draft edits</button><button data-export>Export local data</button>'}
else if(page==='progress')s=progressPage();
else s='<h2>Project workflow & design decisions</h2>'+stockSummary()+'<h3>Where things belong</h3><p><strong>project.json:</strong> shared inventory, measurements, pieces, grain, design decisions and historical status. <strong>app.js:</strong> layouts and interface. <strong>index.html:</strong> site shell and styles. <strong>README.md / AGENTS.md:</strong> working guide. Browser checkboxes and edits are local only; export a backup from Progress.</p><h3>Build workflow</h3><ol>'+p.workflow.map(n=>'<li>'+esc(n.replace(/^\d+\. /,''))+'</li>').join('')+'</ol><h3>Design decisions</h3>'+p.notes.map(n=>'<p>'+esc(n)+'</p>').join('');
const oldCatalog=catalogListView(),previous=$('cutViewport'),sx=previous?.scrollLeft||0,sy=previous?.scrollTop||0,oldKey=previous?.dataset.viewKey,folds=previous?Object.fromEntries([...$('panel').querySelectorAll('[data-fold]')].map(d=>[d.dataset.fold,d.open])):{};
syncRoute();maxRouteIndex=Math.max(maxRouteIndex,globalThis.history?.state?.mbIndex||0);$('panel').innerHTML=breadcrumbs()+s;if(page==='cut'){const vp=$('cutViewport');vp.dataset.viewKey=[board,sheet,row,saved.grainLayout[board],saved.grainAxis[board]].join(':');applyCutZoom();if(oldKey===vp.dataset.viewKey)for(const d of $('panel').querySelectorAll('[data-fold]'))if(d.dataset.fold in folds)d.open=folds[d.dataset.fold];if(oldKey===vp.dataset.viewKey&&!cutFit){vp.scrollLeft=sx;vp.scrollTop=sy}}if(page==='pieces')restoreCatalogList(oldCatalog);}
function applyCutZoom(){const a=$('cutBoard'),vp=$('cutViewport');if(!a||!vp)return;const w=+a.dataset.vwidth,h=+a.dataset.vheight;if(cutFit)cutZoom=Math.min(vp.clientWidth/w,14);const px=w*cutZoom,py=h*cutZoom;a.style.width=px+'px';a.style.height=py+'px';a.style.minWidth=a.style.width;a.setAttribute('width',px);a.setAttribute('height',py);$('cutZoom').value=Math.max(.5,cutZoom);$('cutZoomRead').textContent=cutFit?'Fit':Math.round(cutZoom/5*100)+'%';const b=$('panel').querySelector('[data-key="cutFit"]');b?.classList.toggle('active',cutFit)}
window.addEventListener('resize',()=>{if(page==='cut'&&cutFit)applyCutZoom()});
function redraw(){if(page==='full')$('drawing').innerHTML=scene()}
$('nav').addEventListener('click',e=>{let b=e.target.closest('[data-key]');if(b&&b.dataset.value!==page){rememberView();page=b.dataset.value;render();window.scrollTo(0,0)}});
$('panel').addEventListener('click',e=>{const wo=e.target.closest('[data-work-open]');if(wo){workOpen(wo.dataset.workOpen);return}if(e.target.closest('[data-work-queue]')){animationFocus=false;page='work';workFilter='available';render();return}const wa=e.target.closest('[data-work-have-all]');if(wa){for(const k of workRule(wa.dataset.workHaveAll).pieces)saved.work.availability[k]='present';save();workRefresh();return}const waa=e.target.closest('[data-work-aids-all]');if(waa){const key=waa.dataset.workAidsAll,r=workRecordEdit(key);r.aids??={};for(const k of workRule(key).aids)r.aids[k]=true;save();workRefresh();return}const wup=e.target.closest('[data-work-undo-partial]');if(wup){delete workRecordEdit(wup.dataset.workUndoPartial).partial;save();workRefresh();return}const whp=e.target.closest('[data-work-record-partial]');if(whp){const key=whp.dataset.workRecordPartial;if(workRule(key).partial&&confirm('Confirm only B6 is already physically finished and cured. Do not mark B7/B8 complete.')){const r=workRecordEdit(key);r.partial=true;delete r.deferred;save();workRefresh()}return}const wd=e.target.closest('[data-work-defer]');if(wd){const key=wd.dataset.workDefer,reason=wd.closest('.work-panel').querySelector('[data-work-reason]').value;workDefer(key,reason);if(page==='full'&&guideMode&&key===sceneSelection+':'+guideIndex(sceneSelection))returnToChecklist();else workRefresh();return}const wr=e.target.closest('[data-work-resume]');if(wr){delete workRecordEdit(wr.dataset.workResume).deferred;save();workRefresh();return}const wc=e.target.closest('[data-work-complete]');if(wc){if(confirm('Is this physical operation finished, fitted and any glue cured?')){workComplete(wc.dataset.workComplete);workRefresh()}return}const wh=e.target.closest('[data-work-record]');if(wh){if(confirm('Record only if this operation was already physically completed, fitted and cured. This will not complete any earlier step.')){workComplete(wh.dataset.workRecord,true);workRefresh()}return}const wp=e.target.closest('[data-work-partial]');if(wp){const key=wp.dataset.workPartial,s=workStatus(key);if(s.base==='partial'&&!s.r.deferred&&confirm('Confirm B6 only is physically finished and cured. B7/B8 remain blocked.')){workRecordEdit(key).partial=true;save();workRefresh()}return}const wu=e.target.closest('[data-work-undo]');if(wu){const key=wu.dataset.workUndo;unpackLegacyDone(key.split(':')[0]);workRecordEdit(key).done=false;save();workRefresh();return}const wf=e.target.closest('[data-work-found]');if(wf){saved.work.availability[wf.dataset.workFound]='present';save();workRefresh();return}if(e.target.closest('[data-animation-focus]')){toggleAnimationFocus();return}const cp=e.target.closest('[data-catalog-piece]');if(cp){selectCatalogPiece(cp.dataset.catalogPiece);return}const cb=e.target.closest('[data-catalog-board]');if(cb){board=cb.dataset.catalogBoard;sheet=Number(cb.dataset.catalogSheet);unit=cb.dataset.catalogTarget;selectedPart=unit;row='all';cutFit=true;page='cut';render();$('cutViewport')?.scrollIntoView?.({block:'nearest'});return}const cr=e.target.closest('[data-catalog-rotate]');if(cr){catalogAngle+=Number(cr.dataset.catalogRotate);const overview=$('catalogContext').querySelector('.catalog-frame-context')?.open;$('catalogContext').innerHTML=catalogContext(catalogItems().find(a=>a.key===catalogKey));const nextOverview=$('catalogContext').querySelector('.catalog-frame-context');if(nextOverview)nextOverview.open=!!overview;return}if(e.target.closest('[data-catalog-restart]')){catalogStep=-1;catalogAction=0;$('catalogAssembly').innerHTML=catalogAssembly(catalogItems().find(a=>a.key===catalogKey));return}const ca=e.target.closest('[data-catalog-action]');if(ca||e.target.closest('[data-catalog-replay]')){if(ca)catalogAction+=Number(ca.dataset.catalogAction);$('catalogAssembly').innerHTML=catalogAssembly(catalogItems().find(a=>a.key===catalogKey));return}const vs=e.target.closest('[data-visual-step]');if(vs){advanceVisual(sceneSelection,Number(vs.dataset.visualStep));return}const vj=e.target.closest('[data-visual-jump]');if(vj){resetGuideCamera();saved.visualPhase[sceneSelection]={step:guideIndex(sceneSelection),phase:Number(vj.dataset.visualJump)};save();refreshAssembly();return}const hs=e.target.closest('[data-hinge-step]');if(hs){const {door,n}=hingeState(sceneSelection);if(door){saved.hingeSteps[sceneSelection+':'+door.part]=Math.max(0,Math.min(3,n+Number(hs.dataset.hingeStep)));save();refreshHinge()}return}if(e.target.closest('[data-hinge-replay]')){refreshHinge();return}if(e.target.closest('[data-start-build]')){const id=nextBuild();if(id)selectScene(id);return}const st=e.target.closest('[data-assembly-step]');if(st){saved.assemblySteps[sceneSelection]=Math.max(0,Math.min(p.buildGuide.guides[sceneSelection].length-1,guideIndex(sceneSelection)+Number(st.dataset.assemblyStep)));save();refreshAssembly();return}if(e.target.closest('[data-assembly-restart]')){restartAssembly(sceneSelection);return}if(e.target.closest('[data-assembly-replay]')){refreshAssembly();return}if(e.target.closest('[data-assembly-complete]')){returnToChecklist();return}const ob=e.target.closest('[data-object-board]');if(ob){board=ob.dataset.objectBoard;sheet=Number(ob.dataset.objectSheet);unit=ob.dataset.objectFilter;row='all';selectedPart='';cutFit=true;page='cut';render();$('cutViewport')?.scrollIntoView?.({block:'nearest'});return}if(e.target.closest('[data-object-back]')){page='full';render();$('objectDetails')?.scrollIntoView?.({block:'nearest'});return}if(e.target.closest('[data-scene-clear]')){selectScene('');return}let b=e.target.closest('[data-key]');if(b){const k=b.dataset.key,v=b.dataset.value;if(k==='page')page=v;if(k==='distressFilter')distressFilter=v;if(k==='workFilter')workFilter=v;if(k==='mode')mode=v;if(k==='structureView'){structureView=v==='structure';}if(k==='structureFloors')structureFloors=v;if(k==='structureWalls')structureWalls=v;if(k==='wall')wall=v;if(k==='board'){board=v;sheet=0;row=unit='all';selectedPart='';if(b.hasAttribute('data-gocut')){page='cut';unit='D'}}if(k==='sheet'){sheet=Number(v);row='all';selectedPart=''}if(k==='grainAxis'){if(v==='unknown'&&saved.grainLayout[board]==='aligned')saved.grainLayout[board]='straight';saved.grainAxis[board]=v;sheet=0;row='all';selectedPart='';save()}if(k==='grainLayout'){if(v==='aligned'&&!['x','y'].includes(saved.grainAxis[board])){alert('Choose the actual sheet grain direction first.');return}saved.grainLayout[board]=v;sheet=0;row='all';selectedPart='';save()}if(k==='cutFit')cutFit=true;if(k==='cutZoom'){cutFit=false;cutZoom=Number(v)}if(k==='cutStep'){cutFit=false;cutZoom=Math.min(14,Math.max(.5,cutZoom*(Number(v)>0?1.4:1/1.4)))}if(k==='cutLabel')cutLabel=v;if(k==='row')row=v;if(k==='unit')unit=v;render()}const piece=e.target.closest('[data-part]');if(piece&&!e.target.matches('input')){const vp=$('cutViewport'),sx=vp?.scrollLeft||0,sy=vp?.scrollTop||0;selectedPart=piece.dataset.part;render();if($('cutViewport')){$('cutViewport').scrollLeft=sx;$('cutViewport').scrollTop=sy}}if(e.target.hasAttribute('data-resetprotocol')){delete saved.protocol[board+':'+sheet+(board!=='thinSmall'&&saved.grainLayout[board]==='aligned'?':grain-'+saved.grainAxis[board]:'')];save();render()}if(e.target.hasAttribute('data-resetview')){angle=-25;tilt=32;zoom=1;render()}if(e.target.hasAttribute('data-resetedits')&&confirm('Reset local furniture edits?')){saved.edits={};save();render()}if(e.target.hasAttribute('data-export')){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}));a.download='mb-miniature-backup.json';a.click();URL.revokeObjectURL(a.href)}});
$('panel').addEventListener('input',e=>{const t=e.target;if(t.id==='catalogSearch'){catalogQuery=t.value;refreshCatalogResults();return}if(t.id==='cutZoom'){cutFit=false;cutZoom=+t.value;applyCutZoom()}if(t.id==='angle'){angle=+t.value;redraw()}if(t.id==='tilt'){tilt=+t.value;redraw()}if(t.id==='zoom'){zoom=+t.value;redraw()}if(t.id==='finish'){finish=t.value;redraw()}});
$('panel').addEventListener('change',e=>{let t=e.target;if(t.hasAttribute('data-guide-jump')){goGuideStep(sceneSelection,Number(t.value));return}if(t.dataset.workAvailability){const k=t.dataset.workAvailability;saved.work.availability[k]=t.value;save();workRefresh();return}if(t.dataset.workAid){const r=workRecordEdit(t.dataset.workAid);r.aids??={};r.aids[t.dataset.aidKey]=t.checked;save();workRefresh();return}if(t.matches('[data-paint-pick]')){for(const card of t.closest('.paint-orientation').querySelectorAll('[data-paint-card]'))card.hidden=card.dataset.paintCard!==t.value;return}if(t.id==='catalogUnit'){catalogUnit=t.value;refreshCatalogResults();return}if(t.id==='catalogStep'){catalogStep=Number(t.value);catalogAction=0;$('catalogAssembly').innerHTML=catalogAssembly(catalogItems().find(a=>a.key===catalogKey));return}if(t.dataset.distressSort){saved.distressSorted[t.dataset.distressSort]=t.checked;save();const g=t.closest('.distress-group'),checks=[...g.querySelectorAll('[data-distress-sort]')];g.querySelector('[data-distress-count]').textContent=checks.filter(c=>c.checked).length+' / '+checks.length+' sorted';return}if(t.dataset.collect){saved.collected[t.dataset.collect]=t.checked;if(t.checked&&['missing','unknown'].includes(saved.work.availability[t.dataset.collect])&&(!reworkKeys.has(t.dataset.collect)||saved.rework[t.dataset.collect]))saved.work.availability[t.dataset.collect]='present';save();const id=t.dataset.collect.split(':')[0],items=prepItems(id),n=items.filter(v=>saved.collected[id+':'+v.key]).length;const el=t.closest('.prep-guide')?.querySelector('[data-prep-count]');if(el)el.textContent='Gather pieces · '+n+' / '+items.length;return}if(t.id==='assemblyAllIds'){saved.assemblyAllIds=t.checked;save();refreshAssembly();return}if(t.id==='hingeDoor'){saved.hingeDoor[sceneSelection]=t.value;save();refreshHinge();return}if(t.id==='scenePicker'){selectScene(t.value);return}if(t.id==='showGrain'){showGrain=t.checked;render()}if(t.id==='cutGuides'){cutGuides=t.checked;render()}if(t.dataset.protocol!==undefined){const pk=board+':'+sheet+(board!=='thinSmall'&&saved.grainLayout[board]==='aligned'?':grain-'+saved.grainAxis[board]:'');saved.protocol[pk]??={};saved.protocol[pk][t.dataset.protocol]=t.checked;save();const summary=t.closest('details')?.querySelector('summary strong');if(summary)summary.textContent='Drawing protocol · '+Object.values(saved.protocol[pk]).filter(Boolean).length+'/11 complete'}if(t.id==='labels'){labels=t.checked;render()}if(t.id==='doors'){doors=t.checked;render()}if(t.dataset.cut){if(reworkKeys.has(t.dataset.cut))saved.rework[t.dataset.cut]=t.checked;else saved.cut[t.dataset.cut]=t.checked;if(t.checked&&['missing','unknown'].includes(saved.work.availability[t.dataset.cut]))saved.work.availability[t.dataset.cut]='present';save();render()}if(t.dataset.done){saved.done[t.dataset.done]=t.checked;save()}if(t.dataset.edit){const [id,k]=t.dataset.edit.split(':');if(t.value!==''&&t.checkValidity()){saved.edits[id]??={};saved.edits[id][k]=+t.value;save();render()}}});
$('panel').addEventListener('keydown',e=>{if(e.key==='Escape'&&animationFocus){toggleAnimationFocus();return}if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-part]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
let drag=null;
$('panel').addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0&&e.target.closest('#scene')&&!e.target.closest('[data-guide-art]')){drag={x:e.clientX,y:e.clientY,angle,tilt,id:e.target.closest('[data-scene-object]')?.dataset.sceneObject,pointer:e.pointerId,moved:false};$('panel').setPointerCapture(e.pointerId);e.preventDefault()}});
$('panel').addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointer)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;angle=((drag.angle+dx*.65+540)%360)-180;tilt=Math.max(8,Math.min(85,drag.tilt+dy*.35));$('angle').value=angle;$('tilt').value=tilt;redraw()});
$('panel').addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.pointer)return;const d=drag;drag=null;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6&&d.id)selectScene(d.id)});
for(const event of ['pointercancel','lostpointercapture'])$('panel').addEventListener(event,e=>{if(drag?.pointer===e.pointerId)drag=null});
installCutEditor();
// One lookup surface shared by the board, miniature and assembly player.
const finder=$('finder'),input=$('findInput'),results=$('matches'),trail=[];
const findItem=key=>catalogItems().find(a=>a.key===key);
const cutState=a=>isCut({...a,u:by(a.uid)||{id:a.uid}});
const installed=a=>catalogRelated(a).filter(r=>r.primary).map(r=>workDone(a.uid+':'+r.i));
function summaryFor(a){
 if(a.retired)return 'Superseded';
 const steps=installed(a);
 return [cutState(a)&&'Cut',saved.distressSorted[a.key]&&'Sorted',saved.sanded?.[a.key]&&'Sanded',saved.collected[a.key]&&'Collected',saved.painted?.[a.key]&&'Painted',steps.length&&steps.every(Boolean)&&'Assembled'].filter(Boolean).join(' · ');
}
function pieceButton(a){
 return a?'<button data-inspect="'+esc(a.key)+'">'+esc(a.id)+' · Details & progress</button>':'';
}
function pieceLinks(id,step,frame){
 const hinge=p.hinges?.doors?.[id]?.find(v=>v.part===step.doorPart),mag=p.magnets?.doors?.[id]?.find(v=>v.part===step.doorPart),context=id==='E'&&step.parts.some(k=>/^ES|^EB/.test(k))?['E1','E2','E3','E4']:[];const named=(String(step.text||'').match(/\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*\b/g)||[]).filter(k=>findItem(id+':'+k)&&!findItem(id+':'+k).retired),keys=new Set([...step.parts,...named,step.doorPart,...context,...(hinge?.fixedParts||[]),mag?.fixedPart,...(frame?.items||[]).flatMap(v=>[v.piece,v.mate].filter(k=>typeof k==='string'&&findItem(id+':'+k)))].filter(Boolean)),items=[...keys].map(k=>{const w=workPiece(id+':'+k),a=findItem(id+':'+k);return {key:k,name:friendlyPiece(id,k,w.name),a}});
 const groups=new Map();for(const v of items){if(!groups.has(v.name))groups.set(v.name,[]);groups.get(v.name).push(v)}
 return '<details class="named-parts" open><summary>Pieces in this step ('+items.length+')</summary><div class="named-piece-grid">'+[...groups].map(([name,vs])=>'<div><b>'+esc(name)+'</b><span>'+vs.map(v=>v.a?'<button data-inspect="'+esc(v.a.key)+'">'+esc(v.key)+'</button>':'<span class="piece-id">'+esc(v.key)+'</span>').join('')+'</span></div>').join('')+'</div><button class="quiet" data-browse="'+id+'">All pieces for this furniture</button></details>';
}
function friendlyPiece(uid,id,name){
 if(uid==='E'&&/^E[1-4]$/.test(id))return 'Legs (uprights)';
 if(uid==='B'&&/^B1[23]$/.test(id))return name.replace('hinge jamb','fixed hinge support');
 return name.replace(/\bapron\b/gi,'strip between legs').replace(/\bstile\b/gi,'vertical door-frame side').replace(/\bhinge landing\b/gi,'place the hinge attaches').replace(/\bcatch block\b/gi,'magnet support block').replace(/\bupright\b/gi,'vertical post');
}
function inch16(mm){const n=Math.round(mm/25.4*16),whole=Math.floor(n/16),fraction=n%16;if(!fraction)return whole+' in';let d=16,k=fraction;while(k%2===0){k/=2;d/=2}return (whole?whole+' ':'')+k+'/'+d+' in'}
function stepCoach(id,i){return p.guideCoaching?.furniture?.[id+':'+i]||{}}
function fitCoach(c){return '<div class="fit-coach">'+(c.align?'<p><b>Line it up:</b> '+esc(c.align)+'</p>':'')+(c.precision?'<p><b>Fit or measure?</b> '+esc(c.precision)+'</p>':'')+'</div>'}
function guideCheckText(step,c){return c.done||step.setup?.check||'Compare with the finished-step picture. If you used glue, let it set.'}
function guideCheckRow(id,i,status,step,c){return '<div class="guide-completion"><p><b>Done when:</b> '+esc(guideCheckText(step,c))+'</p>'+(status.rule.hardBlock||status.rule.partial?'<span class="work-warning">'+esc(status.rule.hardBlock||status.rule.partial)+'</span>':'<label class="check-action"><input type="checkbox" data-progress-step="'+esc(id+':'+i)+'" '+(status.base==='done'?'checked':'')+' aria-label="'+(status.base==='done'?'Completed':'Mark step complete')+'"> '+(status.base==='done'?'Completed':'Mark step complete')+'</label>')+(status.base!=='done'?'<button class="quiet" data-guide-skip>Skip for now</button>':'')+'</div>'}
function hit(attr,title,sub=''){
 return '<button class="hit" '+attr+'>'+esc(title)+(sub?'<small>'+esc(sub)+'</small>':'')+'</button>';
}
function stepHit(uid,i){
 if(i<0)return '';
 return hit('data-jump="'+uid+':'+i+'"',(workDone(uid+':'+i)?'✓ ':'')+(i+1)+' · '+p.buildGuide.guides[uid][i].title,by(uid).name);
}
function listMatches(scope=''){
 const q=input.value.trim().toLowerCase(),matches=s=>q.split(/\s+/).every(t=>s.toLowerCase().includes(t));
 const pieces=catalogMatches(catalogItems(),q,scope||'all');
 const rows=pieces.map(a=>hit('data-inspect="'+esc(a.key)+'"',a.id+' · '+a.name,[a.unit,a.w+' × '+a.h+' mm',summaryFor(a)].filter(Boolean).join(' · ')));
 const exact=pieces.findIndex(a=>[a.id,a.key].some(k=>k.toLowerCase()===q));
 const architectureHits=scope&&scope!=='M'?[]:Object.keys(p.architecture.groups).filter(id=>matches(sceneObject(id).name)).map(id=>hit('data-furniture="'+esc(id)+'"',sceneObject(id).name,'Architecture / floor build guide')); const furniture=units().filter(u=>scope?u.id===scope:matches(u.name)).map(u=>hit('data-furniture="'+u.id+'"',u.name,'View in miniature & resume guide'));
 const steps=[];
 if(q)for(const [uid,guide] of Object.entries(p.buildGuide.guides))guide.forEach((s,i)=>{
 const hw=(p.hardware[uid]||[]).filter(h=>s.parts.includes(h.id));
 if(matches([by(uid).name,s.title,...s.parts,...hw.map(h=>h.name),s.doorPart,s.magnets?'magnets':'',s.doorPart&&!s.magnets?'hinges':''].join(' ')))steps.push(stepHit(uid,i));
 });
 // Walls & floors steps open in the whole-box walkthrough, as the Build home's next step does.
 const archSteps=!q||scope&&scope!=='M'?[]:p.architecture.stepOrder.filter(i=>matches(p.architecture.steps[i].title+(i===62?' Reinforce the back corner':''))).map(i=>hit('data-arch-open-step="'+i+'" data-arch-owner="facade"',(saved.architectureDone?.[i]?'✓ ':'')+architectureOrderNumber(i)+' · '+p.architecture.steps[i].title,'Walls & floors'));
 const views=scope?[]:tabs.filter(([,name])=>matches(name)).map(([k,name])=>hit('data-view="'+k+'"',name));
 const tools=scope||!q?[]:toolList().filter(t=>matches([t.key,t.name,t.jig?.[1]||''].join(' '))).map(t=>hit('data-tool="'+esc(t.key)+'"',t.name+(t.jig?' · '+t.key:''),'Tool · used in '+t.steps.length+(t.steps.length===1?' step':' steps')));
 results.innerHTML=[exact>=0?rows.splice(exact,1)[0]:'',...furniture,...architectureHits,...tools,...views,...steps,...archSteps,...rows].join('')||'<p>No match. Try a piece ID, furniture, step or tool.</p>';
 finder.scrollTop=0;
}
// Tools and guides live in project.json adaptiveBuild.aids; each is used by the steps whose rule lists it.
function toolList(){
 const rules=Object.keys(p.adaptiveBuild.rules);
 return Object.entries(p.adaptiveBuild.aids).map(([key,a])=>({key,name:a.name,why:a.why||'',instead:a.instead||'',jig:p.buildGuide.jigs.parts.find(v=>v[0]===key),steps:rules.filter(k=>workRule(k).aids?.includes(key)).map(k=>k.split(':')).filter(([uid,i])=>p.buildGuide.guides[uid]?.[Number(i)])}));
}
function showTool(key){
 const t=toolList().find(v=>v.key===key);if(!t)return;
 const size=t.jig&&!['J01','J20'].includes(t.key)?t.jig[2]+' × '+t.jig[3]+' mm · '+t.jig[4]+' needed':'';
 results.innerHTML='<button data-find-back>← Search</button><h3>'+esc(t.name+(t.jig?' · '+t.key:''))+'</h3>'+(size?'<p><small>'+esc(size)+'</small></p>':'')+'<p><b>Why:</b> '+esc(t.why)+'</p><p><b>Instead:</b> '+esc(t.instead)+'</p>'+(t.steps.length?'<h4>Used in</h4>'+t.steps.map(([uid,i])=>stepHit(uid,Number(i))).join(''):'');
 finder.scrollTop=0;
}
function inspect(a){
 const {uid,id,key}=a,boards=catalogBoards(a),related=catalogRelated(a);
 const hinge=p.hinges.doors[uid]?.find(d=>d.part===id),mag=p.magnets.doors[uid]?.find(d=>d.part===id);
 const knobs=(p.hardware[uid]||[]).filter(h=>h.target===id);
 const finish=p.finishes.distressActions.pieces[key],face=p.finishes.faceSorting.pieces[key];
 const check=(k,label,on)=>'<label><input type="checkbox" data-track="'+k+'" '+(on?'checked':'')+'> '+label+'</label>';
 const steps=installed(a);
 results.innerHTML='<button data-browse="'+uid+'">← '+esc(a.unit)+'</button><h3>'+esc(id+' · '+a.name)+'</h3>'+
 esc(a.w+' × '+a.h+' × '+a.t+' mm · '+(a.retired?'Superseded — do not use':a.stock==='plastic'?'Clear plastic':a.uid==='M'?'Walls · test without glue first':'Balsa'))+
 (a.note?'<p>'+remainingNoteText(a)+'</p>':'')+
 (!a.retired&&a.stock!=='plastic'&&a.status!=='existing'?printBatchButton(key):'')+
 (a.retired?'':'<div class="links" data-record="'+esc(key)+'">'+quickChecks(a,boards.length)+
 (face?check('sorted','Sorted',saved.distressSorted[key]):'')+
 (p.buildGuide.guides[uid]?'<button data-found="'+esc(key)+'">'+(workAvailability(key)==='present'?'Have it ✓ · Mark missing':'Mark as found')+'</button>':'')+
 (steps.length?'<small>'+(steps.every(Boolean)?'✓ Assembled':'Assembly · '+steps.filter(Boolean).length+'/'+steps.length+' steps done')+'</small>':'')+'</div>')+
 '<div class="links">'+boards.map(({b,hit,name})=>'<button data-board="'+b+'" data-sheet="'+hit.sheet+'" data-target="'+esc(key)+'">Locate · '+esc(name)+'</button>').join('')+'</div>'+
 [...new Set([...related.map(r=>r.i),...knobs.map(h=>p.buildGuide.guides[uid].findIndex(s=>s.parts.includes(h.id)))])].sort((a,b)=>a-b).map(i=>stepHit(uid,i)).join('')+
 (hinge||mag?'<details><summary>Hardware & mounting</summary>'+[hinge?.material,hinge?.mount,mag?.landing,...knobs.map(h=>h.id+' · '+h.name)].filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('')+'<div class="links">'+[...(hinge?.fixedParts||[]),mag?.fixedPart].map(k=>pieceButton(findItem(uid+':'+k))).join('')+'</div></details>':'')+
 '<details><summary>Paint & distress</summary>'+[finish?.action,finish?.note,face?.note,p.finishes.paintFaces[key]].filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('')+(catalogGeometry(a)?paintOrientationPanel(uid,{parts:[id]},{}):'')+'</details>'+
 (uid==='M'?'<button data-furniture="'+esc(architectureObject(id))+'">Open wall / opening build guide →</button>':'')+'<details open><summary>Where it goes</summary>'+catalogContext(a,false)+'</details>';
 finder.scrollTop=0;
}

function snapshotView(){
 const folds=[...$('panel').querySelectorAll('details')].map(d=>d.open);
 const containers='#cutViewport,.scroller,.animation-stage,.visual-player,.catalog-results,.work-panel';
 const scroll=[...$('panel').querySelectorAll(containers)].map(el=>[el.scrollLeft,el.scrollTop]);
 const x=scrollX,y=scrollY,uid=sceneSelection;
 const step=saved.assemblySteps[uid],frame=saved.visualPhase[uid];
 const state={page,wall,finish,workFilter,distressFilter,board,sheet,row,unit,cutZoom,cutFit,cutLabel,cutGuides,showGrain,selectedPart,layoutEditing,layoutPreview,sceneSelection,guideMode,angle,tilt,zoom,mode,doors,labels,structureView,structureFloors,structureWalls,animationFocus,catalogKey,catalogStep,catalogQuery,catalogUnit,catalogAction,catalogAngle};
 return ()=>{
 ({page,wall,finish,workFilter,distressFilter,board,sheet,row,unit,cutZoom,cutFit,cutLabel,cutGuides,showGrain,selectedPart,layoutEditing,layoutPreview,sceneSelection,guideMode,angle,tilt,zoom,mode,doors,labels,structureView,structureFloors,structureWalls,animationFocus,catalogKey,catalogStep,catalogQuery,catalogUnit,catalogAction,catalogAngle}=state);
 if(page==='full'&&uid){saved.assemblySteps[uid]=step;saved.visualPhase[uid]=frame;save()}
 render();
 $('panel').querySelectorAll('details').forEach((d,i)=>d.open=!!folds[i]);
 $('panel').querySelectorAll(containers).forEach((el,i)=>{if(scroll[i])el.scrollTo(...scroll[i])});
 window.scrollTo(x,y);
 };
}
function rememberView(){
 rememberPlace();
 trail.push(snapshotView());
 if(trail.length>24)trail.shift();
 $('returnView').hidden=!!globalThis.history?.pushState;
}
function returnView(){
 if(globalThis.history?.state?.mbIndex>0){history.back();return;}
 trail.pop()?.();
 $('returnView').hidden=!trail.length;
}
$('returnView').onclick=returnView;
function openFind(key,scope){
 // A bare open (button, Cmd+K) resumes the last query; opening for a piece or scope starts clean.
 if(key||scope)input.value='';
 if(!finder.open)finder.showModal();
 const a=findItem(key);
 if(a)inspect(a);
 else {listMatches(scope);if(!scope){input.focus();input.select()}}
}
$('findOpen').onclick=()=>openFind();
$('dismiss').onclick=()=>finder.close();
input.oninput=()=>listMatches();
input.onkeydown=e=>{if(e.key==='Enter')results.querySelector('.hit')?.click();if(e.key==='Escape'){e.preventDefault();finder.close()}};
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openFind()}
});
results.onclick=e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if('findBack' in d){listMatches();return}
 if(d.found){
 const k=d.found;
 saved.work.availability[k]=workAvailability(k)==='present'?'missing':'present';
 save();snapshotView()();inspect(findItem(k));return;
 }
 if(d.printAdd){if(printState().selection[d.printAdd]){finder.close();goPrimary('print')}else{printError='';if(!printAdd(d.printAdd))alert(printError||'This part needs a measured size or is not printable.');updatePrintAddButtons()}return}
 if(d.inspect){inspect(findItem(d.inspect));return}
 if(d.tool){showTool(d.tool);return}
 if(d.browse){input.value='';listMatches(d.browse);return}
 finder.close();rememberView();animationFocus=false;
 if(d.jump){workOpen(d.jump);document.querySelector('.animation-stage')?.scrollIntoView();return}
 if(d.archOpenStep!==undefined){openArchitectureStep(d.archOwner,+d.archOpenStep);return}
 if(d.board){
 board=d.board;sheet=Number(d.sheet);unit=selectedPart=d.target;row='all';cutFit=true;layoutEditing=layoutPreview=false;
 page='cut';render();$('cutViewport').scrollIntoView({block:'center'});return;
 }
 if(d.furniture){page='full';selectScene(d.furniture);$('objectDetails')?.scrollIntoView();return}
 page=d.view;render();window.scrollTo(0,0);
};
results.onchange=e=>{
 const t=e.target;
 if(t.matches('[data-paint-pick]')){
 results.querySelectorAll('[data-paint-card]').forEach(c=>c.hidden=c.dataset.paintCard!==t.value);return;
 }
 if(!t.dataset.track)return;
 const key=t.closest('[data-record]').dataset.record;
 if(t.dataset.track==='cut'){
 (reworkKeys.has(key)?saved.rework:saved.cut)[key]=t.checked;
 if(t.checked&&['missing','unknown'].includes(saved.work.availability[key]))saved.work.availability[key]='present';
 }else if(t.dataset.track==='sorted')saved.distressSorted[key]=t.checked;
 else if(t.dataset.track==='sand')(saved.sanded??={})[key]=t.checked;
 else if(t.dataset.track==='collect'){
 saved.collected[key]=t.checked;
 if(t.checked&&['missing','unknown'].includes(saved.work.availability[key])&&(!reworkKeys.has(key)||saved.rework[key]))saved.work.availability[key]='present';
 }else (saved.painted??={})[key]=t.checked;
 save();
 const restore=snapshotView();restore();
 const found=results.querySelector?.('[data-found]');
 if(found&&found.dataset.found===key)found.textContent=workAvailability(key)==='present'?'Have it ✓ · Mark missing':'Mark as found';
};
$('panel').addEventListener('click',e=>{
 const t=e.target,d=t.closest('button')?.dataset;
 const ref=t.closest('[data-card-link]');
 if(ref){e.preventDefault();openFind(ref.dataset.cardLink);return}
 if(d?.return!==undefined){returnView();return}
 if(d?.browse||d?.inspect||d?.search!==undefined){openFind(d.inspect,d.browse);return}
 if(t.closest('[data-catalog-board],[data-object-board],[data-work-open],[data-work-queue]'))rememberView();
 const part=t.closest('[data-part]');
 if(part&&!layoutEditing&&!t.closest('input')&&findItem(part.dataset.part)){
 openFind(part.dataset.part);return;
 }
 const shape=t.closest('[data-assembly-piece],[data-visual-part],[data-assembly-label]');
 if(shape){
 const uid=page==='pieces'?catalogKey.split(':')[0]:sceneSelection;
 const key=shape.dataset.pieceFace||uid+':'+(shape.dataset.assemblyPiece||shape.dataset.visualPart||shape.dataset.assemblyLabel);
 if(findItem(key))openFind(key);
 }
},true);
// The last build or board is independent of browsing reference material.
let resumePoint=null;
const resumeKey='mb-workplace-v1';
function readPoint(){
 try{
 const v=JSON.parse(localStorage.getItem(resumeKey));
 if(v?.page==='remaining'&&['wood','card'].includes(v.material))return v;
 if(v?.page==='full'&&(Object.hasOwn(p.buildGuide.guides,v.id)||Object.hasOwn(p.architecture.groups,v.id)))return v;
 if(v?.page==='cut'&&boardTypes.some(([b])=>b===v.board)&&Number.isInteger(v.sheet)&&v.sheet>=0&&Number.isFinite(v.cutZoom)&&typeof v.unit==='string'&&typeof v.selectedPart==='string')return v;
 }catch{}
 return null;
}
function rememberPlace(){
 if(page==='cut'){
 const vp=$('cutViewport');
 resumePoint={page,board,sheet,row,unit,selectedPart,cutZoom,cutFit,x:vp?.scrollLeft||0,y:vp?.scrollTop||0};
 }else if(page==='remaining'){resumePoint={page,material:remainingMaterial};
 }else if(page==='full'&&(p.buildGuide.guides[sceneSelection]||p.architecture.groups[sceneSelection])){
 resumePoint={page,id:sceneSelection,focus:animationFocus};
 }else return;
 try{localStorage.setItem(resumeKey,JSON.stringify(resumePoint))}catch{}
}
function resume(autostart=false){
 const v=resumePoint;if(!v)return;
 animationFocus=false;page=v.page;
 if(page==='remaining'){remainingMaterial=v.material;render();return;}
 if(page==='full'){
 sceneSelection=v.id;guideMode='';
 if(p.buildGuide.guides[v.id]){const i=nextFurnitureStep(v.id);if(!autostart&&i>=0){workOpen(v.id+':'+i,true);return;}render();window.scrollTo(0,0);}else{animationFocus=!!v.focus;render();document.querySelector('.animation-stage')?.scrollIntoView();}
 }else{
 ({board,sheet,row,unit,selectedPart,cutZoom,cutFit}=v);
 layoutEditing=layoutPreview=false;
 render();const vp=$('cutViewport');vp.scrollTo(v.x,v.y);vp.scrollIntoView({block:'center'});
 }
}
function primaryNav(){
 const section=page==='full'?'full':['remaining','cut','pieces','distress','print'].includes(page)?'remaining':'build',tool=toolTabs.find(([k])=>k===page);
 return '<div class="main-tabs">'+[['build','Build'],['full','Explore'],['remaining','Pieces']].map(([k,label])=>'<button data-primary-nav="'+k+'" aria-pressed="'+(section===k)+'" class="'+(section===k?'active':'')+'">'+label+'</button>').join('')+'</div>'+(section==='remaining'?'<div class="piece-tabs">'+[['remaining','To cut'],['pieces','All pieces'],['cut','Original boards']].map(([k,t])=>'<button data-primary-nav="'+k+'" aria-current="'+(k===page?'page':'false')+'" class="'+(k===page?'active':'')+'">'+t+'</button>').join('')+'</div>':'')+'<details class="nav-tools'+(tool?' active':'')+'"><summary><span class="nav-tool-name">'+esc(tool?tool[1]:'More')+'</span></summary>'+buttons(toolTabs,'page',page)+'</details>';
}
function nextTask(key=''){
 const task=suggestedTask(key);
 if(!task)return '<div class="next-card"><div><h3>No ready steps right now</h3><p>Review skipped or blocked work when you are ready.</p></div><button data-review>Review progress &amp; holds</button></div>';
 const open=task.kind==='arch'?'data-arch-open-step="'+task.key+'" data-arch-owner="facade"':'data-work-open="'+esc(task.key)+'"';
 const action=(a,t)=>'<button data-suggestion-action="'+a+'" data-suggestion-kind="'+task.kind+'" data-suggestion-key="'+esc(task.key)+'">'+t+'</button>';
 return '<div class="next-card"><div><small>'+esc(task.context)+' · '+(task.ready?'Next step':'Check supplies')+'</small><h3>'+esc(task.title)+'</h3></div><div class="next-actions"><button class="primary" '+open+'>Start step →</button>'+action('skip','Skip for now')+(task.canComplete!==false?action('done','Mark completed'):'')+'</div></div>';
}
function blockers(status){
 if(status.base==='done'||status.status==='ready')return '';
 const reason=status.r.deferred?'Saved for later':status.base==='blocked'?'Wait to glue':status.base==='check'?'Check supplies':'Before you build';
 const short=status.rule.hardBlock||status.rule.partial||(status.deps.length?'Finish '+workStepName(status.deps[0])+' first.':status.omitted?.length?'Review skipped piece: '+status.omitted.map(k=>workPiece(k).id).join(', ')+'.':status.missing.length?'Missing '+status.missing.map(k=>workPiece(k).id).join(', ')+'.':status.unknown.length?'Confirm '+status.unknown.map(k=>workPiece(k).id).join(', ')+'.':status.r.deferred?workReasons[status.r.deferred]:'Confirm setup before glue.');
 return '<details class="holds" role="status"><summary><b>'+esc(reason)+':</b> '+esc(short)+'</summary><p>'+esc(workStatusText(status))+'</p><div class="links">'+status.deps.map(k=>'<button data-work-open="'+esc(k)+'">'+esc(workStepName(k))+'</button>').join('')+'<button data-supplies>Check supplies / options</button>'+(status.base==='blocked'||status.r.deferred?'<button data-work-queue>Find work I can do now</button>':'')+'</div></details>';
}
function quickChecks(a,canCut){
 if(!a||a.retired||a.status==='existing')return '';
 const checks=[];
 if(canCut)checks.push(['cut',reworkKeys.has(a.key)?'Replacement cut':'Cut',cutState(a)]);
 if(a.stock!=='plastic')checks.push(['sand','Sanded',saved.sanded?.[a.key]],['paint','Painted',saved.painted?.[a.key]]);
 if(p.buildGuide.guides[a.uid])checks.push(['collect','Collected',saved.collected[a.key]]);
 return '<div class="links checks" data-record="'+esc(a.key)+'">'+checks.map(([k,name,on])=>'<label><input type="checkbox" data-track="'+k+'" '+(on?'checked':'')+'> '+name+'</label>').join('')+'</div>';
}
// Static result previews use the same canonical 3D shapes as the player, not animation frames.
const resultCache=new Map();
function resultModel(id,i){
 const steps=p.buildGuide.guides[id],step=steps[i],current=new Set(step.parts),all=assemblyShapes(id,step.scene);
 let visible=new Set(steps.slice(0,i+1).filter(v=>v.scene===step.scene).flatMap(v=>v.parts)),sh=all.filter(q=>visible.has(q.key)),angle=-35,tilt=36,note='',marks=[],ghost=new Set();
 if(step.installation){note='Finished unit · place as shown in the installation guide.';if(id==='W')note='Mount both finished shelves on the wall; use the installation guide.';}
 if(id==='S'&&step.sinkAction==='upgradeFit'){sh=all.filter(q=>['S1','S2','S3','S5','SN1','SN2'].includes(q.key));ghost=new Set(['SN1','SN2']);current.add('SN1');current.add('SN2');tilt=48;note='Loose divider and front wall; sand to fit if needed.';}
 if(id==='S'&&step.sinkAction==='divider'){tilt=48;note='Divider top 14 mm below cabinet top; remove supports after setting.';}
 if(id==='S'&&step.sinkAction==='clay'){tilt=58;note='Thin clay lining · rounded corners, dry fully.';}
 if(id==='S'&&step.sinkAction==='pipe'){tilt=12;note='Decorative pipe under divider; no real drain hole.';}
 if(id==='S'&&step.sinkAction==='ceramic'){tilt=60;note='Smooth white ceramic-look basin, about 37 × 22 mm before rounded corners.';}
 if(/^(Attach the back|Back panel|Brace the back)/.test(step.title))angle=145;
 if(id==='W'&&i===0||id==='T'&&i===0||id==='E'&&i===0||id==='AC'&&i===0){sh=sh.map((q,j)=>({...q,rotation:null,x:j*(q.size[0]+4),y:0,z:0}));note='Separate matching pieces · not glued yet.';}
 if(id==='W'&&(i===1||i===2)){const keys=i===1?['W1','WB5','WB6']:['W2','WB7','WB8'];sh=all.filter(q=>keys.includes(q.key));tilt=-25;note='Two brackets attached underneath; shelf not mounted.';}
 if(step.catchLanding||step.magnets){
  const doors=(p.magnets.doors[id]||[]).filter(v=>!step.doorPart||v.part===step.doorPart);
  // Hardware size/setback depends on the real magnets; show only a schematic landing marker.
  if(doors.length){
   const keys=new Set(doors.flatMap(v=>[v.fixedPart,id==='O'?'G3':v.part]));
   const blocks=all.filter(q=>doors.some(d=>d.fixedPart===q.key));
   sh=all.filter(q=>keys.has(q.key));ghost=new Set(sh.filter(q=>!blocks.includes(q)).map(q=>q.key));
   for(const q of blocks){current.add(q.key);marks.push({p:[q.x+q.size[0]/2,q.y+q.size[1]+.1,q.z+q.size[2]/2],label:q.key,color:'#70548e'});}
   if(id==='O'){note='Optional catch · confirm full real magnet footprint; do not force.';}
   else note=step.magnets?'Magnet pair on fixed landing + door rear; test closing. Dots are schematic.':'Fixed landing fitted; use real magnet pair to set depth.';
   tilt=25;
  }
 }
 if(/^Hang/.test(step.title))note='Door attached to fixed wood. Check the gap and test the swing after the glue sets.';
 if(step.fitCheck&&!note)note=step.visualNote||'Dry-fit and check; do not assume glued.';
 if(!sh.length){sh=all.filter(q=>!q.temporary);note=note||'Reference only; verify actual fit.';}
 return {sh,current,angle,tilt,note,marks,ghost};
}
function resultPreview(id,i){
 const cacheKey=id+':'+i+':'+JSON.stringify(saved.edits[id]||{});
 if(resultCache.has(cacheKey))return resultCache.get(cacheKey);
 const step=p.buildGuide.guides[id][i],m=resultModel(id,i),project=sceneProjection(m.angle,m.tilt);
 const {faces,points}=projectedScene(m.sh,project,(q,v,j)=>{
  const highlight=m.current.has(q.key),palette=q.shape==='clayBowl'?['#e2e1dc','#e8e7e2','#faf9f6']:q.previewFinish?['#738b99','#9ab2c0','#d5e2e9']:q.shape==='glass'?['#77aebd','#91c8d4','#bde4eb']:highlight?['#bd792f','#dfa752','#f4cc85']:['#729181','#a2bbad','#c9dbce'];
  return {highlight,ghost:m.ghost.has(q.key),c:palette[j]||palette[1],ref:shapePieceRef(q,id)};
 });
 points.push(...m.marks.map(v=>project(v.p)));
 if(!points.length)return '<p>See guide for expected result.</p>';
 const minX=Math.min(...points.map(q=>q[0])),maxX=Math.max(...points.map(q=>q[0])),minY=Math.min(...points.map(q=>q[1])),maxY=Math.max(...points.map(q=>q[1])),scale=Math.min(276/Math.max(1,maxX-minX),154/Math.max(1,maxY-minY)),ox=160-(minX+maxX)/2*scale,oy=85-(minY+maxY)/2*scale,P=q=>[+(ox+q[0]*scale).toFixed(2),+(oy+q[1]*scale).toFixed(2)];
 const art=depthOrder(faces).map(f=>'<polygon'+(f.ref?' data-piece-face="'+esc(f.ref)+'"':'')+' points="'+f.q.map(q=>P(q).join(',')).join(' ')+'" fill="'+f.c+'" stroke="'+(f.highlight?'#81501b':'#496b5c')+'" stroke-width="'+(f.split?0:f.highlight?1.4:.8)+'" '+(f.ghost?'opacity=".28" stroke-dasharray="4 2"':'')+'><title>'+esc(f.key)+'</title></polygon>').join('');
 const dots=m.marks.map(v=>{const [x,y]=P(project(v.p));return '<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+v.color+'" stroke="white" stroke-width="1.4"><title>'+esc(v.label)+'</title></circle>'}).join('');
 const ids=[...m.current].filter(k=>m.sh.some(q=>q.key===k));
 const caption=ids.length?ids.join(' · '):(step.installation?'Finished unit':'Fit / check');
 const svg='<svg class="result-svg" viewBox="0 0 320 170" role="img" aria-label="'+esc('Expected result: '+step.title)+'">'+art+dots+'</svg>';
 const out='<div class="result-art">'+svg+'<strong class="result-ids">'+(ids.length?ids.map(k=>{const ref=shapePieceRef({key:k},id);return ref?'<button type="button" class="inline-piece-ref" data-piece-ref="'+esc(ref)+'">'+esc(k)+'</button>':esc(k)}).join(' · '):esc(caption))+'</strong>'+(m.note?'<small>'+esc(m.note)+'</small>':'')+'</div>';
 resultCache.set(cacheKey,out);return out;
}
function progressMeter(id){
 const st=sceneProgress(id),total=st.total||0;
 return total?'<div class="unit-meter"><progress value="'+st.count+'" max="'+total+'" aria-label="'+esc(sceneObject(id).name+' required build progress')+'"></progress><span>'+Math.round(100*st.count/total)+'%</span></div>':'';
}
function stepChecklistRow(id,i){
 const key=id+':'+i,st=workStatus(key),rec=st.r,done=workDone(key);
 const status=done?'done':rec.deferred||(rec.done===false?'not-done':'unreviewed');
 const options=[['unreviewed','Not reviewed'],['not-done','Not done'],...Object.entries(workReasons)];
 return '<article class="task-row progress-task"><div class="result-thumb"><button class="result-zoom" data-preview-toggle aria-expanded="false" aria-label="Enlarge expected result for '+esc(st.rule.title)+'"><span class="result-label">After this step · ↗</span></button>'+resultPreview(id,i)+'</div><div class="result-task-body"><div class="progress-task-title"><label><input type="checkbox" data-progress-step="'+esc(key)+'" '+(done?'checked':'')+(st.rule.hardBlock||st.rule.partial?whyOff(st.rule.hardBlock||st.rule.partial):'')+' aria-label="'+esc('Completed: '+st.rule.title)+'"> <strong>'+(i+1)+'. '+esc(st.rule.title)+'</strong></label><button data-work-open="'+esc(key)+'">'+(done?'Review':'Guide')+' ↗</button></div>'+
 (done?'<small>✓ Physically completed</small>':'<div class="links"><select data-progress-state="'+esc(key)+'" aria-label="'+esc('Status: '+st.rule.title)+'">'+options.map(([v,t])=>'<option value="'+v+'" '+(v===status?'selected':'')+(v==='unreviewed'?' disabled title="Starting value. Pick a status instead."':'')+'>'+esc(t)+'</option>').join('')+'</select>'+(st.rule.partial?(rec.partial?'<button data-work-undo-partial="'+esc(key)+'">Undo B6 only</button>':'<button data-work-record-partial="'+esc(key)+'">Record B6 only</button>'):'')+'</div><details class="progress-help"><summary>'+esc(st.r.deferred?'Deferred':st.base==='ready'?'Ready':st.base==='check'?'Check supplies':st.base==='blocked'?'Blocked':st.r.partial?'Partially done':workLabels[st.status])+' · details</summary><small>'+esc(workStatusText(st))+'</small></details>')+'</div></article>';
}
function furnitureChecklist(id,groups){
 const pieces=catalogItems().filter(a=>a.uid===id&&!a.retired&&!(id==='S'&&a.id==='S4')),onBoards=new Set(groups.flatMap(g=>g.hit.map(a=>a.key)));
 const steps=p.buildGuide.guides[id].map((_,i)=>i),done=steps.filter(i=>workDone(id+':'+i)),left=steps.filter(i=>!workDone(id+':'+i));
 const pieceRow=a=>'<article class="task-row"><button data-inspect="'+esc(a.key)+'">'+esc(a.id+' · '+a.name)+' ↗</button><small>'+esc(a.w+' × '+a.h+' × '+a.t+' mm')+'</small>'+quickChecks(a,onBoards.has(a.key)||catalogBoards(a).length>0)+'<label>Availability <select data-work-availability="'+esc(a.key)+'" aria-label="'+esc(a.id+' availability')+'">'+[['unknown','Not checked'],['present','Have it'],['missing','Missing']].map(([v,t])=>'<option value="'+v+'" '+(workAvailability(a.key)===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label></article>';
 const missing=pieces.filter(a=>workAvailability(a.key)==='missing').length;
 const unfinished=pieces.filter(a=>{const v=installed(a);return !v.length||!v.every(Boolean)}),finished=pieces.filter(a=>!unfinished.includes(a));
 return '<div class="progress-checklist"><p><strong>'+done.length+' / '+steps.length+' steps checked off · '+left.length+' remaining</strong>'+(missing?' · '+missing+' missing pieces':'')+'</p><progress value="'+done.length+'" max="'+steps.length+'" aria-label="Assembly progress"></progress><details data-progress-steps open><summary>Still to do ('+left.length+')</summary>'+(left.length?left.map(i=>stepChecklistRow(id,i)).join(''):'<p>All steps recorded complete.</p>')+'</details><details data-progress-finished><summary>Completed steps ('+done.length+') · correct if needed</summary>'+done.map(i=>stepChecklistRow(id,i)).join('')+'</details><details data-progress-pieces><summary>Individual pieces · cutting, sanding, paint & gathering ('+pieces.length+')</summary>'+unfinished.map(pieceRow).join('')+(finished.length?'<details><summary>Installed pieces ('+finished.length+')</summary>'+finished.map(pieceRow).join('')+'</details>':'')+'</details></div>';
}
function furnitureDesk(id,groups){
 if(!p.buildGuide.guides[id])return '';
 return '<div class="desk">'+(id==='S'?'<p class="notice"><strong>New big clay basin</strong> · 39 × 24 mm bare opening (1 9/16 × 15/16 in). Keep the old cabinet and doors. Old SB1–SB5 and S4 are reference only; Use the planned SN1–SN6 cuts; sand to fit during assembly if needed.</p>':'')+'<div class="component-actions">'+(nextFurnitureStep(id)>=0?'<button class="primary" data-player>Build next →</button>':'')+'<button data-work-open="'+esc(id+':0')+'">View steps from beginning →</button>'+(groups.length?'<button data-sheets>Cutting boards · '+groups.length+'</button>':'')+'<button data-gather>Gather pieces</button></div>'+furnitureChecklist(id,groups)+prepGuide(id,false)+'</div>';
}
function progressPage(){
 const totals=[...p.buildGuide.order.map(sceneProgress),sceneProgress('facade')],total=totals.reduce((n,v)=>n+(v.total||0),0),count=totals.reduce((n,v)=>n+v.count,0);
 return '<h2>Furniture & architecture progress</h2><div class="overall-progress"><strong>'+count+' / '+total+' required steps finished</strong><div class="unit-meter"><progress value="'+count+'" max="'+total+'" aria-label="Overall required build progress"></progress><span>'+Math.round(100*count/total)+'%</span></div></div><p>Check off physical work you have actually finished. Mark unfinished steps explicitly or give a reason to return later. Playback never checks off a step.</p>'+units().map(u=>{
 if(!p.buildGuide.guides[u.id])return '<p><strong>'+esc(u.name)+'</strong> · '+(u.status==='existing'?'Already built (historical)':'No assembly guide')+'</p>';
 const steps=p.buildGuide.guides[u.id],done=steps.filter((_,i)=>workDone(u.id+':'+i)).length;
 return '<details class="work-group progress-unit" data-progress-unit="'+esc(u.id)+'"><summary><strong>'+esc(u.name)+'</strong> · '+done+'/'+steps.length+' done · '+(steps.length-done)+' left'+(unitBuilt(u.id)?' · Built':'')+progressMeter(u.id)+'</summary>'+furnitureChecklist(u.id,objectBoards(u.id))+'</details>';
 }).join('')+'<details class="work-group progress-unit" data-progress-unit="facade"><summary><strong>Architecture & floors</strong>'+progressMeter('facade')+'</summary>'+architectureChecklist('facade',false)+'</details><button data-export>Export progress backup</button>';
}
function refreshProgressChecklist(){
 if(page==='full'){if(p.architecture.groups[sceneSelection]){render();return}workRefresh();return}
 if(page==='progress'){const open=[...document.querySelectorAll('[data-progress-unit]')].filter(d=>d.open).map(d=>d.dataset.progressUnit);const folds=new Map([...document.querySelectorAll('[data-progress-unit]')].map(d=>[d.dataset.progressUnit,[...d.querySelectorAll('details')].map(x=>x.open)]));const y=scrollY;render();for(const d of document.querySelectorAll('[data-progress-unit]')){d.open=open.includes(d.dataset.progressUnit);d.querySelectorAll('details').forEach((x,i)=>{if(folds.get(d.dataset.progressUnit)?.[i]!==undefined)x.open=folds.get(d.dataset.progressUnit)[i]})}window.scrollTo(0,y);return}
 workRefresh();
}
$('panel').addEventListener('change',e=>{
 const t=e.target,k=t.dataset.progressStep||t.dataset.progressState;if(!k)return;
 const v=t.dataset.progressStep?(t.checked?'done':'not-done'):t.value;
 if(t.dataset.progressStep&&guideMode==='reference'&&!t.checked)guideMode='active';
 if(v==='unreviewed')return;
 recordChecklistStep(k,v);refreshProgressChecklist();
});
$('nav').addEventListener('click',e=>{
 const primary=e.target.closest('[data-primary-nav]');if(primary){goPrimary(primary.dataset.primaryNav);return;}
 if(e.target.closest('[data-order-box]')){page='full';selectScene('facade');return;}if(e.target.closest('[data-home]')){rememberView();animationFocus=false;page='full';sceneSelection='';guideMode='';render();window.scrollTo(0,0)}
 if(e.target.closest('[data-continue]')){rememberView();resume()}
});
$('panel').addEventListener('click',e=>{
 const t=e.target.closest('button');if(!t)return;
 if(t.hasAttribute('data-preview-toggle')){const expanded=t.getAttribute('aria-expanded')==='true';t.setAttribute('aria-expanded',String(!expanded));t.closest('.progress-task').classList.toggle('preview-expanded',!expanded);return}
 if(t.hasAttribute('data-review')){rememberView();animationFocus=false;page='work';workFilter='all';render();window.scrollTo(0,0);return}
 if(t.hasAttribute('data-guide-back')){returnToChecklist();return}
 if(t.dataset.guideDone){if(confirm('Confirm this physical step is finished, fitted and any glue cured.')&&recordChecklistStep(t.dataset.guideDone,'done'))returnToChecklist();return}
 if(t.hasAttribute('data-player')){const i=nextFurnitureStep(sceneSelection);if(i>=0){rememberView();workOpen(sceneSelection+':'+i,true)}return}
 const targets={gather:'.prep-guide',sheets:'[data-board-fold]',supplies:'[data-work-section="step-work"]',guideSkip:'[data-work-section="step-work"]'};
 for(const [k,selector] of Object.entries(targets))if(k in t.dataset){
 const el=document.querySelector(selector);if(!el)return;
 if(el.tagName==='DETAILS')el.open=true;
 if(k==='supplies'||k==='guideSkip'){const inner=el.querySelector('[data-work-section="'+(k==='supplies'?'supplies':'defer')+'"]');if(inner)inner.open=true}
 el.scrollIntoView({block:'start'});return;
 }
});
$('panel').addEventListener('change',e=>{
 if(e.target.dataset.track)results.onchange(e);
 if(e.target.dataset.collect)workRefresh();
 if(e.target.id==='remaining'){saved.showFinishedCuts=!e.target.checked;save();render()}
});
function syncDesk(){
 const desk=document.querySelector('.desk');if(!desk)return;
 const open=[...desk.querySelectorAll('details')].map(d=>d.open);
 desk.outerHTML=furnitureDesk(sceneSelection,objectBoards(sceneSelection));
 document.querySelectorAll('.desk details').forEach((d,i)=>d.open=!!open[i]);
}
window.addEventListener('pagehide',rememberPlace);
document.addEventListener('visibilitychange',()=>{if(document.hidden)rememberPlace()});
// Remaining cuts: use stable existing cut IDs, separate from original board coordinates.
const remainingMaterials={thick:'3 mm wood',thin:'Thin wood (~1.5 mm)',card:'Cardstock'};
let remainingMaterial='wood';
let remainingSearch='';
const remainingDefaults={thick:[Math.floor(p.material.board[0]),Math.floor(p.material.board[1]),'x'],thin:[...p.material.thinBalsa.small,'x'],card:[0,0,'none']};
function remainingStock(m){return saved.remainingStock?.[m]||remainingDefaults[m]}
const remainingMeasured=a=>!a.measure||!!saved.remainingSizes?.[a.key];
function remainingItems(){
 const archReports=new Set([...(p.architecture.reportedCutKeys||[]),...(p.architecture.buildSnapshot?.confirmedCutKeys||[])]);
 const base=catalogItems().filter(a=>!a.retired&&a.status!=='existing'&&a.stock!=='plastic'&&a.stock!=='existing'&&!(a.uid==='S'&&a.id==='S4'))
 .map(a=>({...a,u:by(a.uid)||{id:a.uid,name:a.unit,parts:[]},material:a.t===3?'thick':'thin',grain:p.grain[a.key]?.axis||'x',
 measure:a.uid==='M'&&/^M[123]$/.test(a.id),optional:false,reported:archReports.has(a.key)}));
 const extra=(p.architecture.remainingCuts||[]).filter(v=>!v.retired).map(v=>({...v,key:'C:'+v.id,uid:'C',unit:'Walls & openings',material:v.allowedMaterials?.includes(saved.remainingMaterialChoice?.['C:'+v.id])?saved.remainingMaterialChoice['C:'+v.id]:v.material,grain:v.grain||'x',measure:v.measure!==false,reported:archReports.has('C:'+v.id),u:{id:'C',parts:[]},choice:!!v.allowedMaterials}));
 const prev=board;let jigs=[];try{board='spacers';jigs=rawParts().out.map(a=>({...a,uid:'J',unit:'Reusable spacers',material:'thick',grain:a.grain.axis,measure:false,optional:true,w:a.originalW,h:a.originalH}))}finally{board=prev}
 const custom=(saved.remainingExtras||[]).map(v=>({...v,grain:v.grain||'x',unit:'Extra pieces',uid:'C',u:{id:'C',parts:[]},measure:true,custom:true}));
 return [...base,...extra,...jigs,...custom].map(a=>{const d=saved.remainingSizes?.[a.key];return {...a,...(d?{w:d[0],h:d[1],...(a.choice&&!a.grain?{grain:d[0]>=d[1]?'x':'y'}:{})}:{}),cut:remainingCut(a),notUsing:saved.remainingNotUsing?.[a.key]||null,include:!a.optional||!!saved.remainingInclude?.[a.key]}});
}
function remainingCut(a){
 if(reworkKeys.has(a.key))return !!saved.rework[a.key];
 if(a.reported&&saved.cut[a.key]===undefined)return true;
 if(a.uid==='C'||a.uid==='J')return !!saved.cut[a.key];
 return isCut(a);
}
// `fromSheet` ({kind,index}) is set only by a checkbox in a saved sheet's own cut table.
function setRemainingCut(key,on,fromSheet=null){
 const a=remainingItems().find(v=>v.key===key);if(!a)return;
 (reworkKeys.has(key)?saved.rework:saved.cut)[key]=on;
 if(on&&['missing','unknown'].includes(saved.work.availability[key]))saved.work.availability[key]='present';
 noteRemainingSheetCut(key,on,fromSheet);
 remainingSaveResult=save();return remainingSaveResult;
}
// A check in a sheet's own table means the piece was cut from that sheet, so the sheet
// freezes. A check anywhere else means it was already cut from other wood: it never
// freezes, tags or uses up a sheet, even one that is already being cut from (CUT-21).
function noteRemainingSheetCut(key,on,from){
 for(const kind of ['wood','card'])(saved.remainingPlans?.[kind]?.sheets||[]).forEach((sh,i)=>{
  if(!sh.pieces.some(q=>q.key===key))return;
  if(on&&from?.kind===kind&&from.index===i){sh.cutFrom??={at:new Date().toISOString(),keys:[]};if(!sh.cutFrom.keys.includes(key))sh.cutFrom.keys.push(key)}
  if(!on&&sh.cutFrom){sh.cutFrom.keys=sh.cutFrom.keys.filter(k=>k!==key);if(!sh.cutFrom.keys.length&&!sh.cutFrom.scrap)delete sh.cutFrom}
 });
}
// Not using is a design decision, not a physical cut or assembly completion.
let remainingSaveResult=null;
function remainingNeedsCut(a){return !!a&&a.include&&!a.cut&&!a.notUsing}
function setRemainingNotUsing(key,reason){
 const a=remainingItems().find(v=>v.key===key);reason=String(reason??'').trim().slice(0,1000);if(!a||!reason)return false;
 (saved.remainingNotUsing??={})[key]={id:a.id,name:a.name,unit:a.unit||'',material:a.material,reason,recordedAt:new Date().toISOString()};
 remainingSaveResult=save();return true;
}
function restoreRemainingUse(key){
 if(!saved.remainingNotUsing?.[key])return false;
 delete saved.remainingNotUsing[key];if(!Object.keys(saved.remainingNotUsing).length)delete saved.remainingNotUsing;remainingSaveResult=save();return true;
}
function remainingDecisionNotes(){
 const decisions=Object.entries(saved.remainingNotUsing||{});return ['MB Miniature — Not using ('+decisions.length+')',...decisions.map(([key,v])=>key+' · '+v.name+' · '+v.unit+' — '+v.reason+' (recorded '+v.recordedAt.slice(0,10)+')')].join('\n');
}
function remainingDecisionControl(a){return a.notUsing?'<span class="not-using-label">Not using</span><small class="not-using-reason">'+esc(a.notUsing.reason)+'</small><button data-remaining-not-using="'+esc(a.key)+'">Edit reason</button><button data-remaining-restore="'+esc(a.key)+'">Use this piece again</button>':'<button class="quiet" data-remaining-not-using="'+esc(a.key)+'">Not using</button>'}
function openRemainingDecision(key){
 const a=remainingItems().find(v=>v.key===key);if(!a)return;
 const dialog=$('remainingDecision');$('remainingDecisionReason').setCustomValidity('');dialog.dataset.key=key;$('remainingDecisionName').textContent=a.id+' · '+a.name;$('remainingDecisionReason').value=a.notUsing?.reason||'';dialog.showModal();$('remainingDecisionReason').focus();
}
$('remainingDecision').addEventListener('submit',e=>{
 e.preventDefault();const dialog=$('remainingDecision'),field=$('remainingDecisionReason');if(!field.value.trim()){field.setCustomValidity('Enter a short reason.');field.reportValidity();return}if(!setRemainingNotUsing(dialog.dataset.key,field.value))return;
 dialog.close();scheduleRemainingRepack();refreshRemaining();
});
$('remainingDecisionReason').addEventListener('input',()=> $('remainingDecisionReason').setCustomValidity(''));
$('remainingDecisionCancel').addEventListener('click',()=>$('remainingDecision').close());
function validSize(w,h){return Number.isInteger(w)&&Number.isInteger(h)&&w>=2&&h>=2}
function remainingReady(a){return remainingNeedsCut(a)&&!a.existingBlank&&remainingMeasured(a)&&validSize(a.w,a.h)}
function orientRemaining(a,m,axis){
 const rotate=m==='card'?false:a.grain!==axis;
 return {...a,w:rotate?a.h:a.w,h:rotate?a.w:a.h,rotated:rotate};
}
// Remaining-cut layouts (CUT-18, CUT-20). A sheet is frozen only by what happened to that
// sheet: its PDF downloaded (`printedAt`) or cutting from it (`cutFrom`: "I cut from" on
// the sheet, or a check in its own table). Frozen sheets move only through Unlock and
// repack. Every other sheet is regenerated from the current selection, off the main thread.
function packRemainingGroup(items,m,stockSize,gap=preferredGap()){return Packing.packGroup(items,m,stockSize,normalizeGap(gap))}
// `reprint` keeps a sheet frozen after "Undo: I need to reprint this sheet", so its layout never moves until PDF or cutting freezes it again.
function remainingSheetFrozen(sh){return sh.cutFrom?'cutting':sh.printedAt?'printed':sh.reprint?'reprint':''}
// Pieces on the sheet that were cut from it and are still checked off.
const remainingSheetCutHere=(sh,all)=>(sh.cutFrom?.keys||[]).filter(k=>all.find(a=>a.key===k)?.cut);
const remainingSheetAllCut=(sh,all)=>!!sh.cutFrom&&remainingSheetCutHere(sh,all).length===sh.pieces.length;
const remainingStockKey=s=>s.id+'@'+s.revision;
const remainingPackFields=a=>({key:a.key,id:a.id,name:a.name,w:a.w,h:a.h,material:a.material,grain:a.grain,shape:a.shape||null,note:a.note||'',count:1});
function remainingRepackInput(kind,unlock=-1){
 const all=remainingItems(),old=saved.remainingPlans?.[kind],materials=kind==='card'?['card']:['thick','thin'];
 const keep=(old?.sheets||[]).filter((s,i)=>i!==unlock&&remainingSheetFrozen(s,all));
 const fixed=new Set(keep.flatMap(s=>s.pieces.map(q=>q.key))),retired=new Set(old?.retiredStock||[]),opened=old?.sheets[unlock];
 // An unlocked scrap that already has cuts in it is not offered again.
 if(opened?.stock&&opened.cutFrom)retired.add(remainingStockKey(opened.stock));
 const used={...scrapUsed()};for(const k of retired)used[k]=true;for(const s of keep)if(s.stock)used[remainingStockKey(s.stock)]=true;
 const items=all.filter(a=>materials.includes(a.material)&&remainingReady(a)&&remainingInScope(a)&&!fixed.has(a.key)).map(remainingPackFields);
 return {keep,retired:[...retired],input:{kind,gap:preferredGap(),items,inventory:kind==='wood'?scrapInventory():[],used,stocks:Object.fromEntries(materials.map(m=>[m,remainingStock(m)]))}};
}
function remainingPlanFrom(job,fresh){
 // A layout served from the plan cache keeps the time it was first packed, so toggling back to an earlier selection restores it exactly.
 return {gap:job.input.gap,sheets:[...job.keep,...fresh.sheets],unfit:fresh.unfit,created:fresh.created||new Date().toISOString(),...(fresh.scrapSignature?{scrapSignature:fresh.scrapSignature}:{}),...(job.retired.length?{retiredStock:job.retired}:{})};
}
const remainingGeometry=plan=>JSON.stringify(plan?[plan.sheets.map(s=>[s.stock?remainingStockKey(s.stock):s.size,s.axis,s.material,s.gap,s.printedAt||'',s.cutFrom||'',s.reprint?.at||'',s.pieces.map(q=>[q.key,q.x,q.y,q.w,q.h,!!q.rotated])]),plan.unfit]:null);
// Returns 'same' when nothing would move, so a repeat Repack says so instead of looking frozen.
function applyRemainingPlan(kind,plan,keepHistory){
 const old=saved.remainingPlans?.[kind];
 if(old&&remainingGeometry(old)===remainingGeometry(plan))return 'same';
 saved.remainingPlans??={};
 if(keepHistory&&old){saved.remainingHistory??={};(saved.remainingHistory[kind]??=[]).unshift(old)}
 saved.remainingPlans[kind]=plan;save();return 'new';
}
// Synchronous form for tests and the no-Worker fallback; the UI uses runRemainingRepack.
function repackRemaining(kind,{manual=true,unlock=-1}={}){
 const job=remainingRepackInput(kind,unlock);
 applyRemainingPlan(kind,remainingPlanFrom(job,Packing.planRemaining(job.input)),manual||unlock>=0);
 return saved.remainingPlans[kind];
}
const remainingJobs={wood:{seq:0,busy:false,status:null},card:{seq:0,busy:false,status:null}};
const packCacheKeys=['mb-miniature-stock-layout-cache-v1','mb-miniature-pack-cache-v1'],planMemo=new Map();
let packWorker=null,packWorkerOff=false,packMessage=0;const packWaiters=new Map();
function packOnMainThread(input){return new Promise((resolve,reject)=>setTimeout(()=>{try{resolve(Packing.planRemaining(input))}catch(err){reject(err)}},30))}
function packOffThread(input){
 if(packWorkerOff||typeof Worker==='undefined')return packOnMainThread(input);
 if(!packWorker){
  const src=name=>document.querySelector?.('script[src*="'+name+'"]')?.src;
  try{packWorker=new Worker('./packing-worker.js?printBatch='+encodeURIComponent(src('print-batch.js'))+'&packing='+encodeURIComponent(src('packing.js')))}catch{packWorkerOff=true;return packOnMainThread(input)}
  packWorker.onmessage=e=>{const w=packWaiters.get(e.data.id);if(!w)return;packWaiters.delete(e.data.id);clearTimeout(w.timer);
   for(const [k,v] of Object.entries(e.data.cache||{}))if(packCacheKeys.includes(k))try{localStorage.setItem(k,v)}catch{}
   if(e.data.error)w.reject(Error(e.data.error));else w.resolve(e.data.plan)};
  // A worker that cannot start (old browser, file://) falls back to the main thread.
  packWorker.onerror=e=>{e.preventDefault?.();packWorkerOff=true;packWorker?.terminate();packWorker=null;for(const w of packWaiters.values()){clearTimeout(w.timer);packOnMainThread(w.input).then(w.resolve,w.reject)}packWaiters.clear()};
 }
 return new Promise((resolve,reject)=>{
  const id=++packMessage,timer=setTimeout(()=>{packWaiters.delete(id);packWorker?.terminate();packWorker=null;reject(Error('Packing took longer than 30 seconds.'))},30000);
  packWaiters.set(id,{resolve,reject,timer,input});
  packWorker.postMessage({id,input,cache:Object.fromEntries(packCacheKeys.map(k=>[k,localStorage.getItem(k)]))});
 });
}
const remainingRefreshIfShown=()=>{if(page==='remaining')refreshRemaining({keepEdits:true})};
async function runRemainingRepack(kind,{manual=false,unlock=-1}={}){
 const job=remainingJobs[kind],seq=++job.seq;
 const prep=remainingRepackInput(kind,unlock);
 if(!manual&&unlock<0&&!prep.input.items.length&&!saved.remainingPlans?.[kind]){job.busy=false;return 'none'}
 if(kind==='card'&&prep.input.items.length&&!validSize(...remainingStock('card').slice(0,2))){job.busy=false;job.status=manual?{error:true,text:'Enter the size of your cardstock sheet first.'}:null;remainingRefreshIfShown();return 'none'}
 const memoKey=JSON.stringify(prep.input);let fresh=planMemo.get(memoKey);
 if(!fresh){
  job.busy=true;job.status=null;remainingRefreshIfShown();
  try{fresh=await packOffThread(prep.input)}
  catch(err){if(seq===job.seq){job.busy=false;job.status={error:true,text:'Couldn’t pack: '+err.message+' Your layout is unchanged.'};remainingRefreshIfShown()}return 'error'}
  fresh={...fresh,created:new Date().toISOString()};planMemo.set(memoKey,fresh);if(planMemo.size>24)planMemo.delete(planMemo.keys().next().value);
 }
 if(seq!==job.seq)return 'superseded';
 // Pieces or settings changed while packing: pack again for what is selected now.
 if(JSON.stringify(remainingRepackInput(kind,unlock).input)!==memoKey)return runRemainingRepack(kind,{manual,unlock});
 const plan=remainingPlanFrom(prep,fresh),result=applyRemainingPlan(kind,plan,manual||unlock>=0),sheets=saved.remainingPlans[kind].sheets.length;
 job.busy=false;job.status=result==='same'?(manual?{text:'Same layout · already the best for these pieces'}:null):{text:'✓ '+(manual?'Repacked':'Updated')+' · '+sheets+' sheet'+(sheets===1?'':'s')};
 remainingRefreshIfShown();return result;
}
// Selection, material and gap changes regenerate every unfrozen sheet.
let remainingAutoTimer=0;
function scheduleRemainingRepack(){
 clearTimeout(remainingAutoTimer);for(const k of ['wood','card'])remainingJobs[k].busy=true;
 remainingAutoTimer=setTimeout(()=>{for(const k of ['wood','card'])runRemainingRepack(k)},120);
}
function markRemainingSheetPrinted(kind,index){
 const sh=saved.remainingPlans?.[kind]?.sheets[index];if(!sh||sh.printedAt)return false;
 sh.printedAt=new Date().toISOString();save();return true;
}
// "I cut from <scrap>" pressed on a saved sheet: that sheet is being cut from.
function markRemainingSheetCutFrom(kind,index){
 const sh=saved.remainingPlans?.[kind]?.sheets[index];if(!sh)return false;
 sh.cutFrom={at:sh.cutFrom?.at||new Date().toISOString(),keys:sh.cutFrom?.keys||[],scrap:true};return save();
}
const scrapName=key=>'Scrap '+String(key).split('@')[0];
// The whole "I cut from <scrap>" click: one step, no popup a browser can swallow. Always returns the
// plain-words result to show; `undo` puts back exactly what was there before the click.
function cutFromScrap(key,at=null){
 const s=scrapInventory().find(v=>PrintBatch.stockKey(v)===key);
 if(!s)return {ok:false,text:'Nothing was marked: '+scrapName(key)+' is not in My scraps any more.'};
 if(scrapUsed()[key])return {ok:false,text:'Nothing changed: '+scrapName(key)+' is already marked as cut from.'};
 const plan=at&&saved.remainingPlans?.[at.kind],sheets=plan?.sheets||[],isScrap=sh=>!!sh?.stock&&remainingStockKey(sh.stock)===key;
 let index=at&&isScrap(sheets[at.index])?at.index:-1;if(index<0&&plan)index=sheets.findIndex(isScrap);
 const undo={key,kind:index>=0?at.kind:null,before:index>=0?JSON.parse(JSON.stringify(sheets[index].cutFrom??null)):null};
 if(!retireScrap(key)||index>=0&&!markRemainingSheetCutFrom(at.kind,index)){undoCutFromScrap(undo);return {ok:false,text:'Nothing was marked: this browser could not save. Try again before you close the page.'}}
 return {ok:true,text:'Marked: you cut from '+scrapName(key)+'.',undo};
}
// The "I cut from <scrap>" button (on a sheet, in My scraps, or in Print batch). Marks at once, says so in plain
// words and offers Undo. A button on a sheet carries data-retire-sheet, so it marks that sheet too.
function onScrapCutFromClick(d){
 const at=d.retireSheet!==undefined?{kind:remainingMaterial,index:Number(d.retireSheet)}:null,r=cutFromScrap(d.printRetire,at);
 printError='';
 const redraw=()=>{if(page==='remaining')refreshRemaining();else if(page==='print')refreshPrintBatch()};
 showToast(r.text,r.undo?{label:'Undo',run:()=>{const u=undoCutFromScrap(r.undo);showToast(u.text);if(page==='remaining')scheduleRemainingRepack();redraw()}}:null);
 if(r.ok&&(page==='remaining'||at))scheduleRemainingRepack();
 redraw();return r;
}
function undoCutFromScrap(u){
 const sh=u.kind&&saved.remainingPlans?.[u.kind]?.sheets.find(x=>x.stock&&remainingStockKey(x.stock)===u.key);
 let changed=false;
 if(sh?.cutFrom?.scrap){if(u.before)sh.cutFrom=u.before;else delete sh.cutFrom;changed=true}
 if(freeScrap(u.key))changed=true;
 if(!changed)return {ok:false,text:'Nothing to undo: '+scrapName(u.key)+' was already changed.'};
 return save()?{ok:true,text:'Undone: '+scrapName(u.key)+' is available again.'}:{ok:false,text:'The undo could not be saved in this browser. Try again.'};
}
// "Undo: I need to reprint this sheet" (More menu). Puts ONE sheet back to not printed, not cut from: clears its
// printedAt and cutFrom and its scrap's used mark, and puts the pieces ticked in its own table (cutFrom.keys)
// back to "needs cutting". Every other piece keeps its cut mark, Not using and measured size; no other sheet changes.
// The layout stays exactly where it is: `reprint` freezes the sheet, so no repack moves it and the new template
// matches the old one. The record lives in the saved state (`sheet.reprint`, `scrapFreed`), so a repack or reload keeps it.
let remainingReprintAsk=null;
const remainingSheetId=(sh)=>(sh.stock?remainingStockKey(sh.stock):(sh.size||[]).join('x'))+'|'+(sh.pieces[0]?.key||'');
const reprintJoin=bits=>bits.length>2?bits.slice(0,-1).join(', ')+', and '+bits.at(-1):bits.join(' and ');
function reprintSentence(sh,i){
 const n=(sh.cutFrom?.keys||[]).length,bits=['clears its printed and cut-from marks'];
 if(n)bits.push('puts the '+(n===1?'piece':n+' pieces')+' you ticked in its table back on Still to cut');
 if(sh.stock)bits.push('makes Scrap '+sh.stock.id+' available again');
 bits.push('keeps the layout exactly where it is');
 return 'This '+reprintJoin(bits)+'.';
}
function remainingReprintPrompt(sh,i,kind){
 if(remainingReprintAsk?.kind!==kind||remainingReprintAsk.index!==i||remainingReprintAsk.id!==remainingSheetId(sh))return '';
 return '<div class="reprint-ask" role="group" aria-label="Confirm reprint of '+esc(remainingSheetName(sh,i))+'"><p>'+esc(reprintSentence(sh,i))+'</p><button class="primary" data-reprint-yes="'+kind+':'+i+'">Yes, unlock it for reprint</button><button data-reprint-no="1">No, leave it as it is</button></div>';
}
// "Unlock and repack" asks in the page, not in a popup: a browser can block a popup and then the click does nothing.
let remainingUnlockAsk=null;
function unlockSentence(sh,i){
 const name=remainingSheetName(sh,i);
 if(sh.cutFrom)return 'Unlocking '+name+' moves the pieces not cut yet onto other wood; pieces already cut stay checked off'+(sh.stock?', and '+name+' is not offered again':'')+'.';
 return 'Unlocking '+name+' moves its pieces to new places, so the template you printed will no longer match.';
}
function remainingUnlockPrompt(sh,i,kind){
 if(remainingUnlockAsk?.kind!==kind||remainingUnlockAsk.index!==i||remainingUnlockAsk.id!==remainingSheetId(sh))return '';
 return '<div class="reprint-ask" role="group" aria-label="Confirm unlock of '+esc(remainingSheetName(sh,i))+'"><p>'+esc(unlockSentence(sh,i))+'</p><button class="primary" data-unlock-yes="'+kind+':'+i+'">Yes, unlock and repack</button><button data-unlock-no="1">No, keep it as it is</button></div>';
}
function askUnlockSheet(spec){
 const [kind,i]=spec.split(':'),sh=saved.remainingPlans?.[kind]?.sheets[Number(i)];
 if(!sh)return {ok:false,text:'That sheet is not in the layout any more.'};
 if(remainingJobs[kind].busy)return {ok:false,text:'Still packing. Press Unlock and repack again in a moment.'};
 remainingUnlockAsk={kind,index:Number(i),id:remainingSheetId(sh)};remainingReprintAsk=null;
 return {ok:true};
}
// Runs the unlock after "Yes". Always resolves to {ok,text}: what happened, in plain words.
function unlockSheetNow(spec){
 const [kind,i]=spec.split(':'),sh=saved.remainingPlans?.[kind]?.sheets[Number(i)],ask=remainingUnlockAsk;remainingUnlockAsk=null;
 if(!(sh&&ask?.kind===kind&&ask.index===Number(i)&&ask.id===remainingSheetId(sh)))return Promise.resolve({ok:false,text:'Nothing was changed: the sheet is not the one you were asked about. Press Unlock and repack again.'});
 if(remainingJobs[kind].busy)return Promise.resolve({ok:false,text:'Still packing. Press Unlock and repack again in a moment.'});
 const name=remainingSheetName(sh,Number(i));
 return runRemainingRepack(kind,{unlock:Number(i)}).then(r=>r==='new'?{ok:true,text:'Unlocked: the pieces from '+name+' are on new sheets below.'}:r==='same'?{ok:true,text:'Unlocked, but the best layout is the same, so nothing moved.'}:{ok:false,text:remainingJobs[kind].status?.text||'Could not repack. Your layout is unchanged.'});
}
function reprintRemainingSheet(kind,index){
 const plan=saved.remainingPlans?.[kind],sh=plan?.sheets[index];
 if(!sh||!(sh.printedAt||sh.cutFrom))return {ok:false,text:'Nothing to undo: this sheet is not printed or cut from.'};
 const name=remainingSheetName(sh,index),keys=[...(sh.cutFrom?.keys||[])];
 for(const k of keys)(reworkKeys.has(k)?saved.rework:saved.cut)[k]=false;
 delete sh.printedAt;delete sh.cutFrom;sh.reprint={at:new Date().toISOString(),keys};
 if(sh.stock){const k=remainingStockKey(sh.stock);freeScrap(k);if(plan.retiredStock){plan.retiredStock=plan.retiredStock.filter(v=>v!==k);if(!plan.retiredStock.length)delete plan.retiredStock}}
 if(!save())return {ok:false,text:'This browser could not save the change. Try again before you close the page.'};
 return {ok:true,text:'Unlocked: '+name+' can be printed again with the same layout.'+(keys.length?' '+keys.length+(keys.length===1?' piece is':' pieces are')+' back on Still to cut.':'')};
}
// Piece IDs inside a cut-list note use the shared piece tooltip; card notes mostly name wall (M) parts.
function remainingNoteText(a){return pieceText(a.note,a.uid==='C'?'M':a.uid)}
function remainingCard(a){
 const d=saved.remainingSizes?.[a.key],measured=remainingMeasured(a);
 const size=measured&&validSize(a.w,a.h)?a.w+' × '+a.h+' mm ('+(a.w/25.4).toFixed(2)+' × '+(a.h/25.4).toFixed(2)+' in)':a.cut&&a.key==='M:M2'?'140 mm high (5.51 in) · actual width not recorded':a.cut&&validSize(a.w,a.h)?'~'+a.w+' × '+a.h+' mm (~'+(a.w/25.4).toFixed(2)+' × '+(a.h/25.4).toFixed(2)+' in) · cut, reference only':[(a.w??'measure'),(a.h??'measure')].join(' × ')+' mm · measure first';
 return '<div class="remaining-row" data-remaining-id="'+esc(a.key)+'"><label class="remaining-check"><input type="checkbox" aria-label="Mark '+esc(a.id)+' cut" data-remaining-cut="'+esc(a.key)+'" '+(a.cut?'checked':'')+whyIf(a.notUsing,'Marked Not using. Choose Use this piece again to check it off.')+'></label><div><button type="button" class="remaining-piece-link" data-piece-ref="'+esc(a.key)+'"><b>'+esc(a.id)+'</b> · '+esc(a.name)+'</button><small>'+esc(size)+' · '+esc(a.unit||'')+' · '+esc(remainingMaterials[a.material])+(reworkKeys.has(a.key)?' · replacement':'')+'</small></div>'+(!a.notUsing?printBatchButton(a.key):'')+remainingDecisionControl(a)+
 (a.optional&&!a.cut&&!a.notUsing?'<label><input type="checkbox" data-remaining-include="'+esc(a.key)+'" '+(a.include?'checked':'')+'> Need this piece</label>':'')+
 (a.choice&&!a.cut&&!a.notUsing?'<label>Material <select data-remaining-choice="'+esc(a.key)+'">'+Object.entries(remainingMaterials).filter(([k])=>a.allowedMaterials.includes(k)).map(([k,v])=>'<option value="'+k+'" '+(a.material===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>':'')+
 (!a.notUsing&& !a.cut&&a.existingBlank?'<p class="cut-hint">'+remainingNoteText(a)+'</p>':!a.notUsing&&!a.cut&&(a.measure||a.custom)?'<form class="remaining-measure" data-remaining-measure="'+esc(a.key)+'"><span>'+(a.note?remainingNoteText(a):'Enter your real size.')+'</span><label>First side (mm) <input type="number" min="2" max="2000" step="1" name="w" required value="'+esc(d?.[0]??a.w??'')+'"></label><label>Second side (mm) <input type="number" min="2" max="2000" step="1" name="h" required value="'+esc(d?.[1]??a.h??'')+'"></label><button type="submit">'+(d?'Update size':'Save measured size')+'</button>'+(a.custom?'<button type="button" data-remaining-remove="'+esc(a.key)+'">Remove</button>':'')+'</form>':!a.notUsing&&!a.cut&&a.measure===false&&a.note?'<p class="cut-hint">'+remainingNoteText(a)+'</p>':'')+'</div>';
}
function remainingLayoutInfo(a,now,sh,i,archived){
 const grain=sh.axis==='none'?'None (cardstock)':sh.axis==='x'?'Left to right ↔':'Top to bottom ↕';
 const current=findItem(a.key),material=remainingMaterials[sh.material]||sh.material;
 return {key:a.key,id:a.id,name:now?.name||a.name,unit:now?.unit||current?.unit||'Saved layout piece',w:a.w,h:a.h,x:a.x,y:a.y,grain,material,thickness:now?.t??current?.t??(sh.material==='thick'?3:null),sheet:i+1,boardSize:sh.size,gap:normalizeGap(sh.gap),cut:!!now?.cut,notUsing:now?.notUsing||null,deferred:!!now&&!remainingInScope(now),archived:!!archived,retired:!now,note:[a.fitNote,now?.note,current?.note].filter((v,j,arr)=>v&&arr.indexOf(v)===j).join(' · '),grainNote:p.grain?.[a.key]?.reason||'',paint:p.finishes?.paintFaces?.[a.key]||''};
}
function remainingInfoMarkup(info,detail=false){
 const measured=validSize(info.w,info.h),inSize=measured?inch16(info.w)+' × '+inch16(info.h):'',t=info.thickness!=null?' · '+info.thickness+' mm thick':'';
 return '<strong>'+esc(info.id+' · '+info.name)+'</strong><small>'+esc(info.unit+' · '+info.material+t)+'</small><div><b>'+(measured?info.w+' × '+info.h+' mm</b> ('+esc(inSize)+')'+(info.measure?' · nominal, measure to fit':''):'Measure first</b>')+'</div>'+(info.sheet!=null?'<div>From left: <b>'+info.x+'–'+(info.x+info.w)+' mm</b> · from top: <b>'+info.y+'–'+(info.y+info.h)+' mm</b></div><div>Grain: '+esc(info.grain)+' · Sheet '+info.sheet+(info.gap!=null?' · '+info.gap+' mm gaps':'')+'</div>':'<div>Grain: '+esc(info.grain)+'</div>')+'<small>'+esc(info.status||(info.archived?'Previous layout · reference only':info.retired?'No longer on current cut list':info.notUsing?'Not using':info.cut?'✓ Already cut':info.deferred?'Furniture deferred from cutting scope':'Still to cut'))+'</small>'+(info.progress?'<small>'+esc(info.progress)+'</small>':'')+(info.availability?'<small>Availability: '+esc(info.availability)+'</small>':'')+(info.notUsing?'<small><b>Reason:</b> '+esc(info.notUsing.reason)+'</small>':'')+(info.grainNote?'<small>'+esc(info.grainNote)+'</small>':'')+(info.note?'<small>'+esc(info.note)+'</small>':'')+(info.paint?'<small><b>Paint:</b> '+esc(info.paint)+'</small>':'')+(detail?'':'<small class="cut-tip-action">Click for the full piece details ↗</small>');
}
// Resolve the cut-list stable key to canonical furniture/architecture geometry.
// Never substitute a same-named part from a different unit, or imply a custom
// scrap/temporary guide has a permanent installed position.
// Reference keys are qualified by the originating model, not by matching a
// bare ID across furniture (e.g. H, F, or B1).
let pieceScope='';
function withPieceScope(scope,draw){const prev=pieceScope;pieceScope=scope;try{return draw()}finally{pieceScope=prev}}
function hasPieceRef(key){
 const [uid,id]=String(key).split(':');
 return uid==='M'?p.wallParts.some(v=>v[0]===id):uid==='C'?(p.architecture.remainingCuts||[]).some(v=>v.id===id)||(saved.remainingExtras||[]).some(v=>v.key===key):!!by(uid)?.parts.some(v=>v[0]===id);
}
function shapePieceRef(q,scope=pieceScope){
 const key=q.key;
 if(!key)return '';
 if(q.pieceRef&&hasPieceRef(q.pieceRef))return q.pieceRef;
 if(q.paintUnit&&hasPieceRef(q.paintUnit+':'+key))return q.paintUnit+':'+key;
 if(scope&&scope!=='M'&&hasPieceRef(scope+':'+key))return scope+':'+key;
 if(q.kind==='wall'&&/^M:M[123]$/.test(q.owner||''))return q.owner;
 if(/^M[123](?: header| rear solid| front solid| top| untouched| solid end)?$/.test(key)&&hasPieceRef('M:'+key.slice(0,2)))return 'M:'+key.slice(0,2);
 if(/^(GL|GB)[1-4]$/.test(key)||/^(BASE[12]|BD1)$/.test(key))return 'M:'+key;
 if(scope==='M'&&hasPieceRef('M:'+key))return 'M:'+key;
 if(/^(C[1-4])(?:$|[ ·])/.test(key))return 'C:'+key.slice(0,2);
 if(key==='Kitchen face trim'||key==='Garden face trim')return 'C:BIRD-FRAME'+(key.startsWith('Kitchen')?'1':'2');
 if(key==='Cardstock backing')return 'C:CARD-BASE';
 if(key==='Garden floor backing')return 'C:C3';
 if(key==='M3 kitchen liner')return 'C:C2';
 if(key.startsWith('M1 liner')&&q.kind==='card')return q.x>=bg.kitchenX?'C:C1':'C:C3';
 if(q.owner==='kitchenWindow'&&q.kind==='trim'&&['Window side trim','Window rail trim'].includes(key)){
  const w=p.architecture.finishToday.preview.window,z=w.sill+3,side=q.y<0?'OUTSIDE':'KITCHEN',edge=key==='Window side trim'?(q.x<bg.backWallX+w.start?'LEFT':'RIGHT'):(q.z<z?'BOTTOM':'TOP');
  return 'C:WIN-'+side+'-'+edge;
 }
 if(key==='Removable top')return 'C:ROOF-CARD';
 if(/^Fold · (GL3|GB3)$/.test(key))return 'C:GARDEN-BRACE1';
 if(key==='Flat GB4–M2')return 'C:GARDEN-BRACE2';
 if(/^G[LB][34] (top|bottom) card$/.test(key))return 'C:GARDEN-'+(key[1]==='L'?'LEFT':'BACK')+'-TRI'+(key[2]==='3'?'1':'2');
 return '';
}
function pieceRefAttrs(key,name){return ' data-piece-ref="'+esc(key)+'" role="button" tabindex="0" aria-label="'+esc(name+' · piece details')+'"'}
function pieceText(value,scope){
 return String(value??'').split(/(\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*\b)/g).map((word,i)=>{
  if(i%2===0)return esc(word);
  const key=hasPieceRef(scope+':'+word)?scope+':'+word:scope==='M'&&hasPieceRef('C:'+word)?'C:'+word:'';
  return key?'<button type="button" class="inline-piece-ref" data-piece-ref="'+esc(key)+'">'+esc(word)+'</button>':esc(word);
 }).join('');
}
function canonicalPieceInfo(key){
 const a=findItem(key),r=remainingItems().find(v=>v.key===key);
 if(!a&&!r)return null;
 if(r){const info=printPickerInfo(r);return {...info,retired:!!a?.retired,deferred:!remainingInScope(r),measure:!remainingMeasured(r),note:r.note||a?.note||'',status:r.notUsing?'Not using':r.cut?'✓ Already cut':!r.include?'Optional · not selected':!remainingInScope(r)?'Furniture deferred from cutting scope':'Still to cut',progress:a?summaryFor(a):'',availability:a&&p.buildGuide.guides[a.uid]?workAvailability(key):''}}
 const grain=p.grain?.[key];
 return {key,id:a.id,name:a.name,unit:a.unit,w:a.w,h:a.h,thickness:a.t,material:a.stock==='plastic'?'Clear plastic':a.status==='existing'?'Existing build':'Wood',grain:a.stock==='plastic'?'None':grain?.axis==='x'?'Along first side ↔':grain?.axis==='y'?'Along second side ↕':'Not recorded',grainNote:grain?.reason||'',paint:p.finishes?.paintFaces?.[key]||'',note:a.note||'',retired:a.retired,cut:cutState(a),status:a.retired?'Superseded — do not cut':a.status==='existing'?'Already built':cutState(a)?'✓ Already cut':'Still to cut',progress:summaryFor(a)};
}
function remainingLocation(info,viewAngle){
 const a=findItem(info.key),id=info.id,uid=info.key.split(':')[0];
 if(a?.retired||info.retired)return {note:'No current installed model for this old piece.'};
 let objects=[],pick=q=>q.key===id,note='',angle=-32;
 if(a&&p.buildGuide.guides[uid])objects=assemblyShapes(uid).filter(q=>!q.hardware);
 else if(uid==='M'&&/^(GL|GB)[1-4]$/.test(id)){
  const left=id.startsWith('GL');objects=gardenInstalledFrames(false).filter(q=>q.owner===(left?'gardenLeft':'gardenBack'));angle=left?45:-32;
 }else if(uid==='M'&&/^M[123]$/.test(id)){
  objects=finishShell(14,false).filter(q=>['wall','floor','base'].includes(q.kind));pick=q=>q.owner===info.key;
 }else if(uid==='M'&&/^BASE[12]$/.test(id)){
  objects=structureShapes('inPlace','full').filter(q=>['base','backing','floor'].includes(q.kind));
 }else if(uid==='M'&&id==='BD1'||uid==='C'&&/^BIRD-FRAME[12]$/.test(id)){
  objects=makeBirdDoor(0,0,0,'y');pick=q=>q.key===(id==='BD1'?'BD1':id==='BIRD-FRAME1'?'Kitchen face trim':'Garden face trim');note='';
 }else if(uid==='C'&&/^WIN-(KITCHEN|OUTSIDE)-(LEFT|RIGHT|TOP|BOTTOM)$/.test(id)){
  const [,side,edge]=/^WIN-(KITCHEN|OUTSIDE)-(LEFT|RIGHT|TOP|BOTTOM)$/.exec(id);
  const all=finishShell(14,false).filter(q=>q.owner==='M:M2'||q.owner==='kitchenWindow'&&q.kind!=='backsplash'),trims=all.filter(q=>q.kind==='trim'),face=trims.filter(q=>side==='KITCHEN'?q.y===0:q.y<0);
  const sorted=face.filter(q=>q.key===(edge==='LEFT'||edge==='RIGHT'?'Window side trim':'Window rail trim')).sort((a,b)=>edge==='LEFT'||edge==='RIGHT'?a.x-b.x:a.z-b.z);
  const exact=sorted[edge==='LEFT'||edge==='BOTTOM'?0:1];objects=all;pick=q=>q===exact;note='Amber = trim on the '+(side==='KITCHEN'?'kitchen':'outside')+' face';
 }else if(uid==='C'&&/^C[123]$/.test(id)){
  objects=finishShell(14,false).filter(q=>['wall','floor','card'].includes(q.kind)&&!q.key.startsWith('C4'));
  pick=q=>id==='C1'?q.key.startsWith('C1')||q.key.startsWith('M1 liner')&&q.x>=bg.kitchenX:id==='C2'?q.key.startsWith('C2')||q.key==='M3 kitchen liner':q.key==='Garden floor backing'||q.key.startsWith('M1 liner')&&q.x<bg.kitchenX;
  note='';
 }else if(uid==='C'&&id==='C4'){
  objects=finishShell(12,false).filter(q=>q.kind==='wall'&&['M:M1','M:M2'].includes(q.owner));
  objects.push(gardenBox('C4 on M2','M:M2',bg.kitchenX,.5,3.5,[10,.5,45]),gardenBox('C4 on M1','M:M1',bg.kitchenX,1,3.5,[.5,9.5,45]));
  pick=q=>q.key.startsWith('C4 on');note='Amber = rear folded tie · fit to real corner';
 }else if(uid==='C'&&id==='CARD-BASE'){
  objects=structureShapes('inPlace','full').filter(q=>['base','backing','floor'].includes(q.kind));pick=q=>q.kind==='backing';
 }else if(uid==='C'&&/^GARDEN-(LEFT|BACK)-TRI[12]$/.test(id)){
  const left=id.includes('LEFT'),prefix=left?'GL':'GB',corner=id.endsWith('1')?'3':'4';
  objects=gardenInstalledFrames(true).filter(q=>q.owner===(left?'gardenLeft':'gardenBack'));pick=q=>q.key.startsWith(prefix+corner+' ')&&q.kind==='frameReinforcement';angle=left?45:-32;note='Example pair of interchangeable corner cards';
 }else if(uid==='C'&&/^GARDEN-BRACE[12]$/.test(id)){
  objects=[...finishShell(18,false).filter(q=>q.kind==='frame'||q.owner==='M:M2'),...gardenInstalledBraces()];
  pick=q=>id.endsWith('1')?q.key.startsWith('Fold ·'):q.key.startsWith('Flat GB4');note='Amber = joining strip · fit to real wood';
 }else if(uid==='C'&&id==='ROOF-CARD'){
  objects=finishShell(23,false);pick=q=>q.kind==='roof';note='Amber = optional removable roof';
 }
 const svg=objects.length?pieceLocationSvg(objects,pick,info.key,(a?.name||info.unit+' with '+id)+' highlighted',viewAngle??angle):'';
 return svg?{svg,note}:{note:uid==='J'?'Temporary guide — not part of finished furniture.':'No exact installed location is recorded for this piece.'};
}
function remainingLocationMarkup(info){
 const m=remainingLocation(info);return '<div class="cut-location" data-hover-location="'+esc(info.key)+'">'+(m.svg||'')+(m.note?'<small>'+esc(m.note)+'</small>':'')+'</div>';
}
let remainingHover=null,hoverSource=null,highlighted=[];
const pieceHoverSelector='[data-remaining-detail],[data-inspect],[data-catalog-piece],[data-card-link],[data-piece-ref],[data-piece-face],[data-part],[data-why]';
function clearPieceHighlight(){for(const el of highlighted)el.classList.remove('piece-hovered');highlighted=[]}
function hideRemainingHover(){if(remainingHover)remainingHover.hidden=true;if(hoverSource?.getAttribute?.('aria-describedby')==='remainingHover')hoverSource.removeAttribute('aria-describedby');hoverSource=null;clearPieceHighlight()}
function positionRemainingHover(x,y){if(!remainingHover||remainingHover.hidden)return;const r=remainingHover.getBoundingClientRect();remainingHover.style.left=Math.max(8,Math.min(x+14,window.innerWidth-r.width-8))+'px';remainingHover.style.top=Math.max(8,Math.min(y+14,window.innerHeight-r.height-8))+'px';}
function hoverTarget(target){if(target?.closest?.('input,select,textarea')&&!target.closest('[data-why]'))return null;return target?.closest?.(pieceHoverSelector)}
function pieceInfoFor(target){
 if(target.dataset.remainingDetail)return JSON.parse(target.dataset.remainingDetail);
 const key=target.dataset.pieceRef||target.dataset.pieceFace||target.dataset.inspect||target.dataset.catalogPiece||target.dataset.cardLink||target.dataset.part;
 if(!key)return null;
 const info=canonicalPieceInfo(key);
 if(target.dataset.part&&page==='cut'){
  const plan=parts(),a=plan.out.find(v=>v.key===key&&v.sheet===sheet);
  if(a)return {...(info||{}),key,id:a.id,name:a.name,unit:a.u.name,w:a.w,h:a.h,thickness:a.t,x:a.x,y:a.y,sheet:sheet+1,gap:plan.sheets[sheet]?.gap,status:isCut(a)?'✓ Already cut':info?.status,grain:((a.grainRotated?a.grain?.axis==='y':a.grain?.axis==='x')?'↔ horizontal':'↕ vertical'),grainNote:a.grain?.reason,material:board==='spacers'?'Scrap / spacer':a.t+' mm wood',cut:isCut(a),note:a.note||info?.note,paint:p.finishes?.paintFaces?.[key]};
 }
 return info;
}
function showRemainingHover(target,x,y){
 if(hoverSource===target){positionRemainingHover(x,y);return}
 hideRemainingHover();
 const why=target.dataset.why,info=why?null:pieceInfoFor(target);if(!why&&!info)return;
 if(!remainingHover){remainingHover=document.createElement('div');remainingHover.id='remainingHover';remainingHover.setAttribute('role','tooltip');remainingHover.className='cut-hover-tip';}
 // A modal is in the browser top layer; put the tooltip inside it when needed.
 (target.closest?.('dialog[open]')||document.body).append(remainingHover);
 hoverSource=target;
 if(why){remainingHover.innerHTML='<div class="cut-hover-info"><strong>Not available right now</strong><small>'+esc(why)+'</small></div>';remainingHover.hidden=false;positionRemainingHover(x,y);return}
 target.setAttribute?.('aria-describedby','remainingHover');
 remainingHover.innerHTML='<div class="cut-hover-content">'+remainingLocationMarkup(info)+'<div class="cut-hover-info">'+remainingInfoMarkup(info,!!target.dataset.pieceFace&&!target.dataset.pieceRef)+'</div></div>';
 remainingHover.hidden=false;positionRemainingHover(x,y);
 const scope=target.closest?.('svg')||target.closest?.('.guide-workspace,.architecture-task,.progress-task')||target.closest?.('#assemblyGuide');
 if(scope)for(const el of scope.querySelectorAll('[data-piece-face],[data-piece-ref]'))if((el.dataset.pieceFace||el.dataset.pieceRef)===info.key){el.classList.add('piece-hovered');highlighted.push(el)}
}
function openRemainingDetail(target){
 const info=pieceInfoFor(target);hideRemainingHover();if(!info)return;
 const a=findItem(info.key);
 if(a){openFind(info.key);results.insertAdjacentHTML('afterbegin','<section class="saved-layout-info">'+remainingInfoMarkup(info,true)+'</section>');}
 else{input.value='';if(!finder.open)finder.showModal();results.innerHTML='<section class="saved-layout-info">'+remainingLocationMarkup(info)+remainingInfoMarkup(info,true)+'</section>'+(printableItems().some(v=>v.key===info.key&&v.ready)?printBatchButton(info.key):'')+'<p>'+esc(info.archived?'This piece is from a previous layout.':info.retired?'This piece is not in the current cut list.':'Use the recorded dimensions and actual fit.')+'</p>';finder.scrollTop=0;}
}
document.addEventListener('pointerover',e=>{const el=hoverTarget(e.target);if(el&&el!==hoverTarget(e.relatedTarget))showRemainingHover(el,e.clientX,e.clientY)});
document.addEventListener('pointermove',e=>{if(hoverTarget(e.target)===hoverSource)positionRemainingHover(e.clientX,e.clientY)});
// The pointer leaving (or the page reflowing under it) never hides a tooltip whose element has keyboard focus.
document.addEventListener('pointerout',e=>{if(hoverTarget(e.target)===hoverSource&&hoverTarget(e.relatedTarget)!==hoverSource&&hoverSource!==document.activeElement)hideRemainingHover()});
document.addEventListener('focusin',e=>{const el=hoverTarget(e.target);if(el){const r=el.getBoundingClientRect();showRemainingHover(el,r.right,r.top)}});
document.addEventListener('focusout',e=>{if(hoverTarget(e.target)===hoverSource)hideRemainingHover()});
document.addEventListener('click',e=>{const el=e.target.closest?.('[data-remaining-detail],[data-piece-ref]');if(el&&!el.closest('#remainingHover')){e.preventDefault();e.stopPropagation();openRemainingDetail(el)}},true);
document.addEventListener('keydown',e=>{const el=e.target.closest?.('g[data-remaining-detail],g[data-piece-ref]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();openRemainingDetail(el)}if(e.key==='Escape')hideRemainingHover()},true);
// A pointer tooltip hides on scroll; a keyboard-focused one follows its element, since focusing often scrolls it into view.
window.addEventListener('scroll',()=>{if(hoverSource?.isConnected&&hoverSource===document.activeElement){const r=hoverSource.getBoundingClientRect();positionRemainingHover(r.right,r.top)}else hideRemainingHover()},true);
finder.addEventListener('close',hideRemainingHover);

function stockUnavailable(sh){
 return !!sh.stock&&!!globalThis.PrintBatch&&(!scrapInventory().some(s=>PrintBatch.stockKey(s)===PrintBatch.stockKey(sh.stock))||!!scrapUsed()[PrintBatch.stockKey(sh.stock)]);
}
const remainingScopeId=a=>a.custom?'extra':a.uid;
function remainingInScope(a){return !!a&&!saved.remainingFurnitureExcluded?.[remainingScopeId(a)]}
// Deferring furniture only changes scope; piece cut/Not using records are untouched.
function setRemainingInScope(id,on){(saved.remainingFurnitureExcluded??={})[id]=!on;return remainingSaveResult=save()}
function remainingScopedNeedsCut(a){return remainingNeedsCut(a)&&remainingInScope(a)}
const remainingMaterialItems=(all,kind)=>all.filter(a=>(kind==='card')===(a.material==='card'));
function remainingFurnitureFilter(list){
 const groups=new Map();
 for(const a of list)if(remainingNeedsCut(a)){const id=remainingScopeId(a),g=groups.get(id);if(g)g.count++;else groups.set(id,{name:a.unit,count:1});}
 const selected=[...groups.keys()].filter(id=>!saved.remainingFurnitureExcluded?.[id]).length;
 return '<details class="cut-fold remaining-furniture" '+(!groups.size?'hidden ':'')+'open><summary><b>Choose furniture</b> · '+selected+' of '+groups.size+' selected</summary><div class="links"><button data-remaining-scope-all="yes">Select all</button><button data-remaining-scope-all="no">Deselect all</button></div><div class="remaining-furniture-grid">'+[...groups].map(([id,g])=>'<div class="remaining-furniture-option"><label><input type="checkbox" data-remaining-scope="'+esc(id)+'" '+(!saved.remainingFurnitureExcluded?.[id]?'checked':'')+'><span class="remaining-furniture-name">'+esc(g.name)+' <small>('+g.count+')</small></span></label><button type="button" class="remaining-show-only" data-remaining-scope-only="'+esc(id)+'" aria-label="Show only '+esc(g.name)+'">Show only</button></div>').join('')+'</div><small class="muted">Selection applies to both materials.</small></details>';
}
function setRemainingScope(mode,only){
 const ids=[...new Set(remainingItems().map(remainingScopeId))];
 if(mode==='only'&&!ids.includes(only))return;
 saved.remainingFurnitureExcluded=mode==='all'?{}:Object.fromEntries(ids.filter(id=>mode!=='only'||id!==only).map(id=>[id,true]));
 remainingSaveResult=save();refreshRemaining();
 const selector=mode==='only'?'[data-remaining-scope-only="'+CSS.escape(only)+'"]':'[data-remaining-scope-all="'+(mode==='all'?'yes':'no')+'"]';
 $('panel').querySelector(selector)?.focus({preventScroll:true});
}
function remainingSheetActive(sh,all=remainingItems()){return sh.pieces.filter(a=>remainingScopedNeedsCut(all.find(v=>v.key===a.key)))}
function remainingSheetTools(sh,i,all,archived){
 const active=remainingSheetActive(sh,all),unavailable=stockUnavailable(sh);
 const frozen=!archived&&remainingSheetFrozen(sh),kind=sh.material==='card'?'card':'wood';
 const unlock=frozen?'<button data-remaining-unlock="'+kind+':'+i+'"'+whyIf(remainingJobs[kind].busy,'Packing… one moment.')+'>Unlock and repack</button>':'';
 const noPdf=!active.length?'Nothing is left to cut on this sheet, so there is nothing to print.':unavailable?'This scrap is used or re-cataloged. Repack on available stock to print it.':'';
 const canReprint=!archived&&!!(sh.printedAt||sh.cutFrom),reprintNote=!archived&&sh.reprint&&!sh.printedAt&&!sh.cutFrom?'<small class="sheet-reprint">Unlocked for reprint · the layout is unchanged, so the new template matches the old one.</small>':'',reprintAsk=canReprint?remainingReprintPrompt(sh,i,kind):'';
 const unlockAsk=frozen?remainingUnlockPrompt(sh,i,kind):'';
 return '<div class="sheet-tools"><span class="sheet-gap" title="Spacing between cutouts">'+normalizeGap(sh.gap)+' mm gap</span>'+
 (archived?'<small>Previous layout · reference only</small>':(!globalThis.PrintBatch?'':'<button class="primary" data-print-sheet="'+i+'"'+(noPdf?whyOff(noPdf):' title="'+esc(PrintBatch.targets.jadens.use)+'"')+'>'+PrintBatch.targets.jadens.label+'</button><button data-batch-sheet="'+i+'"'+whyIf(!active.length,'Nothing is left to cut on this sheet, so there is nothing to add.')+'>'+(active.every(a=>printState().selection[a.key])&&active.length?'View print batch':'Add '+active.filter(a=>!printState().selection[a.key]).length+' to print batch')+'</button><details class="sheet-more"><summary>More</summary><button data-plain-sheet="'+i+'"'+(noPdf?whyOff(noPdf):' title="'+esc(PrintBatch.targets.plain.use)+'"')+'>'+PrintBatch.targets.plain.label+'</button><small>Exact saved positions; cut and deferred pieces left out. Print at 100% and measure the mm line; the screen is not a ruler.</small>'+(canReprint?'<button data-reprint-sheet="'+kind+':'+i+'">Undo: I need to reprint this sheet</button>':'')+'</details>')+
 (sh.stock?(sh.cutFrom?.scrap?'<small class="scrap-status">Cut from '+esc(sh.stock.id)+'</small>':unavailable?'<small class="scrap-status">Scrap unavailable · saved reference only</small>':'<button data-print-retire="'+esc(sh.stock.id+'@'+sh.stock.revision)+'" data-retire-sheet="'+i+'">I cut from '+esc(sh.stock.id)+'</button>'):'')+
 (sh.unlisted?'<small>Minimum rectangular footprint · find suitable scrap with matching grain.</small>':'')+reprintNote+unlock+reprintAsk+unlockAsk)+'</div>';
}
function remainingSheetPdf(sh,i){
 if(stockUnavailable(sh))throw Error('This scrap is used or re-cataloged. Repack using available stock.');
 const all=remainingItems(),active=remainingSheetActive(sh,all),current=new Map(printableItems().map(a=>[a.key,a]));
 const items=active.map(q=>{
  const a=current.get(q.key),ow=q.rotated?q.h:q.w,oh=q.rotated?q.w:q.h;
  if(!a||!remainingMeasured(a)||a.material!==sh.material||a.w!==ow||a.h!==oh||(sh.material!=='card'&&(q.rotated?(a.grain==='x'?'y':'x'):a.grain)!==sh.axis))throw Error(q.id+' has changed or needs measuring. Repack on unmarked stock or add current parts to the print batch.');
  return {...a,w:q.w,h:q.h,x:q.x,y:q.y,rotated:!!q.rotated};
 });
 return PrintBatch.fixedSheet(items,{size:sh.size,axis:sh.axis,gap:normalizeGap(sh.gap),label:(sh.stock?'Scrap '+sh.stock.id:'Sheet '+(i+1))+' | '+sh.material},printState().settings);
}
function addRemainingSheetToBatch(sh){
 const active=remainingSheetActive(sh),current=new Map(printableItems().map(a=>[a.key,a])),st=printState();let added=0,blocked=0;
 for(const q of active){if(current.get(q.key)?.ready){if(!st.selection[q.key]){st.selection[q.key]=1;added++}}else blocked++}
 persistPrint();return {added,blocked};
}
function downloadPrintPdf(sheet,name,target,view={}){
 const drawing=PrintBatch.art(sheet,view),blob=new Blob([PrintBatch.pdf(sheet,{target,dots:view.dots})],{type:'application/pdf'}),url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=name+'-'+(target==='jadens'?'jadens':'other-printer')+'-'+Math.ceil(PrintBatch.printLength(sheet,drawing))+'mm.pdf';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function remainingPackStatus(kind){
 const job=remainingJobs[kind];
 return '<small class="pack-status'+(job.status?.error?' pack-error':'')+'" role="status" aria-live="polite">'+(job.busy?'<span class="pack-spinner" aria-hidden="true"></span>Packing…':esc(job.status?.text||''))+'</small>';
}
// One definition of "left" for headers, tables, marks and totals: needs cutting
// AND its furniture is selected. Everything else on a saved sheet keeps its exact
// position as a faint outline, so the drawing still matches marked wood.
const remainingActiveOn=(sh,all)=>new Set(remainingSheetActive(sh,all).map(a=>a.key));
const remainingSheetName=(sh,i)=>sh.stock?'Scrap '+sh.stock.id:sh.unlisted?'New stock':'Sheet '+(i+1);
// "Cutting started": some, not all, of this sheet's pieces were ticked in its own table.
// "Printed": PDF downloaded and nothing ticked here yet. "I cut from" alone records the
// scrap ("Cut from X" in the sheet tools) and freezes the sheet, but cuts no piece, so it adds no tag.
const remainingSheetTag=(sh,all)=>{const here=remainingSheetCutHere(sh,all).length,t=remainingSheetAllCut(sh,all)?'':here?'Cutting started':sh.printedAt?'Printed':!sh.cutFrom&&sh.reprint?'Unlocked for reprint':'';return t?' <span class="sheet-tag">'+t+'</span>':''};
// Shared drawing of one layout piece and the grain marker, for saved sheets and the fit finder.
function remainingPieceArt(a,now,info){
 const fontsize=Math.min(6,Math.max(2.3,Math.min(a.w,a.h)*.68),a.w/(a.id.length*.58));
 return '<g class="remaining-piece" role="button" tabindex="0" aria-label="'+esc(info.id+' · '+info.name+' · '+info.w+' × '+info.h+' mm · details')+'" data-remaining-detail="'+esc(JSON.stringify(info))+'"><rect x="'+a.x+'" y="'+a.y+'" width="'+a.w+'" height="'+a.h+'" fill="'+(now?.notUsing?'#e3e0dc':now?.cut?'#d5e5d5':'#c6d9e4')+'" stroke="#344c55" stroke-width=".45"/>'+(a.shape==='diagonal'?line(a.x,a.y,a.x+a.w,a.y+a.h,'#526f79',.55):'')+txt(a.x+a.w/2,a.y+a.h/2+fontsize*.33,a.id,fontsize)+'</g>';
}
function remainingGrainArt(axis,w){
 return axis==='none'?'':'<g class="grain-visual" tabindex="0" aria-label="'+(axis==='x'?'Grain runs left to right':'Grain runs top to bottom')+'"><title>'+(axis==='x'?'Align the wood grain left to right.':'Align the wood grain top to bottom.')+'</title>'+txt(w/2,-3,axis==='x'?'↔ Grain':'↕ Grain',5)+'</g>';
}
// Fit a few pieces: the smallest rectangle for a hand-picked group, to find a scrap by eye.
// A preview only; nothing is saved as a layout and no scrap is claimed.
function fitFinderGroups(all=remainingItems()){
 const f=saved.fitFinder||{},gap=normalizeGap(f.gap??preferredGap()),picked=all.filter(a=>(f.keys||[]).includes(a.key)&&remainingReady(a)&&a.material!=='card');
 return {gap,picked,groups:['thick','thin'].map(m=>{const items=picked.filter(a=>a.material===m);if(!items.length)return null;
  const fit=Packing.compact(items.map(a=>orientRemaining(remainingPackFields(a),m,'x')),{gap,material:m});
  const used=scrapUsed(),[W,H]=fit.size,fits=scrapInventory().filter(s=>s.material===m&&!used[remainingStockKey(s)]&&s.zones.some(z=>s.grain==='x'?W<=z[2]&&H<=z[3]:H<=z[2]&&W<=z[3])).map(s=>s.id);
  return {material:m,size:fit.size,pieces:fit.pieces,fits};
 }).filter(Boolean)};
}
function fitFinderPanel(all,left){
 const ready=left.filter(remainingReady);if(!ready.length)return '';
 const {gap,picked,groups}=fitFinderGroups(all),keys=new Set(picked.map(a=>a.key));
 const chips=ready.map(a=>'<span class="fit-chip"><input type="checkbox" data-fit-pick="'+esc(a.key)+'" aria-label="Fit '+esc(a.id)+'" '+(keys.has(a.key)?'checked':'')+'><button type="button" class="remaining-piece-link"'+pieceRefAttrs(a.key,a.id+' · '+a.name)+'>'+esc(a.id)+'</button></span>').join('');
 const result=groups.map(g=>{const [w,h]=g.size,sh={size:g.size,axis:'x',material:g.material,gap,pieces:g.pieces};
  const art=g.pieces.map(q=>{const now=all.find(v=>v.key===q.key),info={...remainingLayoutInfo(q,now,sh,0,false),sheet:null};return remainingPieceArt(q,now,info)}).join('');
  return '<div class="fit-result"><b>'+esc(remainingMaterials[g.material])+' · '+w+' × '+h+' mm</b> <small>'+(g.fits.length?'fits '+esc(g.fits.join(', ')):'no listed scrap fits')+'</small><div class="remaining-svg"><svg viewBox="-3 -9 '+(w+6)+' '+(h+12)+'" role="group" aria-label="Smallest rectangle for the picked pieces">'+rect(0,0,w,h,'#f5ead8')+art+remainingGrainArt('x',w)+'</svg></div></div>'}).join('');
 return '<details class="cut-fold fit-finder" data-fit-fold'+(picked.length?' open':'')+'><summary><b>Fit a few pieces</b>'+(picked.length?' · '+picked.length+' picked':'')+'</summary><div class="fit-chips">'+chips+'</div><div class="fit-tools"><label>Gap <select data-fit-gap aria-label="Gap between fitted pieces">'+cutGaps.map(v=>'<option value="'+v+'"'+(v===gap?' selected':'')+'>'+v+' mm</option>').join('')+'</select></label>'+(picked.length?'<button type="button" class="quiet" data-fit-clear>Clear</button>':'')+'</div>'+result+'</details>';
}
function remainingSheet(sh,i,index,all,archived=false){
 const [w,h]=sh.size,active=archived?new Set(sh.pieces.map(a=>a.key)):remainingActiveOn(sh,all);
 if(!archived&&!active.size){
  // An unfrozen sheet whose pieces were all cut elsewhere is a ghost: draw nothing; it is repacked away.
  if(!remainingSheetFrozen(sh)&&!sh.pieces.some(a=>remainingNeedsCut(all.find(v=>v.key===a.key))))return '';
  return '<div class="remaining-sheet-empty">'+esc(remainingSheetName(sh,i))+' · '+(remainingSheetAllCut(sh,all)?'all cut':'nothing to cut for the selected furniture')+remainingSheetTag(sh,all)+'</div>';
 }
 let art=sh.stock?'<rect width="'+w+'" height="'+h+'" fill="#f1f0eb" stroke="#aaa" stroke-dasharray="2 2" stroke-width=".5"/>'+sh.stock.zones.map(z=>rect(...z,'#f5ead8')).join(''):rect(0,0,w,h,'#f5ead8');
 for(const a of sh.pieces){const now=all.find(v=>v.key===a.key);
  // Cut, not-using and unselected pieces stay as faint outlines; hovering one still shows its tooltip with its status (UI-25).
  if(!active.has(a.key)){art+='<g class="remaining-piece-faint" aria-hidden="true" data-remaining-detail="'+esc(JSON.stringify(remainingLayoutInfo(a,now,sh,i,archived)))+'"><rect x="'+a.x+'" y="'+a.y+'" width="'+a.w+'" height="'+a.h+'" fill="none" pointer-events="all" stroke="#344c55" stroke-opacity=".2" stroke-width=".35" stroke-dasharray="1 1"/></g>';continue}
  art+=remainingPieceArt(a,now,remainingLayoutInfo(a,now,sh,i,archived));
 }
 art+=remainingGrainArt(sh.axis,w);
 art+=txt(-.8,-1,'0',3);
 const shown=sh.pieces.filter(a=>active.has(a.key)),marks=[...new Set(shown.flatMap(a=>[a.y,a.y+a.h]))].sort((a,b)=>a-b);
 return '<details class="remaining-sheet" '+(index===0&&!archived?'open':'')+'><summary>'+esc(remainingMaterials[sh.material])+' · '+esc(remainingSheetName(sh,i))+(archived?'':remainingSheetTag(sh,all))+' · '+w+' × '+h+' mm'+(archived?'':' · '+shown.length+' left')+'</summary>'+
 remainingSheetTools(sh,i,all,archived)+
 '<div class="remaining-svg"><svg viewBox="-3 -9 '+(w+6)+' '+(h+12)+'" style="max-width:'+Math.ceil(600*(w+6)/(h+12))+'px" role="group" aria-label="Saved cutting layout · select any piece for details">'+art+'</svg></div><p><b>Marks down from top (mm):</b> '+marks.join(' · ')+'</p><div class="scroller"><table><tr><th title="Tick only for a piece you cut from this sheet. It keeps the sheet as drawn. Already cut from other wood? Tick it in Still to cut.">Cut here</th><th>Piece</th><th>Size (mm)</th><th>From left</th><th>From top</th><th>Skip</th></tr>'+shown.map(a=>{
  const now=all.find(v=>v.key===a.key),done=!!now?.cut,bracket=/^WB[5-8]$/.test(a.id)||a.shape==='diagonal';
  return '<tr><td>'+(archived||!now?(done?'✓':'—'):'<input type="checkbox" aria-label="Mark '+esc(a.id)+' cut from '+esc(remainingSheetName(sh,i))+'" data-remaining-cut="'+esc(a.key)+'" data-cut-sheet="'+i+'" '+(done?'checked':'')+'>')+'</td><td><button class="remaining-piece-link" data-remaining-detail="'+esc(JSON.stringify(remainingLayoutInfo(a,now,sh,i,archived)))+'"><b>'+esc(a.id)+'</b> '+esc(a.name)+' ↗</button>'+(!now&&!archived?' · retired / no longer needed':'')+(bracket?' · cut square then diagonal':a.shape==='arched-frame'?' · rectangular blank, trace actual arch':'')+(a.fitNote?'<br><small>'+esc(a.fitNote)+'</small>':'')+'</td><td>'+a.w+' × '+a.h+'</td><td>'+a.x+'–'+(a.x+a.w)+'</td><td>'+a.y+'–'+(a.y+a.h)+'</td><td>'+(!archived&&now?remainingDecisionControl(now):'')+'</td></tr>';
 }).join('')+'</table></div></details>';
}
// What is true about the saved layout, limited to pieces that still need cutting in the
// selected furniture. Counts reconcile: onSheets + off + measure = left.length.
// `heal` means unfrozen sheets are out of date; remainingAutoHeal packs them unasked.
function remainingPlanIssues(plan,all,left,kind){
 plan??={sheets:[],unfit:[]};
 const onSheet=new Map();for(const s of plan.sheets)for(const q of s.pieces)if(!onSheet.has(q.key))onSheet.set(q.key,{s,q});
 const unfitKeys=new Set(plan.unfit||[]),ids=list=>list.map(a=>'<button type="button" class="remaining-piece-link"'+pieceRefAttrs(a.key,a.id+' · '+a.name)+'><b>'+esc(a.id)+'</b></button>').join(', ');
 const placed=left.filter(a=>onSheet.has(a.key)),notPlaced=left.filter(a=>!onSheet.has(a.key)&&remainingReady(a)&&!unfitKeys.has(a.key)),unfit=left.filter(a=>!onSheet.has(a.key)&&unfitKeys.has(a.key)&&remainingReady(a));
 const changed=placed.filter(a=>{const {s,q}=onSheet.get(a.key),o=orientRemaining(a,s.material,s.axis);return a.material!==s.material||(s.material==='card'&&q.rotated?q.w!==a.h||q.h!==a.w:q.w!==o.w||q.h!==o.h)});
 const frozenChanged=changed.filter(a=>remainingSheetFrozen(onSheet.get(a.key).s));
 const open=plan.sheets.filter(s=>!remainingSheetFrozen(s)&&remainingSheetActive(s,all).length);
 const stale=changed.length>frozenChanged.length||open.some(s=>s.stock?stockUnavailable(s):(()=>{const [w,h,axis]=remainingStock(s.material),[sw,sh]=s.stockSize||s.size;return sw!==w||sh!==h||s.axis!==axis})())||kind==='wood'&&!!globalThis.PrintBatch&&!plan.scrapSignature&&open.some(s=>!s.stock);
 // An unfrozen sheet still holding a piece that no longer needs a spot (cut from other wood,
 // not using, deselected) is out of date; it is repacked quietly so no ghost sheet remains.
 const ghost=plan.sheets.some(s=>!remainingSheetFrozen(s)&&s.pieces.some(q=>{const a=all.find(v=>v.key===q.key);return !a||!remainingReady(a)||!remainingInScope(a)}));
 const noCard=kind==='card'&&!validSize(...remainingStock('card').slice(0,2)),n=notPlaced.length,lines=[];
 if(n)lines.push(ids(notPlaced)+(n>1?' need sheets. ':' needs a sheet. ')+(noCard?'Enter your cardstock sheet size below.':'Placing '+(n>1?'them':'it')+' now.'));
 if(unfit.length)lines.push(ids(unfit)+(unfit.length>1?' don’t':' doesn’t')+' fit on any free scrap or your new-wood size. Add a bigger scrap or new-wood size.');
 if(frozenChanged.length)lines.push(ids(frozenChanged)+' changed size after cutting started. Don’t cut '+(frozenChanged.length>1?'them':'it')+' from these marks.');
 if(stale&&!noCard)lines.push('Updating sheets for your changes now.');
 const measure=left.filter(a=>!onSheet.has(a.key)&&!a.existingBlank&&!remainingReady(a)).length;
 return {lines,heal:!noCard&&(n>0||stale||ghost),onSheets:placed.length,measure,off:left.length-placed.length-measure};
}
// Unplaced or out-of-date pieces resolve themselves: pack unfrozen sheets once per
// distinct input. Frozen sheets are never touched (remainingRepackInput keeps them).
const remainingHealTried={wood:'',card:''};
function remainingAutoHeal(){
 if(page!=='remaining')return;
 const all=remainingItems();
 for(const kind of ['wood','card']){
  const job=remainingJobs[kind];if(job.busy)continue;
  const left=remainingMaterialItems(all,kind).filter(remainingScopedNeedsCut);if(!left.length&&!saved.remainingPlans?.[kind]?.sheets.length)continue;
  if(!remainingPlanIssues(saved.remainingPlans?.[kind],all,left,kind).heal)continue;
  const key=JSON.stringify(remainingRepackInput(kind).input);if(remainingHealTried[kind]===key)continue;
  remainingHealTried[kind]=key;runRemainingRepack(kind);
 }
}
function remainingPage(){
 const all=remainingItems(),kind=remainingMaterial,list=remainingMaterialItems(all,kind),materialName=kind==='card'?'cardstock':'wood',matches=a=>!remainingSearch||(a.id+' '+a.name+' '+a.unit).toLowerCase().includes(remainingSearch.toLowerCase());
 const left=list.filter(remainingScopedNeedsCut),deferred=list.filter(a=>remainingNeedsCut(a)&&!remainingInScope(a)),done=list.filter(a=>a.cut&&!a.notUsing),optional=list.filter(a=>!a.include&&!a.cut&&!a.notUsing),excluded=list.filter(a=>a.notUsing);
 const plan=saved.remainingPlans?.[kind],history=saved.remainingHistory?.[kind]||[];
 const issues=remainingPlanIssues(plan,all,left,kind);
 const mats=kind==='card'?['card']:['thick','thin'];
 const materialTotal=left.length+deferred.length,hasWork=left.length>0;
 return '<div class="page-title"><h2>Pieces to cut</h2></div><div class="links">'+['wood','card'].map(m=>'<button data-remaining-material="'+m+'" aria-pressed="'+(kind===m)+'" class="'+(kind===m?'active':'')+'">'+(m==='wood'?'Wood':'Cardstock')+' ('+remainingMaterialItems(all,m).filter(remainingScopedNeedsCut).length+')</button>').join('')+'</div>'+
 '<div class="cut-summary"><strong>'+(materialTotal?(hasWork?left.length+' still to cut':'0 selected to cut · '+materialTotal+' '+materialName+' remaining'):'No '+materialName+' pieces left to cut')+'</strong><span>'+[done.length+' checked off',excluded.length?excluded.length+' not using':'',deferred.length?deferred.length+' not selected':'',left.filter(a=>!a.existingBlank&&!remainingReady(a)).length?left.filter(a=>!a.existingBlank&&!remainingReady(a)).length+' need measurements':''].filter(Boolean).join(' · ')+'</span><small class="remaining-save-status" role="status"'+(remainingSaveResult===false?' data-save-error':'')+'>'+(remainingSaveResult===false?'Not saved to this browser — export progress before closing.':remainingSaveResult===true?'✓ Saved automatically in this browser':'Changes save automatically in this browser')+'</small><progress value="'+done.length+'" max="'+Math.max(1,done.length+left.length+deferred.length)+'"></progress></div>'+
 remainingFurnitureFilter(list)+(kind==='wood'&&globalThis.PrintBatch?scrapInventoryPanel():'')+(hasWork?'<div class="next-card"><div><h3>Your cutting layout</h3><p>'+(plan?'Saved · <b>'+issues.onSheets+'</b> on sheets'+(issues.off?' · <b>'+issues.off+'</b> not on a sheet':'')+(issues.measure?' · <b>'+issues.measure+'</b> need measuring':'')+' · '+normalizeGap(plan.gap)+' mm gaps':'No layout yet.')+'</p>'+gapSelector('Gap')+remainingPackStatus(kind)+'</div><button class="primary" data-repack="'+kind+'"'+(remainingJobs[kind].busy?' aria-busy="true"'+whyOff('Packing… one moment.'):'')+'>'+(remainingJobs[kind].busy?'Packing…':'Repack remaining pieces')+'</button></div>':'')+
 (issues.lines.length?'<div class="notice remaining-plan-issues">'+issues.lines.map(v=>'<p>'+v+'</p>').join('')+'</div>':'')+(plan?.sheets.length?(()=>{let n=0;return plan.sheets.map((s,i)=>remainingSheet(s,i,remainingSheetActive(s,all).length?n++:-1,all)).join('')})():'')+(kind==='wood'?fitFinderPanel(all,left):'')+
 '<details class="cut-fold" '+(!hasWork?'hidden ':'')+(kind==='card'&&!validSize(...remainingStock('card').slice(0,2))?'open':'')+'><summary>'+(kind==='wood'?'New wood sizes (optional)':'Cardstock sheet size')+'</summary><p>'+(kind==='wood'?'Only used when no available labeled scrap fits. Enter the largest blank sheet you have, or leave the defaults.':'Measure your blank cardstock sheet. Trace the actual C1–C3 blanks before entering their cut sizes; see the build guide for folds and openings.')+'</p>'+mats.map(m=>{const s=remainingStock(m);return '<form class="remaining-stock" data-remaining-stock="'+m+'"><b>'+esc(remainingMaterials[m])+'</b><label>Width (mm)<input type="number" name="w" min="2" max="2000" required value="'+(s[0]||'')+'"></label><label>Height (mm)<input type="number" name="h" min="2" max="2000" required value="'+(s[1]||'')+'"></label>'+(m==='card'?'':'<label>Grain <select name="axis"><option value="x" '+(s[2]==='x'?'selected':'')+'>↔ left to right</option><option value="y" '+(s[2]==='y'?'selected':'')+'>↕ top to bottom</option></select></label>')+'<button type="submit">Save size</button></form>'}).join('')+'</details>'+
 '<details class="cut-fold" '+(!hasWork?'hidden ':'')+'open><summary>Still to cut ('+left.length+')</summary><label>Find in this list <input id="remainingSearch" type="search" value="'+esc(remainingSearch)+'" placeholder="Piece ID or name"></label><div id="remainingList">'+left.filter(matches).map(remainingCard).join('')+'</div></details>'+
 (deferred.length?'<details class="cut-fold"><summary>Not selected ('+deferred.length+')</summary>'+deferred.map(a=>'<div>'+esc(a.id+' · '+a.name)+'<small> · '+esc(a.unit)+'</small></div>').join('')+'</details>':'')+'<details class="cut-fold"><summary>Optional pieces ('+optional.length+')</summary>'+optional.map(remainingCard).join('')+'</details>'+
 '<details class="cut-fold"><summary>Already cut ('+done.length+') · uncheck to correct</summary>'+done.map(remainingCard).join('')+'</details>'+
 '<details class="cut-fold" data-remaining-decisions><summary>Not using ('+excluded.length+')</summary>'+(excluded.length?excluded.map(remainingCard).join(''):'<p>No pieces marked Not using in this material.</p>')+(Object.keys(saved.remainingNotUsing||{}).length?'<details class="cut-fold"><summary>Share all not-using notes with ChatGPT</summary><textarea id="remainingNotes" readonly rows="5" aria-label="All not-using notes">'+esc(remainingDecisionNotes())+'</textarea><button data-copy-remaining-notes>Copy notes</button> <small id="remainingNotesFeedback" role="status"></small></details>':'')+'</details>'+
 '<details class="cut-fold"><summary>Add another piece</summary><form data-remaining-add><label>Name <input name="name" required maxlength="80"></label><label>First side (mm)<input type="number" name="w" required min="2" max="2000"></label><label>Second side (mm)<input type="number" name="h" required min="2" max="2000"></label><label>Material <select name="material">'+Object.entries(remainingMaterials).map(([k,v])=>'<option value="'+k+'" '+(k===(kind==='card'?'card':'thick')?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label><label>Wood grain along <select name="grain"><option value="x">First side</option><option value="y">Second side</option></select></label><button type="submit">Add piece</button></form></details>'+
 (history.length?'<details class="cut-fold"><summary>Previous layouts ('+history.length+') · reference only</summary>'+history.map((v,j)=>'<details><summary>Previous plan '+(j+1)+' · '+v.sheets.length+' sheets · '+normalizeGap(v.gap)+' mm gaps</summary>'+v.sheets.map((s,i)=>remainingSheet(s,i,i,all,true)).join('')+'</details>').join('')+'</details>':'');
}
// An element's identity across re-renders: its id, or its form's and its own data/name attributes.
function fieldKey(el){
 if(el.id)return '#'+el.id;
 const attrs=e=>[...e.attributes].filter(a=>/^(data-|name$|type$|aria-label$)/.test(a.name)).map(a=>a.name+'='+a.value).join(' ');
 const form=el.closest('form');return (form?attrs(form):'')+'|'+el.tagName+' '+attrs(el);
}
function refreshRemaining({keepEdits=false}={}){
 const foldEntries=()=>{const counts=new Map(),keys=new Map();return [...$('panel').querySelectorAll('details')].map(d=>{
  // A sheet's "Cutting started"/"Printed" tag can appear on this very check, and counts in a
  // summary ("10/11 available", "38 left", "(12)") change with it, so neither is part of the fold's identity.
  const summary=d.querySelector(':scope > summary'),label=(summary?[...summary.childNodes].filter(n=>!n.classList?.contains('sheet-tag')).map(n=>n.textContent).join(''):'').replace(/\s+/g,' ').replace(/\d+/g,'#').replace(/ · # of # selected$/,'').replace(/ · # left$/,'');
  const base=(keys.get(d.parentElement?.closest('details'))||'')+'/'+label,n=counts.get(base)||0,key=base+'#'+n;counts.set(base,n+1);keys.set(d,key);return [key,d];
 })};
 const folds=new Map(foldEntries().map(([key,d])=>[key,d.open])),y=scrollY;
 // An automatic pack finishing must not take keyboard focus or half-typed sizes away from the builder.
 const panel=$('panel');keepEdits&&=typeof panel.contains==='function';
 const active=document.activeElement,focusKey=keepEdits&&panel.contains(active)?fieldKey(active):'',range=focusKey&&typeof active.selectionStart==='number'?[active.selectionStart,active.selectionEnd]:null;
 const typed=keepEdits?[...panel.querySelectorAll('input:not([type=checkbox]):not([type=radio]),textarea')].filter(el=>el.value!==el.defaultValue).map(el=>[fieldKey(el),el.value]):[];
 render();for(const [key,d] of foldEntries())if(folds.has(key))d.open=folds.get(key);
 if(keepEdits){
  const fields=[...panel.querySelectorAll('button,input,select,textarea,[tabindex]')],find=k=>fields.find(el=>fieldKey(el)===k);
  for(const [k,v] of typed){const el=find(k);if(el)el.value=v}
  const el=focusKey&&find(focusKey);if(el){el.focus({preventScroll:true});if(range)try{el.setSelectionRange(...range)}catch{}}
 }
 window.scrollTo(0,y);
}
$('panel').addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if(d.coachCut){rememberView();page='remaining';remainingMaterial='card';remainingSearch=d.coachCut.split(':')[1];guideMode='';animationFocus=false;render();$('remainingList')?.scrollIntoView?.({block:'start'});return}if(d.remainingMaterial){remainingMaterial=d.remainingMaterial;remainingSearch='';render();return}
 if(d.remainingScopeOnly){scheduleRemainingRepack();setRemainingScope('only',d.remainingScopeOnly);return}
 if(d.remainingScopeAll){scheduleRemainingRepack();setRemainingScope(d.remainingScopeAll==='yes'?'all':'none');return}
 if(d.repack){if(!remainingJobs[d.repack].busy)runRemainingRepack(d.repack,{manual:true});return}
 if(d.remainingUnlock){
  const r=askUnlockSheet(d.remainingUnlock);if(!r.ok)showToast(r.text);
  refreshRemaining();if(r.ok)$('panel').querySelector('.reprint-ask button')?.focus();
  return;
 }
 if(d.unlockNo){remainingUnlockAsk=null;refreshRemaining();return}
 if(d.unlockYes){
  const p=unlockSheetNow(d.unlockYes);refreshRemaining();
  p.then(r=>{showToast(r.text);refreshRemaining()});
  return;
 }
 if(d.reprintSheet){
  const [kind,i]=d.reprintSheet.split(':'),sh=saved.remainingPlans?.[kind]?.sheets[Number(i)];
  if(sh&&(sh.printedAt||sh.cutFrom)){remainingReprintAsk={kind,index:Number(i),id:remainingSheetId(sh)};refreshRemaining();$('panel').querySelector('.reprint-ask button')?.focus()}
  return;
 }
 if(d.reprintNo){remainingReprintAsk=null;refreshRemaining();return}
 if(d.reprintYes){
  const [kind,i]=d.reprintYes.split(':'),sh=saved.remainingPlans?.[kind]?.sheets[Number(i)],ask=remainingReprintAsk;remainingReprintAsk=null;
  const r=sh&&ask?.kind===kind&&ask.index===Number(i)&&ask.id===remainingSheetId(sh)?reprintRemainingSheet(kind,Number(i)):{ok:false,text:'Nothing was changed: the sheet is not the one you were asked about. Press Undo again.'};
  showToast(r.text);refreshRemaining();
  if(r.ok)$('panel').querySelector('[data-print-sheet="'+Number(i)+'"]')?.focus({preventScroll:true});
  return;
 }
 if(d.remainingNotUsing){openRemainingDecision(d.remainingNotUsing);return}
 if(d.remainingRestore){restoreRemainingUse(d.remainingRestore);scheduleRemainingRepack();refreshRemaining();return}
 if(d.copyRemainingNotes){const field=$('remainingNotes'),feedback=$('remainingNotesFeedback');field.select();if(navigator.clipboard?.writeText)navigator.clipboard.writeText(field.value).then(()=>{feedback.textContent='Copied. Paste into ChatGPT whenever you want.'}).catch(()=>{feedback.textContent='Selected. Press Ctrl/Cmd+C to copy.'});else feedback.textContent='Selected. Press Ctrl/Cmd+C to copy.';return}
 if(d.remainingRemove&&confirm('Remove this extra piece from your list?')){saved.remainingExtras=(saved.remainingExtras||[]).filter(v=>v.key!==d.remainingRemove);save();scheduleRemainingRepack();refreshRemaining()}
 if(d.scrapRemove!==undefined&&confirm('Remove scrap '+d.scrapRemove+'?')){saved.customScraps=(saved.customScraps||[]).filter(s=>s.id!==d.scrapRemove);save();scheduleRemainingRepack();refreshRemaining()}
 if(d.fitClear!==undefined){saved.fitFinder={...saved.fitFinder,keys:[]};save();refreshRemaining()}
});
$('panel').addEventListener('change',e=>{
 const d=e.target.dataset;
 if(d.remainingScope){setRemainingInScope(d.remainingScope,e.target.checked);scheduleRemainingRepack();refreshRemaining();$('panel').querySelector('[data-remaining-scope="'+CSS.escape(d.remainingScope)+'"]')?.focus({preventScroll:true});return}
 if(d.remainingCut){setRemainingCut(d.remainingCut,e.target.checked,d.cutSheet!==undefined?{kind:remainingMaterial,index:Number(d.cutSheet)}:null);refreshRemaining()}
 if(d.remainingInclude){(saved.remainingInclude??={})[d.remainingInclude]=e.target.checked;save();scheduleRemainingRepack();refreshRemaining()}
 if(d.remainingChoice){(saved.remainingMaterialChoice??={})[d.remainingChoice]=e.target.value;save();scheduleRemainingRepack();refreshRemaining()}
 // The fit finder is a preview: picking pieces or its gap never touches a saved layout.
 if(d.fitPick){const f=saved.fitFinder??={keys:[]},keys=new Set(f.keys||[]);if(e.target.checked&&keys.size>=40){e.target.checked=false;alert('Fit up to 40 pieces at a time.');return}e.target.checked?keys.add(d.fitPick):keys.delete(d.fitPick);f.keys=[...keys];save();refreshRemaining()}
 if(d.fitGap!==undefined){(saved.fitFinder??={keys:[]}).gap=normalizeGap(e.target.value);save();refreshRemaining()}
});
$('panel').addEventListener('input',e=>{if(e.target.id==='remainingSearch'){remainingSearch=e.target.value;const list=remainingItems().filter(a=>remainingScopedNeedsCut(a)&&(remainingMaterial==='card')===(a.material==='card')&&(a.id+' '+a.name+' '+a.unit).toLowerCase().includes(remainingSearch.toLowerCase()));$('remainingList').innerHTML=list.map(remainingCard).join('')}});
$('panel').addEventListener('submit',e=>{
 const d=e.target.dataset;
 if('scrapAdd'in d){e.preventDefault();const f=new FormData(e.target),err=addCustomScrap(f.get('id'),Number(f.get('w')),Number(f.get('h')),f.get('material'),f.get('grain'));if(err){alert(err);return}scheduleRemainingRepack();refreshRemaining();return}
 if(!('remainingMeasure'in d||'remainingStock'in d||'remainingAdd'in d))return;e.preventDefault();
 const f=new FormData(e.target),w=Number(f.get('w')),h=Number(f.get('h'));if(!validSize(w,h))return;
 if(d.remainingMeasure)(saved.remainingSizes??={})[d.remainingMeasure]=[w,h];
 if(d.remainingStock)(saved.remainingStock??={})[d.remainingStock]=[w,h,f.get('axis')||'none'];
 if('remainingAdd'in d){const id='EX'+((saved.remainingExtraCounter??=0)+1);saved.remainingExtraCounter++;const key='C:'+id;(saved.remainingExtras??=[]).push({key,id,name:String(f.get('name')).trim(),w,h,material:f.get('material'),grain:f.get('grain')});(saved.remainingSizes??={})[key]=[w,h]}
 save();scheduleRemainingRepack();refreshRemaining();
});

function suggestedTask(key=''){
 if(!key){
  const i=p.architecture.stepOrder.find(i=>!p.architecture.steps[i].optional&&!saved.architectureDone?.[i]&&!saved.architectureSkip?.[i]&&!architecturePrerequisites(i).length);
  if(i!==undefined)return {kind:'arch',key:String(i),title:p.architecture.steps[i].title,context:'Walls & floors',ready:true};
 }
 const next=workNext(key||'home:-1');if(!next)return null;
 const state=workStatus(next);return {kind:'work',key:next,title:state.rule.title,context:by(next.split(':')[0]).name,ready:state.base==='ready',canComplete:!state.rule.hardBlock&&!state.rule.partial};
}
function actOnSuggestion(kind,key,action){
 if(kind==='arch'){
  const i=Number(key);
  if(!p.architecture.stepOrder.includes(i)||saved.architectureDone?.[i]||architecturePrerequisites(i).length)return false;
  if(action==='done'){(saved.architectureDone??={})[i]=true;(saved.architectureSkip??={})[i]=false}
  else (saved.architectureSkip??={})[i]=true;
 }else{
  const rule=workRule(key);if(!rule||workDone(key))return false;
  if(action==='done'){if(!recordChecklistStep(key,'done'))return false}
  else workDefer(key,'later');
 }
 save();return true;
}
function skippedTasks(){
 const arch=p.architecture.stepOrder.filter(i=>saved.architectureSkip?.[i]&&!saved.architectureDone?.[i]).map(i=>({kind:'arch',key:String(i),name:p.architecture.steps[i].title}));
 const work=workAll().filter(v=>v.r.deferred&&!workDone(v.key)).map(v=>({kind:'work',key:v.key,name:workStepName(v.key)}));
 const a=[...arch,...work];return a.length?'<details class="cut-fold"><summary>Skipped for now ('+a.length+')</summary>'+a.map(v=>'<div class="work-row"><span>'+esc(v.name)+'</span><button data-suggestion-resume="'+v.kind+'" data-suggestion-key="'+esc(v.key)+'">Put back on my list</button></div>').join('')+'</details>':'';
}
function buildHome(){
 const cuts=remainingItems().filter(remainingScopedNeedsCut),totals=[...p.buildGuide.order.map(sceneProgress),sceneProgress('facade')],total=totals.reduce((n,v)=>n+(v.total||0),0),count=totals.reduce((n,v)=>n+v.count,0);
 return '<div class="page-title"><h2>Build your miniature</h2></div>'+nextTask()+
 '<div class="home-grid"><div class="home-panel"><h3>Pieces to cut</h3><strong class="large-number">'+cuts.length+'</strong><p>'+cuts.filter(a=>a.material!=='card').length+' wood · '+cuts.filter(a=>a.material==='card').length+' cardstock</p><button data-key="page" data-value="remaining">Open cutting checklist →</button></div><div class="home-panel"><h3>Build progress</h3><p><strong>'+count+' of '+total+' steps finished</strong></p><progress value="'+count+'" max="'+total+'"></progress><button data-key="page" data-value="progress">See all progress</button></div></div>'+
 projectBuildOrder()+skippedTasks()+'<div class="links">'+(resumePoint?'<button data-continue>Return to last task</button>':'')+'<button data-order-box>Finish today · walls &amp; floors</button><button data-key="page" data-value="work">Work I can do now</button></div>';
}
// A route describes where the user is, not checkmarks, filters or animation playback.
let routeApplying=false;
function currentRoute(){
 const r={page};
 if(page==='full'){r.id=sceneSelection;if(sceneSelection){r.guide=guideMode;if(guideMode==='architecture')r.step=saved.architectureStep?.[sceneSelection];else if(guideMode)r.step=guideIndex(sceneSelection)}}
 if(page==='cut')Object.assign(r,{board,sheet,unit,selectedPart});
 if(page==='remaining')r.material=remainingMaterial;
 if(page==='pieces')r.piece=catalogKey;
 return r;
}
function routeHash(r){
 const parts=[r.page==='full'?'explore':r.page==='remaining'?'pieces-to-cut':r.page];
 if(r.id)parts.push(r.id);
 if(r.guide)parts.push('guide',r.step??0);
 if(r.board)parts.push(r.board,'sheet-'+(r.sheet+1),...(r.selectedPart?[r.selectedPart]:r.unit!=='all'?[r.unit]:[]));
 if(r.material)parts.push(r.material);
 if(r.piece)parts.push(r.piece);
 return '#/'+parts.map(encodeURIComponent).join('/');
}
function routeSnapshot(){
 return {route:currentRoute(),phase:page==='full'&&guideMode&&p.buildGuide.guides[sceneSelection]?visualIndex(sceneSelection,guideIndex(sceneSelection)):undefined,view:{row,cutZoom,cutFit,angle,tilt,zoom,mode,structureView,structureFloors,structureWalls,labels,doors},scrollY:globalThis.scrollY||0,scrollX:globalThis.scrollX||0,cutX:$('cutViewport')?.scrollLeft||0,cutY:$('cutViewport')?.scrollTop||0,catalogView:page==='pieces'?{...(catalogListView()||{}),query:catalogQuery,unit:catalogUnit}:undefined};
}
function syncRoute(){
 if(!globalThis.history?.pushState||routeApplying)return;
 const next=routeSnapshot(),old=history.state?.mb;
 if(old&&JSON.stringify(old.route)===JSON.stringify(next.route)){history.replaceState({...history.state,mb:next},'',location.href);return;}
 if(old)history.replaceState({...history.state,mb:{...old,scrollY:globalThis.scrollY||0,scrollX:globalThis.scrollX||0,cutX:$('cutViewport')?.scrollLeft||0,cutY:$('cutViewport')?.scrollTop||0,catalogView:catalogListView()||old.catalogView}},'',location.href);
 const n=old?(history.state.mbIndex||0)+1:0;maxRouteIndex=routeIndex=n;
 history[old?'pushState':'replaceState']({mb:next,mbIndex:n},'',routeHash(next.route));
}
function routeFromHash(){
 const hash=globalThis.location?.hash;if(!hash?.startsWith('#/'))return null;
 try{
 const [path,...args]=hash.slice(2).split('/').map(decodeURIComponent),page=path==='explore'?'full':path==='pieces-to-cut'?'remaining':path,r={page};
 // A mistyped or outdated link lands on the nearest real page (an unknown page opens Build, an unknown
 // object opens Explore, an unknown board keeps the current one) instead of leaving the old page under a wrong URL.
 if(!['build','full','remaining',...tabs.map(v=>v[0])].includes(page))return {mb:{route:{page:'build'}}};
 if(page==='full'&&args[0]&&(p.buildGuide.guides[args[0]]||p.architecture.groups[args[0]]||by(args[0]))){
  const id=args[0];r.id=id;
  if(args[1]==='guide'){const i=Number(args[2]);if(p.architecture.groups[id]&&architectureIndices(id).includes(i)){r.guide='architecture';r.step=i}else if(p.buildGuide.guides[id]?.[i]){r.guide=workDone(id+':'+i)?'reference':'active';r.step=i}}
 }
 if(page==='cut'&&boardTypes.some(v=>v[0]===args[0])){r.board=args[0];r.sheet=Math.max(0,Math.floor(Number(args[1]?.replace('sheet-',''))||1)-1);r.unit=args[2]||'all';r.selectedPart=args[2]?.includes(':')?args[2]:'';}
 if(page==='remaining')r.material=args[0]==='card'?'card':'wood';
 if(page==='pieces'&&args[0]&&findItem(args[0]))r.piece=args[0];
 return {mb:{route:r}};
 }catch{return null}
}
function applyRoute(state){
 const r=state?.mb?.route;if(!r||!['build','full','remaining',...tabs.map(v=>v[0])].includes(r.page))return false;
 routeApplying=true;try{
 resetGuideCamera();page=r.page;sceneSelection=r.id||'';guideMode=r.guide||'';animationFocus=false;layoutEditing=layoutPreview=false;
 if(page==='full'&&sceneSelection){if(guideMode==='architecture'&&p.architecture.steps[r.step])(saved.architectureStep??={})[sceneSelection]=r.step;else if(p.buildGuide.guides[sceneSelection]?.[r.step]){saved.assemblySteps[sceneSelection]=r.step;guideMode=workDone(sceneSelection+':'+r.step)?'reference':'active';saved.visualPhase[sceneSelection]={step:r.step,phase:state.mb.phase??0}}}
 if(page==='cut'&&boardTypes.some(v=>v[0]===r.board)){board=r.board;sheet=r.sheet||0;unit=r.unit||'all';selectedPart=r.selectedPart||''}
 if(page==='remaining')remainingMaterial=r.material==='card'?'card':'wood';
 if(page==='pieces'){catalogKey=r.piece||'';catalogQuery=state.mb.catalogView?.query||'';catalogUnit=state.mb.catalogView?.unit||'all';catalogStep=-1;catalogAction=0;catalogAngle=-32;}
 if(state.mb.view)({row,cutZoom,cutFit,angle,tilt,zoom,mode,structureView,structureFloors,structureWalls,labels,doors}=state.mb.view);
 render();window.scrollTo(state.mb.scrollX||0,state.mb.scrollY||0);
 if(page==='cut')$('cutViewport')?.scrollTo(state.mb.cutX||0,state.mb.cutY||0);
 if(page==='pieces')restoreCatalogList(state.mb.catalogView);
 return true;
 }finally{routeApplying=false}
}
// Only the part of the path below the nav tabs is shown; the tabs already name the section and page.
function breadcrumbTrail(){
 const bits=[];
 if(page==='full'&&sceneSelection){
  const name=esc(sceneObject(sceneSelection).name),step=currentRoute().step;
  bits.push(guideMode?'<button data-crumb="object">'+name+'</button>':name);
  if(guideMode)bits.push('Walkthrough'+(step!==undefined?' · step '+(guideMode==='architecture'?architectureOrderNumber(step):step+1):''));
 }else if(page==='cut')bits.push(esc(boardTypes.find(v=>v[0]===board)?.[1]||board),'Sheet '+(sheet+1));
 else if(page==='pieces'&&catalogKey)bits.push('<button data-crumb="pieces-root">All pieces</button>',esc(findItem(catalogKey)?.id||catalogKey));
 return bits;
}
function breadcrumbs(){
 const bits=breadcrumbTrail();if(!bits.length)return '';
 const back=globalThis.history?.state?.mbIndex>0?'<button data-browser-back aria-label="Go back">← Back</button>':'';
 const forward=globalThis.history?.state?.mbIndex<maxRouteIndex?'<button data-browser-forward aria-label="Go forward">Forward →</button>':'';
 return '<div class="breadcrumb-bar"><div class="breadcrumb-controls">'+back+forward+'</div><div aria-label="Current location" class="breadcrumbs">'+bits.join('<span aria-hidden="true"> / </span>')+'</div></div>';
}
function refreshBreadcrumbs(){
 const html=breadcrumbs(),el=document.querySelector('.breadcrumb-bar');
 if(el)el.outerHTML=html;else if(html)$('panel').insertAdjacentHTML('afterbegin',html);
}
let maxRouteIndex=globalThis.history?.state?.mbIndex||0,routeIndex=maxRouteIndex;
function goPrimary(target){
 resetGuideCamera();animationFocus=false;page=target;guideMode='';sceneSelection='';
 if(target==='cut'){row=unit='all';selectedPart='';sheet=0;}
 render();window.scrollTo(0,0);
}
// A link typed, pasted or clicked into an open tab arrives as a popstate with no app state: route it from the hash and give it a place in the app's history.
function routePopState(state){
 if(state?.mb){if(!applyRoute(state))return false;routeIndex=state.mbIndex||0;return true}
 const r=routeFromHash();if(!r||!applyRoute(r))return false;
 routeIndex=maxRouteIndex=routeIndex+1;history.replaceState({mb:routeSnapshot(),mbIndex:routeIndex},'',routeHash(currentRoute()));refreshBreadcrumbs();return true;
}
window.addEventListener('popstate',e=>{if(routePopState(e.state))$('returnView').hidden=true;});
// The More menu is an overlay: close it on any outside click or Escape.
document.addEventListener('click',e=>{const m=$('nav').querySelector?.('details.nav-tools[open]');if(m&&!m.contains(e.target))m.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const m=$('nav').querySelector?.('details.nav-tools[open]');if(m)m.open=false}});
$('panel').addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if('browserBack'in d){history.back();return}if('browserForward'in d){history.forward();return}
 if(d.crumb){if(d.crumb==='object'){guideMode='';render()}else if(d.crumb==='pieces-root'){catalogKey='';goPrimary('pieces')}else goPrimary(d.crumb);return}
 if(d.suggestionResume){if(d.suggestionResume==='arch')delete saved.architectureSkip?.[d.suggestionKey];else delete workRecordEdit(d.suggestionKey).deferred;save();render();return}
 if(d.suggestionAction){if(d.suggestionAction==='done'&&!confirm('Have you actually finished this step, including letting any glue set?'))return;if(actOnSuggestion(d.suggestionKind,d.suggestionKey,d.suggestionAction)){render();window.scrollTo(0,0)}return}
 if('orderBox'in d){page='full';selectScene('facade');return}
 if('continue'in d){rememberView();resume();return}
});

// Carry forward each currently displayed original board arrangement before any
// new checklist can change cut status. No piece is moved by this migration.
function preserveOriginalLayouts(){
 if(saved.remainingLayoutMigration===1)return;
 const original=board;
 try{
  saved.cutLayouts??={};
  for(const [id] of boardTypes){board=id;if(!layoutEligible())continue;const g=parts();for(const [i,sh] of g.sheets.entries()){
   const key=layoutKey(board,i);if(saved.cutLayouts[key])continue;
   const items=g.out.filter(a=>a.sheet===i);
   saved.cutLayouts[key]=sh.optimized?{sig:sh.layoutSig,gap:sh.gap,rows:sh.layoutRows}:{sig:layoutSignature(items),gap:1,original:true};
  }}
 }finally{board=original}
 saved.remainingLayoutMigration=1;save();
}
preserveOriginalLayouts();
resumePoint=readPoint();
// Independent print batch: it never edits wood-board layouts, cut checks or build progress.
// Consumption is physical progress, not a preview. Each ID+revision is retired independently.
// Catalogued A–K plus any scrap Natalie measured herself (saved.customScraps): one rectangle each.
const scrapInventory=()=>[...(p.scrapInventory?.scraps||[]),...(saved.customScraps||[])];
function addCustomScrap(id,w,h,material,grain){
 id=String(id||'').trim().toUpperCase().slice(0,4);
 if(!/^[A-Z0-9]+$/.test(id)||scrapInventory().some(s=>s.id.toUpperCase()===id))return 'Pick a label no other scrap uses.';
 if(!validSize(w,h)||w>2000||h>2000)return 'Enter whole-mm sides from 2 to 2000.';
 if(!['thick','thin'].includes(material)||!['x','y'].includes(grain))return 'Choose a thickness and grain.';
 (saved.customScraps??=[]).push({id,revision:1,material,grain,size:[w,h],zones:[[0,0,w,h]],note:'Your measurement',custom:true});save();return '';
}
const nextScrapLabel=()=>{const ids=new Set(scrapInventory().map(s=>s.id));for(let c=76;c<91;c++)if(!ids.has(String.fromCharCode(c)))return String.fromCharCode(c);return 'S'+(ids.size+1)};
function scrapUsed(){
 let other={},freedElsewhere={};try{const s=JSON.parse(localStorage.getItem('mb-miniature-v1')||'{}');other=s.scrapUsage||{};freedElsewhere=s.scrapFreed||{}}catch{}
 const used=latestUsage(saved.scrapUsage,other),freed=latestStamps(freedElsewhere,saved.scrapFreed);
 // A scrap counts as used only if it was marked after it was last freed (Undo frees it).
 for(const k of Object.keys(used))if(freed[k]&&!((used[k]?.confirmedAt||'')>freed[k]))delete used[k];
 return used;
}
function currentStockGap(st=printState()){return Math.max(st.woodGap,st.settings.gap,1)}
function printLayoutStale(st,items){
 return !st.layout||(st.settings.both&&st.layout.mirrorVersion!==1)||st.layout.signature!==PrintBatch.pieceSignature(items,st.settings)||
  st.layout.stockPlan?.signature!==PrintBatch.stockSignature(scrapInventory(),scrapUsed(),currentStockGap(st));
}
function retireScrap(key){
 const s=scrapInventory().find(v=>PrintBatch.stockKey(v)===key),used=scrapUsed();
 if(!s||used[key])return false;
 saved.scrapUsage={...used,[key]:{used:true,confirmedAt:stampAfter(saved.scrapFreed?.[key])}};
 if(!save()){saved.scrapUsage=used;return false}return true;
}
// The scrap is available again. The time it was freed is saved, so another tab's older copy cannot mark it used again.
function freeScrap(key){
 const used=scrapUsed()[key];if(!used)return false;
 saved.scrapFreed={...(saved.scrapFreed||{}),[key]:stampAfter(used.confirmedAt)};return true;
}
function scrapDiagram(s,pieces=[]){
 const [w,h]=s.size;
 const zones=s.zones.map(z=>'<rect x="'+z[0]+'" y="'+z[1]+'" width="'+z[2]+'" height="'+z[3]+'" fill="#e9d8b4" stroke="#b19b77" stroke-width=".4"/>').join('');
 const cuts=pieces.map(a=>'<g><title>'+esc(a.id+' · '+a.name+' · '+a.originalW+' × '+a.originalH+' mm')+'</title><rect x="'+a.x+'" y="'+a.y+'" width="'+a.w+'" height="'+a.h+'" fill="#b4d5cb" stroke="#375c51" stroke-width=".45"/><text x="'+(a.x+a.w/2)+'" y="'+(a.y+a.h/2)+'" text-anchor="middle" dominant-baseline="central" font-size="'+Math.min(5,Math.max(1.4,(Math.max(a.w,a.h)-1)/Math.max(4,a.id.length*0.7)),Math.min(a.w,a.h)*.55)+'" transform="'+(a.h>a.w?'rotate(90 '+(a.x+a.w/2)+' '+(a.y+a.h/2)+')':'')+'" fill="#183e35">'+esc(a.id+(a.count>1?' #'+a.copy:''))+'</text></g>').join('');
 return '<svg class="scrap-diagram" viewBox="-2 -2 '+(w+4)+' '+(h+4)+'" role="img" aria-label="Estimated usable areas on scrap '+esc(s.id)+'"><rect width="'+w+'" height="'+h+'" fill="#f1f0eb" stroke="#aaa" stroke-dasharray="2 2" stroke-width=".5"/>'+zones+cuts+'</svg>';
}
const scrapSize=s=>s.size.join(' × ')+' mm ('+s.size.map(n=>(n/25.4).toFixed(2)).join(' × ')+' in)';
function scrapInventoryPanel(){
 const used=scrapUsed(),all=scrapInventory(),available=all.filter(s=>!used[PrintBatch.stockKey(s)]);
 const row=s=>{const key=PrintBatch.stockKey(s),done=!!used[key];return '<div class="scrap-stock-card '+(done?'scrap-used':'')+'">'+scrapDiagram(s)+'<div><b>Scrap '+esc(s.id)+'</b> · '+esc(s.material)+'<small>'+(s.custom?'':'~')+esc(scrapSize(s))+' · grain '+(s.grain==='x'?'↔':'↕')+'</small><small>'+esc(s.note)+'</small>'+(done?'<strong class="scrap-status">Used · needs new photo</strong>':'<button data-print-retire="'+esc(key)+'">I cut from '+esc(s.id)+'</button>')+(s.custom?'<button class="quiet" data-scrap-remove="'+esc(s.id)+'">Remove</button>':'')+'</div></div>'};
 const add='<form class="scrap-add" data-scrap-add><label>Label <input name="id" required maxlength="4" size="3" value="'+esc(nextScrapLabel())+'"></label><label>W <input type="number" name="w" required min="2" max="2000" step="1"> mm</label><label>H <input type="number" name="h" required min="2" max="2000" step="1"> mm</label><select name="material" aria-label="Thickness"><option value="thick">3 mm</option><option value="thin">~1.5 mm</option></select><select name="grain" aria-label="Grain"><option value="x">↔ along W</option><option value="y">↕ along H</option></select><button type="submit">Add scrap</button></form>';
 return '<details class="cut-fold scrap-inventory"><summary><b>My scraps</b> · '+available.length+'/'+all.length+' available ('+available.filter(s=>s.material==='thick').length+' thick, '+available.filter(s=>s.material==='thin').length+' thin)</summary><p class="muted">Photo estimates · beige is usable wood; dashed outline is the enclosing size. Verify the grain and actual edge. Once you cut from a scrap, send a new ruler photo with its letter to re-catalog the remainder. No automatic reuse.</p>'+add+'<div class="scrap-stock-grid">'+all.map(row).join('')+'</div></details>';
}
function scrapPlanPanel(plan,stale){
 if(!plan)return '';
 const used=scrapUsed();
 const groups=plan.groups.map(g=>{
  const s=g.stock,key=PrintBatch.stockKey(s),current=scrapInventory().some(v=>PrintBatch.stockKey(v)===key),done=!!used[key];
  const available=current&&!done;
  return '<div class="scrap-plan-card '+(!available?'scrap-used':'')+'"><div class="scrap-plan-head"><b>Scrap '+esc(s.id)+' · '+esc(s.material)+'</b><small>'+g.pieces.length+' pieces · grain '+(s.grain==='x'?'↔':'↕')+'</small></div>'+scrapDiagram(s,g.pieces)+'<p class="muted">'+esc(g.pieces.map(a=>a.id+(a.count>1?' #'+a.copy:'')).join(' · '))+'</p>'+(available?'<button data-print-retire="'+esc(key)+'">I cut from '+esc(s.id)+'</button>':'<strong class="scrap-status">'+(done?'Used · needs new photo':'Older catalog · reference only')+'</strong>')+'</div>';
 }).join('');
 const unassigned=['thick','thin'].map(m=>{const ps=plan.unassigned.filter(a=>a.material===m);return ps.length?'<p class="notice"><b>New / unlisted '+m+' stock:</b> '+esc(ps.map(a=>a.id+(a.count>1?' #'+a.copy:'')).join(', '))+' · no catalogued match. Find suitable wood; align grain as printed.</p>':''}).join('');
 return '<section class="scrap-plan"><h3>Wood placement'+(stale?' · saved reference':'')+'</h3><p>'+plan.groups.length+' scraps · '+plan.gap+' mm wood spacing · templates grouped by scrap on the roll</p><p class="muted">Check fit and grain on the actual scrap before cutting. The drawing shows conservative usable areas, not exact edges. Cut confirmations retire only that scrap, not your piece checkmarks.</p><div class="scrap-plan-grid">'+groups+'</div>'+unassigned+(plan.cards.length?'<p>Cardstock (separate): '+esc(plan.cards.map(a=>a.id).join(', '))+'</p>':'')+'</section>';
}
let printBatchData,printUndo=null; let printFilter='',printGroup='all',printShowCut=false,printShowCounts=false,printError='';
// Print batch storage is independent of cutting progress. `printed` records which
// templates were printed (added 2026-12-22; older saves load with none printed).
function printState(){
 if(!printBatchData){
  let data={};try{data=JSON.parse(localStorage.getItem('mb-miniature-print-batch-v1')||'{}')||{}}catch{}
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  // `dots` is a drawing choice, not a layout setting: toggling it never re-arranges or changes a saved layout.
  printBatchData={selection:obj(data.selection),printed:obj(data.printed),settings:PrintBatch.config(data.settings||{}),woodGap:[1,2,3].includes(data.woodGap)?data.woodGap:preferredGap(),dots:data.dots!==false,layout:data.layout||null};
 }
 return printBatchData;
}
function persistPrint(){
 try{localStorage.setItem('mb-miniature-print-batch-v1',JSON.stringify(printState()));updatePrintEntry();return true}
 catch{printError='Could not save the print batch. Try again before closing this page.';updatePrintEntry();return false}
}
const printSelectionCount=()=>Object.keys(printState().selection).filter(k=>Number(printState().selection[k])>0).length;
function updatePrintEntry(){
 const btn=$('printPlannerOpen');if(!btn||!globalThis.PrintBatch)return;
 const count=printSelectionCount();
 btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6zM18 12h1"/></svg><span class="nav-label">Print batch</span><span class="print-count">'+count+'</span>';
 btn.setAttribute('aria-label','Print batch · '+count+' pieces');
 btn.setAttribute('aria-current',page==='print'?'page':'false');
}
$('printPlannerOpen').addEventListener('click',()=>{if(page!=='print')goPrimary('print')});
function queuedPartLabel(key){const st=printState();return st.selection[key]?'In print batch ✓':st.printed[key]?'Printed · add reprint':'Add to print batch'}
function updatePrintAddButtons(){
 for(const btn of document.querySelectorAll('[data-print-add]'))btn.textContent=queuedPartLabel(btn.dataset.printAdd);
}
function reportPrintAddition(message,button){
 if($('printFeedback'))$('printFeedback').textContent=message;
 if(printError){if(page==='print')refreshPrintBatch();else alert(printError);}
 if(button&&button.isConnected)button.focus({preventScroll:true});
}
// Furniture scope is Foundation's deferred state (remainingInScope); the batch
// only reads it. `printed` is a template record, never a cut or Not using record.
function printableItems(){
 const st=printState();
 return remainingItems().filter(a=>!a.existingBlank&&!a.notUsing).map(a=>{
  const shape=a.uid==='W'&&/^WB[5-8]$/.test(a.id)||a.shape==='diagonal'?'diagonal':a.uid==='E'&&/^ES[1-3]$/.test(a.id)?'notch':
   a.uid==='M'||a.uid==='C'&&!a.custom||a.uid==='J'?'blank':'rect';
  const ready=remainingMeasured(a)&&validSize(a.w,a.h)&&Math.min(a.w,a.h)<=PrintBatch.width-2*st.settings.margin;
  return {...a,shape,ready,scope:remainingScopeId(a),deferred:!remainingInScope(a),printed:!!st.printed[a.key]};
 });
}
// Remaining = still to cut and no printed template yet.
const printRemaining=a=>a.ready&&remainingNeedsCut(a)&&!a.printed;
const printCount=v=>Math.min(20,Math.max(1,Math.floor(v)));
function selectedPrintItems(all=printableItems()){
 const st=printState();
 return all.filter(a=>a.ready&&!a.deferred&&Number(st.selection[a.key])>0).map(a=>({...a,count:printCount(st.selection[a.key])}));
}
// Batch pieces from deferred furniture stay saved but are left out of the layout.
function deferredPrintItems(all=printableItems()){
 const st=printState();
 return all.filter(a=>a.ready&&a.deferred&&Number(st.selection[a.key])>0).map(a=>({...a,count:printCount(st.selection[a.key])}));
}
function unavailablePrintKeys(all=printableItems()){
 const ok=new Set(all.filter(a=>a.ready).map(a=>a.key));
 return Object.keys(printState().selection).filter(k=>!ok.has(k));
}
// The selection is keyed by stable piece key, so a piece is in the batch at most once.
function printAdd(key){const a=printableItems().find(a=>a.key===key);if(a?.ready){printState().selection[key]??=1;return persistPrint()}return false}
function printAddGroup(scope,includeAll=false){
 const st=printState(),all=printableItems().filter(a=>a.scope===scope&&a.include&&(includeAll||remainingNeedsCut(a)&&!a.printed));
 for(const a of all.filter(a=>a.ready))st.selection[a.key]??=1;
 persistPrint();return all.filter(a=>!a.ready).length;
}
function printRemoveGroup(scope){
 const st=printState(),keys=new Set(printableItems().filter(a=>a.scope===scope).map(a=>a.key));
 let removed=0;for(const k of Object.keys(st.selection))if(keys.has(k)){delete st.selection[k];removed++}
 persistPrint();return removed;
}
// Explicit "Mark printed": records the current layout's pieces, empties them
// from the batch, and keeps an in-memory undo. Cutting progress is unchanged.
function printMarkPrinted(){
 const st=printState();if(!st.layout)return 0;
 const keys=[...new Set(st.layout.pieces.map(a=>a.key))],at=new Date().toISOString();
 printUndo={selection:{...st.selection},printed:{...st.printed},layout:st.layout,count:keys.length};
 for(const k of keys){st.printed[k]={at,sides:st.layout.options.both?'front+back':'front'};delete st.selection[k]}
 st.layout=null;persistPrint();return keys.length;
}
function printUndoMark(){
 if(!printUndo)return false;const st=printState();
 Object.assign(st,{selection:printUndo.selection,printed:printUndo.printed,layout:printUndo.layout});printUndo=null;return persistPrint();
}
function printPickerInfo(a){
 return {key:a.key,id:a.id,name:a.name,unit:a.unit,w:a.w,h:a.h,material:remainingMaterials[a.material],thickness:a.t??(a.material==='thick'?3:a.material==='thin'?1.5:null),
 grain:a.material==='card'?'None (cardstock)':a.grain==='x'?'Along first side ↔':'Along second side ↕',cut:!!a.cut,notUsing:a.notUsing,retired:false,note:a.note||'',grainNote:p.grain?.[a.key]?.reason||'',paint:p.finishes?.paintFaces?.[a.key]||''};
}
function printBatchButton(key){return !globalThis.PrintBatch||saved.remainingNotUsing?.[key]?'':'<button class="quiet" data-print-add="'+esc(key)+'">'+queuedPartLabel(key)+'</button>'}
function printPickerDetail(a){return ' data-remaining-detail="'+esc(JSON.stringify(printPickerInfo(a)))+'" class="print-piece-info" aria-label="'+esc(a.key+' · '+a.name+' · show piece details')+'"'}
const printChips=a=>(a.printed?'<span class="print-chip is-printed" title="Template printed '+esc(String(printState().printed[a.key]?.at||'').slice(0,10))+'">Printed</span>':'')+(a.cut?'<span class="print-chip is-cut">Cut</span>':'');
const printSize=a=>a.w+' × '+a.h+' mm · '+PrintBatch.material(a);
function printScopeToggle(scope,deferred,name){
 return '<label class="print-scope" title="'+esc(deferred?'Include '+name+' in the plan again':'Defer '+name+': left out of layouts here and in Pieces to cut. Pieces stay in the batch; nothing is marked cut or unused.')+'"><input type="checkbox" data-print-scope="'+esc(scope)+'" '+(deferred?'':'checked')+' aria-label="'+esc((deferred?'Include ':'Defer ')+name)+'"><b>'+esc(name)+'</b></label>';
}
function printRows(all){
 const st=printState(),q=printFilter.toLowerCase().trim(),matches=a=>(printGroup==='all'||a.scope===printGroup)&&(printShowCut||!a.cut||st.selection[a.key])&&[a.key,a.name,a.unit].join(' ').toLowerCase().includes(q);
 const items=all.filter(matches);
 return [...new Set(items.map(a=>a.scope))].map(scope=>{
  const group=items.filter(a=>a.scope===scope),every=all.filter(a=>a.scope===scope&&a.ready&&a.include);
  const inBatch=every.filter(a=>st.selection[a.key]).length,remaining=every.filter(a=>printRemaining(a)&&!st.selection[a.key]).length,printed=every.filter(a=>a.printed).length,addAll=every.filter(a=>!st.selection[a.key]).length;
  const tally=[inBatch&&inBatch+' in batch',remaining&&remaining+' remaining',printed&&printed+' printed'].filter(Boolean).join(' · ');
  return '<details class="cut-fold print-group" data-print-scope-fold="'+esc(scope)+'" '+(printGroup!=='all'||q?'open':'')+'><summary><b>'+esc(group[0].unit)+'</b>'+(group[0].deferred?' <span class="print-chip is-deferred">Deferred</span>':'')+' <small>'+esc(tally)+'</small></summary><div class="links">'+
   (remaining?'<button data-print-group="'+esc(scope)+'" title="Adds pieces still to cut that have no printed template">Add '+remaining+' remaining</button>':'')+
   (addAll>remaining?'<button data-print-group="'+esc(scope)+'" data-print-entire="1" title="Adds every printable piece, including cut and printed ones">Add all '+addAll+'</button>':'')+'</div>'+
   group.map(a=>'<div class="print-choice'+(st.selection[a.key]?' is-selected':'')+(a.printed?' is-printed':'')+'"><input type="checkbox" aria-label="'+esc((st.selection[a.key]?'Remove ':'Add ')+a.key)+'" data-print-select="'+esc(a.key)+'" '+(st.selection[a.key]?'checked':'')+whyIf(!a.ready,'Measure this piece first, or it is too wide for the roll.')+'><button type="button"'+printPickerDetail(a)+'><b>'+esc(a.id)+'</b> · '+esc(a.name)+'<small>'+esc(printSize(a))+(!a.ready?' · measure first':a.shape==='blank'?' · blank, trace shape':'')+'</small></button>'+printChips(a)+'</div>').join('')+'</details>';
 }).join('')||'<p class="muted">No matching pieces.</p>';
}
function printAssignment(layout,a){
 if(!layout?.stockPlan)return '';
 const plan=layout.stockPlan;
 if(a.material==='card')return 'Cardstock';
 const stocks=plan.groups.filter(g=>g.pieces.some(q=>q.key===a.key)).map(g=>'Scrap '+g.stock.id);
 if(plan.unassigned.some(q=>q.key===a.key))stocks.push('Find matching wood');
 return stocks.join(' · ');
}
// Batch pieces grouped by furniture. Deferred sets stay listed (dimmed) and are skipped by the layout.
function printQueuedGroups(pieces,layout,all){
 const groups=new Map();
 for(const a of pieces){if(!groups.has(a.scope))groups.set(a.scope,[]);groups.get(a.scope).push(a)}
 const st=printState();
 return [...groups].map(([scope,parts])=>{
  const name=parts[0].unit,deferred=parts[0].deferred,more=all.filter(a=>a.scope===scope&&printRemaining(a)&&a.include&&!st.selection[a.key]).length;
  return '<div class="print-queued-group'+(deferred?' is-deferred':'')+'"><div class="print-queue-head">'+printScopeToggle(scope,deferred,name)+'<small>'+(deferred?'Deferred · skipped':parts.length)+'</small>'+
  (more&&!deferred?'<button class="quiet" data-print-group="'+esc(scope)+'" title="Adds '+more+' more '+esc(name)+' pieces still to cut without a printed template">+'+more+'</button>':'')+
  '<button class="quiet" data-print-remove-set="'+esc(scope)+'" title="Removes all '+parts.length+' '+esc(name)+' pieces from this batch. Cutting progress is unchanged.">Remove set</button></div>'+parts.map(a=>{
   const assignment=printAssignment(layout,a);
   return '<div class="print-queued"><button type="button"'+printPickerDetail(a)+'><b>'+esc(a.id)+'</b> · '+esc(a.name)+'<small>'+esc(printSize(a))+'</small>'+(assignment?'<small class="print-assignment">'+esc(assignment)+'</small>':'')+'</button>'+printChips(a)+((printShowCounts||a.count>1)?'<label class="print-copy-control"><span>Copies</span><input aria-label="Copies of '+esc(a.key)+'" type="number" min="1" max="20" step="1" value="'+a.count+'" data-print-count="'+esc(a.key)+'"></label>':'')+'<button class="quiet print-remove" aria-label="Remove '+esc(a.key)+' from print batch" title="Remove from print batch" data-print-remove="'+esc(a.key)+'">×</button></div>';
  }).join('')+'</div>';
 }).join('');
}
function printBatchPage(){
 const st=printState(),all=printableItems(),selected=selectedPrintItems(all),deferred=deferredPrintItems(all),invalid=unavailablePrintKeys(all);
 const groups=[...new Map(all.map(a=>[a.scope,a.unit]))],layout=st.layout,stale=layout&&printLayoutStale(st,selected);
 const count=selected.reduce((n,a)=>n+a.count,0),sets=new Set(selected.map(a=>a.scope)).size;
 const view={dots:st.dots},drawing=layout?PrintBatch.art(layout,view):null;
 const ready=!!layout&&!stale&&!invalid.length&&!!selected.length,rollLength=layout?PrintBatch.printLength(layout,drawing):0;
 const noPrint=!selected.length?'Add some pieces first.':invalid.length?'Remove or measure the unavailable pieces first.':!layout?'Arrange the layout first.':stale?'The batch changed. Re-arrange the layout first.':'';
 const noArrange=!selected.length?'Add some pieces first.':invalid.length?'Remove or measure the unavailable pieces first.':'';
 const T=PrintBatch.targets;
 const settings='<details class="cut-fold print-settings" data-print-fold="settings"><summary>Gaps, margins &amp; other printers</summary><div class="print-settings-fields">'+
 '<label>Wood gap <select id="printWoodGap">'+[1,2,3].map(n=>'<option value="'+n+'" '+(st.woodGap===n?'selected':'')+'>'+n+' mm</option>').join('')+'</select></label> <label title="0 mm shares paper cut lines; scrap groups keep the larger of the wood and paper gaps">Paper gap <select id="printGap">'+[0,1,2,3].map(n=>'<option value="'+n+'" '+(st.settings.gap===n?'selected':'')+'>'+n+' mm</option>').join('')+'</select></label> <label>Edge margin (mm) <input id="printMargin" type="number" min="5" max="12" step=".5" value="'+st.settings.margin+'"></label></div>'+
 '<div class="print-actions"><button data-print-plain'+(ready?' title="'+esc(T.plain.use)+'"':whyOff(noPrint))+'>'+T.plain.label+'</button></div><p class="muted"><b>'+T.jadens.label+'</b>: '+esc(T.jadens.use)+' <b>'+T.plain.label+'</b>: '+esc(T.plain.use)+'</p></details>';
 const picker='<details class="print-picker" data-print-fold="picker" '+(!selected.length&&!deferred.length?'open':'')+'><summary>Add pieces</summary><div class="print-picker-filters"><label>Furniture <select id="printGroup"><option value="all">All furniture</option>'+groups.map(([id,n])=>'<option value="'+esc(id)+'" '+(printGroup===id?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label> <label>Find <input id="printSearch" type="search" value="'+esc(printFilter)+'" placeholder="Shelf, B7, sink…"></label></div><label><input id="printShowCut" type="checkbox" '+(printShowCut?'checked':'')+'> Show cut pieces</label><div id="printRows">'+printRows(all)+'</div></details>';
 const sides='<div class="print-sides" role="radiogroup" aria-label="Sides"><label title="One template per piece"><input type="radio" name="printSides" value="front" data-print-sides '+(st.settings.both?'':'checked')+'> Front</label><label title="Adds a mirrored back template for each wood piece so you can mark both faces"><input type="radio" name="printSides" value="both" data-print-sides '+(st.settings.both?'checked':'')+'> Front + mirrored back</label></div>'+
  '<label class="print-dots"><input id="printDots" type="checkbox" '+(st.settings.both&&st.dots?'checked':'')+(st.settings.both?' title="Drill through the front dots, flip the wood, line the back dots up with the holes"':whyOff('Front only has no back template to line up, so there are no dots.'))+'> Alignment dots (front + back)</label>'+
  (st.settings.both?'<small class="muted">Flip each board left↔right; line up the top ticks. Cardstock prints once.</small>':'');
 const misses=drawing?.dotMisses||[];
 const shapes=layout&&layout.pieces.some(a=>['blank','notch','diagonal'].includes(a.shape))?'<small class="muted">Blanks: trace the real shape. WB: cut the diagonal before freeing the piece.</small>':'';
 return '<div class="page-title print-title"><h2>Print batch</h2><span>'+(selected.length?selected.length+' pieces · '+sets+(sets===1?' set':' sets')+(count!==selected.length?' · '+count+' copies':''):'Empty')+(deferred.length?' · '+deferred.length+' deferred':'')+'</span>'+(layout?'<button class="quiet" data-print-jump title="Scroll to the print layout">Layout ↓</button>':'')+'</div>'+
 '<div class="print-columns"><div class="print-selection"><section class="print-basket"><div class="print-section-head"><h3>In this batch</h3><button class="quiet" data-print-clear'+(Object.keys(st.selection).length?' title="Removes every piece from the batch. Cutting progress is unchanged."':whyOff('The batch is already empty.'))+'>Empty batch</button></div>'+
 (printUndo?'<p class="notice">Marked '+printUndo.count+' printed. <button class="quiet" data-print-undo>Undo</button></p>':'')+
 (selected.length||deferred.length?'<div class="print-queue">'+printQueuedGroups([...selected,...deferred],ready?layout:null,all)+'</div>':'<p class="muted">Add pieces below or from any piece’s menu.</p>')+
 (invalid.length?'<div class="notice">Unavailable: '+invalid.map(k=>'<button data-print-remove="'+esc(k)+'">Remove '+esc(k)+'</button>').join(' ')+'</div>':'')+
 '<details class="print-extra" data-print-fold="copies"><summary>Copies</summary><label><input id="printShowCounts" type="checkbox" '+(printShowCounts?'checked':'')+'> Edit copies per piece</label></details></section>'+picker+'</div>'+
 '<section class="print-output" id="printLayout"><div class="print-section-head"><h3>Print layout</h3></div>'+sides+
 '<div class="print-actions"><button class="'+(ready?'quiet':'primary')+'" data-print-optimize'+(noArrange?whyOff(noArrange):' title="Chooses scraps and packs the paper. Saved cutting plans are not changed."')+'>'+(layout?'Re-arrange':'Arrange layout')+'</button><button class="'+(ready?'primary':'')+'" data-print-download'+(ready?' title="'+esc(T.jadens.use)+'"':whyOff(noPrint))+'>'+T.jadens.label+'</button>'+
 (ready?'<button data-print-mark-printed title="Records these '+selected.length+' pieces as printed and empties them from the batch. Cutting progress is unchanged.">Mark '+selected.length+' printed</button>':'')+'</div>'+
 (printError?'<p role="alert" class="notice">'+esc(printError)+'</p>':'')+
 (stale?'<p class="notice">Batch or settings changed. Re-arrange to print the current pieces.</p>':'')+
 (misses.length?'<p class="notice">No safe spot for alignment dots on '+esc(misses.join(', '))+'. '+(misses.length>1?'They need':'It needs')+' a bigger scrap.</p>':'')+
 (layout?'<div class="print-layout-meta"><b>'+layout.pieces.length+' templates</b><span>'+rollLength.toFixed(1)+' mm ('+(rollLength/25.4).toFixed(2)+' in) of roll</span><span>'+layout.options.gap+' mm paper gap</span></div>'+shapes+scrapPlanPanel(layout.stockPlan,stale)+'<details class="print-paper-preview" data-print-fold="paper" open><summary>Paper preview'+(stale?' · previous layout':'')+'</summary><div class="print-paper">'+PrintBatch.svg(layout,view)+'</div><small class="muted">Measure the '+drawing.refLength+' mm line before cutting.</small></details>':'')+
 settings+scrapInventoryPanel()+'</section></div>';
}
function refreshPrintBatch(){
 const open=new Set([...document.querySelectorAll('.print-group[open]')].map(d=>d.dataset.printScopeFold));
 const folds=new Map([...document.querySelectorAll('[data-print-fold]')].map(d=>[d.dataset.printFold,d.open]));
 const y=window.scrollY||0,queue=$('panel').querySelector('.print-queue')?.scrollTop||0;
 render();
 for(const d of document.querySelectorAll('.print-group'))if(open.has(d.dataset.printScopeFold))d.open=true;
 for(const d of document.querySelectorAll('[data-print-fold]'))if(folds.has(d.dataset.printFold))d.open=folds.get(d.dataset.printFold);
 const q=$('panel').querySelector('.print-queue');if(q)q.scrollTop=queue;
 window.scrollTo(0,y);
}
$('panel').addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d||!globalThis.PrintBatch)return;
 if(d.printAdd){
  if(printState().selection[d.printAdd]){goPrimary('print');return}
  printError='';const ok=printAdd(d.printAdd);if(!ok&&!printError)printError='This part needs a measured size or is not printable.';
  updatePrintAddButtons();reportPrintAddition(ok?'Added '+d.printAdd+' to print batch':printError,e.target.closest('button'));return
 }
 if(d.printFurniture){
  printError='';const before=printSelectionCount(),blocked=printAddGroup(d.printFurniture),added=printSelectionCount()-before;
  if(blocked)printError=blocked+' part(s) need measurements or do not fit the roll.';
  const button=e.target.closest('button');button.textContent=added?'Added '+added+' to print batch ✓':'View print batch';
  if(!added&&!blocked&&!printError){goPrimary('print');return}
  updatePrintAddButtons();reportPrintAddition(added+' parts added',button);return
 }
 if(d.printRetire){onScrapCutFromClick(d);return}
 if(d.printSheet!==undefined||d.batchSheet!==undefined||d.plainSheet!==undefined){
  const index=Number(d.printSheet??d.batchSheet??d.plainSheet),sh=saved.remainingPlans?.[remainingMaterial]?.sheets[index];if(page!=='remaining'||!sh)return;
  if(d.batchSheet!==undefined){
   printError='';const count=addRemainingSheetToBatch(sh);
   if(!count.added&&!count.blocked&&!printError){goPrimary('print');return}
   if(count.blocked)printError=count.blocked+' part(s) need measuring or do not fit the roll.';
   const button=e.target.closest('button');button.textContent='View print batch';updatePrintAddButtons();reportPrintAddition(count.added+' parts added',button);return
  }
  const target=d.plainSheet!==undefined?'plain':'jadens';
  try{const output=remainingSheetPdf(sh,index);downloadPrintPdf(output,'mb-'+(sh.stock?'scrap-'+sh.stock.id:'sheet-'+(index+1)),target);if(markRemainingSheetPrinted(remainingMaterial,index))refreshRemaining()}catch(err){alert(err.message)}return;
 }
 if(page!=='print')return;
 const st=printState();
 if('printJump'in d){$('printLayout')?.scrollIntoView({behavior:'smooth',block:'start'});return}
 if(d.printGroup){printError='';const blocked=printAddGroup(d.printGroup,!!d.printEntire);if(blocked&&!printError)printError=blocked+' part(s) need measurements or do not fit; they were not added.'}
 else if(d.printRemoveSet){printRemoveGroup(d.printRemoveSet);printError=''}
 else if(d.printRemove){delete st.selection[d.printRemove];printError=''}
 else if('printClear'in d){st.selection={};printError=''}
 else if('printMarkPrinted'in d){if(printLayoutStale(st,selectedPrintItems()))return;printMarkPrinted();printError='';refreshPrintBatch();return}
 else if('printUndo'in d){printUndoMark();printError='';refreshPrintBatch();return}
 else if('printOptimize'in d){try{if(unavailablePrintKeys().length)throw Error('Remove or measure unavailable pieces first.');const all=selectedPrintItems(),plan=PrintBatch.planStock(all,scrapInventory(),scrapUsed(),currentStockGap(st));st.layout=PrintBatch.pack(all,st.settings,plan);printError=''}catch(err){printError=err.message}}
 else if('printDownload'in d||'printPlain'in d){
  if(printLayoutStale(st,selectedPrintItems()))return;
  downloadPrintPdf(st.layout,'mb-batch'+(st.settings.both?'-front-back':''),'printPlain'in d?'plain':'jadens',{dots:st.dots});return;
 }else return;
 printUndo=null;persistPrint();refreshPrintBatch();
});
$('panel').addEventListener('change',e=>{
 if(page!=='print')return;
 const t=e.target,d=t.dataset,st=printState();
 printError='';
 if(d.printScope){if(!setRemainingInScope(d.printScope,t.checked))printError='Could not save. Try again.';refreshPrintBatch();$('panel').querySelector('[data-print-scope="'+CSS.escape(d.printScope)+'"]')?.focus({preventScroll:true});return}
 if(d.printSelect){if(t.checked)printAdd(d.printSelect);else delete st.selection[d.printSelect]}
 else if(d.printCount){if(!t.checkValidity())return;st.selection[d.printCount]=+t.value}
 else if(t.id==='printGroup')printGroup=t.value;
 else if(t.id==='printShowCut')printShowCut=t.checked;
 else if(t.id==='printShowCounts')printShowCounts=t.checked;
 else if(t.id==='printWoodGap')st.woodGap=+t.value;
 else if(t.id==='printGap')st.settings.gap=+t.value;
 else if(t.id==='printMargin'){if(!t.checkValidity())return;st.settings.margin=+t.value}
 else if('printSides'in d)st.settings.both=t.value==='both';
 else if(t.id==='printDots')st.dots=t.checked;
 else return;
 persistPrint();refreshPrintBatch();
});
$('panel').addEventListener('input',e=>{if(page==='print'&&e.target.id==='printSearch'){printFilter=e.target.value;$('printRows').innerHTML=printRows(printableItems())}});

globalThis.addEventListener?.('storage',e=>{if(e.key==='mb-miniature-print-batch-v1'){printBatchData=undefined;updatePrintEntry();if(page==='print')refreshPrintBatch();else updatePrintAddButtons()}else if(e.key==='mb-miniature-v1'){if(page==='print')refreshPrintBatch();else if(page==='remaining')refreshRemaining()}});

const initialRoute=globalThis.history?.state?.mb?globalThis.history.state:routeFromHash();
if(!applyRoute(initialRoute)){if(resumePoint)resume(true);else {if(globalThis.history?.pushState)page='build';render();}}else if(!globalThis.history?.state?.mb){syncRoute();render();}

function architectureObject(k){return /^GL[1-4]$/.test(k)?'gardenLeft':/^GB[1-4]$/.test(k)?'gardenBack':/^BASE[12]$/.test(k)?'mainBase':k==='GF1'?'gardenFloor':k.startsWith('MB')?'birdWindow':k.startsWith('MK')?'kitchenWindow':(k.startsWith('MD')||k==='BD1')?'gardenDoor':'M:'+k}
function architectureMarks(k){
 const part=p.wallParts.find(v=>v[0]===k),holes=p.architecture.openings[k];if(!holes?.length)return '';
 const [,,w,h]=part;return '<div class="cut-detail"><b>Opening cuts · '+k+'</b><p>X from named left edge; Y from TOP. Pink = waste.</p>'+svg('-15 -15 '+(w+30)+' '+(h+30),rect(0,0,w,h,'#f3e6ce')+holes.map(v=>rect(v.x,v.y,v.w,v.h,'#f3c5b6')+txt(v.x+v.w/2,v.y+v.h/2,v.w+' × '+v.h,6)).join('')+txt(w/2,-4,w+' mm',7)+txt(w/2,h+9,'BOTTOM / FLOOR',7))+holes.map(v=>'<p><b>'+esc(sceneObject(v.id).name)+'</b> · X '+v.x+'–'+(v.x+v.w)+' · Y '+v.y+'–'+(v.y+v.h)+' mm.</p>').join('')+'</div>';
}
function architectureDrawing(id,highlight='',cut=false,stage=-1){
 if(p.architecture.finishToday&&(stage<0||stage>=p.architecture.finishToday.first))return finishArchitectureDrawing(id,stage);
 const A=p.architecture,C=A.palette,objects=[];
 const add=(key,x,y,z,w,d,h,kind='wall')=>{if(Math.min(w,d,h)>0){const c=C[kind]||C.wall;objects.push({key,x,y,z,size:[w,d,h],shape:'box',palette:[c,c,c]})}};
 const wall=(key,X,Y,back)=>{const part=p.wallParts.find(v=>v[0]===key),W=part[2],H=part[3],holes=A.openings[key],xs=[0,W,...holes.flatMap(q=>[q.x,q.x+q.w])].sort((a,b)=>a-b);
 const box=(k,u,z,w,h,kind='wall',depth=3,offset=0)=>back?add(k,X+u,Y+offset,z,w,depth,h,kind):add(k,X+offset,Y+u,z,depth,w,h,kind);
 for(let i=0;i<xs.length-1;i++){const x=xs[i],w=xs[i+1]-x;if(!w)continue;const q=holes.find(v=>x>=v.x&&x+w<=v.x+v.w);if(!q)box(key,x,0,w,H);else{const z=H-q.y-q.h;box(key,x,0,w,z);box(key,x,z+q.h,w,H-z-q.h)}}
 if(cut)return;
 for(const q of holes){const door=q.id==='gardenDoor',z=H-q.y-q.h+(door?3:0),qh=q.h-(door?3:0),prefix=door?'MD':q.id==='birdWindow'?'MB':'MK';
 box(prefix+(door?'2':'1'),q.x,z,2,qh,'trim');box(prefix+(door?'3':'2'),q.x+q.w-2,z,2,qh,'trim');box(prefix+(door?'4':'3'),q.x+2,z+qh-2,q.w-4,2,'trim');if(!door)box(prefix+'4',q.x+2,z,q.w-4,2,'trim');
 if(door)box('MD1',q.x+3,z+1,q.w-6,qh-4,'door');else box(prefix+'5',q.x-2,z-2,q.w+4,q.h+4,'glass',.3,q.id==='birdWindow'?3:-.3);
 }};
 const drawBase=()=>{add('Cardstock backing',bg.x,bg.y,-4.5,baseW,baseD,1.5,'trim');add('BASE1',bg.x,bg.y,-3,304,baseD,3,'base');add('BASE2',bg.x+304,bg.y,-3,128,baseD,3,'base')};
 if(id==='mainBase'){drawBase();if(stage!==19){add('Garden insert',bg.gardenX,0,0,bg.gardenW,bg.gardenDepth,3,'trim');add('Kitchen insert',200,0,0,bg.kitchenW,150,3,'door');if(stage===13||stage===18||stage===20)add('Dry divider gauge',197,0,0,3,150,10,'glass')}}else if(id==='kitchenFloor'||id==='gardenFloor'){const kitchen=id==='kitchenFloor',W=kitchen?bg.kitchenW:bg.gardenW,D=kitchen?150:bg.gardenDepth;add(kitchen?'Existing floor':'GF1',0,0,-3,W,D,3,'wall');if(kitchen){for(let x=0;x<W;x+=7)for(let y=0;y<D;y+=30)add('Planks',x,y,0,Math.min(6.8,W-x),Math.min(29.8,D-y),.2,'door');if(stage===14)add('Extension (measure)',W,0,-3,20,D,3,'trim')}else if(stage<0||A.steps[stage].title==='Lay garden path'){for(let x=120;x<W;x+=9)for(let y=3;y<D;y+=9)if(x>112+80*Math.pow(1-y/D,2.4))add('Path',x,y,0,8,8,.5,'trim')}}
 else if(id==='facade'){drawBase();add('Garden insert',bg.gardenX,0,0,bg.gardenW,bg.gardenDepth,3,'trim');add('Kitchen insert',200,0,0,bg.kitchenW,150,3,'door');wall('M1',197,0,false);wall('M2',197,-3,true);wall('M3',402,0,false)}else if(id==='M:M2'||id==='kitchenWindow')wall('M2',0,0,true);else if(id==='M:M3')wall('M3',0,0,true);else wall('M1',0,0,true);
 // Cardstock is schematic, not a new wood part. Show only the confirmed rear corner; M3 may stay loose.
 if(id==='facade'&&stage===11){const w=A.reinforcement.walls.foldAtMm,h=100,t=.6;add('Card onto M1',200,0,3,t,w,h,'glass');add('Card onto M2',200,0,3,w,t,h,'glass')}
 const stageParts=stage>=0?A.steps[stage].parts:[],selected=highlight?[highlight]:stageParts.filter(k=>!/^M[123]$/.test(k));
 const permitted=stage>=4&&stage<=9?new Set(A.steps.slice(0,stage+1).flatMap(q=>q.parts)):null,visible=permitted?objects.filter(q=>permitted.has(q.key)):objects;
 const move=Object.fromEntries(selected.map(k=>[k,[0,-12,8]]));if(id==='mainBase'&&stage!==19)for(const k of selected)delete move[k];
 const patches=[];
 function contact(q,face,rect){const [a,b]=faceAxes[face];patches.push({key:q.key,v:facePatch(q,face,rect||[0,0,q.size[a],q.size[b]])})}
 if(stage===19){const card=visible.find(q=>q.key==='Cardstock backing');if(card)contact(card,'z+')}
 if(stage===11){for(const q of visible){if(q.key==='Card onto M1')contact(q,'x-');if(q.key==='Card onto M2')contact(q,'y-')}}
 if([4,6,8].includes(stage))for(const q of visible.filter(q=>selected.includes(q.key))){const k=q.key,door=k.startsWith('MD'),n=Number(k.at(-1));if(n===(door?2:1))contact(q,'x-');else if(n===(door?3:2))contact(q,'x+');else{contact(q,n===(door?4:3)?'z+':'z-');contact(q,'x-');contact(q,'x+')}}
 if([5,7].includes(stage))for(const q of visible.filter(q=>selected.includes(q.key))){const w=q.size[0],h=q.size[2],f=stage===5?'y-':'y+';for(const r of [[0,0,w,2],[0,h-2,w,2],[0,2,2,h-4],[w-2,2,2,h-4]])contact(q,f,r)}
 return isoView(visible,{angle:id==='facade'?-35:-12,tilt:24,title:sceneObject(id).name,footer:patches.length?'Red = where to put glue':cut?'Cut the holes before adding the frames':'Planned fit · check the real pieces',selected,moves:stage===19?move:patches.length?{}:move,patches,allLabels:!!saved.assemblyAllIds});
}

function openArchitectureStep(owner,i){resetGuideCamera();sceneSelection=owner;page='full';guideMode='architecture';(saved.architectureStep??={})[owner]=i;save();render();$('assemblyGuide')?.scrollIntoView?.({block:'start'})}
function architectureIndices(id){
 const steps=p.architecture.steps,order=p.architecture.stepOrder||steps.map((_,i)=>i);
 if(id==='facade')return order.slice();
 if(['mainBase','kitchenFloor','gardenFloor'].includes(id))return order.filter(i=>steps[i].object===id||(id==='kitchenFloor'?[22,55,56,58,59]:id==='gardenFloor'?[22,57,59]:[]).includes(i));
 const related={'M:M1':['M:M1','gardenDoor'],'M:M2':['M:M2','kitchenWindow'],'birdWindow':['gardenDoor'],'gardenDoor':['gardenDoor'],'kitchenWindow':['kitchenWindow'],'gardenFrame':['gardenFrame','gardenLeft','gardenBack'],'gardenLeft':['gardenFrame','gardenLeft'],'gardenBack':['gardenFrame','gardenBack']}[id]||[id];
 return order.filter(i=>related.includes(steps[i].object));
}
function architecturePrerequisites(i){return (p.architecture.prerequisites?.[i]||[]).filter(n=>!saved.architectureDone?.[n]);}
function architectureOrderNumber(i){return p.architecture.stepOrder.indexOf(i)+1;}
function architectureOrderWarning(i){const missing=architecturePrerequisites(i);return missing.length?'<p class="work-warning">Before this step: '+missing.map(n=>esc(p.architecture.steps[n].title)).join(' · ')+'. You can review now, but do not cut or glue yet.</p>':'';}
function projectBuildOrder(){return '<details class="cut-fold"><summary>Build order · furniture &amp; walls</summary><p>Build the base and walls first. Then place furniture inside without glue. You can work on furniture and decorations along the way. Check the real pieces before cutting.</p><ol>'+p.buildGuide.projectOrder.map(v=>{const st=sceneProgress(v.id);return '<li><button data-order-object="'+esc(v.id)+'">'+esc('#'+buildNumber(v.id)+' · '+sceneObject(v.id).name)+(st.done?' ✓':'')+'</button> <small>'+pieceText(v.note,'M')+'</small></li>'}).join('')+'</ol><button data-order-object="facade">Open the complete architecture sequence →</button></details>';}
function architectureChecklist(id,preview=true){
 const ids=architectureIndices(id),done=ids.filter(i=>saved.architectureDone?.[i]),left=ids.filter(i=>!saved.architectureDone?.[i]);
 const row=i=>{const s=p.architecture.steps[i],c=p.guideCoaching?.architecture?.[i]||{},finished=!!saved.architectureDone?.[i],waiting=architecturePrerequisites(i).length,title=i===62?'Reinforce the back corner':s.title;return '<article class="task-row architecture-task"><div class="architecture-task-body"><label><input type="checkbox" data-arch-done="'+i+'" '+(finished?'checked':'')+whyIf(!finished&&waiting,'Finish the earlier steps first. They are listed under Details.')+'> <b>'+architectureOrderNumber(i)+'. '+esc(title)+(s.optional?' (optional)':'')+'</b></label><small>'+esc(c.why||'')+'</small><span class="status-tag '+(finished?'done':waiting?'blocked':'')+'">'+(finished?'✓ Done':saved.architectureSkip?.[i]?'Saved for later':waiting?'Waiting':'Ready')+'</span></div><button data-arch-open-step="'+i+'" data-arch-owner="'+esc(id)+'">'+(finished?'Review':'Guide')+' →</button><details class="progress-help"><summary>Details &amp; expected result</summary>'+architectureOrderWarning(i)+'<p>'+pieceText(s.action,'M')+'</p><small>'+pieceText(s.check,'M')+'</small><label><input type="checkbox" data-arch-skip="'+i+'" '+(saved.architectureSkip?.[i]?'checked':'')+'> Skip for now</label>'+(preview?architecturePartList(i,s)+architectureVisual(i):'')+'</details></article>'};
 return '<div class="progress-checklist">'+progressMeter(id)+'<details open><summary>Still to do ('+left.length+')</summary>'+left.map(row).join('')+'</details><details><summary>Completed ('+done.length+')</summary>'+done.map(row).join('')+'</details></div>';
}
function approxIn(mm){return (mm/25.4).toFixed(2)+' in';}
function referenceGallery(id){
 const group=id==='facade'?null:({'M:M1':['gardenDoor','cardstock'],'M:M2':['kitchenWindow','cardstock'],'M:M3':['cardstock','layout'],'gardenDoor':['gardenDoor'],'birdWindow':['gardenDoor'],'kitchenWindow':['kitchenWindow'],'kitchenFloor':['layout','cardstock'],'gardenFloor':['layout','cardstock'],'mainBase':['layout','cardstock']}[id]||[]);
 const photos=(p.referencePhotos||[]).slice().sort((a,b)=>(b.id==='cardstock-m1-trimmed')-(a.id==='cardstock-m1-trimmed')||(b.id==='cardstock-layout')-(a.id==='cardstock-layout')).filter(v=>!group||group.includes(v.group));
 if(!photos.length)return '';
 return '<details class="cut-fold"><summary>Actual build photos ('+photos.length+')</summary><div class="reference-grid">'+photos.map(v=>'<figure><a href="./'+esc(v.src)+'" target="_blank" rel="noopener"><img loading="lazy" src="./'+esc(v.src)+'" alt="'+esc(v.caption)+'"></a><figcaption>'+esc(v.caption)+'</figcaption></figure>').join('')+'</div></details>';
}
function cardstockGuide(id){
 if(!['facade','M:M1','M:M2','M:M3','kitchenFloor','gardenFloor','mainBase'].includes(id))return '';
 const c=p.architecture.cardstockPlan;
 return '<details class="cut-fold"><summary>Cardstock liners · actual progress</summary><p>'+esc(c.note)+'</p><ul>'+c.parts.map(v=>'<li><b>'+esc(v.id+' · '+v.name)+'</b> — '+esc(v.status)+'. '+esc(v.estimate)+'</li>').join('')+'</ul><p>Use the actual pieces as templates. Off-white card; aim for one flat thickness beneath each floor, edge-to-edge where possible.</p></details>';
}
function gardenPieceName(k){return ({GL1:'Left bottom',GL2:'Left top',GL3:'Left rear side',GL4:'Left front side',GB1:'Back bottom',GB2:'Back top',GB3:'Back left side',GB4:'Back kitchen side',M2:'Kitchen back wall'})[k]||k;}
function gardenInches(mm){const n=Math.round(mm*16/25.4),w=Math.floor(n/16);let a=n%16,b=16;while(a&&a%2===0){a/=2;b/=2;}return (w?w+(a?' ':''):'')+(a?a+'/'+b:w?'':'0')+' in';}
function gardenGather(id){
 const card=p.architecture.remainingCuts.filter(v=>v.id.startsWith('GARDEN-')&&!v.optional&&(id==='gardenFrame'||!/-TRI/.test(v.id)||v.id.includes(id==='gardenLeft'?'LEFT':'BACK')));
 const item=(key,name,note,art='')=>'<div class="prep-piece"><input type="checkbox" aria-label="Collect '+esc(name)+'" data-garden-gather="'+esc(key)+'" '+(saved.collected[key]?'checked':'')+'>'+art+(key.startsWith('C:')?'<button class="inline-piece-ref" data-piece-ref="'+esc(key)+'">'+esc(name)+'</button>':'<strong>'+esc(name)+'</strong>')+'<small>'+esc(note)+'</small></div>';
 return '<div class="prep-grid">'+card.map(v=>item('C:'+v.id,v.name,v.shape==='diagonal'?'18 × 18 mm (11/16 in) square · cut diagonally into two triangles':v.note,v.shape==='diagonal'?svg('0 0 18 18',rect(0,0,18,18,'#b7cdb6')+line(0,0,18,18,'#597957',.5)):svg('0 0 16 32',rect(0,0,16,32,'#b7cdb6')+(v.id==='GARDEN-BRACE1'?line(8,0,8,32,'#597957',.5):'')))).join('')+item('HARDWARE:garden-foot','Existing wood cube / scrap','Fit to the real ledge; no new cut')+item('HARDWARE:garden-plastic','Unbaked plastic','Trace both frames; keep loose until the strength check')+'</div>';
}
function architectureGuide(id){
 const A=p.architecture,ids=architectureIndices(id),g=A.groups[id],i=saved.architectureStep?.[id],active=guideMode==='architecture'&&ids.includes(i),s=A.steps[i];
 const frameGather=['gardenFrame','gardenLeft','gardenBack'].includes(id)?gardenGather(id):isGardenFrameStep(i)?gardenGather('gardenFrame'):'';
 const gather='<details class="prep-guide"><summary>'+(frameGather?'Gather wood, card &amp; tools':'Gather pieces ('+g.length+')')+'</summary><div class="prep-grid">'+p.wallParts.filter(v=>g.includes(v[0])).map(v=>'<div class="prep-piece"><input type="checkbox" aria-label="Collect '+esc(v[0])+'" data-arch-gather="'+v[0]+'" '+(saved.collected['M:'+v[0]]?'checked':'')+'>'+svg('0 0 '+v[2]+' '+v[3],rect(0,0,v[2],v[3],v[6]==='plastic'?'#b8dce0':'#e4d2b7'))+'<button class="inline-piece-ref" data-piece-ref="M:'+esc(v[0])+'">'+esc(v[0])+'</button><span>'+esc(v[1])+'</span><small>'+v[2]+' × '+v[3]+' mm ('+(/^G[LB][1-4]$/.test(v[0])?gardenInches(v[2]):approxIn(v[2]))+' × '+(/^G[LB][1-4]$/.test(v[0])?gardenInches(v[3]):approxIn(v[3]))+') · check fit</small></div>').join('')+'</div>'+frameGather+'<p>Get both floors, thick balsa, actual baked artwork, unshrunk plastic, card, metal L-square, knife, glue, clear tape, scrap blocks and pencil. BD1 was cut from a planned 58 × 108 mm (2.28 × 4.25 in) blank. Already-cut walls are reference only; match the real artwork and finished floor.</p></details>';
 const snapshot=id==='facade'?'<details class="cut-fold"><summary>Build status · '+esc(A.buildSnapshot.date)+'</summary><ul>'+A.buildSnapshot.summary.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul></details>':'';
 const next=ids.find(n=>(id==='roof'||!A.steps[n].optional)&&!saved.architectureDone?.[n]&&!saved.architectureSkip?.[n]&&!architecturePrerequisites(n).length);
 if(!active)return '<div class="assembly-guide architecture-overview" id="assemblyGuide"><div class="component-actions">'+(next===undefined?'':'<button class="primary" data-arch-open-step="'+next+'" data-arch-owner="'+esc(id)+'">Build next →</button>')+(ids.length?'<button data-arch-open-step="'+ids[0]+'" data-arch-owner="'+esc(id)+'">View steps from beginning →</button>':'')+'</div>'+(next===undefined&&ids.some(n=>(id==='roof'||!A.steps[n].optional)&&!saved.architectureDone?.[n])?'<p>Some steps are waiting for earlier work. Open any guide to see why.</p><button data-order-object="facade">See full architecture order</button>':'')+architectureChecklist(id)+snapshot+cardstockGuide(id)+referenceGallery(id)+gather+'</div>';
 const pos=ids.indexOf(i),c=A.steps[i]&&p.guideCoaching?.architecture?.[i]||{},last=pos===ids.length-1;
 const nav='<div class="assembly-controls stable-nav"><button data-arch-step="-1"'+whyIf(pos===0,'This is the first step.')+'>← Back</button><button class="quiet" data-arch-replay>↻ Replay</button><button class="quiet" data-arch-reset>Start over</button><button class="primary" data-arch-step="1">'+(last?'Checklist →':'Next →')+'</button></div>';
 const name=i===62?'Reinforce the back corner':s.title,done=!!saved.architectureDone?.[i];
 const options=ids.map((n,j)=>'<option value="'+n+'" '+(n===i?'selected':'')+'>'+esc((j+1)+'. '+(n===62?'Reinforce the back corner':A.steps[n].title)+(saved.architectureDone?.[n]?' · done':saved.architectureSkip?.[n]?' · saved for later':architecturePrerequisites(n).length?' · waiting':''))+'</option>').join('');
 return '<div class="assembly-guide redesigned-guide" id="assemblyGuide"><div class="assembly-header"><button class="quiet" data-arch-back>← '+esc(sceneObject(id).name)+' checklist</button><small>Step '+(pos+1)+' of '+ids.length+'</small></div><label class="guide-step-select">All steps <select data-arch-jump aria-label="Go to a step">'+options+'</select></label><div class="guide-progress-line"><b class="status-tag '+(done?'done':'check')+'">'+(done?'✓ Done':saved.architectureSkip?.[i]?'Saved for later':architecturePrerequisites(i).length?'Waiting':'Not done')+'</b>'+progressMeter(id)+'</div><div class="animation-stage '+(animationFocus?'is-focused':'')+'">'+nav+'<div class="guide-task"><div><h2>'+esc(name)+'</h2><p class="guide-why">'+esc(c.why||'')+'</p></div><button class="quiet" data-animation-focus aria-pressed="'+animationFocus+'">'+(animationFocus?'Exit focus':'Focus view')+'</button></div>'+architectureOrderWarning(i)+
 '<div class="guide-workspace"><div class="guide-visual"><div class="visual-player"><div class="visual-prompt"><strong>What to do</strong><small>'+pieceText(c.doNow||s.action,'M')+'</small></div>'+cameraControls()+'<div data-guide-art>'+withGuideCamera(()=>architectureVisual(i))+'</div>'+(i>=1&&i<=3?architectureMarks(s.parts[0]):'')+'</div></div><aside class="guide-side">'+fitCoach(c)+architecturePartList(i,s)+
 '<div class="guide-completion"><p><b>Done when:</b> '+esc(c.done||s.check)+'</p><label class="check-action"><input type="checkbox" data-arch-done="'+i+'" '+(done?'checked':'')+whyIf(!done&&architecturePrerequisites(i).length,'Finish the earlier steps first. The reminder above the guide lists them.')+'> '+(done?'Completed':'Mark step complete')+'</label><label><input type="checkbox" data-arch-skip="'+i+'" '+(saved.architectureSkip?.[i]?'checked':'')+'> Skip for now</label></div></aside></div>'+
 '<details class="cut-fold"><summary>Full instructions &amp; measurements</summary><p>'+pieceText(s.action,'M')+'</p><p><b>Check:</b> '+pieceText(s.check,'M')+'</p>'+(s.detail?'<p>'+esc(s.detail)+'</p>':'')+(i===62?'<h3>Where this corner is in the miniature</h3>'+architectureDrawing(s.object,'',false,i):'')+(i===37?'<h3>All eight matching strips</h3>'+gardenFrameCutOverview():'')+(i===63?'<h3>Keep the rear join bare</h3>'+gardenRearCardDetail():'')+(i===64?'<h3>Both rear joins and the foot</h3>'+gardenBraceDetails():'')+'</details>'+
 '<details class="cut-fold"><summary>Other step options &amp; project references</summary><button data-arch-done-next="'+i+'"'+whyIf(architecturePrerequisites(i).length,'Finish the earlier steps first. The reminder above the guide lists them.')+'>Mark complete &amp; go to next available step</button><p class="notice">'+esc(A.status)+'</p>'+snapshot+cardstockGuide(id)+referenceGallery(id)+gather+'</details><p class="guide-nav-note">Back and Next only show instructions. Check off the step after the physical work.</p></div></div>';
}
function architecturePartList(i,s){
 const extras={22:[],36:['C3'],55:['C1'],56:['C1','C2'],57:['C3'],59:['C1','C2','C3'],60:['C1'],61:['C1','C2'],62:['C4'],41:[],42:[],43:[]},names={M1:'Shared kitchen/garden wall',M2:'Kitchen back wall',M3:'Kitchen right wall',C1:'Kitchen wallpaper + floor flap',C2:'Right-wall wallpaper + floor flap',C3:'Garden wallpaper + floor flap',C4:'Folded cardstock corner reinforcement',BD1:'Wooden bird door'};
 const keys=[...new Set([...s.parts,...(extras[i]||[]),...(s.cardParts||[])])];if(!keys.length&&!s.hardware?.length)return '';
 const groups=new Map();for(const key of keys){const part=p.wallParts.find(v=>v[0]===key);let name=names[key]||part?.[1]||p.architecture.remainingCuts.find(v=>v.id===key)?.name||key;if(/^G[LB][12]$/.test(key))name=(key[1]==='L'?'Left':'Back')+' frame horizontal rails';if(/^G[LB][34]$/.test(key))name=(key[1]==='L'?'Left':'Back')+' frame vertical posts';if(!groups.has(name))groups.set(name,[]);groups.get(name).push({key,part});}
 return '<details class="named-parts" open><summary>Pieces in this step ('+keys.length+')</summary><div class="named-piece-grid">'+[...groups].map(([name,vs])=>'<div><b>'+esc(name)+'</b><span>'+vs.map(({key,part})=>part?'<button data-inspect="M:'+esc(key)+'">'+esc(key)+'</button>':'<button data-piece-ref="C:'+esc(key)+'">'+esc(key)+'</button>').join('')+'</span></div>').join('')+(s.hardware||[]).map(name=>'<div><b>'+esc(name)+'</b></div>').join('')+'</div></details>';
}
function architectureVisual(i){return withPieceScope('M',()=>architectureVisualModel(i))}
function architectureVisualModel(i){
 const s=p.architecture.steps[i];
 if(i!==62)return architectureDrawing(s.object,s.parts.length===1?s.parts[0]:'',i>=1&&i<=3,i);
 // Local 3D cutaway of the actual inside M1/M2 corner; dimensions purely illustrative.
 const m1={key:'M1',x:0,y:3,z:0,size:[3,32,35],palette:['#8aafbd','#a5c9d4','#d9e8eb'],showLabel:true},m2={key:'M2',x:0,y:0,z:0,size:[47,3,35],palette:['#c1b39b','#e5d8c1','#eee4d4'],showLabel:true},floor={key:'Floor',x:3,y:3,z:0,size:[44,32,2],palette:['#ac875d','#c5a47c','#dbc29f']};
 const wing1={key:'C4',x:3,y:3,z:5,size:[10,.5,24],palette:['#cf9947','#e2b86e','#f1d3a1'],showLabel:true},wing2={key:'C4 fold',pieceRef:'C:C4',x:3,y:3.5,z:5,size:[.5,9.5,24],palette:['#cf9947','#e2b86e','#f1d3a1']};
 return isoView([m1,m2,floor,wing1,wing2],{angle:25,tilt:30,selected:['C4'],allLabels:false,title:'Folded paper bridges both walls',footer:'Illustration only · size and height can vary'});
}
$('panel').addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.orderObject){page='full';selectScene(d.orderObject);return}if(d.architectureOpen){page='full';selectScene(d.architectureOpen);return}if(d.archOpenStep!==undefined){openArchitectureStep(d.archOwner,+d.archOpenStep);return}if(!p.architecture.groups[sceneSelection])return;if(d.archDoneNext!==undefined){resetGuideCamera();const i=+d.archDoneNext;if(architecturePrerequisites(i).length)return;(saved.architectureDone??={})[i]=true;(saved.architectureSkip??={})[i]=false;const next=architectureIndices(sceneSelection).find(n=>n!==i&&!p.architecture.steps[n].optional&&!saved.architectureDone?.[n]&&!saved.architectureSkip?.[n]&&!architecturePrerequisites(n).length);if(next===undefined)guideMode='';else(saved.architectureStep??={})[sceneSelection]=next;save();render();$('assemblyGuide')?.scrollIntoView?.({block:'start'});return;}if(d.archBack!==undefined){guideMode='';animationFocus=false;render();window.scrollTo(0,0);return}if(d.archStep!==undefined||d.archReset!==undefined||d.archReplay!==undefined){const id=sceneSelection,ids=architectureIndices(id),old=saved.architectureStep[id];if(d.archStep==='1'&&ids.indexOf(old)===ids.length-1){guideMode='';animationFocus=false;render();window.scrollTo(0,0);return}if(d.archReplay===undefined)resetGuideCamera();const y=$('assemblyGuide')?.querySelector('[data-arch-step="1"]')?.getBoundingClientRect().top;saved.architectureStep[id]=d.archReset!==undefined?ids[0]:ids[Math.max(0,Math.min(ids.length-1,ids.indexOf(old)+Number(d.archStep||0)))];save();refreshAssembly();const next=$('assemblyGuide')?.querySelector('[data-arch-step="1"]');if(next&&Number.isFinite(y))window.scrollBy(0,next.getBoundingClientRect().top-y);}});
$('panel').addEventListener('change',e=>{const d=e.target.dataset;if('archJump'in d){resetGuideCamera();const i=Number(e.target.value);if(architectureIndices(sceneSelection).includes(i)){saved.architectureStep[sceneSelection]=i;save();refreshAssembly()}return}if(d.archGather){saved.collected['M:'+d.archGather]=e.target.checked;save()}if(d.archDone!==undefined){if(e.target.checked&&architecturePrerequisites(+d.archDone).length){e.target.checked=false;alert('Finish the earlier steps first, or record them if already physically done.');return;}(saved.architectureDone??={})[d.archDone]=e.target.checked;if(e.target.checked)(saved.architectureSkip??={})[d.archDone]=false;guideMode='';animationFocus=false;save();refreshProgressChecklist();}if(d.archSkip!==undefined){(saved.architectureSkip??={})[d.archSkip]=e.target.checked;save();refreshProgressChecklist();}});


$('panel').addEventListener('change',e=>{if(e.target.dataset.gardenGather){saved.collected[e.target.dataset.gardenGather]=e.target.checked;save();}});

/* Current-build visuals: physical parts determine final cuts. */
function makeBirdDoor(x,y,z,axis='y',stage='finished',owner='gardenDoor'){
 const ds=p.architecture.buildSnapshot.door,[W,H,T]=ds.blank,[aw,ah]=ds.art,out=[],wood='#8ca591',core='#d8bc92';
 const profile=(key,points,th,off,col,kind='trim')=>{const us=points.map(q=>q[0]),vs=points.map(q=>q[1]),l=Math.min(...us),b=Math.min(...vs),w=Math.max(...us)-l,h=Math.max(...vs)-b;if(w<=0||h<=0)return;out.push({key,owner,x:x+(axis==='x'?off:l),y:y+(axis==='x'?l:off),z:z+b,size:axis==='x'?[th,w,h]:[w,th,h],profileAxis:axis,profile:points.map(q=>[q[0]-l,q[1]-b]),kind,palette:[col,col,col]});};
 const rectP=(key,u,v,w,h,th,off,col,kind)=>profile(key,[[u,v],[u+w,v],[u+w,v+h],[u,v+h]],th,off,col,kind);
 if(stage==='blank'){rectP('BD1',0,0,W,H,T,0,core,'wall');return out;}
 const arch=(inset=0)=>{const l=ds.side+inset,r=W-ds.side-inset,b=ds.bottom+inset,top=H-ds.top-inset,R=(r-l)/2,center=top-R,curve=Array.from({length:13},(_,i)=>{const u=l+(r-l)*i/12;return [u,center+Math.sqrt(Math.max(0,R*R-(u-(l+r)/2)**2))]});return {l,r,b,top,curve};};
 const ring=(name,inset,th,off,col)=>{const {l,r,b,curve}=arch(inset);rectP(name,0,0,W,b,th,off,col);rectP(name,0,b,l,H-b,th,off,col);rectP(name,r,b,W-r,H-b,th,off,col);for(let i=0;i<curve.length-1;i++){const u=curve[i],v=curve[i+1];profile(name,[u,v,[v[0],H],[u[0],H]],th,off,col);}};
 ring('BD1',0,T,0,core);
 if(stage==='hole')return out;
 const {l,r,b,curve}=arch();
 if(stage!=='masks'){profile('Bird artwork',[[l,b],[r,b],...curve.slice().reverse()],2.4,.3,'#65b6cd','glass');}
 ring('Garden face trim',3,.8,-.8,wood);ring('Kitchen face trim',3,.8,3,wood);
 return out;
}
function finishShell(n=22,openDoor=doors){
 const C=p.architecture.palette,out=[],H=p.architecture.finishToday.nominal.H,d=bg.depth,ap=p.architecture.finishToday.preview,b=ap.bird,w=ap.window;
 const add=(key,owner,x,y,z,size,kind='wall',color=C.wall)=>{if(size.every(v=>v>0))out.push({key,owner,x,y,z,size,shape:'box',kind,palette:[color,color,color]})};
 add('Base','mainBase',bg.x,bg.y,-3,[baseW,baseD,3],'base','#c5a27b');
 if(n<=2||n>=14){add('Garden floor','gardenFloor',bg.gardenX,0,0,[bg.gardenW,bg.gardenDepth,3],'floor','#a6bc8c');add('Kitchen floor','kitchenFloor',bg.kitchenX,0,0,[bg.originalKitchenW,d,3],'floor','#bf976c');add('Craft-stick extension','kitchenFloor',bg.kitchenX+bg.originalKitchenW,0,0,[bg.extensionW,d,3],'floor','#c99e72')}
 if(n>=11){
  add('M1','M:M1',bg.dividerX,0,0,[3,b.start,H]);
  add('M1','M:M1',bg.dividerX,b.start+b.width,0,[3,d-b.start-b.width,H]);
  add('M1 header','M:M1',bg.dividerX,b.start,b.height,[3,b.width,H-b.height]);
  out.push(...(openDoor?makeBirdDoor(bg.dividerX-58,b.start+1,4,'y'):makeBirdDoor(bg.dividerX,b.start+1,4,'x')));
 }
 if(n>=12){
  const X=bg.backWallX,Y=-3,W=bg.backWallW,z=w.sill+3;
  add('M2','M:M2',X,Y,0,[w.start,3,H]);add('M2','M:M2',X+w.start+w.width,Y,0,[W-w.start-w.width,3,H]);
  add('M2','M:M2',X+w.start,Y,0,[w.width,3,z]);add('M2 header','M:M2',X+w.start,Y,z+w.height,[w.width,3,H-z-w.height]);
  add('Window art inset','kitchenWindow',X+w.start,Y+.3,z,[w.width,2.4,w.height],'glass','#a8cbc0');
  for(const yy of [Y-.8,0]){for(const u of [w.start-3,w.start+w.width-3])add('Window side trim','kitchenWindow',X+u,yy,z-3,[6,.8,w.height+6],'trim',C.trim);for(const zz of [z-3,z+w.height-3])add('Window rail trim','kitchenWindow',X+w.start+3,yy,zz,[w.width-6,.8,6],'trim',C.trim);}
  add('Floral backsplash','kitchenWindow',bg.kitchenX,.1,51,[bg.originalKitchenW,.5,Math.max(1,z-3-51)],'backsplash','#e9b951');
 }
 if(n>=13)add('M3','M:M3',bg.rightWallX,0,0,[3,d,H]);
 if(n>=11&&n<=14)out.push(...linerShapes('full',0,n<12?1:n<13?2:3));
 if(n>=18){
  out.push(...gardenInstalledFrames(true));
  if(n>=20)out.push(...gardenInstalledBraces());
  if(n>=20)add('Left plastic','gardenLeft',bg.gardenX-3.4,-3+p.architecture.gardenFramePlan.panelInsetExample,p.architecture.gardenFramePlan.panelInsetExample,[.4,bg.gardenDepth+3-2*p.architecture.gardenFramePlan.panelInsetExample,H-2*p.architecture.gardenFramePlan.panelInsetExample],'glass','#b5d9de');
  if(n>=21)add('Back plastic','gardenBack',bg.gardenX+p.architecture.gardenFramePlan.panelInsetExample,-3.4,p.architecture.gardenFramePlan.panelInsetExample,[bg.gardenW-2*p.architecture.gardenFramePlan.panelInsetExample,.4,H-2*p.architecture.gardenFramePlan.panelInsetExample],'glass','#b5d9de');
 }
 if(n>=23)add('Removable top','roof',bg.x,-3,H,[baseW,d+3,.6],'roof','#c7dce0');
 return out;
}
// Garden frame audit: the panels are independent of structure and the corner
// plates on GL3 must stay outside the back frame's bare wood contact strip.
function isGardenFrameStep(i){return [37,38,39,63,41,40,64,42,43].includes(i);}
function gardenDimensions(left){
 const n=p.architecture.finishToday.nominal;
 return {L:left?bg.gardenDepth+3:bg.gardenW,H:n.H,R:n.stripWidth,T:3,owner:left?'gardenLeft':'gardenBack',prefix:left?'GL':'GB'};
}
function gardenBox(key,owner,x,y,z,size,kind='frame',color='#b58e60'){
 return {key,owner,x,y,z,size,shape:'box',kind,palette:[color,color,color]};
}
function gardenTriangles(left){
 const {L,H,T,owner,prefix}=gardenDimensions(left),a=p.architecture.gardenFramePlan.triangleSquare;
 // GL3's two plates are clipped by the actual thickness of the back frame.
 // Here the three-mm example leaves 15-mm triangle legs and a bare 3-mm join.
 return [false,true].flatMap(top=>[false,true].map(far=>{
  const clip=left&&!far?T:0,side=a-clip,u=far?L-a:clip,v=top?H-side:0;
  const profile=[[far?side:0,top?side:0],[far?0:side,top?side:0],[far?side:0,top?0:side]];
  const key=prefix+(far?4:3)+(top?' top':' bottom')+' card';
  return {key,owner,u,v,side,profile,clip};
 }));
}
function gardenInstalledFrames(withCards=false){
 const out=[];
 for(const left of [true,false]){
  const {L,H,R,T,owner,prefix}=gardenDimensions(left);
  const make=(key,u,v,w,h)=>left?gardenBox(key,owner,bg.gardenX-T,-3+u,v,[T,w,h]):gardenBox(key,owner,bg.gardenX+u,-3,v,[w,T,h]);
  out.push(make(prefix+'1',0,0,L,R),make(prefix+'2',0,H-R,L,R),make(prefix+'3',0,R,R,H-2*R),make(prefix+'4',L-R,R,R,H-2*R));
  if(withCards)for(const q of gardenTriangles(left)){
   const t=.5,c='#78a98a',u=q.u,v=q.v,g=q.side;
   out.push({...gardenBox(q.key,owner,left?bg.gardenX:bg.gardenX+u,left?-3+u:0,v,left?[t,g,g]:[g,t,g],'frameReinforcement',c),profileAxis:left?'x':'y',profile:q.profile});
  }
 }
 return out;
}
function gardenInstalledBraces(){
 const {H}=gardenDimensions(true),t=.5,z=20,h=H-40,leg=p.architecture.gardenFramePlan.foldedStripWidth/2,flat=p.architecture.gardenFramePlan.flatStripWidth,card='#78a98a';
 // The true left/back intersection is a 90-degree fold. GB4 and M2 are
 // coplanar on the rear face; this flat strap uses only their bare border.
 const out=[
  gardenBox('Fold · GL3','gardenLeft',bg.gardenX,0,z,[t,leg,h],'corner',card),
  gardenBox('Fold · GB3','gardenLeft',bg.gardenX+t,0,z,[leg-t,t,h],'corner',card),
  gardenBox('Flat GB4–M2','gardenBack',bg.dividerX-flat/2,-3-t,z,[flat,t,h],'corner',card)
 ];
 const ledge=bg.y+baseD-bg.gardenDepth,foot=Math.min(6,ledge);
 if(foot>=3)out.push(gardenBox('Foot block (fit)','gardenLeft',bg.gardenX-3,bg.gardenDepth,0,[6,foot,6],'corner','#a4774f'));
 return out;
}
function gardenBenchFrame(left,x=0,cards=false){
 const {L,H,R,T,owner,prefix}=gardenDimensions(left),out=[
  gardenBox(prefix+'1',owner,x,0,0,[L,R,T]),gardenBox(prefix+'2',owner,x,H-R,0,[L,R,T]),
  gardenBox(prefix+'3',owner,x,R,0,[R,H-2*R,T]),gardenBox(prefix+'4',owner,x+L-R,R,0,[R,H-2*R,T])
 ];
 if(cards)for(const q of gardenTriangles(left)){
  const t=.5,base=q.profile.map(([u,v])=>[x+q.u+u,q.v+v,T]),top=base.map(([u,v,z])=>[u,v,z+t]);
  const sides=base.map((v,i)=>[v,base[(i+1)%3],top[(i+1)%3],top[i]]);
  out.push({...gardenBox(q.key,owner,x+q.u,q.v,T,[q.side,q.side,t],'frameReinforcement','#78a98a'),ribbon:[base,top,...sides]});
 }
 return out;
}
function gardenPanelTape(left){
 const {L,H,owner}=gardenDimensions(left),inset=p.architecture.gardenFramePlan.panelInsetExample,t=.2,tab=8,wide=10,out=[];
 const add=(u,v,w,h)=>out.push(left?gardenBox('Tape tab',owner,bg.gardenX-3.4-t,-3+u,v,[t,w,h],'tape','#8ab9cb'):gardenBox('Tape tab',owner,bg.gardenX+u,-3.4-t,v,[w,t,h],'tape','#8ab9cb'));
 // Across the upper and lower plastic border, centred on solid rail.
 for(const u of [L*.25,L*.75]){add(u-wide/2,inset-tab/2,wide,tab);add(u-wide/2,H-inset-tab/2,wide,tab);}
 // Left/back side tabs stay between the corner cards. The rear panel's
 // kitchen-side edge has a flat strip on the OUTER 4 mm; tape must land
 // only on unoccupied wood there, so use the top/bottom tabs instead.
 for(const v of [H*.32,H*.68]){add(inset-tab/2,v-wide/2,tab,wide);if(left)add(L-inset-tab/2,v-wide/2,tab,wide);}
 return out;
}
function gardenFrameScene(stage){
 const objects=[],patches=[],selected=[],links=[],{L,H,R,T}=gardenDimensions(true);
 const nominate=q=>{selected.push(q.key);return q};
 const contact=(q,face,range)=>{if(!q)return;const [a,b]=faceAxes[face];patches.push({key:q.key+' '+face,v:facePatch(q,face,range||[0,0,q.size[a],q.size[b]])})};
 const context=()=>finishShell(14,false).filter(q=>['base','floor','wall'].includes(q.kind));
 const frames=gardenInstalledFrames(true),find=k=>objects.find(q=>q.key===k);
 let footer='Schematic · confirm real fit',camera={angle:-28,tilt:34};
 if(stage===37){
  objects.push(...context(),...frames.filter(q=>['GL1','GB1'].includes(q.key)).map(q=>nominate({...q,ghost:true})));
  footer='Fit GL1 and GB1 on the real base · no glue';
 }else if(stage===38||stage===39){
  const left=stage===38,{L,H,T,prefix}=gardenDimensions(left),f=gardenBenchFrame(left);
  objects.push(...f);
  for(const q of f)nominate(q);
  for(const q of f.filter(q=>q.key.endsWith('3')||q.key.endsWith('4'))){contact(q,'y-');contact(q,'y+')}
  objects.push(gardenBox('Dry L-square',left?'gardenLeft':'gardenBack',-8,-8,0,[8,H+8,T],'guide','#6997b2'),gardenBox('Square arm',left?'gardenLeft':'gardenBack',0,-8,0,[L,8,T],'guide','#6997b2'));
  footer='Red: glue four upright ends · blue: dry square';
  camera={angle:-14,tilt:62};
 }else if(stage===63||stage===41){
  const gap=16,x=L+gap;
  objects.push(...gardenBenchFrame(true,0,true),...gardenBenchFrame(false,x,true));
  if(stage===63){
   for(const q of objects.filter(q=>q.kind==='frameReinforcement')){
    const points=q.ribbon[0];patches.push({key:q.key+' underside',v:points.map(([x,y,z])=>[x,y,z+.01])});
   }
   selected.push('GL3 bottom card','GB3 bottom card');
   footer='Eight cards · trim both GL3 cards clear of GB';
  }else{
   const inset=p.architecture.gardenFramePlan.panelInsetExample;
   // Ghost panels hover above the opening; the actual panels are fit with the
   // frames flipped so the plain exterior face is upward (cards face down).
   // Remove cards from the illustration to avoid suggesting plastic on the card face.
   for(let i=objects.length-1;i>=0;i--)if(objects[i].kind==='frameReinforcement')objects.splice(i,1);
   for(const [left,u] of [[true,0],[false,x]]){
    const d=gardenDimensions(left);
    objects.push(nominate({...gardenBox(left?'Left raw plastic':'Back raw plastic',d.owner,u+inset,inset,T+4,[d.L-2*inset,H-2*inset,.4],'glass','#b5d9de'),ghost:true}));
   }
   footer='Outside faces up · trace and test fit · no glue';
  }
  camera={angle:-10,tilt:65};
 }else{
  objects.push(...context(),...frames);
  if(stage===40){
   for(const k of ['GL1','GB1']){const q=nominate(find(k));contact(q,'z-')}
   for(const k of ['GB1','GB2','GB3'])contact(find(k),'x-');
   for(const k of ['GB1','GB2','GB4'])contact(find(k),'x+');
   objects.push(gardenBox('Dry square block','gardenLeft',bg.gardenX+.5,bg.gardenDepth-24,3.5,[12,12,12],'guide','#6997b2'));
   footer='Red: bottom rails + real meeting edges only';
  }else{
   const braces=gardenInstalledBraces();objects.push(...braces);
   if(stage===64){
    for(const q of braces)nominate(q);
    contact(braces[0],'x-');contact(braces[1],'y-');contact(braces[2],'y+');
    const block=braces[3];if(block){contact(block,'z-');contact(block,'y-',[0,0,3,6])}
    footer='Fold left corner · flat rear join · foot (example only)';
   }else{
    const inset=p.architecture.gardenFramePlan.panelInsetExample;
    objects.push(nominate(gardenBox('Left plastic','gardenLeft',bg.gardenX-3.4,-3+inset,inset,[.4,bg.gardenDepth+3-2*inset,H-2*inset],'glass','#b5d9de')));
    objects.push(...gardenPanelTape(true));
    if(stage===43){objects.push(nominate(gardenBox('Back plastic','gardenBack',bg.gardenX+inset,-3.4,inset,[bg.gardenW-2*inset,.4,H-2*inset],'glass','#b5d9de')));objects.push(...gardenPanelTape(false));}
    footer='Tape hidden borders only · no glue on plastic';
    camera={angle:145,tilt:32};
   }
  }
 }
 return {objects,patches,selected,links,footer,camera};
}
function gardenFrameDrawing(stage,view={}){
 const model=gardenFrameScene(stage),{objects,patches,selected,links,footer,camera}=model;
 return isoView(objects,{...camera,...view,patches,selected,links,footer,title:'',allLabels:saved.assemblyAllIds});
}
function gardenFrameCutOverview(){
 const {L}=gardenDimensions(true),parts=[...gardenBenchFrame(true),...gardenBenchFrame(false,L+16)];
 return isoView(parts,{angle:-8,tilt:65,selected:parts.map(q=>q.key),footer:'Two matched rail pairs · four matching upright strips',allLabels:false,dimensioned:true});
}
function gardenRearCardDetail(){
 const parts=gardenBenchFrame(true,0,true).filter(q=>['GL1','GL3','GL3 bottom card'].includes(q.key));
 // Show a short GB rail as a loose gauge to expose the unglued mating strip.
 const frame=parts.map(q=>q.key==='GL1'?{...q,size:[35,10,3]}:q.key==='GL3'?{...q,size:[10,35,3]}:q);
 frame.push({...gardenBox('GB contact strip','gardenBack',0,0,3,[3,35,3],'guide','#6997b2'),ghost:true});
 return isoView(frame,{angle:-24,tilt:60,selected:['GL1','GL3','GL3 bottom card','GB contact strip'],footer:'Blue: keep this contact strip bare',allLabels:false});
}
function gardenBraceDetails(){
 const f=gardenInstalledFrames(false),br=gardenInstalledBraces(),get=k=>f.find(q=>q.key===k);
 const [a,b,flat,foot]=br,H=gardenDimensions(true).H;
 const left=isoView([get('GL3'),get('GB3'),a,b],{angle:-24,tilt:30,selected:[a.key,b.key],footer:'Fold over the right-angle inside faces',allLabels:false});
 const wall=gardenBox('M2', 'M:M2',bg.dividerX,-3,0,[25,3,H],'wall','#e6dbca');
 const rear=isoView([get('GB4'),wall,flat],{angle:145,tilt:28,selected:['GB4','M2',flat.key],footer:'Flat card across the straight rear join',allLabels:false});
 const base=gardenBox('Base (example top)', 'mainBase',bg.gardenX-3,bg.gardenDepth-25,-3,[22,25+Math.max(0,Math.min(6,bg.y+baseD-bg.gardenDepth)),3],'base','#c5a27b');
 const rail={...get('GL1'),y:bg.gardenDepth-25,size:[3,25,10]},upright={...get('GL4'),size:[3,10,24]};
 const front=isoView([base,rail,upright,...(foot?[foot]:[])],{angle:-30,tilt:35,selected:foot?[foot.key]:['GL1'],footer:'Fit existing block to real support · no cut size',allLabels:false});
 return left+rear+front;
}
function finishArchitectureDrawing(id,stage){
 if(isGardenFrameStep(stage))return gardenFrameDrawing(stage);
 const A=p.architecture,H=A.finishToday.nominal.H,d=bg.depth,w=A.finishToday.preview.window,b=A.finishToday.preview.bird,n=stage<0?22:stage-A.finishToday.first,s=stage<0?null:A.steps[stage],objects=[],patches=[],selected=[];
 const add=(key,x,y,z,size,col='#d8bc92')=>{if(size.some(v=>v<=0))return null;const q={key,x,y,z,size,shape:'box',palette:[col,col,col]};objects.push(q);return q;};
 const contact=(q,f,r)=>{if(!q||q.profile)return;const [a,b]=faceAxes[f];patches.push({key:q.key,v:facePatch(q,f,r||[0,0,q.size[a],q.size[b]])});};
 const select=q=>{if(q)selected.push(q.key);return q};
 let footer='';
 const windowDemo=(trim,bks=false)=>{
  const W=bg.backWallW,z=w.sill+3;
  add('M2',0,0,0,[w.start,3,H]);add('M2',w.start+w.width,0,0,[W-w.start-w.width,3,H]);add('M2',w.start,0,0,[w.width,3,z]);add('M2 header',w.start,0,z+w.height,[w.width,3,H-z-w.height]);
  select(add('Actual artwork (schematic)',w.start,.3,z,[w.width,2.4,w.height],'#a8cbc0'));
  if(trim){for(const y of [-.8,3]){for(const u of [w.start-3,w.start+w.width-3]){const q=select(add('6 mm trim',u,y,z-3,[6,.8,w.height+6],'#8ca591'));if(q)q.pieceRef='C:WIN-'+(y<0?'OUTSIDE':'KITCHEN')+'-'+(u<w.start?'LEFT':'RIGHT');}for(const zz of [z-3,z+w.height-3]){const q=select(add('6 mm trim',w.start+3,y,zz,[w.width-6,.8,6],'#8ca591'));if(q)q.pieceRef='C:WIN-'+(y<0?'OUTSIDE':'KITCHEN')+'-'+(zz<z?'BOTTOM':'TOP');}}footer='Trim touches solid wood only · artwork inside wall';}
  if(bks){select(add('Floral paper',3,3.1,51,[bg.originalKitchenW,.4,Math.max(1,z-3-51)],'#e9b951'));add('Countertops / height guide',3,4,48,[bg.originalKitchenW,32,3],'#e8e6de');footer='Fit paper to real gap below trim';}
 };
 if(stage===61||stage===36){
  const garden=stage===36;
  const t=.5;
  objects.push(...finishShell(14,false).filter(q=>['base','wall','card','floor'].includes(q.kind)&&!q.key.startsWith('C4')&&(garden||q.owner!=='gardenFloor')).map(q=>q.kind==='floor'?{...q,z:q.z+t}:q));
  for(const q of objects.filter(q=>q.kind==='floor'&&q.owner===(garden?'gardenFloor':'kitchenFloor'))){selected.push(q.key);if(garden)contact(q,'z-');}
  footer=garden?'Red: glue under garden floor only · kitchen stays fixed':'Kitchen floor glued over kitchen card flaps · do not lift';
 }else if(stage===62){
  objects.push(...finishShell(14,false).filter(q=>['base','wall','card','floor'].includes(q.kind)&&q.owner!=='gardenFloor'&&!q.key.startsWith('C4')).map(q=>q.kind==='floor'?{...q,z:q.z+.5}:q));
  const h=45,t=.5;
  const q1=select(add('C4 on M2',bg.kitchenX,.5,3.5,[10,t,h],'#78bad5'));
  const q2=select(add('C4 on M1',bg.kitchenX,.5+t,3.5,[t,10-t,h],'#78bad5'));
  contact(q1,'y-');contact(q2,'x-');
  footer='C4 example: check existing tie first · red faces touch the fixed walls';
 }else if(stage>=55){
  const c='#78bad5',t=.5,cut=d-b.start-b.width,net=(garden=false)=>{
   const left=garden?b.start:cut,W=garden?bg.gardenW:bg.kitchenW;
   select(add('Floor backing — actual span',0,0,0,[d,Math.min(W,110),t],c));
   select(add('Liner solid',0,Math.min(W,110),0,[left,H,t],c));
   select(add('Liner solid',left+b.width,Math.min(W,110),0,[d-left-b.width,H,t],c));
   select(add('Liner above doorway',left,Math.min(W,110)+b.height,0,[b.width,H-b.height,t],c));
   if(garden)add('Rear excess — keep',-20,Math.min(W,110),0,[20,H,t],'#9bd0e4');else add('Rear floor excess — keep',d,0,0,[40,Math.min(W,110),t],'#9bd0e4');
   footer='Trace actual wall and floor · fold at 140 mm (5.51 in) · doorway stops at fold';
  };
  if(stage===55||stage===57)net(stage===57);
  else if(stage===60){
   objects.push(...finishShell(12,false).filter(q=>q.kind==='base'||q.kind==='wall'&&['M:M1','M:M2'].includes(q.owner)));
   objects.push(...linerShapes('full',0,1).filter(q=>q.key.startsWith('C1')||q.owner==='M:M1'&&q.x>=bg.kitchenX));
   select(add('Loose kitchen floor',bg.kitchenX,0,.5,[bg.kitchenW,d,bg.floorThickness],'#bf976c'));
   add('Dry support block',bg.dividerX-20,10,0,[20,20,20],'#78bad5');
   footer='C1 rear floor flap folded inside M2 and trimmed clear of window · no glue';selected.push('C1 · kitchen backing');
  }
  else {
   const shell=finishShell(stage===58?14:11,false).filter(q=>stage===58?['base','wall','floor','card'].includes(q.kind)&&!q.key.startsWith('C4'):q.kind==='wall'&&q.owner==='M:M1');
   if(stage===58)objects.push(...shell.map(q=>q.kind==='floor'?{...q,z:q.z+.5}:q));else objects.push(...shell,...linerShapes('full',0,3));
   if(stage===56){footer='C1 + C2 meet edge-to-edge · add matching infill if needed';selected.push('C1 · kitchen backing','C2 · even kitchen backing');}
   if(stage===58){footer='Former placement check · walls and kitchen floor now fixed';selected.push('M1','M2','M3');}
   if(stage===59){footer='Glue to flat wall faces first · leave floor flaps and rear tabs loose';selected.push('M1 liner rear','M1 liner front','M1 liner header','M3 kitchen liner');}
  }
 }else if(stage>=46){
  if(stage===46||stage===47||stage===48||stage===49){objects.push(...makeBirdDoor(0,0,0,'y',stage===46?'blank':stage===47?'hole':stage===48?'masks':'finished'));selected.push('BD1');footer=stage===46?'58 × 108 × 3 mm (2.28 × 4.25 × 0.12 in) · grain up/down':stage===47?'Trace actual 48 × 81 mm (1.89 × 3.19 in) arch • sand wood only':stage===48?'Two thin face frames · trace arch 3 mm inward':'Trap insert inside; glue frame to wood only';}
  else if(stage===50||stage===51||stage===54){
   const x=b.start,z=4;
   if(stage===50){add('M1 untouched',0,0,0,[bg.depth,3,H]);objects.push(...makeBirdDoor(x+1,4,z));add('Higher floor gauge',x-2,3,0,[b.width+4,15,3],'#78bad5');footer='Front-half example · test swing and floor height before marking';}
   else{add('M1 rear solid',0,0,0,[x,3,H]);add('M1 front solid',x+b.width,0,0,[bg.depth-x-b.width,3,H]);add('M1 top',x,0,b.height,[b.width,3,H-b.height]);objects.push(...makeBirdDoor(x+1,0,z));footer='Opening from actual finished door and floor clearance';if(stage===54){for(const zz of [z+18,z+88]){const q=select(add('Fabric bridge',x-4,-1,zz,[10,.6,6],'#78bad5'));contact(q,'y+',[0,0,4,6]);contact(q,'y+',[6,0,4,6]);}footer='Fabric tabs: glue both wood ends; leave bridge dry';}}
  }
  else windowDemo(true,stage===53);
 }else if(n===2){select(add('M1',0,0,0,[151,3,H]));select(add('M2',0,35,0,[bg.backWallW,3,H]));select(add('M3',0,70,0,[151,3,H]));footer='Blanks already cut · M2 width approximate';}
 else if([6,7,9].includes(n))windowDemo(n===9);
 else if([3,4,5,8].includes(n)){objects.push(...makeBirdDoor(0,0,0));footer='Old fixed-panel plan retired · see working bird door';}
 else if(n===10){add('M1 solid end',0,0,0,[3,50,60]);for(const x of [-15,3]){const q=select(add('Card base flap',x,0,0,[15,40,.5],'#c6a46e'));const v=select(add('Card upright',x<0?-.5:3,0,.5,[.5,40,15],'#c6a46e'));contact(q,'z-');contact(v,x<0?'x+':'x-');}add('Base',-25,-5,-3,[53,60,3]);footer='Red: both outer card faces; keep clear of door';}
 else if([15,16,17].includes(n)){const left=n!==17,L=gardenDimensions(left).L,ids=left?['GL1','GL2','GL3','GL4']:['GB1','GB2','GB3','GB4'];select(add(ids[0],0,0,0,[L,10,3]));select(add(ids[1],0,H-10,0,[L,10,3]));for(const [i,x] of [[2,0],[3,L-10]]){const t=select(add(ids[i],x,10,0,[10,H-20,3]));if(n!==15){contact(t,'y-');contact(t,'y+');}}footer=n===15?'Final rails · cut matching pairs':'Red: four upright ends touch rails';}
 else{const visualStage=n===19?18:n;objects.push(...finishShell(visualStage,false).filter(q=>![11,12,13,14].includes(n)||['base','wall','card','floor'].includes(q.kind)).map(q=>n===14&&q.kind==='floor'?{...q,z:q.z+.5}:q));if(n===19){select(add('Left raw sheet',-16,-2,2,[.4,d,H-4],'#b5d9de'));select(add('Back raw sheet',-4,-10,2,[bg.gardenW-4,.4,H-4],'#b5d9de'));}if([11,12,13,14,18].includes(n)){const keys=n===11?['M1','Garden floor backing','C1 · kitchen backing']:n===12?['M2','C4 · rear tie (example)']:n===13?['M3','C2 · even kitchen backing']:n===14?['Garden floor','Kitchen floor','Craft-stick extension']:['GL1','GB1','GB3','GB4'];for(const q of objects.filter(q=>keys.includes(q.key))){selected.push(q.key);if(q.z===0&&q.kind!=='card'||q.kind==='card'&&(q.key.includes('backing')||q.key.includes('C4')&&q.z===0)||q.kind==='floor'&&n===14)contact(q,'z-');if(q.key==='Card foot')contact(q,'z-');if(q.key==='Card upright')contact(q,q.x<bg.dividerX?'x+':'x-');}footer='Red: bottom contacts · see exact glue directions';}if(n===19)footer='Hold raw plastic against outside faces';if(n===20||n===21)footer='Tape hidden plastic edges to wood';}
 if(!objects.length)add('Base',0,0,0,[baseW,baseD,3]);return isoView(objects,{angle:-28,tilt:34,title:stage<0?'Open-front box':s.title.length>42?'Step '+architectureOrderNumber(stage)+' · expected result':s.title,footer,selected:[...new Set(selected)].slice(0,6),patches,allLabels:false});
}
