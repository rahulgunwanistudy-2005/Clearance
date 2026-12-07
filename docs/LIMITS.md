# Limits

Clearance is a measuring aid. It does not replace the utility. Red means call your utility.

## Not proven

- **Head aim on real glasses.** The sleeve assumes 0.75 degrees of aim error. No one has measured it on SPECS.
- **The Lens has not run on the glasses.** It runs in the Lens Studio 5.25.1 preview (SPECS 27), where all 9 LEAF scenarios pass. LEAF uses scripted head poses and a stand-in wire.
- **Hands only in simulation.** Pinches and card buttons were checked with Lens Studio's simulated hand (D43), not real hands.
- **Card, arrow and sign sizes and positions** were set by eye in the preview (D37, D40, D41, D44, D50). Readability on the glasses is not known. Where the edge arrow covers a world sign, the sign hides (D52).
- **World Query** is used for pole bases on the glasses only, and has not been tried.

## How it works, and where it stops

- **One span.** It measures between two poles. Past the poles the card says "Not measured past the poles." and a sign there says "Not measured here".
- **One wire.** It knows only the wire you sight. Sight the lowest one.
- **Where you stand matters.** Standing about 4 m from each pole base, and sighting near both poles and the middle, gave a sigma of 34 cm in our test. Standing further away with sightings bunched together gave about 101 cm. A larger sigma makes a larger sleeve.
- **Flat ground between the poles.** The floor is one level. A slope gives a wrong height.
- **Wires on poles only.** A service drop to a house is not a pole-to-pole span. Do not use it there.
- **A wire that moves.** Heat, load and wind change the sag. The sleeve adds 30 cm for that. Measure again later.
- **Voltage.** The 10 ft rule used is for lines up to 50 kV (EVIDENCE E13). Higher voltage needs more. The app cannot tell the voltage.
- **The ladder tip** is a rigid rod turning about its foot. A real ladder can slide, bend or be blown further.
- **An extra pinch at the sky** after measuring adds a sighting. If it disagrees with the rest, the card says so and offers Undo.
- **The fifth pinch is slow.** Fitting the wire and its error takes about 44 ms in the Lens Studio preview, so the display drops two or three frames once, when the sleeve appears. The glasses' CPU has not been timed (PERF.md).
- **A ladder press can stutter.** About one press in sixteen took 30 to 54 ms in the Lens Studio preview, so the display can drop two or three frames when the ladder changes. It looks like the engine collecting garbage, which the app cannot control (PERF.md, D56).
- **Wide error bars on saggy wires.** With a 9 m sag (a = 1800) the error bar is so wide that 10 m away from the line is amber, not green (DECISIONS D12).
