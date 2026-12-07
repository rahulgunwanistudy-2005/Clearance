# The film

`clearance-film.mp4` (not in git; rebuild it from these files). About 2:05.

- 0:00 title, 0:03.5 the problem with sources (E1, E2, E4, E7, E13).
- 0:10.5 one uncut take, in real time, of the Lens running in the Lens Studio preview of the Spectacles display (SPECS 27), with captions beside it.
- Then what is proven (logic proven, feel unproven) and the end title.

The street is a Lens Studio sample scene ("Sunlit Outdoor"). The poles and the line are stand-ins (`StandInYard` with `street` on, `StandInWire`). Nothing in the Lens reads the stand-in: the five pinches come from where the head pointed (D59).

## How the take was made (D59)

1. In the scene: Yard `street` true, Yard and StandIn `halfSpan` 800 and `floorY` -172, StandIn `wireColor` (0.78, 0.8, 0.85), Clearance `floorY` -172.
2. `rec_setup.ts` (ExecuteEditorCode, args `configure`) opens a `LensPreview` on the SPECS 27 device, Interactive input from the sample street, 864 by 1080, real clock, and defines the head-pose helper.
3. `make_path.py path.json <out.mp4>` writes the walk: 26 keys of position, look-at point, move and hold seconds, and 12 actions.
4. `set_demo.ts` (args `{file}`) turns on `DemoDirector` with that path; wait about 10 s for the Lens to load.
5. `rec_path.ts` (args `{file}`) walks the head along the path and records it. The director pinches, presses card buttons or puts the ladder down each time the head sits on an action key's pose.
6. `make_cards.py caps.json` draws the caption panels and cards; ffmpeg lays the take beside them, one encode per caption, then joins the cards and the take.

Put the scene back afterwards (`set_demo.ts` with `play` false, and the yard values above to 1750 and -160), save, and run LEAF: the saved scene must never have the director on.
