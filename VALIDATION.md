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
