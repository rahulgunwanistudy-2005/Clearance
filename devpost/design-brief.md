# Clearance: design brief

The product contract. If the Lens, the README, the film or the Devpost page disagree with this file, this file wins and the others get fixed.

## One line

Clearance turns "keep your ladder 10 ft from the line" into lines on the ground you can stand beside.

## Who it is for

Dev paints houses and fixes gutters. Most jobs are on his own, with an 8 m (26 ft) extension ladder. When a service line or a distribution line runs past the house, he does what most people do: he looks up and guesses. Every safety rule tells him to keep himself and the ladder 10 ft (3.05 m) from the line (E13). No rule tells him how far 10 ft is when it is 7 m above his head. Agencies say that distance is hard to judge by eye (E7, E8, E9).

## The problem, in sourced numbers

- Overhead power line contact is the leading cause of US workplace electrical deaths: 809 deaths from 2011 to 2024, 49% of all electrical deaths (E1). In many of these cases the line was clearly visible (E2).
- Ladder contacts usually happen while the ladder is being raised, lowered or moved (E4).
- A meter that reads cable height costs GBP 385 or more and works only from directly below the cable (E15).

## What Clearance does

1. Dev looks at the foot of each pole and pinches. Then he looks at the wire three times and pinches.
2. The Lens fits the wire, draws a sleeve around it as wide as the 10 ft rule plus the measuring error, and lays bands on the ground for his ladder: red where the ladder, standing, would reach the sleeve; amber where it would reach the sleeve if it tipped; the rest is clear.
3. A ring under his feet takes the colour of where he stands. The card says what to do in one line: red says "Call your utility."
4. He can ask "What if it tips?" and watch a ghost ladder fall. He can carry the ladder with the card hidden; the line hums louder as he gets closer.
5. He can change the ladder (6, 8 or 10 m) and the bands change with it.

The engine never sees the wire. It only knows where his head pointed when he pinched.

## Done means (five criteria, each with a check)

| # | Criterion | How it is checked | Status label |
|---|---|---|---|
| D1 | Five pinches give a wire whose lowest point is within 20 cm of the stand-in wire | LEAF C1; vitest fit tests | logic proven |
| D2 | Bands match the ladder: red is where a standing ladder reaches the sleeve, amber where a tipping ladder does | vitest band tests; LEAF C3 | logic proven |
| D3 | The documented incident geometries come out red or amber | vitest replay of five cases (three NIOSH FACE, two OSHA); LEAF FACE replays MI FACE Case 26 | logic proven |
| D4 | Moving the stand-in wire after measuring does not move the sleeve; measuring again does | LEAF BLIND | logic proven |
| D5 | A wearer can read the card and act on it in the street, first time, with no instructions | Not tested on glasses. The film shows the preview only | feel unproven |

## What the viewer sees (the film, beat by beat)

1. A street with a line across it. One caption with E1.
2. Uncut: pinch pole A, pole B, three sightings. The sleeve draws in from pole to pole. Bands bloom on the street. The ring under the feet is red; the card says "Call your utility."
3. Step back: amber, then clear, with the clearance and its error on the card.
4. In amber, "What if it tips?": the ghost ladder falls and sparks at the sleeve.
5. Carry the ladder toward the line: the card goes, the hum rises.
6. Ladder 8 m to 6 m: the bands shrink.
7. Process: tests, blind test, incident replays, limits.
8. Title.

## Visual language

- Colour is meaning: red `#FF2921`, amber `#FFA814`, green `#59FFB8`, white text. Nothing else is coloured.
- The world explains first (sleeve, bands, ring); the card confirms in one line.
- The card is a dark plate with a coloured status word, one line of detail, and at most two filled buttons.
- Lines are thin and glow (the display adds light, it cannot darken). No black, no fills larger than the bands.
- Metres first, feet in brackets. Never words that promise no danger; the card gives a clearance and its error, and red says "Call your utility."

## Out of scope for the hackathon

Tilt and wind on real glasses, more than one wire, wires that are not straight between two poles, live utility data.
