# Validation log (27 December 2026)

All measurements and performance estimates are synthetic.

- **22/22 Node.js tests passed** with `node test-model.js`: exact constants, intrinsic and compensated carrier statistics, charge neutrality/mass action, Fermi occupancy, temperature dependence, depletion width and capacitance, asymmetric junction charge balance, weak-doping/flat-band validity, Poisson profile boundaries, equilibrium Fermi alignment, area scaling, Shockley and reverse limits, KVL for all devices, series limitation, continuous breakdown branch, photovoltaic short/open circuit, maximum-power and dark limits, I–V and C–V parameter recovery, regression degeneracy, noise reproducibility, configuration fingerprint.
- **Independent Python benchmark passed** with `python verify.py`. Analytic SI benchmark, current-space Newton solver (independent of JavaScript's junction-voltage bisection), and dense 10,001-point solar power comparison. Default ni = 8.6769268e9 cm⁻³; Vbi = 0.721654864 V; equilibrium W = 0.432022998 µm; C = 239.788155 pF. Default terminal bias +0.55 V: I = 5.67594932e−6 A. Default illuminated model Pmax = 0.191909570 mW.
- JavaScript syntax checks passed.
- No physical apparatus, empirical measurements, temperature calibration, mobile browser or standalone LaTeX compiler tested.

## Reproduce
```sh
node test-model.js
python verify.py
node --check app.js
```
Node 24 / Python 3.12. No external packages.

## Deployed browser tests
- Public GitHub Pages build succeeded. All ten initial repository files matched the tested local contents.
- Desktop Chrome: switched intrinsic and p-type specimens; intrinsic n = p = 8.68e9 cm⁻³, p-type Fermi shift −0.301 eV; verified equilibrium junction W = 0.432 µm and C = 239.788 pF; reverse −1 V W = 0.667 µm, C = 155.246 pF.
- Breakdown mode at terminal −6 V: current −18 mA with default Zener parameters. Solar mode: Isc = 0.350 mA, Voc = 0.678 V, Pmax = 0.192 mW, FF = 80.9%; P–V plot visible.
- Noise-free 61-point I–V sweep recovered η = 1.200 and Is = 1.14e−13 A (six points in the selected fit window); noise-free 61-point C–V sweep recovered Neff = 5.00e15 cm⁻³ and Vbi = 0.7217 V. R² rounded to 1.00000.
- Browser completed the measurement CSV, report, LaTeX and bulk-temperature CSV downloads. Eleven MathML equations were visible in theory module. Desktop layout inspected.
- Follow-up refinements: zero passive-bias current now exactly zero when the implicit series equation is already satisfied; adaptive ion symbol separation and distributed illumination arrows improve the schematic. Re-ran all numerical and syntax tests. Mobile and standalone LaTeX compilation remain untested.
