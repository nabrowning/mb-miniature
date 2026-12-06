const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let p;try{const r=await fetch('./project.json',{cache:'no-cache'});if(!r.ok)throw Error(r.status);p=await r.json()}catch(e){$('panel').textContent='Could not load project: '+e.message;throw e}
let saved={};try{saved=JSON.parse(localStorage.getItem('mb-miniature-v1')||'{}')}catch{}
saved.edits??={};saved.cut??={};saved.done??={};
const save=()=>{try{localStorage.setItem('mb-miniature-v1',JSON.stringify(saved))}catch{}};
const units=()=>p.units.map(u=>({...u,...saved.edits[u.id]})),by=id=>units().find(u=>u.id===id);
let page='full',wall='back',board='structure',sheet=0,row='all',unit='all',angle=-25,tilt=32,zoom=1,mode='cutaway',labels=true,doors=false,finish='#a8bfaa';
const tabs=[['full','Full miniature'],['floor','Floor plan'],['elev','Front views'],['cut','Cutting boards'],['edit','Design & fit'],['progress','Progress'],['notes','Design notes'],['drawers','Drawer build']];
const buttons=(a,key,v)=>'<div class="controls">'+a.map(([k,t])=>'<button data-key="'+key+'" data-value="'+esc(k)+'" class="'+(String(v)===String(k)?'active':'')+'">'+esc(t)+'</button>').join('')+'</div>';
const rect=(x,y,w,h,c,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" fill="'+c+'" stroke="#817b6d" stroke-width=".55" '+extra+'/>';
const line=(x,y,X,Y,c='#596e60',w=1)=>'<path d="M'+x+' '+y+' L'+X+' '+Y+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
const txt=(x,y,t,size=7)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" fill="#34483d">'+esc(t)+'</text>';
const circ=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="#71876e" stroke-width=".4"/>';
const svg=(v,b,id='')=>'<svg id="'+id+'" viewBox="'+v+'" role="img">'+b+'</svg>';
const color=u=>u.id==='F'?'#b8d2c4':u.id==='O'?'#aab5bb':u.x<200?'#ba9b73':finish;
const fw=u=>u.face==='front'?u.w:u.d,fd=u=>u.face==='front'?u.d:u.w;
const locked=u=>['F','O','P'].includes(u.id);
const o=p.openings.shared,win=p.openings.back.window;
function floor(){let s=rect(0,0,200,150,'#c4d4aa')+rect(200,0,200,150,'#c49164');
s+='<defs><pattern id="stone" width="14" height="12" patternUnits="userSpaceOnUse"><rect width="14" height="12" fill="#c4c3b8"/><path d="M0 1 L8 0 L14 6 L8 11 L0 7Z M0 8 L8 12 H0" fill="#a5a69e" stroke="#e2e0d8" stroke-width=".8"/></pattern></defs><path d="M200 5 Q156 25 132 60 Q104 110 112 150 H200Z" fill="url(#stone)"/>';
for(let x=200;x<400;x+=7)s+=line(x,0,x,150,'#9f7048',.35);
for(const u of units()){if(u.id==='P')s+=circ(u.x+u.w/2,u.y+u.d/2,u.w/2,'#86a86b');else{s+=rect(u.x,u.y,u.w,u.d,color(u),u.id==='W'?'stroke-dasharray="2 2"':'');if(u.id==='S')s+=rect(u.x+6,u.y+6,u.w-12,u.d-12,'#d3e5e8');if(u.id==='O')for(const a of [.25,.75])for(const b of [.28,.72])s+=circ(u.x+a*u.w,u.y+b*u.d,5,'#56636a');if(u.id==='G')for(let a=7;a<u.w-3;a+=14)for(let b=7;b<u.d-3;b+=15)s+=circ(u.x+a,u.y+b,4,'#86a46a')}if(labels)s+=txt(u.x+u.w/2,u.y+u.d/2+2,u.name,6)}
const f=by('F');s+=line(200,0,400,0,'#88775e',2)+line(400,0,400,150,'#88775e',2)+line(200,0,200,o.door.start,'#88775e',2)+line(200,o.door.start+o.door.width,200,150,'#88775e',2)+line(200,o.bird.start,200,o.bird.start+o.bird.width,'#5ab0c8',4)+line(200+win.start,0,200+win.start+win.width,0,'#5ab0c8',4)+circ(f.x,f.y,2,'#41664f');
if(doors)s+=line(f.x,f.y,f.x-f.d,f.y,'#41664f',2)+line(200,o.door.start,200-o.door.width,o.door.start,'#a1835d',2)+'<path d="M'+f.x+' '+(f.y+f.d)+' A'+f.d+' '+f.d+' 0 0 1 '+(f.x-f.d)+' '+f.y+'" fill="none" stroke="#41664f" stroke-dasharray="2 2"/><path d="M200 '+(o.door.start+o.door.width)+' A'+o.door.width+' '+o.door.width+' 0 0 1 '+(200-o.door.width)+' '+o.door.start+'" fill="none" stroke="#a1835d" stroke-dasharray="2 2"/>';else s+=line(f.x,f.y,f.x,f.y+f.d,'#41664f',2)+line(200,o.door.start,200,o.door.start+o.door.width,'#a1835d',2);
return svg('-10 -16 430 190',s+txt(100,-6,'Garden · 200 mm',9)+txt(300,-6,'Kitchen · 200 mm',9)+txt(200,167,'OPEN FRONT',9)+txt(413,75,'150 mm',7))}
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
function scene(){const A=angle*Math.PI/180,T=tilt*Math.PI/180,C=Math.cos(A),S=Math.sin(A),ct=Math.cos(T),st=Math.sin(T);const project=([x,y,z])=>{x-=200;y-=75;const a=x*C-y*S,b=x*S+y*C;return [a*zoom,(b*st-z*ct)*zoom,b*ct+z*st]};let faces=[],tags=[];
const shade=(hex,k)=>'#'+hex.slice(1).match(/../g).map(c=>Math.min(255,Math.round(parseInt(c,16)*k)).toString(16).padStart(2,'0')).join('');
const poly=(v,c)=>{const q=v.map(project),normal=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);if(normal<=0)return;faces.push({q,c,d:q.reduce((s,a)=>s+a[2],0)/q.length})};
function box(x,y,z,w,d,h,c){if(Math.min(w,d,h)<=0)return;const a=[x,y,z],b=[x+w,y,z],e=[x+w,y+d,z],f=[x,y+d,z],A=[x,y,z+h],B=[x+w,y,z+h],E=[x+w,y+d,z+h],F=[x,y+d,z+h];poly([a,b,B,A],shade(c,.88));poly([b,e,E,B],shade(c,.82));poly([e,f,F,E],shade(c,.95));poly([f,a,A,F],shade(c,.9));poly([A,B,E,F],c)}
function front(u,a,z,w,h,c){if(u.face==='front')box(u.x+a,u.y+u.d,z,w,.7,h,c);else if(u.face==='left')box(u.x-.7,u.y+a,z,.7,w,h,c);else box(u.x+u.w,u.y+u.d-a-w,z,.7,w,h,c)}
box(0,0,-3,200,150,3,'#b3c594');box(200,0,-3,200,150,3,'#bd9166');
for(let x=200;x<400;x+=7)for(let y=0;y<150;y+=30)box(x,y,0,Math.min(6.8,400-x),Math.min(29.8,150-y),.2,['#bc885b','#cd9a6c','#b58153'][Math.floor((x+y)%3)]);
for(let y=3;y<150;y+=9)for(let x=115;x<200;x+=9)if(x>112+80*Math.pow(1-y/150,2.4))box(x,y,.1,8,8,.3,'#b2b3a9');
if(mode!=='none'){box(200,-3,0,win.start,3,135,'#e7decd');box(200+win.start+win.width,-3,0,200-win.start-win.width,3,135,'#e7decd');box(200+win.start,-3,0,win.width,3,win.sill,'#e7decd');box(200+win.start,-3,win.sill+win.height,win.width,3,135-win.sill-win.height,'#e7decd');for(const x of [200+win.start,200+win.start+win.width-2])box(x,-3,win.sill,2,3,win.height,'#b99c74');for(const z of [win.sill,win.sill+win.height-2])box(200+win.start,-3,z,win.width,3,2,'#b99c74');box(200+win.start+win.width/2-0.7,-3,win.sill,1.4,3,win.height,'#b99c74');const shared=(y,z,d,h,c)=>box(197,y,z,3,d,h,c);shared(0,0,o.bird.start,135,'#e7decd');if(mode==='full'){shared(o.bird.start,0,o.bird.width,o.bird.sill,'#e7decd');shared(o.bird.start,o.bird.sill+o.bird.height,o.bird.width,135-o.bird.sill-o.bird.height,'#e7decd');shared(o.bird.start+o.bird.width,0,o.door.start-o.bird.start-o.bird.width,135,'#e7decd');shared(o.door.start,o.door.height,o.door.width,135-o.door.height,'#e7decd');shared(o.door.start+o.door.width,0,150-o.door.start-o.door.width,135,'#e7decd');box(400,0,0,3,150,135,'#e7decd')}
for(const y of [o.bird.start,o.bird.start+o.bird.width-2])shared(y,o.bird.sill,2,o.bird.height,'#b99c74');for(const z of [o.bird.sill,o.bird.sill+o.bird.height-2])shared(o.bird.start,z,o.bird.width,2,'#b99c74');shared(o.bird.start+24,o.bird.sill+6,12,o.bird.height-12,'#54b4ce');
for(const y of [o.door.start,o.door.start+o.door.width-2])shared(y,0,2,o.door.height,'#ba9e76');shared(o.door.start,o.door.height-2,o.door.width,2,'#ba9e76');if(doors)box(200-o.door.width,o.door.start,0,o.door.width,2,o.door.height,'#a5bca5');}
for(const u of units()){const {x,y,w,d,h,id}=u,c=color(u);if(id==='P'){box(x+w*.45,y+d*.45,0,w*.1,d*.1,h*.65,'#987752');for(const [a,b,z,k] of [[.15,.2,.55,.7],[.05,.1,.7,.8],[.25,.25,.8,.6]])box(x+w*a,y+d*b,h*z,w*k,d*k,h*.2,'#88aa70')}
else if(id==='W'){for(const z of [u.z||72,(u.z||72)+28])box(x,y,z,w,d,h,'#c5a27b')}
else if(id==='T'||id==='E'){for(const a of [0,w-3])for(const b of [0,d-3])box(x+a,y+b,0,3,3,id==='T'?h-1.8:h,'#ba9870');for(const z of id==='T'?[h-1.8]:[0,(h-1.8)/2,h-1.8])box(x,y,z,w,d,1.8,'#d0b28c')}
else if(id==='G'){box(x,y,0,w,d,h,'#b8976d');box(x+3,y+3,h,w-6,d-6,.5,'#796448');for(let a=8;a<w-4;a+=14)for(let b=8;b<d-4;b+=15)box(x+a,y+b,h,5,5,7,'#83a36b')}
else if(id==='F'){box(x+w-3,y,0,3,d,h,c);for(const a of [0,d-3])box(x,y+a,0,w,3,h,c);for(const z of [0,h-3,h*.69,h*.34])box(x,y,z,w,d,3,c);if(doors){box(x-d,y,0,d,3,h*.69,'#bad3c4');box(x-d,y,h*.7,d,3,h*.3,'#bad3c4')}else{front(u,0,0,d,h*.69,'#c6dbce');front(u,0,h*.7,d,h*.3,'#c6dbce');front(u,d-5,h*.47,2,11,'#859e8c')}}
else if(id==='O'){box(x,y,0,w,d,3,c);box(x,y,3,3,d,h-6,c);box(x+w-3,y,3,3,d,h-6,c);box(x,y,3,w,3,h-6,c);box(x,y,h-3,w,d,3,c);box(x,y,h,w,3,8,c);for(const z of [15,25])box(x+3,y+3,z,w-6,d-6,.7,'#a6b3b6');for(const a of [.2,.8])for(const b of [.25,.75])box(x+a*w-4,y+b*d-4,h,8,8,1,'#59666c');for(const a of [0,w-5])front(u,a,11,5,33,'#6f7d82');front(u,5,11,w-10,5,'#6f7d82');front(u,5,38,w-10,6,'#6f7d82');front(u,0,0,w,10,c)}
else {
 const open=id==='R',W=fw(u),D=fd(u),t=1.8,depth=D-3-(open?0:t);
 // Local coordinate system: a runs along the cabinet front, b runs inward.
 function local(a,b,z,ww,dd,hh,cc){if(u.face==='front')box(x+a,y+d-b-dd,z,ww,dd,hh,cc);else if(u.face==='left')box(x+b,y+a,z,dd,ww,hh,cc);else box(x+w-b-dd,y+d-a-ww,z,dd,ww,hh,cc)}
 const setback=open?0:t;
 local(0,D-3,0,W,3,h-3,c);local(0,setback,0,3,depth,h-3,c);local(W-3,setback,0,3,depth,h-3,c);local(3,setback,0,W-6,depth,3,c);local(0,0,h-3,W,D,3,'#c4a17a');
 function panel(a,ww,hinge,fixed=false){const z=.5,hh=h-4;if(doors&&!fixed){const pivot=hinge==='right'?a+ww-t:a;local(pivot,-ww,z,t,ww,hh,'#c5d6c4');local(pivot,-ww+2,z+hh-9,t+.5,1.5,5,'#819388')}else{local(a,0,z,ww,t,hh,'#c5d6c4');if(!fixed)local(hinge==='right'?a+2:a+ww-4,-.7,z+hh-9,1.5,.7,5,'#819388')}}
 if(open)local(3,0,(h-3)/2,W-6,depth,t,'#c4cdb5');
 else if(id==='D'){const comp=(h-6-2*t)/3,bw=W-7,bd=depth-1.2,bh=12,fwid=W-1;for(let i=0;i<2;i++)local(3,t,3+comp+i*(comp+t),W-6,depth,t,'#d7c1a0');for(let i=0;i<3;i++){const z=3+i*(comp+t),fZ=.8+i*(comp+t),extension=doors?Math.min(13,bd/2+i*2):0,b=t-extension,a=(W-bw)/2;local(a,b,z,bw,bd,t,'#dbc6a3');local(a,b,z+t,t,bd,bh-t,'#d7bb96');local(a+bw-t,b,z+t,t,bd,bh-t,'#d7bb96');local(a+t,b,z+t,bw-2*t,t,bh-t,'#d7bb96');local(a+t,b+bd-t,z+t,bw-2*t,t,bh-t,'#d7bb96');local(.5,-extension,fZ,fwid,t,14,'#c5d6c4');local(W*.33,-extension-.7,fZ+8,W*.34,.7,1.2,'#819388')}}
 else if(id==='L'){panel(.25,32,'left',true);panel(W-16-.25,16,'right')}
 else if(id==='B'){const fixed=32,dw=(W-fixed-2)/3;local(W-fixed-1,t,3,t,depth,h-6,c);local(3,t,22,W-fixed-4-t,depth-1,t,'#c5cdb7');for(let i=0;i<3;i++)panel(.25+i*(dw+.5),dw,i===1?'right':'left');panel(W-fixed-.25,fixed,'right',true)}
 else if(id==='S'){const dw=(W-1)/2;panel(.25,dw,'left');panel(W-dw-.25,dw,'right')}
 if(id==='S'){box(x+6,y+6,h,w-12,d-12,.5,'#a8c4cd');box(x+3,y+d/2,h,2,2,11,'#8c9fa3')}
}
if(labels)tags.push({at:project([x+w/2,y+d/2,id==='W'?(u.z||72)+34:h+5]),t:u.name})}
let s=depthOrder(faces).map(f=>'<polygon points="'+f.q.map(v=>v.slice(0,2).join(',')).join(' ')+'" fill="'+f.c+'" stroke="#746d5f" stroke-width="'+(f.split?0:.25)+'"/>').join('');const occupied=[];for(const t of tags){const x=t.at[0],y=t.at[1]-4,w=t.t.length*2.65+5;let yy=y;for(let n=0;n<8&&occupied.some(b=>Math.abs(b.x-x)<(b.w+w)/2+2&&Math.abs(b.y-yy)<8);n++)yy-=9;occupied.push({x,y:yy,w});s+='<rect x="'+(x-w/2)+'" y="'+(yy-5.2)+'" width="'+w+'" height="7.5" rx="1.5" fill="#fffaf0" opacity=".9"/>'+txt(x,yy,t.t,5.3)}const all=faces.flatMap(f=>f.q);const bounds=all.reduce((b,q)=>[Math.min(b[0],q[0]/zoom),Math.min(b[1],q[1]/zoom),Math.max(b[2],q[0]/zoom),Math.max(b[3],q[1]/zoom)],[Infinity,Infinity,-Infinity,-Infinity]);const pad=24;return svg([bounds[0]-pad,bounds[1]-pad,bounds[2]-bounds[0]+2*pad,bounds[3]-bounds[1]+2*pad].join(' '),s,'scene')}
function elevation(){const group=wall==='back'?['L','O','B']:wall==='left'?['S']:wall==='right'?['D','F','R']:wall==='garden'?['P','G','E','T']:[wall];const whole=['back','left','right','garden'].includes(wall);let W=whole?(wall==='back'||wall==='garden'?200:150):fw(by(wall)),H=whole?135:Math.max(80,by(wall).h+15),s=whole?rect(0,0,W,H,'#eee6d7'):'';
function cab(u,x){let w=fw(u),h=u.h,y=H-h,b=rect(x,y,w,h,color(u));if(u.id==='W'){return rect(x,H-55,w,u.h,'#c6a37a')+rect(x,H-25,w,u.h,'#c6a37a')}
if(u.id==='P')return rect(x+w*.45,H-h*.6,w*.1,h*.6,'#96734e')+circ(x+w/2,H-h*.7,w*.48,'#87a96d');
if(u.id==='T'||u.id==='E'){b='';for(const a of [0,w-3])b+=rect(x+a,y,3,h,'#b99b76');for(const z of u.id==='T'?[0]:[0,h/2,h-3])b+=rect(x,y+z,w,3,'#d1b28c');return b}
if(u.id==='O'){b+=rect(x,y-8,w,8,'#aab5bb')+rect(x+3,y+5,w-6,h-16,'#65767a')+rect(x+8,y+11,w-16,h-28,'#3b4c53')+line(x+8,y+18,x+w-8,y+18,'#a4b7be')+line(x+8,y+26,x+w-8,y+26,'#a4b7be')+line(x+8,y+8,x+w-8,y+8,'#d8dedc',1.5);return b}
if(u.id==='F'){b+=rect(x+1,y+1,w-2,h*.3-1,'#c3dbcc')+rect(x+1,y+h*.3+1,w-2,h*.7-2,doors?'#eee8d8':'#c3dbcc');b+=line(x+w-5,y+8,x+w-5,y+19)+line(x+w-5,y+h*.3+8,x+w-5,y+h*.3+20);return b}
b+=rect(x,y,w,3,'#c4a17a');if(u.id==='R'){b+=rect(x+3,y+4,w-6,h-7,'#7d9280')+rect(x+3,y+h/2,w-6,3,finish)}else{const panels=u.id==='L'?[[.25,32,true],[w-16.25,16,false]]:u.id==='B'?[[.25,25,false],[25.75,25,false],[51.25,25,false],[w-32.25,32,true]]:u.id==='S'?[[.25,(w-1)/2,false],[w-(w-1)/2-.25,(w-1)/2,false]]:[];if(u.id==='D'){for(let i=0;i<3;i++){const yy=y+3+i*14.6;b+=rect(x+.5,yy,w-1,14,doors?'#dac6a5':'#c5d6c4')+line(x+w*.35,yy+7,x+w*.65,yy+7)}}else for(const [a,pw,fixed] of panels){b+=rect(x+a,y+3,pw,h-4,doors&&!fixed?'#7d9280':'#c5d6c4');if(doors&&!fixed)b+=rect(x+a,y+3,1.8,h-4,'#c5d6c4');else if(!fixed)b+=line(x+a+pw*.8,y+8,x+a+pw*.8,y+14);if(doors&&u.id==='B'&&!fixed)b+=line(x+a+2,y+h/2,x+a+pw-2,y+h/2,'#c5cdb7',1.8)}}if(u.id==='S')b+=line(x+w/2,y,x+w/2,y-12,'#889da4',2);return b}
if(wall==='back'){s+=rect(win.start,H-win.sill-win.height,win.width,win.height,'#d3e7ea');s+=line(win.start+win.width/2,H-win.sill-win.height,win.start+win.width/2,H-win.sill,'#ad8d67',2);for(const z of [72,100])s+=rect(by('W').x-200,H-z,by('W').w,by('W').h,'#c5a17b')}
if(wall==='left'){s+=rect(150-o.door.start-o.door.width,H-o.door.height,o.door.width,o.door.height,'#a8c2ae')+rect(150-o.bird.start-o.bird.width,H-o.bird.sill-o.bird.height,o.bird.width,o.bird.height,'#d1e6eb')+circ(150-o.bird.start-o.bird.width/2,H-o.bird.sill-o.bird.height/2,9,'#54b3cb')}
let gardenX=0;for(const id of group){const u=by(id);let x=wall==='back'?u.x-200:wall==='right'?u.y:wall==='left'?150-u.y-u.d:wall==='garden'?gardenX:0;s+=cab(u,x)+txt(x+fw(u)/2,H+8,u.name,4.8)+txt(x+fw(u)/2,H+15,fw(u)+' mm',4.5);gardenX+=fw(u)}return svg('-8 -8 '+(W+16)+' '+(H+30),s)}
const rnd=n=>Math.round(n*100)/100;
const boardTypes=[['structure','3 mm furniture'],['thinSmall','1.8 mm small sheets'],['thinLarge','1.8 mm large sheet (alternative)'],['walls','3 mm walls'],['fridge','Fridge — already cut'],['oven','Oven — already cut']];
function stock(){return board==='thinSmall'?p.material.thinBalsa.small:board==='thinLarge'?p.material.thinBalsa.large:p.material.board}
function parts(){
 const [bw,bh]=stock(),thin=board.startsWith('thin'),wallUnit={id:'M',name:'Wall blanks',x:200};
 const list=board==='walls'?[{...wallUnit,parts:p.wallParts}]:board==='fridge'?[by('F')]:board==='oven'?[by('O')]:p.units.filter(u=>!['F','O','P'].includes(u.id));
 const items=list.flatMap(u=>u.parts.filter(a=>board==='fridge'||board==='oven'||(a[4]||3)===(thin?1.8:3)).map(([id,name,w,h,t,note])=>({key:u.id+':'+id,id,name,w,h,t:t||3,note,u})));
 // Straight-cut layout: one exact height per row, skinny strips together.
 const historical=['fridge','oven'].includes(board),groups=new Map(),sheets=[],out=[],unfit=[];
 for(const a of items){const strip=board==='structure'&&a.w<=5;const key=(strip?'strip:':'panel:')+a.h;if(!groups.has(key))groups.set(key,{strip,h:a.h,items:[]});groups.get(key).items.push(a)}
 const ordered=[...groups.values()].sort((a,b)=>Number(a.strip)-Number(b.strip)||b.h-a.h);
 if(historical){let x=0,y=0,r=0,mh=0;for(const a of items){if(x+a.w>bw){x=0;y=rnd(y+mh+1);mh=0;r++}if(y+a.h>bh){unfit.push(a);continue}out.push({...a,x,y,r,sheet:0});x=rnd(x+a.w+1);mh=Math.max(mh,a.h)}sheets.push({rows:[],y:y+mh});}
 else{
 const rows=[];
 for(const g of ordered){let rr={h:g.h,items:[],width:0,strip:g.strip};for(const a of g.items.sort((a,b)=>b.w-a.w||a.id.localeCompare(b.id,undefined,{numeric:true}))){if(a.w>bw||a.h>bh){unfit.push(a);continue}if(rr.items.length&&rr.width+1+a.w>bw+1e-6){rows.push(rr);rr={h:g.h,items:[],width:0,strip:g.strip}}const x=rr.items.length?rnd(rr.width+1):0;rr.items.push({...a,x});rr.width=rnd(x+a.w)}if(rr.items.length)rows.push(rr)}
 // Keep the full panel rows contiguous before isolated panels and narrow strips.
 if(board==='structure')rows.sort((a,b)=>Number(a.strip)-Number(b.strip)||Number(a.items.length===1)-Number(b.items.length===1)||b.h-a.h);
 // Use the empty area beside R5 for two columns of horizontal sticks.
 // Keep their long dimensions parallel; no cuts through the R5 rectangle.
 if(board==='structure'){
  const base=rows.find(rr=>rr.items.length===1&&rr.items[0].id==='R5'),strips=rows.filter(rr=>rr.strip);
  if(base&&strips.length){let x=rnd(base.width+1);const blocks=[];for(const sr of strips){const width=sr.h,height=rnd(sr.items.length*3+(sr.items.length-1));blocks.push({sr,x,width,height});x=rnd(x+width+1)}
   if(x-1<=bw&&blocks.every(b=>b.height<=base.h)){
    for(const {sr,x} of blocks)sr.items.forEach((a,i)=>base.items.push({...a,w:a.h,h:a.w,x,dy:rnd(i*(a.w+1)),rotated:true,note:'Rotated on sheet. Check that wood grain runs along the length of this leg or upright.'}));
    base.width=rnd(x-1);base.mixed=true;
    for(let i=rows.length-1;i>=0;i--)if(rows[i].strip)rows.splice(i,1);
   }
  }
 }
 for(const rr of rows){let k=sheets.findIndex(sh=>sh.y+rr.h<=bh+1e-6);if(k<0){k=sheets.length;sheets.push({rows:[],y:0})}const sh=sheets[k],y=sh.y,r=sh.rows.length;for(const a of rr.items)out.push({...a,y:rnd(y+(a.dy||0)),r,sheet:k});sh.rows.push(rr);sh.y=rnd(y+rr.h+1)}
 }
 return {out,sheets,unfit}
}
let cutZoom=5,cutLabel='sizes',selectedPart='',cutGuides=true;
saved.protocol??={};
function cutting(){
 const {out,sheets,unfit}=parts(),[bw,bh]=stock();
 sheet=Math.min(sheet,Math.max(0,sheets.length-1));
 const ps=out.filter(a=>a.sheet===sheet).sort((a,b)=>a.r-b.r||a.y-b.y||a.x-b.x),rs=[...new Set(ps.map(a=>a.r))];
 if(row!=='all'&&!rs.includes(Number(row)))row='all';
 const visible=ps.filter(a=>row==='all'||a.r===Number(row)),sel=visible.filter(a=>unit==='all'||a.u.id===unit);
 const relevant=[...new Map(out.map(a=>[a.u.id,a.u.name]))];
 const start=row==='all'?0:Math.min(...visible.map(a=>a.y)),end=row==='all'?bh:Math.max(...visible.map(a=>a.y+a.h));
 const vw=bw+62,vh=end-start+48;
 let art=rect(0,start,bw,end-start,'#f3e6ce');
 for(const a of visible){
  const active=sel.includes(a),checked=saved.cut[a.key]??['F','O'].includes(a.u.id),picked=selectedPart===a.key;
  const title=esc(a.id+' — '+a.name+(a.rotated?' (rotated)':'')+' · '+a.w+' × '+a.h+' mm · '+a.t+' mm thick'),dims=a.w+' × '+a.h;
  const fs=Math.min(3.4,(a.w-1.4)/(Math.max(a.id.length,cutLabel==='sizes'?dims.length:0)*.65),a.h/(cutLabel==='sizes'?3.2:1.8));
  const cy=a.y+a.h/2,cx=a.x+a.w/2;
  art+='<g role="button" tabindex="0" aria-label="'+title+'" data-part="'+esc(a.key)+'" opacity="'+(active?1:.22)+'" style="cursor:pointer"><title>'+title+'</title><rect x="'+a.x+'" y="'+a.y+'" width="'+a.w+'" height="'+a.h+'" fill="'+(checked?'#dce4d6':color(a.u))+'" stroke="'+(picked?'#175f43':'#465c50')+'" stroke-width="'+(picked?.7:.25)+'"/>';
  if(cutLabel!=='none'){art+='<text x="'+cx+'" y="'+(cy+(cutLabel==='sizes'?-.22:.34)*fs)+'" text-anchor="middle" font-size="'+fs+'" font-weight="700" fill="#203c31" pointer-events="none">'+esc(a.id)+'</text>';if(cutLabel==='sizes')art+='<text x="'+cx+'" y="'+(cy+fs*.97)+'" text-anchor="middle" font-size="'+fs*.85+'" fill="#203c31" pointer-events="none">'+esc(dims)+'</text>'}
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
   if(axis==='x'){const yy=start-3.2-l*3.6;html+=line(v,start,v,yy+1,col,hot?.45:.16)+'<text x="'+v+'" y="'+yy+'" text-anchor="middle" font-size="'+fs+'" font-weight="'+(hot?800:500)+'" fill="'+col+'">'+v+'</text>'}
   else {const xx=-2.8-l*5.1;html+=line(0,v,xx+1,v,col,hot?.45:.16)+'<text x="'+xx+'" y="'+(v+.9)+'" text-anchor="end" font-size="'+fs+'" font-weight="'+(hot?800:500)+'" fill="'+col+'">'+v+'</text>'}
  }return html;
 }
 const mixed=visible.some(a=>a.rotated);
 if(cutGuides){
  for(const r of rs){const rr=visible.filter(a=>a.r===r);if(!rr.length)continue;
   const y0=Math.min(...rr.map(a=>a.y)),y1=rnd(Math.max(...rr.map(a=>a.y+a.h))),strips=rr.filter(a=>a.rotated),panels=rr.filter(a=>!a.rotated);
   function horizontal(y,x1,x2){const hot=pickedY.includes(y);art+='<path d="M'+x1+' '+y+' H'+x2+'" stroke="'+(hot?'#b54f26':'#537568')+'" stroke-width="'+(hot?.38:.15)+'" stroke-dasharray="'+(hot?'1.6 1':'1 .9')+'" opacity="'+(hot?.95:.48)+'" pointer-events="none"/>'}
   function vertical(x,y,yEnd){const hot=chosen&&chosen.r===r&&pickedX.includes(x);art+='<path d="M'+x+' '+y+' V'+yEnd+'" stroke="'+(hot?'#b54f26':'#486d60')+'" stroke-width="'+(hot?.4:.17)+'" stroke-dasharray="1.4 .8" opacity="'+(hot?.95:.62)+'" pointer-events="none"/>'}
   if(!strips.length){for(const yy of marks(rr.flatMap(a=>[a.y,a.y+a.h])))horizontal(yy,0,bw);for(const x of marks(rr.flatMap(a=>[a.x,a.x+a.w])))vertical(x,y0,y1)}
   else{const sx=Math.min(...strips.map(a=>a.x)),ex=rnd(Math.max(...strips.map(a=>a.x+a.w))),ey=rnd(Math.max(...strips.map(a=>a.y+a.h)));
    for(const yy of marks(panels.flatMap(a=>[a.y,a.y+a.h])))horizontal(yy,0,Math.max(...panels.map(a=>a.x+a.w)));
    for(const x of marks(panels.flatMap(a=>[a.x,a.x+a.w])))vertical(x,y0,y1);
    for(const yy of marks(strips.flatMap(a=>[a.y,a.y+a.h])))horizontal(yy,sx,ex);
    for(const x of marks(strips.flatMap(a=>[a.x,a.x+a.w])))vertical(x,y0,ey);
   }
  }
 }
 art+=axisLabels(guideX,'x',pickedX)+axisLabels(guideY,'y',pickedY);
 if(chosen&&cutGuides&&!chosen.rotated){art+=line(chosen.x,start,chosen.x,chosen.y,'#b54f26',.27)+line(chosen.x+chosen.w,start,chosen.x+chosen.w,chosen.y,'#b54f26',.27)+line(0,chosen.y,chosen.x,chosen.y,'#b54f26',.27)+line(0,chosen.y+chosen.h,chosen.x,chosen.y+chosen.h,'#b54f26',.27)}
 const protocolSteps=['Confirm sheet thickness and actual sheet width / height.','Choose a straight factory edge. Check the adjoining edge with the L-ruler; flip-test the ruler on scrap.','Choose the reference corner: X=0 at left, Y=0 at top. Keep this orientation throughout.','Use a metric ruler or verified metric story stick for distances; the inch L-ruler is for squareness only.','Mark all horizontal row boundaries from the original top edge. Draw these lines lightly first.','Select one row and mark its X coordinates from the original left edge, never from the previous cut.','Square the vertical lines through that row only. Keep the paired lines 1 mm apart.','Verify opposite side lengths and compare both diagonals; fix any drift before cutting.','Write each piece ID and thickness on the wood; confirm against the piece list.','Cut in the waste gaps, using light passes with a sharp blade and a cutting mat. Keep fingers clear of the blade.','Sand gently to the pencil line; dry-fit each joint before gluing.'];
 const pk=board+':'+sheet;
 const checks=saved.protocol[pk]||{};
 const protocol='<details class="cut-protocol" open><summary><strong>Drawing protocol · '+protocolSteps.filter((_,i)=>checks[i]).length+'/'+protocolSteps.length+' complete</strong></summary><p>One reference corner. Horizontal lines first. One row at a time.</p>'+protocolSteps.map((t,i)=>'<label class="protocol-step"><input type="checkbox" data-protocol="'+i+'" '+(checks[i]?'checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'<button data-resetprotocol>Reset this sheet checklist</button></details>';
 const rowGuide=row!=='all'&&mixed?'Row '+(Number(row)+1)+': draw R5 separately from the stick block. Keep all horizontal stick cuts to the right of R5. Use the exact X/Y block markings below; the long direction of each stick must follow the wood grain.':row==='all'?'Choose a row to isolate its exact ruler marks. In whole-sheet view, the top ruler combines X marks from all rows; do not draw vertical lines across the entire sheet.':'Row '+(Number(row)+1)+': from top edge mark '+start+' and '+rnd(end)+' mm. From the original left edge mark '+guideX.join(' · ')+' mm. Draw verticals only between these two horizontal lines.';

 const detail=chosen?'<div class="cut-detail"><strong>'+esc(chosen.u.name+' · '+chosen.id+' '+chosen.name)+'</strong><br>'+chosen.w+' × '+chosen.h+' mm · '+chosen.t+' mm thick<br>From left: '+chosen.x+' to '+rnd(chosen.x+chosen.w)+' mm · From top: '+chosen.y+' to '+rnd(chosen.y+chosen.h)+' mm'+(chosen.note?'<br>'+esc(chosen.note):'')+'</div>':'<div class="cut-detail">Click a piece for its full name, size and ruler positions. Full names stay outside the drawing so they never overlap.</div>';
 const tableRows=sel.map(a=>'<tr class="'+(selectedPart===a.key?'cut-selected':'')+'" data-part="'+esc(a.key)+'"><td><input type="checkbox" aria-label="Mark '+esc(a.id)+' cut" data-cut="'+esc(a.key)+'" '+((saved.cut[a.key]??['F','O'].includes(a.u.id))?'checked':'')+'></td><td><strong>'+esc(a.id)+'</strong> '+esc(a.name)+(a.rotated?' <small>↻ rotated</small>':'')+'<br><small>'+esc(a.u.name)+'</small></td><td>'+a.w+' × '+a.h+'</td><td>'+a.t+' mm</td><td>'+a.x+'–'+rnd(a.x+a.w)+'</td><td>'+a.y+'–'+rnd(a.y+a.h)+'</td></tr>').join('');
 return '<h2>Cutting workspace</h2><div class="notice">Draft — verify dimensions and joinery before cutting. Millimeters, 1 mm waste gaps, zero edge allowance. Existing appliance outlines are historical. Local dimension edits do not regenerate cut lists. Rows group matching heights; the last structural row nests the horizontal sticks beside R5. Check grain direction before cutting sticks.</div>'+buttons(boardTypes,'board',board)+'<p><strong>'+bw+' × '+bh+' mm</strong> working area · '+sheets.length+' sheet(s) · '+out.length+' pieces. '+(board==='thinSmall'?'Small sheets use provisional 148 × 98 mm dimensions; measure first.':board==='thinLarge'?'Alternative to small sheets, not additional pieces. Only one large sheet available. '+(sheets.length>1?'The straight-cut layout needs '+sheets.length+' large sheets; use the plentiful small sheets instead.':'All thin parts fit on the one large sheet.'):board==='walls'?'Only wall blanks; openings deferred.':'')+'</p>'+(unfit.length?'<p class="notice">Does not fit: '+unfit.map(a=>esc(a.id)).join(', ')+'</p>':'')+buttons(sheets.map((_,i)=>[i,'Sheet '+(i+1)]),'sheet',sheet)+buttons([['all','All furniture'],...relevant],'unit',unit)+buttons([['all','Whole sheet'],...rs.map(r=>[r,'Row '+(r+1)])],'row',row)+
 '<div class="cut-toolbar"><button data-key="cutZoom" data-value="'+Math.max(2,cutZoom-1)+'">−</button><label>Zoom <input id="cutZoom" type="range" min="2" max="14" step=".5" value="'+cutZoom+'"></label><button data-key="cutZoom" data-value="'+Math.min(14,cutZoom+1)+'">+</button><button data-key="cutZoom" data-value="5">Reset</button><strong id="cutZoomRead">'+Math.round(cutZoom/5*100)+'%</strong><span class="muted">Scroll in either direction · select a row to isolate it</span></div>'+buttons([['sizes','ID + dimensions'],['ids','IDs only'],['none','No labels']],'cutLabel',cutLabel)+'<label><input id="cutGuides" type="checkbox" '+(cutGuides?'checked':'')+'> Show cut guide lines</label>'+detail+'<p class="cut-detail">'+esc(rowGuide)+'</p>'+
 '<div class="cut-viewport" id="cutViewport" tabindex="0" aria-label="Scrollable cutting board"><svg id="cutBoard" role="img" aria-label="Cutting board to scale" viewBox="'+[-52,start-40,vw,vh].join(' ')+'" data-vwidth="'+vw+'" data-vheight="'+vh+'" width="'+(vw*cutZoom)+'" height="'+(vh*cutZoom)+'" style="width:'+(vw*cutZoom)+'px;height:'+(vh*cutZoom)+'px;min-width:'+(vw*cutZoom)+'px;max-height:none;max-width:none">'+art+'</svg></div>'+
 protocol+'<h3>Horizontal ruler marks from original top edge (mm)</h3><div class="notches">'+marks(visible.flatMap(a=>[a.y,a.y+a.h])).join(' · ')+'</div>'+
 rs.filter(r=>row==='all'||r===Number(row)).map(r=>{const rr=ps.filter(a=>a.r===r);const strips=rr.filter(a=>a.rotated);const panels=rr.filter(a=>!a.rotated);const extra=strips.length?'<div class="cut-detail"><strong>R5 panel</strong> — X '+marks(panels.flatMap(a=>[a.x,a.x+a.w])).join(' · ')+'; Y '+marks(panels.flatMap(a=>[a.y,a.y+a.h])).join(' · ')+'<br><strong>Stick block</strong> — X '+marks(strips.flatMap(a=>[a.x,a.x+a.w])).join(' · ')+'; Y '+marks(strips.flatMap(a=>[a.y,a.y+a.h])).join(' · ')+'<br>Only draw these shorter horizontal lines within the stick block. Grain must run along the horizontal sticks.</div>':'';return '<div class="cut-row"><h3><button data-key="row" data-value="'+r+'">Row '+(r+1)+'</button> <small>Y '+rr[0].y+'–'+rnd(Math.max(...rr.map(a=>a.y+a.h)))+' mm</small></h3><div class="notches">'+marks(rr.flatMap(a=>[a.x,a.x+a.w])).join(' · ')+'</div><small>Vertical marks from original left edge</small>'+extra+'</div>'}).join('')+
 '<h3>Piece list — '+sel.length+' shown</h3><div class="scroller"><table class="cut-table"><tr><th>Cut</th><th>Piece</th><th>Size (mm)</th><th>Thickness</th><th>X start–end</th><th>Y start–end</th></tr>'+tableRows+'</table></div>'
}
function fit(){let issues=[];const us=units().filter(u=>u.id!=='W');for(const u of us){const min=u.id==='P'||['G','T','E'].includes(u.id)?0:200;if(u.x<min||u.x+u.w>min+200||u.y<0||u.y+u.d>150)issues.push(u.name+' extends outside its floor.')}for(let i=0;i<us.length;i++)for(let j=i+1;j<us.length;j++){let a=us[i],b=us[j];if(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.d&&b.y<a.y+a.d)issues.push(a.name+' overlaps '+b.name)}return issues}
function render(){ $('nav').innerHTML=buttons(tabs,'page',page);let s='';if(page==='full'){s='<h2>Rotatable miniature</h2><p class="muted">Drag to orbit. Geometry uses millimeters; orthographic projection preserves relative proportions. The bird, tree, stone texture and accessories are schematic.</p>'+buttons([['cutaway','Cutaway'],['full','Full walls'],['none','No walls']],'mode',mode)+'<label>Rotation <input id="angle" type="range" min="-180" max="180" value="'+angle+'"></label><label>Tilt <input id="tilt" type="range" min="8" max="85" value="'+tilt+'"></label><label>Zoom <input id="zoom" type="range" min=".6" max="1.6" step=".05" value="'+zoom+'"></label><button data-resetview>Reset view</button><label><input id="labels" type="checkbox" '+(labels?'checked':'')+'> Labels</label><label><input id="doors" type="checkbox" '+(doors?'checked':'')+'> Open doors and drawers</label><label>Cabinet color <input id="finish" type="color" value="'+finish+'"></label><div id="drawing">'+scene()+'</div>'}
else if(page==='floor')s='<h2>Floor plan</h2><label><input id="doors" type="checkbox" '+(doors?'checked':'')+'> Show door swings</label>'+floor();
else if(page==='elev')s='<h2>Front elevations</h2>'+buttons([['back','Back wall'],['left','Sink & bird wall'],['right','Right wall'],['garden','Garden lineup'],...units().map(u=>[u.id,u.name])],'wall',wall)+'<label><input id="doors" type="checkbox" '+(doors?'checked':'')+'> Open doors / storage preview</label>'+elevation()+(wall==='O'?'<p>Transparent oven door: cut out the center of existing piece G; retain 5 mm side and bottom rails, 6 mm top rail. Glue thin clear PET or acetate behind the frame with 2 mm overlap. Measure G first.</p>':'');
else if(page==='cut')s=cutting();
else if(page==='drawers'){const d=by('D').drawer;const boxW=d.boxWidth,boxD=d.boxDepth,boxH=d.boxHeight;let a=rect(0,0,38,48,'#b6c9b6')+rect(0,0,38,3,'#c5a27b')+rect(3,3,32,42,'#809784');for(const z of d.supportBottomZ)a+=rect(3,48-z-1.8,32,1.8,'#e4c7a0');for(const z of [3,17.6,32.2])a+=rect(3.5,48-z-boxH,boxW,boxH,'#ddc7a2');a+=txt(19,54,'38 mm',4);let b=rect(0,0,boxW,boxD,'#ddc7a2')+rect(1.8,1.8,boxW-3.6,boxD-3.6,'#f1e3ca')+rect(-3,-1.8,37,1.8,'#b7cdb9')+txt(boxW/2,boxD+5,'31 × 26 mm box',3.5);
s='<h2>Three functional wooden drawers</h2><p>38 × 32 × 48 mm cabinet; 3 mm carcass, 1.8 mm overlay fronts, boxes and slide surfaces. All measurements are draft pending a physical dry fit.</p><div class="two"><div><h3>Front, without fronts</h3>'+svg('-8 -4 54 62',a)+'</div><div><h3>Drawer box — top view</h3>'+svg('-8 -7 49 42',b)+'</div></div><table><tr><th>Measurement</th><th>mm</th></tr>'+[['Inside width',d.openingWidth],['Inside depth',d.openingDepth],['Compartment height',d.compartmentHeight],['Box exterior',boxW+' × '+boxD+' × '+boxH],['Side clearance (each)',d.sideClearance],['Vertical clearance',d.verticalClearance],['Overlay front',d.frontWidth+' × '+d.frontHeight]].map(([k,v])=>'<tr><td>'+k+'</td><td>'+v+'</td></tr>').join('')+'</table><h3>Draft assembly order</h3><p>1. Dry-fit carcass and mark two dividers at 15.8 and 30.4 mm from base to underside. 2. Assemble one drawer with its sides sitting on the bottom, and front/back between the sides. 3. Test sliding clearance; sand lightly. 4. Repeat for two more drawers. 5. Align and glue decorative fronts only after each box slides freely.</p><button data-key="board" data-value="thinSmall" data-gocut>Show thin-wood cutting boards</button>'}
else if(page==='edit'){let issues=fit();s='<h2>Draft dimensions & placement</h2><p>Coordinates are in mm from the back-left corner of the garden. X 200 is the shared wall. Changes save locally and affect model, plan and elevations. Cut lists remain draft and are not regenerated.</p><div class="notice">'+(issues.length?issues.map(esc).join('<br>'):'No rectangular footprint overlaps detected. Wall thickness, door swing, hardware, actual cut sizes and joinery still need checking.')+'</div><div class="scroller"><table><tr><th>Furniture</th><th>X</th><th>Y</th><th>Width X</th><th>Depth Y</th><th>Height</th></tr>'+units().map(u=>'<tr><td>'+esc(u.name)+' <small>'+esc(u.status)+'</small></td>'+['x','y','w','d','h'].map(k=>'<td><input type="number" min="'+(['w','d','h'].includes(k)?1:0)+'" step=".5" data-edit="'+u.id+':'+k+'" value="'+u[k]+'" '+(locked(u)&&['w','d','h'].includes(k)?'disabled':'')+'></td>').join('')+'</tr>').join('')+'</table></div><button data-resetedits>Reset draft edits</button><button data-export>Export local data</button>'}
else if(page==='progress')s='<h2>Construction progress</h2>'+units().map(u=>'<p><label><input type="checkbox" data-done="'+u.id+'" '+(saved.done[u.id]?'checked':'')+'> '+esc(u.name)+'</label> <span class="pill">'+esc(u.status)+'</span></p>').join('')+'<button data-export>Export progress backup</button>';
else s='<h2>Design decisions</h2>'+p.notes.map(n=>'<p>'+esc(n)+'</p>').join('');
$('panel').innerHTML=s;}
function redraw(){if(page==='full')$('drawing').innerHTML=scene()}
$('nav').addEventListener('click',e=>{let b=e.target.closest('[data-key]');if(b){page=b.dataset.value;render()}});
$('panel').addEventListener('click',e=>{let b=e.target.closest('[data-key]');if(b){const k=b.dataset.key,v=b.dataset.value;if(k==='mode')mode=v;if(k==='wall')wall=v;if(k==='board'){board=v;sheet=0;row=unit='all';selectedPart='';if(b.hasAttribute('data-gocut')){page='cut';unit='D'}}if(k==='sheet'){sheet=Number(v);row='all';selectedPart=''}if(k==='cutZoom')cutZoom=Number(v);if(k==='cutLabel')cutLabel=v;if(k==='row')row=v;if(k==='unit')unit=v;render()}const piece=e.target.closest('[data-part]');if(piece&&!e.target.matches('input')){const vp=$('cutViewport'),sx=vp?.scrollLeft||0,sy=vp?.scrollTop||0;selectedPart=piece.dataset.part;render();if($('cutViewport')){$('cutViewport').scrollLeft=sx;$('cutViewport').scrollTop=sy}}if(e.target.hasAttribute('data-resetprotocol')){delete saved.protocol[board+':'+sheet];save();render()}if(e.target.hasAttribute('data-resetview')){angle=-25;tilt=32;zoom=1;render()}if(e.target.hasAttribute('data-resetedits')&&confirm('Reset local furniture edits?')){saved.edits={};save();render()}if(e.target.hasAttribute('data-export')){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}));a.download='mb-miniature-backup.json';a.click();URL.revokeObjectURL(a.href)}});
$('panel').addEventListener('input',e=>{const t=e.target;if(t.id==='cutZoom'){cutZoom=+t.value;const a=$('cutBoard');a.style.width=(+a.dataset.vwidth*cutZoom)+'px';a.style.height=(+a.dataset.vheight*cutZoom)+'px';a.style.minWidth=a.style.width;a.setAttribute('width',+a.dataset.vwidth*cutZoom);a.setAttribute('height',+a.dataset.vheight*cutZoom);$('cutZoomRead').textContent=Math.round(cutZoom/5*100)+'%'}if(t.id==='angle'){angle=+t.value;redraw()}if(t.id==='tilt'){tilt=+t.value;redraw()}if(t.id==='zoom'){zoom=+t.value;redraw()}if(t.id==='finish'){finish=t.value;redraw()}});
$('panel').addEventListener('change',e=>{let t=e.target;if(t.id==='cutGuides'){cutGuides=t.checked;render()}if(t.dataset.protocol!==undefined){const pk=board+':'+sheet;saved.protocol[pk]??={};saved.protocol[pk][t.dataset.protocol]=t.checked;save();const summary=t.closest('details')?.querySelector('summary strong');if(summary)summary.textContent='Drawing protocol · '+Object.values(saved.protocol[pk]).filter(Boolean).length+'/11 complete'}if(t.id==='labels'){labels=t.checked;render()}if(t.id==='doors'){doors=t.checked;render()}if(t.dataset.cut){saved.cut[t.dataset.cut]=t.checked;save()}if(t.dataset.done){saved.done[t.dataset.done]=t.checked;save()}if(t.dataset.edit){const [id,k]=t.dataset.edit.split(':');if(t.value!==''&&t.checkValidity()){saved.edits[id]??={};saved.edits[id][k]=+t.value;save();render()}}});
$('panel').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-part]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
let drag=null;$('panel').addEventListener('pointerdown',e=>{if(e.target.closest('#scene')){drag=[e.clientX,e.clientY,angle,tilt];$('panel').setPointerCapture(e.pointerId);e.preventDefault()}});
$('panel').addEventListener('pointermove',e=>{if(drag){angle=((drag[2]+(e.clientX-drag[0])*.65+540)%360)-180;tilt=Math.max(8,Math.min(85,drag[3]+(e.clientY-drag[1])*.35));$('angle').value=angle;$('tilt').value=tilt;redraw()}});
for(const event of ['pointerup','pointercancel'])$('panel').addEventListener(event,()=>{drag=null});
render();