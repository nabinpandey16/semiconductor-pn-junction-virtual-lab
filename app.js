'use strict';
const M=PN,$=id=>document.getElementById(id);
const C={blue:'#176eb7',orange:'#d77c20',purple:'#8058b9',green:'#117b62',muted:'#657c90',line:'#d9e5ec',ink:'#1d3950',bg:'#f9fbfd'};
let b={...M.bulkDefaults},p={...M.defaults},s,r,d,pv,reading,rows=[],snap=null,kind='iv',rng=M.random(p.seed),tab='bulk',phase=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=(v,n=3)=>Number.isFinite(v)?v.toFixed(n):'—',sci=(v,n=2)=>Number.isFinite(v)?v.toExponential(n):'—',sgn=(v,n=3)=>Number.isFinite(v)?(v<0?'−':'+')+Math.abs(v).toFixed(n):'—';
function precise(v){return Math.abs(v)<.01&&v!==0?sci(v,2):fmt(v,3);}
const stat=(label,value,unit='')=>'<div class="stat"><span>'+label+'</span><strong>'+value+'</strong><small>'+unit+'</small></div>';
const bulkCfg=[['T','Temperature','K',200,500,5],['logD','Donor density','log₁₀ cm⁻³',12,18,.1],['logA','Acceptor density','log₁₀ cm⁻³',12,18,.1]];
const junctionCfg=[['bias','Terminal voltage V','V',-10,1.2,.025],['T','Temperature','K',200,500,5],['logNA','Acceptor density Nᴬ','log₁₀ cm⁻³',14,18,.1],['logND','Donor density Nᴰ','log₁₀ cm⁻³',14,18,.1],['area','Junction area','mm²',.05,4,.05],['br','Breakdown knee','V',2,9,.1],['rz','Breakdown dynamic resistance','Ω',5,250,5],['sun','Irradiance','sun',0,2,.05],['jph','Photocurrent density at 1 sun','mA/cm²',5,50,1],['logRsh','Shunt resistance','log₁₀ Ω',2,8,.1]];
const advancedCfg=[['eta','Ideality factor η','',1,2,.05],['rs','Series resistance','Ω',0,200,5],['tauN','Electron lifetime','µs',.1,10,.1],['tauP','Hole lifetime','µs',.1,10,.1],['noise','Noise multiplier','×',0,5,.25]];
function makeControls(holder,cfg,state,prefix,callback){$(holder).innerHTML=cfg.map(([key,label,unit,min,max,step])=>'<div class="slider-wrap" id="'+prefix+'wrap-'+key+'"><label for="'+prefix+key+'">'+label+'<output id="'+prefix+'out-'+key+'"></output></label><input type="range" aria-label="'+label+' '+unit+'" id="'+prefix+key+'" min="'+min+'" max="'+max+'" step="'+step+'"><div class="range-limits"><span>'+min+' '+unit+'</span><span>'+max+'</span></div></div>').join('');for(const [key] of cfg)$(prefix+key).oninput=()=>{state()[key]=+$(prefix+key).value;callback();};}
function sync(cfg,state,prefix){for(const [key,label,unit] of cfg){$(prefix+key).value=state[key];$(prefix+'out-'+key).textContent=key.startsWith('log')?sci(10**state[key],1)+(key==='logRsh'?' Ω':' cm⁻³'):Number(state[key].toFixed(3))+' '+unit;}}
function canvas(id){const el=$(id),rect=el.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return null;const d=Math.min(2,devicePixelRatio||1),w=rect.width,h=rect.height;if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=Math.round(w*d);el.height=Math.round(h*d);}const ctx=el.getContext('2d');ctx.setTransform(d,0,0,d,0,0);return {c:ctx,w,h};}
function line(c,x,y,X,Y,color,width=1,dash=[]){c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.moveTo(x,y);c.lineTo(X,Y);c.stroke();c.setLineDash([]);}
function txt(c,t,x,y,color=C.ink,size=12,align='left',weight=500){c.font=weight+' '+size+'px system-ui,sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y);}
function dot(c,x,y,R,color){c.beginPath();c.arc(x,y,R,0,Math.PI*2);c.fillStyle=color;c.fill();}
function arrow(c,x,y,X,Y,color,width=2){line(c,x,y,X,Y,color,width);let a=Math.atan2(Y-y,X-x);c.beginPath();c.moveTo(X,Y);c.lineTo(X-9*Math.cos(a-.48),Y-9*Math.sin(a-.48));c.lineTo(X-9*Math.cos(a+.48),Y-9*Math.sin(a+.48));c.closePath();c.fillStyle=color;c.fill();}
function rect(c,x,y,w,h,fill,stroke){c.fillStyle=fill;c.fillRect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.strokeRect(x,y,w,h);}}
const sy=v=>Math.sign(v)*Math.log10(1+Math.abs(v)/1e-6),invsy=v=>Math.sign(v)*1e-6*(10**Math.abs(v)-1);
function plot(id,series,opt={}){
 const z=canvas(id);if(!z)return;const {c,w,h}=z;c.clearRect(0,0,w,h);c.fillStyle=C.bg;c.fillRect(0,0,w,h);
 const points=series.flatMap(v=>v.points).filter(v=>Number.isFinite(v.x)&&Number.isFinite(v.y));if(!points.length){txt(c,opt.empty||'No valid model or recorded data',w/2,h/2,C.muted,12,'center');return;}
 let x0=opt.xRange?.[0]??Math.min(...points.map(v=>v.x)),x1=opt.xRange?.[1]??Math.max(...points.map(v=>v.x)),y0=opt.yRange?.[0]??Math.min(...points.map(v=>v.y)),y1=opt.yRange?.[1]??Math.max(...points.map(v=>v.y));
 if(opt.zero){y0=Math.min(0,y0);y1=Math.max(0,y1);}if(x0===x1){x0-=.5;x1+=.5;}if(y0===y1){y0-=Math.max(.01,Math.abs(y0)*.1);y1+=Math.max(.01,Math.abs(y1)*.1);}
 if(!opt.yRange){const pad=(y1-y0)*.09;y0-=pad;y1+=pad;}
 const l=w<450?62:76,rr=17,t=18,bot=44,X=x=>l+(x-x0)/(x1-x0)*(w-l-rr),Y=y=>t+(y1-y)/(y1-y0)*(h-t-bot);
 const tk=(v,span)=>Math.abs(v)>=1e4||(Math.abs(v)>0&&Math.abs(span)<.01)?sci(v,1):fmt(v,Math.abs(span)>100?0:Math.abs(span)>10?1:2);
 if(opt.shade){const [a,b]=opt.shade;let x=Math.max(l,X(a)),end=Math.min(w-rr,X(b));if(end>x)rect(c,x,t,end-x,h-t-bot,'#e5eef4');}
 for(let i=0;i<=4;i++){let y=y0+(y1-y0)*i/4;line(c,l,Y(y),w-rr,Y(y),C.line);txt(c,opt.yTick?opt.yTick(y):tk(y,y1-y0),l-7,Y(y),C.muted,10,'right');}
 for(let i=0;i<=5;i++){let x=x0+(x1-x0)*i/5;line(c,X(x),t,X(x),h-bot,C.line);txt(c,tk(x,x1-x0),X(x),h-bot+12,C.muted,10,'center');}
 if(y0<0&&y1>0)line(c,l,Y(0),w-rr,Y(0),'#839bab',1.3,[4,3]);
 if(x0<0&&x1>0)line(c,X(0),t,X(0),h-bot,'#839bab',1.3,[4,3]);line(c,l,t,l,h-bot,C.muted);line(c,l,h-bot,w-rr,h-bot,C.muted);
 txt(c,opt.xlab||'x',(l+w-rr)/2,h-9,C.muted,11,'center');c.save();c.translate(12,(t+h-bot)/2);c.rotate(-Math.PI/2);txt(c,opt.ylab||'y',0,0,C.muted,11,'center');c.restore();
 c.save();c.beginPath();c.rect(l,t,w-l-rr,h-t-bot);c.clip();
 for(const set of series){let a=set.points.filter(v=>Number.isFinite(v.x)&&Number.isFinite(v.y));if(set.line!==false&&a.length>1){c.beginPath();c.strokeStyle=set.color;c.lineWidth=2.2;c.setLineDash(set.dash||[]);a.forEach((v,i)=>i?c.lineTo(X(v.x),Y(v.y)):c.moveTo(X(v.x),Y(v.y)));c.stroke();c.setLineDash([]);}if(set.dots)a.forEach(v=>dot(c,X(v.x),Y(v.y),3.1,set.color));}
 if(opt.marker&&Number.isFinite(opt.marker.y)){line(c,X(opt.marker.x),t,X(opt.marker.x),h-bot,'#8298a7',1,[4,4]);dot(c,X(opt.marker.x),Y(opt.marker.y),5,C.green);}
 c.restore();
}
function bulkBands(v){const z=canvas('bulk-bands');if(!z)return;const {c,w,h}=z;let Y=e=>h-33-(e+.2)/(v.Eg+.4)*(h-60);c.clearRect(0,0,w,h);rect(c,0,0,w,h,C.bg);let x=w*.2,ww=w*.6;
 rect(c,x,20,ww,Math.max(0,Y(v.Eg)-20),'#e3effb');rect(c,x,Y(0),ww,h-29-Y(0),'#fbe7d4');
 line(c,x,Y(v.Eg),x+ww,Y(v.Eg),C.blue,3);line(c,x,Y(0),x+ww,Y(0),C.orange,3);line(c,x,Y(v.Ei),x+ww,Y(v.Ei),'#a6b4bf',1.2,[4,4]);line(c,x,Y(v.EF),x+ww,Y(v.EF),C.purple,2.5,[6,3]);
 txt(c,'Eᴄ = '+fmt(v.Eg,3)+' eV',x+ww/2,Y(v.Eg)-12,C.blue,12,'center',700);txt(c,'Eᵥ = 0 eV',x+ww/2,Y(0)+12,C.orange,12,'center',700);
 txt(c,'Eꜰ',x-9,Y(v.EF),C.purple,12,'right',700);txt(c,'Eᵢ',x+ww+8,Y(v.Ei),C.muted,11);
 line(c,x+ww*.85,Y(v.Eg)+9,x+ww*.85,Y(0)-9,'#8da3b7',1);txt(c,'Eɢ',x+ww*.85-7,(Y(v.Eg)+Y(0))/2,C.muted,11,'right');txt(c,'Energy (eV)',10,12,C.muted,10);
}
function bulkUpdate(){
 sync(bulkCfg,b,'b-');$('bulk-type').value=b.type;$('b-wrap-logD').classList.toggle('hidden',!['n','comp'].includes(b.type));$('b-wrap-logA').classList.toggle('hidden',!['p','comp'].includes(b.type));
 const v=M.bulkConfig(b);$('bulk-stats').innerHTML=stat('Band gap',fmt(v.Eg,3),'eV')+stat('Intrinsic concentration',sci(v.ni),'cm⁻³')+stat('Electron concentration',sci(v.n),'cm⁻³')+stat('Hole concentration',sci(v.p),'cm⁻³')+stat('Fermi level relative to Ei',sgn(v.EF-v.Ei,3),'eV')+stat('Conductivity',sci(v.conductivity),'S/cm · illustrative mobility');
 $('bulk-warning').classList.toggle('warn',!v.valid);$('bulk-warning').textContent=v.valid?'Model: Boltzmann carrier statistics + complete dopant ionization; equilibrium, no band-gap narrowing.':'Fermi level approaches a band edge: nondegenerate approximation may fail. Quantitative results are illustrative.';
 $('bulk-idea').textContent=b.type==='i'?'Intrinsic: paired electron and hole generation':b.type==='comp'?'Compensated semiconductor: net dopants matter':b.type==='n'?'Donors raise the Fermi level':'Acceptors lower the Fermi level';
 $('bulk-explain').textContent='The equilibrium populations satisfy np = nᵢ², while n − p = Nᴰ − Nᴬ. The Fermi level moves to enforce both. Increasing temperature raises nᵢ sharply; the system tends toward intrinsic behavior when nᵢ dominates the net doping.';
 bulkBands(v);let f=Array.from({length:141},(_,i)=>{let E=-.1+(v.Eg+.2)*i/140;return {x:M.fermi(E,v.EF,v.VT),y:E};});
 plot('fermi',[{points:f,color:C.purple},{points:[{x:0,y:v.EF},{x:1,y:v.EF}],color:C.purple,dash:[5,4]}],{xRange:[0,1],ylab:'Electron energy (eV)',xlab:'f(E) occupation probability'});
 let arr=Array.from({length:61},(_,i)=>M.bulkConfig({...b,T:200+i*5}));plot('temp-chart',[{points:arr.map(a=>({x:a.T,y:Math.log10(a.n)})),color:C.blue},{points:arr.map(a=>({x:a.T,y:Math.log10(a.p)})),color:C.orange},{points:arr.map(a=>({x:a.T,y:Math.log10(a.ni)})),color:C.purple,dash:[4,3]}],{xlab:'Temperature (K)',ylab:'log₁₀ concentration (cm⁻³)',marker:{x:b.T,y:Math.log10(v.n)}});
}
function apparatus(){const z=canvas('junction-view');if(!z)return;const {c,w,h}=z,cx=w*.5,l=w*.07,rr=w*.93,top=h*.32,bot=h*.70,hh=bot-top;rect(c,0,0,w,h,'#13283c');
 rect(c,l,top,cx-l,hh,'#864e39');rect(c,cx,top,rr-cx,hh,'#235477');line(c,cx,top-10,cx,bot+10,'#bfd1de',1,[5,4]);
 txt(c,'P-TYPE',l+10,top-16,'#ffca8e',12,'left',800);txt(c,'N-TYPE',rr-10,top-16,'#9bdfff',12,'right',800);
 let wP=0,wN=0;if(d?.valid){let max=Math.max(d.xp,d.xn),size=(rr-l)*.30*Math.min(1,Math.max(.12,Math.log10(1+d.W*1e6)/1.4));wP=size*d.xp/max;wN=size*d.xn/max;rect(c,cx-wP,top,wP+wN,hh,'#2e3e55');
 for(const [width,start,color,sign] of [[wP,cx-wP,'#ad85d6','−'],[wN,cx,'#9ad5f5','+']]){if(width>=12){const n=Math.min(7,Math.max(1,Math.floor(width/14)));for(let j=0;j<3;j++)for(let i=0;i<n;i++){let xx=start+(i+.5)*width/n,yy=top+(j+.5)*hh/3;dot(c,xx,yy,5,color);txt(c,sign,xx,yy,'#102338',9,'center',800);}}}
 if(wP+wN>24){arrow(c,cx+wN,top-40,cx-wP,top-40,'#a5e5ed',2);txt(c,'E: n → p',cx,top-54,'#b3e6ec',11,'center',700);line(c,cx-wP,bot+18,cx+wN,bot+18,'#d6e5ec',1.3);line(c,cx-wP,bot+13,cx-wP,bot+23,'#d6e5ec',1.3);line(c,cx+wN,bot+13,cx+wN,bot+23,'#d6e5ec',1.3);txt(c,'W = '+fmt(d.W*1e6,3)+' µm',cx,bot+34,'#d6e5ec',12,'center');}}
 const n=15;for(let i=0;i<n;i++){let u=(i*.193+phase*.14*Math.sign(r?.I||0)+10)%1;let yy=top+(Math.floor(i/5)+.5)*hh/3;let X=l+10+u*Math.max(0,cx-wP-l-20);dot(c,X,yy,5.5,'#ffbc7f');txt(c,'+',X,yy,'#623118',8,'center',800);X=cx+wN+10+((i*.173-phase*.14*Math.sign(r?.I||0)+100)%1)*Math.max(0,rr-cx-wN-20);dot(c,X,yy,5.5,'#83d7ff');txt(c,'−',X,yy,'#15384c',8,'center',800);}
 // Terminal polarity and illumination. Particle motion illustrates net transport, not thermal dynamics.
 txt(c,'V = '+sgn(p.bias,3)+' V',l,19,'#e3f0fa',12,'left',700);txt(c,'Vⱼ = '+sgn(r?.vj,3)+' V',rr,19,'#e3f0fa',12,'right',700);
 if(p.mode==='solar'&&p.sun>0){for(const frac of [.15,.32,.68,.85]){const X=l+(rr-l)*frac;arrow(c,X-16,37,X+8,top-14,'#ffd66f',1.7);}}
 if(r&&Math.abs(r.I)>1e-15){let dir=Math.sign(r.I);arrow(c,cx-dir*(rr-l)*.20,h-15,cx+dir*(rr-l)*.20,h-15,'#9eeaaf');txt(c,dir>0?'Conventional I: p → n':'Conventional I: n → p',cx,h-35,'#9eeaaf',10,'center');}
}
function updateMeters(){reading=M.measure(p,p.bias,rng);$('meter-i').textContent=precise(reading.obsI*1000);$('meter-c').textContent=reading.obsC===null?'—':precise(reading.obsC*1e12);}
function updateDevice(draw=true){
 s=M.setup(p);r=M.solve(p,p.bias,s);d=M.depletion(p,r.vj,s);pv=M.solar(p,s);
 sync(junctionCfg,p,'j-');sync(advancedCfg,p,'j-');$('mode').value=p.mode;$('seed').value=p.seed;
 for(const x of ['br','rz'])$('j-wrap-'+x).classList.toggle('hidden',p.mode!=='zener');for(const x of ['sun','jph','logRsh'])$('j-wrap-'+x).classList.toggle('hidden',p.mode!=='solar');
 $('device-stats').innerHTML=stat('Built-in potential',fmt(s.Vbi,3),'V · equilibrium')+stat('Junction voltage',sgn(r.vj,3),'V · excludes series drop')+stat('Depletion width',d.valid?fmt(d.W*1e6,3):'Not valid','µm')+stat('Peak electric field',d.valid?sci(d.Emax/1e5):'—','kV/cm')+stat('Depletion capacitance',d.valid?precise(d.C*1e12):'—','pF · electrostatic only')+stat('Saturation current',sci(s.Is),'A · long-base model')+stat('Current (model)',precise(r.I*1000),'mA · positive p→n')+stat('xp / xn',d.valid?fmt(d.xp*1e6,3)+' / '+fmt(d.xn*1e6,3):'—','µm');
 let warn=[];if(!d.valid)warn.push(d.why+'. Depletion diagrams disabled.');else if(d.warning)warn.push(d.warning);
 const inj=Math.max(s.ni**2/s.ps.p**2,s.ni**2/s.ns.n**2)*Math.exp(Math.min(700,r.vj/s.VT));if(inj>.1)warn.push('High injection may invalidate the ideal long-base current law.');
 if(p.mode==='zener'&&r.Iz<0)warn.push('Breakdown branch active: depletion model is only an electrostatic approximation; real avalanche/tunneling is not solved.');
 if(p.mode==='solar'&&p.sun>0)warn.push('Illumination is a lumped current source; spatial photogeneration is not modeled.');
 $('model-warning').classList.toggle('warn',warn.length>0);$('model-warning').textContent=warn.length?warn.join(' '):'Model within basic approximation: abrupt, uniform junction; no self-heating or diffusion capacitance.';
 $('junction-caption').textContent=d.valid?'The depletion layer has fixed ionized dopants; mobile carrier density is neglected inside. Width division follows Nᴬxₚ = Nᴰxₙ. Animation is schematic, not to scale.':'The depletion approximation is outside its valid range for these settings. Neutral regions remain schematic.';
 $('bias-badge').textContent=Math.abs(r.vj)<1e-7?'Equilibrium junction':r.vj>0?'Forward junction bias':'Reverse junction bias';
 if(!snap||M.fingerprint(p)===M.fingerprint(snap))$('status').textContent='';else $('status').textContent='Settings changed: start a new sweep or clear the old dataset before adding readings.';
 updateMeters();
 if(draw){apparatus();drawDevicePlots();}
}
function drawDevicePlots(){
 if(!s||!r||!d)return;
 const prof=M.profile(p,r.vj,s,d),arr=prof.map(a=>({...a,x:a.x*1e6})),shade=d.valid?[-d.xp*1e6,d.xn*1e6]:null;
 const bs=[{points:arr.map(a=>({x:a.x,y:a.Ec})),color:C.blue},{points:arr.map(a=>({x:a.x,y:a.Ev})),color:C.orange}];
 if(arr.length){const left=arr[0].x,right=arr.at(-1).x,efP=s.ps.EF,efN=s.ns.EF-d.phi;if(Math.abs(r.vj)<1e-7)bs.push({points:[{x:left,y:efP},{x:right,y:efP}],color:C.purple,dash:[6,4]});else bs.push({points:[{x:left,y:efP},{x:-d.xp*1e6,y:efP}],color:C.purple,dash:[6,4]},{points:[{x:d.xn*1e6,y:efN},{x:right,y:efN}],color:C.purple,dash:[6,4]});}
 plot('bands',bs,{shade,xlab:'Position x (µm)',ylab:'Electron energy (eV)',empty:'Band profile not valid at these settings'});
 const key=$('profile-type').value,scale=key==='E'?1e-5:key==='rho'?1e-3:1,unit=key==='E'?'Field E (kV/cm)':key==='rho'?'Charge density (kC/m³)':'Potential φ (V)';
 plot('profile',[{points:arr.map(a=>({x:a.x,y:a[key]*scale})),color:key==='E'?C.blue:key==='rho'?C.orange:C.purple}],{shade,zero:true,xlab:'Position x (µm)',ylab:unit,empty:'Depletion profile unavailable'});
 $('profile-note').textContent=key==='E'?'Negative E points from donor side to acceptor side (n to p).':key==='phi'?'The slope is −E; the potential rises by Vbi − Vj.':'Fixed negative acceptors on left, positive donors on right. Integrated charge is zero.';
 const before=p.mode==='zener'?Math.min(-p.br-2,p.bias-.1):Math.min(p.mode==='solar'?-.2:-1,p.bias-.1),after=Math.max(p.mode==='solar'?Math.max(.85,(pv?.Voc||0)*1.1):.95,p.bias+.1),log=$('iv-scale').value==='symlog',current=v=>log?sy(v*1000):v*1000;
 let low=before,high=after,iv=Array.from({length:241},(_,i)=>{let V=low+(high-low)*i/240;return {x:V,y:current(M.solve(p,V,s).I)};});
 $('iv-title').textContent=p.mode==='solar'?'Illuminated current–voltage characteristic':p.mode==='zener'?'Reverse breakdown characteristic':'Diode current–voltage characteristic';$('iv-desc').textContent=p.mode==='solar'?'Power is delivered when V > 0 and signed current is negative.':p.mode==='zener'?'The reverse knee is a phenomenological branch, not a microscopic breakdown prediction.':'Forward exponential current transitions to series-resistance limitation.';
 plot('iv-chart',[{points:iv,color:C.blue}],{zero:true,xlab:'Terminal voltage V (V)',ylab:log?'Current (mA, signed log)':'Current I (mA)',yTick:log?v=>sci(invsy(v),1):null,marker:{x:p.bias,y:current(r.I)}});
 $('solar-metrics').classList.toggle('hidden',!pv);$('power-chart').classList.toggle('hidden',!pv);
 if(pv){$('solar-metrics').innerHTML=stat('Short-circuit current',precise(pv.Isc*1e3),'mA · delivered')+stat('Open-circuit voltage',fmt(pv.Voc,3),'V')+stat('Maximum power',precise(pv.Pmax*1e3),'mW at '+fmt(pv.Vmp,3)+' V')+stat('Fill factor',pv.FF===null?'—':fmt(pv.FF*100,1)+'%','Illustrative ηₚᵥ '+(pv.eff===null?'—':fmt(pv.eff,1)+'%'));
 let a=Array.from({length:101},(_,i)=>{let V=(pv.Voc||.01)*i/100;return {x:V,y:Math.max(0,-V*M.solve(p,V,s).I)*1000};});plot('power-chart',[{points:a,color:C.orange}],{zero:true,xlab:'Terminal voltage (V)',ylab:'Delivered power (mW)',marker:{x:pv.Vmp,y:pv.Pmax*1e3}});}
}
function setTab(next){tab=next;document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===next));document.querySelectorAll('.nav').forEach(el=>el.classList.toggle('active',el.dataset.tab===next));if(next==='bulk')bulkUpdate();if(next==='junction'){apparatus();drawDevicePlots();}if(next==='measurements'){if(!rows.length)configureSweep();renderData();}window.scrollTo({top:0,behavior:'instant'});}
function configureSweep(){if($('sweep-kind').value==='cv'){$('vstart').value=-5;$('vend').value=0;}else{$('vstart').value=p.mode==='zener'?-Math.min(10,p.br+2):p.mode==='solar'?0:-1;$('vend').value=p.mode==='solar'?.85:.8;}}
function record(){if(snap&&(kind!=='iv'||M.fingerprint(p)!==M.fingerprint(snap))){$('status').textContent='Dataset type or device configuration differs. Export and clear existing data, or run a new sweep.';return;}if(!snap){snap={...p};kind='iv';}const row=M.measure(p,p.bias,rng);rows.push(row);$('meter-i').textContent=precise(row.obsI*1e3);$('meter-c').textContent=row.obsC===null?'—':precise(row.obsC*1e12);$('count').textContent=rows.length;$('status').textContent='Recorded terminal voltage '+sgn(p.bias,3)+' V and current '+precise(row.obsI*1e3)+' mA.';}
function sweep(){
 const a=+$('vstart').value,z=+$('vend').value,N=+$('npoints').value,k=$('sweep-kind').value;
 if(!Number.isInteger(N)||N<5||N>151||!Number.isFinite(a)||!Number.isFinite(z)||a>=z||a< -15||z>1.5){$('dataset').textContent='Enter increasing voltages within −15 … 1.5 V and 5–151 whole-number readings.';return;}
 if(k==='cv'&&(p.mode!=='diode'||z>0)){ $('dataset').textContent='C–V requires diode mode and a wholly reverse/zero-bias sweep.';return;}
 if(k==='cv'&&!M.setup(p).strong){$('dataset').textContent='Depletion approximation invalid; choose stronger extrinsic doping or lower temperature.';return;}
 if(rows.length&&!confirm('Replace the current dataset? Export it first if needed.'))return;
 snap={...p};kind=k;rows=Array.from({length:N},(_,i)=>M.measure(snap,a+(z-a)*i/(N-1),rng,k));renderData();
}
function getFit(){if(!snap)return null;if(kind==='cv')return M.cvFit(snap,rows);if(snap.mode==='diode')return M.ivFit(snap,rows,+$('fit-min').value,+$('fit-max').value);return null;}
function renderData(){
 $('count').textContent=rows.length;$('dataset').textContent=snap?rows.length+' readings · '+kind.toUpperCase()+' · '+snap.mode+' · '+snap.T+' K · seed '+snap.seed:'No dataset recorded.';
 $('rows').innerHTML=rows.length?rows.map((v,i)=>'<tr><td>'+(i+1)+'</td><td>'+sgn(v.V,3)+'</td><td>'+sgn(v.rVj,3)+'</td><td>'+precise(v.obsI*1e3)+'</td><td>'+precise(v.trueI*1e3)+'</td><td>'+(v.obsC===null?'—':precise(v.obsC*1e12))+'</td><td>'+(v.width===null?'—':fmt(v.width*1e6,3))+'</td></tr>').join(''):'<tr><td colspan="7" style="text-align:center">Record or sweep to add readings.</td></tr>';
 let f=getFit(),log=$('data-scale').value==='symlog',cc=v=>log?sy(v*1e3):v*1e3;
 $('data-scale').classList.toggle('hidden',kind==='cv');$('fit-window').classList.toggle('hidden',kind==='cv'||(snap&&snap.mode!=='diode'));
 $('data-title').textContent=kind==='cv'?'Depletion capacitance vs reverse voltage':'Recorded current–voltage characteristic';
 if(kind==='cv'){plot('data-chart',[{points:rows.map(v=>({x:-v.V,y:v.obsC===null?NaN:v.obsC*1e12})),color:C.blue,line:false,dots:true},{points:rows.map(v=>({x:-v.V,y:v.trueC===null?NaN:v.trueC*1e12})),color:C.purple}],{xlab:'Reverse terminal voltage Vᴿ (V)',ylab:'Capacitance C (pF)'});$('analysis-help').textContent='Fit 1/C² against Vᴿ. The slope estimates effective doping and the intercept/slope estimates built-in potential.';}
 else {plot('data-chart',[{points:rows.map(v=>({x:v.V,y:cc(v.obsI)})),color:C.blue,line:false,dots:true},{points:[...rows].sort((a,b)=>a.V-b.V).map(v=>({x:v.V,y:cc(v.trueI)})),color:C.purple}],{zero:true,xlab:'Terminal voltage V (V)',ylab:log?'Current (mA, signed log)':'Current I (mA)',yTick:log?v=>sci(invsy(v),1):null});$('analysis-help').textContent=snap?.mode==='solar'?'Solar output metrics are found from the device model; the measured points are observations of the I–V curve.':snap?.mode==='zener'?'Compare reverse branch to the selected breakdown knee; the piecewise model is not a microscopic fit.':'Forward diode: fit ln(I) vs Vⱼ ≈ V − I Rₛ in the exponential regime.';}
 const fx=f?f.x.map((x,i)=>({x,y:f.y[i]})):[],linefit=f?[{x:Math.min(...f.x),y:f.b+f.m*Math.min(...f.x)},{x:Math.max(...f.x),y:f.b+f.m*Math.max(...f.x)}]:[];
 plot('fit-chart',[{points:fx,color:C.blue,line:false,dots:true},{points:linefit,color:C.purple}],{xlab:kind==='cv'?'Vᴿ (V)':'Estimated junction voltage (V)',ylab:kind==='cv'?'1/C² (pF⁻²)':'ln(I / A)',empty:'Linearized fit needs ≥3 valid points in selected range'});
 plot('resid',f?[{points:f.x.map((x,i)=>({x,y:f.res[i]})),color:C.blue,dots:true,line:false}]:[],{zero:true,xlab:'Fit predictor voltage (V)',ylab:'Residual',empty:'Residuals after linear fit'});
 let html='',note='';
 if(f&&kind==='cv'){const ss=M.setup(snap),ref=ss.NA*ss.ND/(ss.NA+ss.ND);html=stat('Inferred effective doping',sci(f.Neff),'cm⁻³ · SE '+sci(f.NeffSE))+stat('Inferred built-in potential',fmt(f.Vbi,4),'V')+stat('Slope',sci(f.m),'pF⁻²/V · SE '+sci(f.se))+stat('Fit R²',fmt(f.r2,5),f.n+' points')+stat('Model effective doping',sci(ref),'cm⁻³')+stat('Model Vbi',fmt(ss.Vbi,4),'V');note='OLS on inverse squared C: error transformation is heteroscedastic. Slope SE is conditional on fit, excludes calibration/geometry/systematic uncertainty. Approximates negligible reverse series drop.';}
 else if(f){const ss=M.setup(snap);html=stat('Inferred ideality factor',fmt(f.eta,3),'SE '+sci(f.etaSE,2))+stat('Inferred saturation current',sci(f.Is),'A · exponential approximation')+stat('Fit slope',fmt(f.m,3),'V⁻¹ · SE '+sci(f.se))+stat('Fit R²',fmt(f.r2,5),f.n+' used points')+stat('Model ideality factor',fmt(snap.eta,3),'dimensionless')+stat('Model saturation current',sci(ss.Is),'A');note='OLS on log current is exploratory. Fit window excludes reverse/low-current points; ln(I) ≈ ln(Is)+Vj/(ηVT) only in exponential regime. Includes noise in the predictor through IRs; SE omits this and all calibration/systematic uncertainty.';}
 else if(snap?.mode==='solar'&&kind==='iv'){const m=M.solar(snap);html=stat('Model Isc',precise(m.Isc*1e3),'mA')+stat('Model Voc',fmt(m.Voc,3),'V')+stat('Model Pmax',precise(m.Pmax*1e3),'mW')+stat('Model FF',m.FF===null?'—':fmt(m.FF*100,2)+'%','Model only');note='Power metrics are calculated from the known model, not fitted to noisy data.';}
 else if(snap?.mode==='zener'&&kind==='iv'){html=stat('Model reverse knee',fmt(snap.br,2),'V · junction voltage')+stat('Dynamic resistance',fmt(snap.rz,0),'Ω · breakdown branch')+stat('Series resistance',fmt(snap.rs,0),'Ω')+stat('Recorded points',rows.length,'Readings');note='Breakdown is a piecewise model; the selected knee and dynamic resistance are parameters, not independently fitted.';}
 else {html=stat('Fit result','—','Acquire a suitable dataset')+stat('Points',rows.length,'Total recorded');note='Insufficient valid data: use a larger voltage sweep or adjust the forward fit window.';}
 $('fit-results').innerHTML=html;$('fit-note').textContent=note;$('csv').disabled=!rows.length;$('report').disabled=!rows.length;
}
function download(name,content,type){let url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);}
function bulkExport(){let cols=['T_K','ND_cm3','NA_cm3','n_cm3','p_cm3','ni_cm3','Eg_eV','EF_eV','valid_nondegenerate'];let a=Array.from({length:61},(_,i)=>M.bulkConfig({...b,T:200+i*5}));download('silicon-temperature-sweep.csv',[cols.join(','),...a.map(v=>[v.T,v.ND,v.NA,v.n,v.p,v.ni,v.Eg,v.EF,v.valid].join(','))].join('\n'),'text/csv');}
function csv(){if(!snap)return;let keys=Object.keys(snap).filter(k=>k!=='bias'),head=['terminal_V','junction_V_model','current_A_measured','current_A_model','current_noise_SD_A','cap_F_measured','cap_F_model','cap_noise_SD_F','width_m_model',...keys];
 download('semiconductor-'+kind+'-measurements.csv',[head.join(','),...rows.map(v=>[v.V,v.rVj,v.obsI,v.trueI,v.sdI,v.obsC??'',v.trueC??'',v.sdC,v.width??'',...keys.map(k=>snap[k])].join(','))].join('\n'),'text/csv');}
function report(){if(!snap)return;let f=getFit();let a=['# Semiconductor virtual laboratory report','Synthetic measurements only. Experiment: '+kind.toUpperCase(),'## Device settings',...Object.entries(snap).map(([k,v])=>'- '+k+': '+v),'## Analysis',f?'- '+JSON.stringify({n:f.n,slope:f.m,intercept:f.b,R2:f.r2,slope_SE:f.se,eta:f.eta,Is:f.Is,Neff_cm3:f.Neff,Vbi_V:f.Vbi}):'No fitted parameters.',$('fit-note').textContent,'## Observations',$('notes').value,'## Raw readings','| V (V) | Measured I (A) | Measured C (F) |','|---:|---:|---:|',...rows.map(v=>'| '+v.V+' | '+v.obsI+' | '+(v.obsC??'not valid')+' |'),'','Nabin Pandey · AI-assisted educational model'];download('semiconductor-lab-report.md',a.join('\n'),'text/markdown');}
document.querySelectorAll('[data-tab]').forEach(el=>el.onclick=()=>setTab(el.dataset.tab));document.querySelectorAll('[data-go]').forEach(el=>el.onclick=()=>setTab(el.dataset.go));
makeControls('bulk-controls',bulkCfg,()=>b,'b-',bulkUpdate);makeControls('junction-controls',junctionCfg,()=>p,'j-',updateDevice);makeControls('advanced-controls',advancedCfg,()=>p,'j-',updateDevice);
$('bulk-type').onchange=()=>{b.type=$('bulk-type').value;bulkUpdate();};$('bulk-reset').onclick=()=>{b={...M.bulkDefaults};bulkUpdate();};$('bulk-export').onclick=bulkExport;
$('mode').onchange=()=>{p.mode=$('mode').value;p.bias=p.mode==='zener'?-6:p.mode==='solar'?.45:.55;updateDevice();configureSweep();};
$('reset').onclick=()=>{p={...M.defaults};rng=M.random(p.seed);updateDevice();};$('zero').onclick=()=>{p.bias=0;updateDevice();};$('reverse').onclick=()=>{p.bias=p.mode==='zener'?-Math.min(10,p.br+1):-1;updateDevice();};$('forward').onclick=()=>{p.bias=.55;updateDevice();};$('seed').onchange=()=>{let v=Number($('seed').value);if(v>=0&&v<=4294967295&&Number.isFinite(v)){p.seed=Math.floor(v);rng=M.random(p.seed);updateDevice();}};
$('pause').textContent=paused?'Resume animation':'Pause animation';$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume animation':'Pause animation';};$('profile-type').onchange=drawDevicePlots;$('iv-scale').onchange=drawDevicePlots;$('sample').onclick=()=>{updateMeters();$('status').textContent='New noisy readings sampled.';};$('record').onclick=record;$('run-sweep').onclick=sweep;$('sweep-kind').onchange=configureSweep;$('refit').onclick=renderData;$('data-scale').onchange=renderData;$('clear').onclick=()=>{if(rows.length&&!confirm('Clear recorded measurements?'))return;rows=[];snap=null;kind='iv';renderData();};$('csv').onclick=csv;$('report').onclick=report;
const quiz=[['In a homogeneous silicon sample, what happens to n × p at a fixed temperature when donors are added?',['Always increases','Stays equal to nᵢ²','Becomes zero'],1,'Thermal equilibrium preserves mass action.'],['Which side of an asymmetric PN junction receives a wider depletion layer?',['More heavily doped side','Less heavily doped side','Always equal width'],1,'Charge neutrality requires Nᴬxₚ = Nᴰxₙ.'],['How does reverse bias affect depletion capacitance?',['It increases','It decreases','No change'],1,'W increases, so C = εA/W decreases.'],['At open circuit, how much power does an illuminated solar cell deliver?',['Maximum power','Zero','Always 1 W'],1,'Open-circuit current is zero, so P = VI = 0.']];
$('quiz').innerHTML=quiz.map(([q,options],i)=>'<div class="quiz-item"><strong>'+q+'</strong><div>'+options.map((a,j)=>'<button class="secondary" data-quiz="'+i+'" data-answer="'+j+'">'+a+'</button>').join('')+'</div><p class="feedback" id="feedback-'+i+'"></p></div>').join('');
document.querySelectorAll('[data-quiz]').forEach(el=>el.onclick=()=>{let i=+el.dataset.quiz,j=+el.dataset.answer;$('feedback-'+i).textContent=(quiz[i][2]===j?'Correct! ':'Not quite. ')+quiz[i][3];});
let last=0;function animate(now){if(tab==='junction'&&!paused){phase+=Math.min(100,now-last)/1000;apparatus();}last=now;requestAnimationFrame(animate);}
window.addEventListener('resize',()=>{if(tab==='bulk')bulkUpdate();if(tab==='junction'){drawDevicePlots();apparatus();}if(tab==='measurements')renderData();});
bulkUpdate();updateDevice();renderData();requestAnimationFrame(animate);
