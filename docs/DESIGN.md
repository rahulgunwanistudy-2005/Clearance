# Design

Status: built, and seen in the Lens Studio 5.25.1 preview (SPECS 27) with screenshots in `docs/img/` and the README. **Never seen on the glasses**, so every choice here is still "feel unproven". Changes made after the preview are in DECISIONS (D37, D40, D41, D44 to D50).

## What shapes it

- The display adds light. Black is clear, so there are no dark panels, shadows or borders around text.
- The wearer is outdoors, looking up, and later has both hands on a ladder.
- The subject has its own visual language: lineworker markings and ANSI Z535 safety signs. Red means danger, amber means warning, and each comes with a word.

## First plan, and why it was rejected

1. A glowing solid tube round the wire, filled red, amber and green ground, and a card with a heading, three readings and four buttons.
2. Green filled the largest area. On this display that washes out the whole lawn to say "nothing here".
3. A solid tube hides the wire and gives no sense of distance.
4. Four buttons and three numbers ask the wearer to read while standing under a line.
5. It would suit any hazard app. Nothing in it came from this job.

## What replaced it

The one bold thing is **the sleeve**: thin rings every 50 cm along the wire. Their spacing shrinks with distance, so the eye reads depth that a bare wire does not give. Everything else stays quiet.

| Token | Value (emitted light) | Use |
|---|---|---|
| Signal red | 1.00, 0.16, 0.13 | Sleeve, red band, spark fade |
| Work amber | 1.00, 0.66, 0.08 | Amber band |
| Work green | 0.35, 1.00, 0.72 | Edge line, "Work here", ring under the feet |
| White | 0.95, 0.97, 1.00 | Text, dot, pole rings, ticks, ghost ladder |

Brightness does the ranking: edges at full, the red fill at 0.28, the amber fill at 0.14, long hairlines at 0.25. Green has no fill.

**Not by colour alone.** Red has a solid edge, amber a dashed edge, green a thin line and the words "Work here". The card names the band.

**Type.** One family: Atkinson Hyperlegible Next, chosen with the font selector (D45). Capitals at least 2.2 cm tall at 0.8 m: `textSize` 220 gives about 2.3 cm (D37). Numbers read metres first, feet in brackets (D46).

**Layout.** One wrapped line of text with at most two stacked buttons below it, centred, 0.8 m ahead and 10 cm below the eyes (D37). It drifts after the head, stays level, and holds still while a hand is on a button (D48). World signs float just above it (D44).

```
              8 m (26 ft) ladder.
               Red. Move 2.1 m
             (7 ft) from the line.
              Call your utility.
             [   Use 10 m ladder   ]
             [        More         ]
```

**Motion.** Two things move by themselves, once each: rings draw in from one pole to the other (1.2 s), and the bands spread out from the line (0.6 s). Nothing loops except the hum.

**Carry.** No card and no buttons. Bands, the ring under the feet and the hum stay.

## Critique after building

- "8 m ladder" as a button label repeated the card line and did not say what a press does. It now says "Use 10 m ladder".
- "More" is vague. It stays because the brief allows two buttons and there are four actions. Watch for it in user tests.
- The red card line is long. At the final text size it wraps to four lines (D37); a no-break space keeps each number with its unit (D46).
- Sunlight may wash out the 0.14 amber fill. The dashed edge is the fallback.

## Comfort checks

Seen in the preview: card distance and height, text size, the arrow at the view edge, signs above the card, the arrow and signs kept apart (D52). Needs the glasses: hum loudness, and whether thin rings far away flicker as the head moves (a still preview frame cannot show it). None of it has been checked on the glasses.
