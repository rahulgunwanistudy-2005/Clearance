# Limits

Clearance is a measuring aid. It does not replace the utility. Red means call your utility.

## Not proven

- **Head aim on real glasses.** The sleeve assumes 0.75 degrees of aim error. No one has measured it on SPECS.
- **The Lens has not run on the glasses.** It runs in the Lens Studio 5.25.1 preview (SPECS 27), where all 8 LEAF scenarios pass. LEAF uses scripted head poses and a stand-in wire.
- **Hands only in simulation.** Pinches and card buttons were checked with Lens Studio's simulated hand (D43), not real hands.
- **Card, arrow and sign sizes and positions** were set by eye in the preview (D37, D40, D41, D44, D50). Readability on the glasses is not known. The edge arrow can sit on the end of a pole sign at a diagonal.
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
- **The first band rebuild** took 3.5 to 6 ms in Node, over the 2 ms budget (PERF.md).
- **Wide error bars on saggy wires.** With a 9 m sag (a = 1800) the error bar is so wide that 10 m away from the line is amber, not green (DECISIONS D12).
