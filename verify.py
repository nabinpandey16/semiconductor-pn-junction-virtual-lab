"""Independent standard-library SI benchmark, no external numerical packages."""
import json, math, subprocess
from decimal import Decimal, getcontext
getcontext().prec=45
out=json.loads(subprocess.check_output(["node","-e", """const M=require('./model.js'),p=M.defaults,s=M.setup(p);console.log(JSON.stringify({s,d:M.depletion(p,0,s),diode:M.solve(p,.55),z:M.solve({...p,mode:'zener'},-7),sun:M.solar({...p,mode:'solar'})}));"""],text=True))
def close(a,b,rt=1e-9,at=1e-14):
    assert math.isclose(a,b,rel_tol=rt,abs_tol=at), (a,b)
q=1.602176634e-19;k=1.380649e-23;T=300;eps=11.7*8.8541878128e-12;vt=k*T/q
eg=1.17-4.73e-4*T*T/(T+636);nc=6.2e15*T**1.5;nv=3.5e15*T**1.5
ni=math.sqrt(nc*nv)*math.exp(-eg/(2*vt))
N=1e16;major=(N+math.sqrt(N*N+4*ni*ni))/2
vbi=2*vt*math.log(major/ni);W=math.sqrt(4*eps*vbi/(q*N*1e6))
C=eps*1e-6/W
close(out["s"]["ni"],ni);close(out["s"]["Vbi"],vbi);close(out["d"]["W"],W,at=1e-18);close(out["d"]["C"],C,at=1e-21)
# Use Newton iteration in terminal-current variable, unlike JS junction-voltage bisection.
D_n=1350*vt;D_p=480*vt
I0=q*.01*ni**2*(math.sqrt(D_n/1e-6)+math.sqrt(D_p/1e-6))/major
close(out["s"]["Is"],I0,at=1e-23)
V=.55;eta=1.2;Rs=20;I=0.
for _ in range(50):
    E=math.exp((V-I*Rs)/(eta*vt))
    f=I-I0*(E-1);df=1+I0*E*Rs/(eta*vt);I-=f/df
close(out["diode"]["I"],I,at=1e-17)
# Piecewise reverse current; reverse saturation correction is negligible here.
close(out["z"]["I"],(-7+5.1)/(20+30),rt=1e-8)
# Independently solve the photovoltaic current for each voltage via Newton; dense grid bounds maximum.
Iph=.00035;Rsh=1e6
def solar_i(V):
    i=Iph
    for _ in range(60):
        vj=V+i*Rs;E=math.exp(vj/(eta*vt))
        f=i-Iph+I0*(E-1)+vj/Rsh
        df=1+I0*E*Rs/(eta*vt)+Rs/Rsh
        i-=f/df
    return i
close(out["sun"]["Isc"],solar_i(0),at=1e-15)
voc=out["sun"]["Voc"];close(solar_i(voc),0,at=1e-13)
grid=max((i*voc/10000)*solar_i(i*voc/10000) for i in range(10001))
close(out["sun"]["Pmax"],grid,rt=1e-7,at=1e-13)
print(f"SI benchmarks: ni={ni:.8g} cm^-3; Vbi={vbi:.9f} V; W={W*1e6:.9f} um; C={C*1e12:.6f} pF")
print(f"Diode I={I:.9g} A; solar Pmax={out['sun']['Pmax']*1000:.9f} mW")
print("Independent Newton/analytical/dense-grid verification passed.")
