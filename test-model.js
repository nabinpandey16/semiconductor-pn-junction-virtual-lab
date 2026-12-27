'use strict';
const assert=require('node:assert/strict'),M=require('./model.js');
const p={...M.defaults,noise:0};
let passed=0;
function near(a,b,rt=1e-9,at=1e-18){assert.ok(Math.abs(a-b)<=at+rt*Math.abs(b),a+' != '+b);}
function test(name,fn){fn();console.log('PASS '+name);passed++;}
test('Exact SI constants, room-temperature silicon gap',()=>{assert.equal(M.q,1.602176634e-19);near(M.silicon(300).Eg,1.1245192307692307);near(M.silicon(300).VT,.025851999786435535);});
test('Intrinsic carrier equality and Fermi level',()=>{const s=M.bulk(300);near(s.n,s.ni);near(s.p,s.ni);near(s.EF,s.Ei);});
test('Charge neutrality and mass action over n, p, compensated and temperature states',()=>{for(const T of [200,300,500])for(const [nd,na] of [[1e16,0],[0,1e16],[1e16,1e16],[1e17,1e15]]){const s=M.bulk(T,nd,na);near(s.n-s.p,nd-na,1e-9,4);near(s.n*s.p,s.ni*s.ni);}});
test('Donor/acceptor shift EF; intrinsic ni increases with T',()=>{let n=M.bulk(300,1e16,0),h=M.bulk(300,0,1e16);assert.ok(n.EF>n.Ei&&h.EF<h.Ei);assert.ok(M.silicon(500).ni>M.silicon(200).ni);});
test('Fermi occupancy at EF equals 1/2, decreases with E',()=>{near(M.fermi(.2,.2,.03),.5);assert.ok(M.fermi(.1,.2,.03)>M.fermi(.3,.2,.03));});
test('Default junction benchmark, using exact neutral-region majority densities',()=>{const s=M.setup(p);near(s.Vbi,.7216548635814312);near(M.depletion(p,0,s).W,4.320229977095052e-7);near(M.depletion(p,0,s).C,2.3978815470239666e-10);});
test('Abrupt junction charge neutrality and asymmetry',()=>{const j={...p,logNA:15,logND:17},d=M.depletion(j,0);near(d.NA*d.xp,d.ND*d.xn);near(d.xp/d.xn,100);near(d.xp+d.xn,d.W);});
test('Reverse bias widens layer and decreases C; flat band invalid',()=>{const a=M.depletion(p,0),b=M.depletion(p,-3),c=M.depletion(p,.2),s=M.setup(p);assert.ok(b.W>a.W&&c.W<a.W&&b.C<a.C);assert.equal(M.depletion(p,s.Vbi).valid,false);});
test('Weak doping at high temperature invalidates depletion approximation',()=>{assert.equal(M.depletion({...p,T:500,logNA:14,logND:14},0).valid,false);});
test('Poisson profile endpoints, continuous field, potential and equilibrium Fermi alignment',()=>{const s=M.setup(p),d=M.depletion(p,0,s),a=M.profile(p,0,s,d);near(a[0].phi,0);near(a.at(-1).phi,s.Vbi);near(a[0].E,0);near(a.at(-1).E,0);let center=a.find(x=>x.x===0);near(center.E,-d.Emax);near(s.ns.EF-d.phi,s.ps.EF);});
test('Area capacitance and saturation-current scaling',()=>{const a=M.setup(p),b=M.setup({...p,area:p.area*2});near(b.Is,a.Is*2);near(M.depletion({...p,area:2},0,b).C,2*M.depletion(p,0,a).C);});
test('Shockley equilibrium and reverse saturation, no series resistor',()=>{const j={...p,rs:0},s=M.setup(j);assert.equal(M.solve(j,0,s).I,0);assert.equal(M.solve(p,0).I,0);near(M.solve(j,-3,s).I,-s.Is);near(M.solve(j,.4,s).I,s.Is*Math.expm1(.4/(j.eta*s.VT)));});
test('Implicit series solution across device modes satisfies KVL',()=>{for(const mode of ['diode','zener','solar'])for(const V of [-10,-1,0,.3,.9]){let j={...p,mode},r=M.solve(j,V);near(r.vj+r.I*j.rs,V,1e-8,1e-10);}});
test('Series resistance limits forward current',()=>{assert.ok(M.solve({...p,rs:200},.9).I<M.solve({...p,rs:0},.9).I);});
test('Breakdown branch is continuous at adjustable knee and linear below',()=>{const j={...p,mode:'zener',rs:0,br:5,rz:20},s=M.setup(j);near(M.intrinsicCurrent(j,s,-5).Iz,0);near(M.intrinsicCurrent(j,s,-6).Iz,-.05);near(M.intrinsicCurrent(j,s,-4).Iz,0);});
test('Solar open circuit independent of series R and short circuit approaches photocurrent',()=>{const j={...p,mode:'solar',rs:0,logRsh:8},s=M.setup(j),m=M.solar(j,s);near(m.Isc,s.Iph);near(M.solve(j,m.Voc,s).I,0,1e-8,1e-12);near(M.solar({...j,rs:200}).Voc,m.Voc);});
test('Solar maximum power is interior and loses productivity with resistance',()=>{let j={...p,mode:'solar'},m=M.solar(j);assert.ok(m.Vmp>0&&m.Vmp<m.Voc&&m.Pmax>0&&m.FF>0&&m.FF<1);assert.ok(M.solar({...j,rs:200}).Pmax<m.Pmax);});
test('Dark solar cell has zero generated power; illumination increases Isc',()=>{let j={...p,mode:'solar'};near(M.solar({...j,sun:0}).Pmax,0);assert.ok(M.solar({...j,sun:2}).Isc>M.solar(j).Isc);});
test('Noiseless exponential region recovers ideality and saturation current',()=>{const j={...p,rs:0,eta:1.3};let a=Array.from({length:41},(_,i)=>M.measure(j,.35+i*.004,M.random(i)));let f=M.ivFit(j,a,.35,.51);near(f.eta,j.eta,1e-4);near(f.Is,M.setup(j).Is,.002);});
test('Noiseless C–V profiling recovers effective doping and Vbi',()=>{const j={...p,rs:0,logNA:15,logND:17},s=M.setup(j);let a=Array.from({length:51},(_,i)=>M.measure(j,-5+i*.1,M.random(i),'cv')),f=M.cvFit(j,a);near(f.Neff,s.NA*s.ND/(s.NA+s.ND));near(f.Vbi,s.Vbi);});
test('OLS exact linear check and degenerate inputs',()=>{const f=M.fit([0,1,2,3],[1,3,5,7]);near(f.m,2);near(f.b,1);near(f.r2,1);assert.equal(M.fit([0,0,0],[1,2,3]),null);assert.equal(M.fit([1,2],[2,4]),null);});
test('Seeded synthetic meter reproducibility and dataset settings',()=>{const j={...p,noise:1};assert.deepEqual(M.measure(j,.4,M.random(3)),M.measure(j,.4,M.random(3)));assert.notDeepEqual(M.measure(j,.4,M.random(3)),M.measure(j,.4,M.random(4)));assert.equal(M.fingerprint(j),M.fingerprint({...j,bias:-4}));assert.notEqual(M.fingerprint(j),M.fingerprint({...j,T:350}));});
console.log(passed+' physics/model tests passed.');
