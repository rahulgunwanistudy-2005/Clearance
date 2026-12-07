---
status: approved
---

# Design brief: Clearance

## The one spatial moment
Dev stands in the street with his 8 m (26 ft) ladder, a power line about 7 m above him. After five pinches he looks down and sees red, amber and clear bands on the ground for his ladder, and a ring under his feet in the colour of where he stands.

## Why it belongs on glasses
- Uses: shares your view (he measures by looking at the poles and the wire), draws in the world (sleeve round the wire, bands on the ground), leaves your body free (hands on the ladder).
- Why it's better than the phone version: on a phone he'd need his hands to hold it. Juggling a phone and a ladder near a live line is hard, let alone risky.

## Product or overlay
- Type: overlay: it responds to a real power line.
- What the real version would sense: where the head points at each pinch (two pole feet, three looks at the wire). Nothing recognises the wire.
- Stand-in for the preview: a stand-in street with two poles and a line. The engine never reads it; only the LEAF tests know where it is.

## Where things live
- Where the user is looking during the main task: down at the ground in front of him, and up at the line while measuring.
- Sleeve: round the fitted wire, pole to pole, radius 10 ft plus twice the measuring error plus 30 cm for sag.
- Bands: flat on the ground between the poles, for the chosen ladder.
- Ring: on the ground at his feet.
- Card: 80 cm in front, 16 cm below eye level, follows his heading (default, set in the preview).
- Signs ("Work here", "Not measured here"): above their ground spot on a thin stalk.

## Hands and input
- Measure: pinch at the foot of each pole, then three pinches at the wire.
- Card buttons (UI Kit): Undo, change ladder (6, 8, 10 m), What if it tips?, carry the ladder.
- Targets are big and highlight when aimed at.
- Voice: none.

## When things show
- Card: shows while measuring and while the ladder is down; hides while carrying the ladder.
- Bands, sleeve, ring: show once the wire is measured.
- Ghost ladder: only after "What if it tips?".
- If something needs attention out of view: a small edge arrow toward the line, and a hum that rises as he carries the ladder toward it.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. Five pinches give a wire whose lowest point is within 20 cm of the stand-in wire.
2. Red is where a standing ladder reaches the sleeve, amber where a tipping one does; a 6 m ladder shrinks amber and a 10 m ladder grows it.
3. The documented incident set-ups come out red or amber.
4. Moving the stand-in wire after measuring does not move the sleeve; measuring again does.
5. The card shows red, amber or clear, matching the ground ring.

## Out of scope
- Tilt and wind on real glasses, more than one wire, wires that are not straight between two poles, live utility data.

## Risks and open questions
- How steady a head aim is on real glasses (0.75 degrees is assumed). Feel unproven.
- Card readability outdoors on real glasses. Feel unproven.
- Written with plan-lens from the earlier hand-written brief, which is in git history.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
