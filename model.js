/* Silicon carrier statistics, abrupt junction, device I-V models. SI unless documented. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PN=api;})(typeof globalThis==='object'?globalThis:this,()=>{
'use strict';
const q=1.602176634e-19,k=1.380649e-23,kEV=k/q,eps0=8.8541878128e-12,eps=11.7*eps0;
const defaults={mode:'diode',T:300,logNA:16,logND:16,area:1,eta:1.2,rs:20,tauN:1,tauP:1,bias:.55,br:5.1,rz:30,sun:1,jph:35,logRsh:6,noise:1,seed:2026};
const bulkDefaults={T:300,type:'n',logD:16,logA:15};
function silicon(T){
 const VT=kEV*T,Eg=1.17-4.73e-4*T*T/(T+636),Nc=6.2e15*T**1.5,Nv=3.5e15*T**1.5;
 const ni=Math.sqrt(Nc*Nv)*Math.exp(-Eg/(2*VT)),Ei=Eg/2+VT/2*Math.log(Nv/Nc);
 return {T,VT,Eg,Nc,Nv,ni,Ei,muN:1350*(T/300)**-1.5,muP:480*(T/300)**-1.5};
}
function bulk(T,ND=0,NA=0){
 const s=silicon(T),d=ND-NA,major=(Math.hypot(d,2*s.ni)+Math.abs(d))/2,minor=s.ni*s.ni/major;
 const n=d>=0?major:minor,p=d>=0?minor:major,EF=s.Ei+s.VT*Math.log(n/s.ni);
 return {...s,ND,NA,n,p,EF,conductivity:q*(n*s.muN+p*s.muP),valid:Math.min(s.Eg-EF,EF)>3*s.VT};
}
function bulkConfig(b){return bulk(b.T,['n','comp'].includes(b.type)?10**b.logD:0,['p','comp'].includes(b.type)?10**b.logA:0);}
function fermi(E,EF,VT){return 1/(1+Math.exp((E-EF)/VT));}
function setup(p){
 const NA=10**p.logNA,ND=10**p.logND,ps=bulk(p.T,0,NA),ns=bulk(p.T,ND,0),s=silicon(p.T);
 const Vbi=s.VT*Math.log(ps.p*ns.n/(s.ni*s.ni)),A=p.area*1e-6,Acm=p.area*.01;
 const Dn=s.muN*s.VT,Dp=s.muP*s.VT,Ln=Math.sqrt(Dn*p.tauN*1e-6),Lp=Math.sqrt(Dp*p.tauP*1e-6);
 const Is=q*Acm*s.ni*s.ni*(Dn/(Ln*ps.p)+Dp/(Lp*ns.n));
 const Iph=p.mode==='solar'?p.jph*p.sun*Acm/1000:0;
 return {...s,NA,ND,ps,ns,Vbi,A,Acm,Dn,Dp,Ln,Lp,Is,Iph,strong:NA/s.ni>=10&&ND/s.ni>=10&&ps.valid&&ns.valid};
}
function intrinsicCurrent(p,s,vj){const Id=s.Is*Math.expm1(vj/(p.eta*s.VT));const Iz=p.mode==='zener'?-Math.max(0,-vj-p.br)/p.rz:0;const Ish=p.mode==='solar'?vj/10**p.logRsh:0;return {I:Id+Iz+Ish-s.Iph,Id,Iz,Ish};}
function solve(p,V=p.bias,s=setup(p)){
 let vj=V;if(p.rs>0&&intrinsicCurrent(p,s,V).I!==0){let lo=Math.min(V,0)-1,hi=Math.max(V,0)+1;
 const f=v=>v+p.rs*intrinsicCurrent(p,s,v).I-V;
 for(let j=0;j<64&&f(lo)>0;j++)lo=lo*2-1;
 for(let j=0;j<64&&f(hi)<0;j++)hi=hi*2+1;
 for(let i=0;i<90;i++){const mid=(lo+hi)/2;if(f(mid)>0)hi=mid;else lo=mid;}vj=(lo+hi)/2;}
 return {...intrinsicCurrent(p,s,vj),V,vj};
}
function depletion(p,vj=p.bias,s=setup(p)){
 const phi=s.Vbi-vj,NA=s.NA*1e6,ND=s.ND*1e6;
 if(!s.strong||phi<=0)return {valid:false,phi,why:!s.strong?'Extrinsic / nondegenerate approximation fails':'Flat-band or strong forward bias'};
 const W=Math.sqrt(2*eps*phi/q*(1/NA+1/ND)),xp=W*ND/(NA+ND),xn=W*NA/(NA+ND),Emax=q*NA*xp/eps,C=eps*s.A/W;
 return {valid:true,phi,W,xp,xn,Emax,C,Q:q*NA*xp*s.A,NA,ND,warning:vj>0&&phi<3*s.VT?'Near flat-band: depletion approximation becomes poor.':''};
}
function profile(p,vj,s=setup(p),d=depletion(p,vj,s)){
 if(!d.valid)return [];const extent=Math.max(d.xp,d.xn)*1.45,pts=[];
 const xs=Array.from({length:161},(_,i)=>-extent+2*extent*i/160).concat([-d.xp,0,d.xn]).sort((a,b)=>a-b);
 for(const x of xs){let E=0,phi=0,rho=0;
 if(x< -d.xp){phi=0;}
 else if(x<0){E=-q*d.NA*(x+d.xp)/eps;phi=q*d.NA*(x+d.xp)**2/(2*eps);rho=-q*d.NA;}
 else if(x<d.xn){E=-q*d.ND*(d.xn-x)/eps;phi=d.phi-q*d.ND*(d.xn-x)**2/(2*eps);rho=q*d.ND;}
 else phi=d.phi;
 pts.push({x,phi,E,rho,Ec:s.Eg-phi,Ev:-phi,Ei:s.Ei-phi});}
 return pts;
}
function solar(p,s=setup(p)){
 if(p.mode!=='solar')return null;
 const Isc=-solve(p,0,s).I;
 let lo=0,hi=1.5;while(intrinsicCurrent(p,s,hi).I<0)hi*=2;
 for(let i=0;i<80;i++){let m=(lo+hi)/2;if(intrinsicCurrent(p,s,m).I>0)hi=m;else lo=m;}
 const Voc=s.Iph? (lo+hi)/2:0;let a=0,b=Voc;
 const power=v=>-v*solve(p,v,s).I;
 for(let i=0;i<55;i++){let u=a+(b-a)/3,v=b-(b-a)/3;if(power(u)<power(v))a=u;else b=v;}
 const Vmp=(a+b)/2,Imp=-solve(p,Vmp,s).I,Pmax=Vmp*Imp,Pin=0.1*p.sun*s.Acm;
 return {Isc,Voc,Vmp,Imp,Pmax,FF:Voc>0&&Isc>0?Pmax/(Voc*Isc):null,eff:Pin>0?Pmax/Pin*100:null,Pin};
}
function random(seed){let x=seed>>>0;return ()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
function normal(rng){return Math.sqrt(-2*Math.log(Math.max(1e-15,rng())))*Math.cos(2*Math.PI*rng());}
function measure(p,V,rng=random(p.seed),kind='iv'){
 const s=setup(p),r=solve(p,V,s),d=depletion(p,r.vj,s),sdI=(Math.abs(r.I)*.01+1e-9)*p.noise,sdC=(d.valid?(d.C*.01+1e-14):0)*p.noise;
 const obsI=r.I+sdI*normal(rng),obsC=d.valid?d.C+sdC*normal(rng):null;
 return {V,rVj:r.vj,trueI:r.I,obsI,sdI,trueC:d.valid?d.C:null,obsC,sdC,width:d.valid?d.W:null};
}
function fit(x,y){let n=x.length;if(n<3)return null;let mx=x.reduce((a,b)=>a+b,0)/n,my=y.reduce((a,b)=>a+b,0)/n;
 let ss=x.reduce((a,v)=>a+(v-mx)**2,0);if(!ss)return null;let m=x.reduce((a,v,i)=>a+(v-mx)*(y[i]-my),0)/ss,b=my-m*mx;
 let res=y.map((v,i)=>v-b-m*x[i]),sse=res.reduce((a,v)=>a+v*v,0),sst=y.reduce((a,v)=>a+(v-my)**2,0),se=Math.sqrt(sse/(n-2)/ss);
 return {n,m,b,se,r2:sst?1-sse/sst:NaN,res};
}
function ivFit(p,rows,min=.18,max=.5){
 const x=[],y=[];for(const r of rows){let vj=r.V-r.obsI*p.rs;if(r.obsI>0&&vj>=min&&vj<=max){x.push(vj);y.push(Math.log(r.obsI));}}
 const f=fit(x,y);if(!f||f.m<=0)return null;return {...f,x,y,eta:1/(f.m*kEV*p.T),Is:Math.exp(f.b),etaSE:f.se/(f.m*f.m*kEV*p.T)};
}
function cvFit(p,rows){const x=[],y=[];for(const r of rows){if(r.V<=0&&r.obsC>0){x.push(-r.V);y.push(1/(r.obsC*1e12)**2);}}
 const f=fit(x,y);if(!f||f.m<=0)return null;const A=p.area*1e-6,Neff=2/(q*eps*A*A*f.m*1e24)/1e6;
 return {...f,x,y,Vbi:f.b/f.m,Neff,NeffSE:Neff*f.se/f.m};
}
function fingerprint(p){let copy={...p};delete copy.bias;return JSON.stringify(copy);}
return {q,k,kEV,eps,defaults,bulkDefaults,silicon,bulk,bulkConfig,fermi,setup,intrinsicCurrent,solve,depletion,profile,solar,random,measure,fit,ivFit,cvFit,fingerprint};
});
