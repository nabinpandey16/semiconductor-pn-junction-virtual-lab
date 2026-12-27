# Semiconductor Band Theory & PN Junction Virtual Laboratory

**Nabin Pandey** · B.Sc. Physics, Tribhuvan University, Nepal.

A research-based undergraduate virtual laboratory connecting silicon carrier statistics and energy bands to junction electrostatics and measurable semiconductor device characteristics. Open the [live laboratory](https://nabinpandey16.github.io/semiconductor-pn-junction-virtual-lab/) or run locally by opening `index.html` in a modern browser. No server, dependencies or account required.

## Explore
- **Bulk semiconductor:** n-type, p-type, intrinsic and compensated silicon; temperature-dependent band gap and intrinsic carrier concentration; Fermi level and Fermi–Dirac occupancy; temperature sweep with CSV export.
- **PN junction:** independent donor/acceptor concentrations, temperature, junction area and voltage; animated schematic, built-in potential, depletion widths on each side, energy-band bending, fixed charge density, electric field and potential, depletion capacitance.
- **Diode:** Shockley current, diffusion saturation current, ideality factor, series resistance and temperature; nonlinear junction voltage solved by bisection.
- **Zener extension:** adjustable phenomenological reverse breakdown knee and branch resistance. This is not a microscopic tunneling/avalanche model.
- **Solar cell extension:** illumination, photocurrent density, series and shunt resistance, I–V and power curves, short-circuit current, open-circuit voltage, MPP, fill factor and illustrative efficiency.
- **Measurements:** seeded noise, manual I–V points, I–V and reverse C–V sweeps, linearized diode and C–V regression, residuals and conditional slope standard errors, CSV and Markdown report, guided tasks and concept questions.
- **Equations:** native MathML plus downloadable `equations.tex`.

## Physical conventions
Silicon band gap and effective densities of states follow the Ioffe NSM Archive temperature formulas. Carrier populations are in cm⁻³; geometry/electrostatics use SI. Charge neutrality and mass action are solved without subtractive loss for the minority density. p-side is left; n-side is right. Current I is positive p→n, V is anode minus cathode terminal voltage, Vj = V − I Rs. Electric field in a depleted junction points n→p. Electron energy edges decrease with electrostatic potential.

For the illuminated model, I is passive sign current; Iout = −I, output power = −VI. Single-diode shunt branch is included only in solar mode. Saturation current uses a long-base diffusion formula with fixed lifetimes, an illustrative mobility law, and exact equilibrium majority concentrations. Ideality factor is an independent phenomenological choice. Junction space charge uses depletion approximation with fully ionized dopants. The exact equilibrium majority density ratio sets Vbi; the usual NA ND / ni² form is the extrinsic approximation.

Default 300 K balanced 10¹⁶ cm⁻³ junction: Vbi ≈ 0.721654864 V, equilibrium width ≈ 0.432022998 µm, capacitance ≈ 239.788155 pF (1 mm² area). These are analytic simulation values, not observations.

## Research references
1. Ioffe Institute, NSM Archive: [Silicon band structure and carrier concentration](https://www.ioffe.ru/SVA/NSM/Semicond/Si/bandstr.html). Temperature-dependent gap and density of states.
2. MIT OCW, 3.15 (2006), [Carrier fundamentals](https://live.ocw.mit.edu/courses/3-15-electrical-optical-magnetic-materials-and-devices-fall-2006/a3b94baf512eac5e3272b6f2f9b59467_lecture1.pdf). Fermi distribution, mass action, carrier densities.
3. MIT OCW, 3.15 (2006), [PN junction handout](https://ocw.mit.edu/courses/3-15-electrical-optical-magnetic-materials-and-devices-fall-2006/7cc1e94191cd88d82d1385eeac20bb98_lecture4_5_6.pdf). Depletion approximation, built-in voltage and bias.
4. MIT OCW 6.012 (2005), [Review of electrostatics](https://ocw.mit.edu/courses/6-012-microelectronic-devices-and-circuits-fall-2005/dbe590844cd0b84cff44f3fdbf2f41dc_q1_review.pdf). Abrupt junction widths and reverse-bias capacitance.
5. J. M. Fiore, Engineering LibreTexts, [The PN Junction](https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_%28Fiore%29/02%253A_PN_Junctions_and_Diodes/2.2%253A_The_PN_Junction). Shockley equation, breakdown phenomena.
6. Sandia PV Performance Modeling Collaborative, [Single Diode Equivalent Circuit Models](https://pvpmc.sandia.gov/modeling-guide/2-dc-module-iv/single-diode-equivalent-circuit-models/). Photovoltaic current equation and series/shunt resistance.

## Reproduce numerical checks
```sh
node test-model.js
python verify.py
node --check app.js
```
Tests use Node.js 24 and Python 3.12, no external libraries. See [VALIDATION.md](VALIDATION.md). All figures and model outputs are computed in the browser. No physical device measurements have been used.

## Limitations
- Complete ionization, nondegenerate thermal equilibrium, no band-gap narrowing or freeze-out. Bulk warning uses a heuristic distance of 3 kT from each band edge; depletion profiles require both doping levels to exceed 10 ni, valid bulk statistics, and positive barrier Vbi−Vj. A warning appears near flat-band (barrier below 3 VT). These are pedagogical validity checks, not full solutions.
- Abrupt one-dimensional junction, fixed uniform doping, permittivity 11.7 ε0, illustrative mobility proportional to T⁻¹·⁵, fixed carrier lifetimes. Low-level injection is assumed; a heuristic warns if injected minority concentration becomes comparable to equilibrium majority density. No spatial diffusion/recombination, diffusion capacitance, heating, optical spectrum, depletion-generation current or quantum effects.
- Zener knee and dynamic resistance are independent phenomenological parameters; a real device may break down even when diode-only simulation displays reverse saturation.
- Solar efficiency uses incident 0.1 W/cm² per sun and an illustrative photocurrent density; no certified efficiency or real-world panel prediction. Solar MPP metrics are derived from known model parameters, not fitted to noisy readings.
- Meter errors are simulated independent Gaussian: current SD = multiplier × (1% of |I| + 1 nA); C SD = multiplier × (1% of C + 0.01 pF). Noise seed plus action sequence defines reproducible samples. Negative readings may occur near the noise floor. Exports distinguish model and synthetic measurement fields.
- Ordinary least squares on log-current or inverse squared capacitance transforms measurement errors and can introduce bias. A fit window selects positive current and estimated junction-voltage range. Fit standard errors are conditional (omit calibration, geometry, errors-in-variables, and model discrepancy); use residuals critically. C–V uses terminal reverse bias, approximating negligible series drop. Inferred effective doping does not independently determine both dopings.
- Animations are schematic rather than quantitative particle dynamics. MathML browser support may vary.

## Acknowledgment
This project is part of Nabin Pandey's initiative to make undergraduate physics experiments more accessible, particularly where equipment access is limited. OpenAI ChatGPT assisted with literature synthesis, coding, scientific model verification and documentation. The model and software are open for critical review.
