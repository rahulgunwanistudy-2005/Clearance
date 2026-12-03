# CLEARANCE: replacement idea for Learn AR with SPECS, Round 2

Prepared 3 Dec 2026. Replaces Rise and Watchlight. The forensics, judge statements, Win Model and saturation map from `RISE_strategy_brief.md` still apply. **[Inference]** marks my reasoning.

**New gate (from user):** steep drop. The problem must be unsolvable without the product, or the next-best option must be clearly worse. "Be more careful" cannot count as a solution.

---

## 1. Name and pitch

**Clearance.** Every safety rule for overhead power lines says the same thing: keep yourself and anything you hold 3 m (10 ft) from the wire. Nobody on the ground can measure 3 m to a wire in the sky. With three glances, Clearance measures the real wire and wraps it in a red 3 m sleeve. Then, standing where you plan to raise your ladder, you see the full path the ladder will sweep as it goes up, or if it tips, before you lift it.

Video line: **"The rule is 3 metres. Can you see 3 metres?"**

---

## 2. The pain

- **Overhead power line contact is the leading cause of US workplace electrical deaths:** 809 deaths from 2011 to 2024, 49% of all electrical fatalities, and 57% among workers whose jobs are not electrical. ESFI notes that in many cases the line was **clearly visible**. https://www.esfi.org/workplace-safety/workplace-injury-fatality-statistics
- In construction, overhead lines caused 58% of electrocutions among non-electrical workers (2008 to 2010). Most happened through an object the worker was holding, especially ladders, poles and cranes. CPWR, https://www.cpwr.com/wp-content/uploads/CB-page-45.pdf
- Ladder contacts "usually occurred during erection, lowering, or relocation of the ladder" (NIOSH review of FACE cases, 1987 to 2007). https://doi.org/10.26616/nioshpub2007155
- CPSC counted 15 non-work electrocutions of homeowners using ladders near wires from 2000 to 2009. https://www.cpsc.gov/s3fs-public/Ladders%20and%20Electricity%20Don't%20Mix.pdf
- India: NCRB recorded 15,861 electrocution deaths in 2024. The figure is not split by cause, so treat it as the size of the wider problem only. https://www.ncrb.mha.gov.in/uploads/files/Table18allindia1.pdf. Reported cases include an iron rod carried onto a terrace that touched a high-tension line (Delhi). https://www.business-standard.com/article/news-ians/power-thefts-cause-electrocution-say-discoms-113072600476_1.html

**Why this is a perception problem, not a care problem:**
- Safe Work Australia: "As distances increase estimating them without equipment can be difficult." https://www.safeworkaustralia.gov.au/system/files/documents/1703/overhead-underground-electric-lines-general-guide.pdf
- Irish HSA (agriculture): line clearance "may be difficult to estimate". https://www.hsa.ie/media/mumktkej/overhead-lines-brochure_hsa.pdf
- Safe Electricity: when raising augers, trucks or ladders, "it can be difficult to tell how close you are to overhead power lines". https://cityoffarmercity.org/stay-safe-at-a-dangerous-job/
- Bonneville Power Administration does not recommend that anyone try to calculate how close they can come. https://www.bpa.gov/environmental-initiatives/land-and-right-of-ways/power-line-safety
- A NIOSH case summary describes an operator "apparently misjudging height of powerline". https://stacks.cdc.gov/view/cdc/6385/cdc_6385_DS1.pdf
- Even trained spotters fail. In a NASA wire-strike study, pilots hit wires even when the supporting towers were clearly visible. https://hdl.handle.net/2060/19800024873
- In a 2024 study, 27% of agricultural pilots who had struck wires said they knew the wire was there but misjudged how close it was. https://asma.kglmeridian.com/downloadpdf/view/journals/amhp/95/6/article-p305.pdf
- A stereo camera pair cannot detect a wire that runs parallel to its baseline. https://publications.ri.cmu.edu/storage/publications/2018/08/IROS18_1856_FI.pdf **[Inference]** Human eyes are a horizontal stereo pair, so a horizontal wire gives them the same weak depth signal.

---

## 3. Steep-drop test (the new gate)

| Option today | What it costs | Why it fails |
|---|---|---|
| "Stay 3 m away" (the rule) | Free | Requires a distance measurement that regulators say people cannot make by eye |
| CPSC rule: keep the ladder at least 2x its length from the line | Free | Often impossible. Lines in FACE cases ran 5 to 16 ft from the building (MI FACE Case 26; WA FACE 2021), and the rule gives no guidance when you can't comply |
| Spotter | A second person | The spotter judges from the ground with the same eyes **[Inference]** |
| Ultrasonic cable height meter (Suparule) | GBP 385 to 1,016, aimed at utility and telecom professionals | Measures height only, straight up from where you stand. It does not show where your ladder or auger will reach. https://suparule.com/cable-height-meter/ |
| Phone clinometer or LineSmarts | Free to paid | Can estimate height, but you do the 3D geometry of your equipment's sweep in your head, and you cannot hold a phone while handling a ladder |
| Utility visit, de-energise or cover the line | Free to costly, takes days | The correct answer for real jobs. BC Hydro offers a free temporary disconnect for the service drop, which is a strong cheap fix for that one wire. Street distribution lines (7.2 to 25 kV) are a different matter **[Inference]** |
| Trimble SiteVision, PLS-GRID AR, vGIS | Enterprise, needs utility GIS data plus a GNSS rover | For utility engineers only, not the painter or the farmer |
| **Clearance** | Three pinches | Measures the wire, then shows your object's raise and tip-over sweep against the sleeve, where you stand, with hands free |

**[Inference]** No option a painter, roofer, farmhand or homeowner can reach on site today shows the swept volume of their own equipment against the real wire, and that sweep is exactly when NIOSH says contact happens. That gap is the steep drop.

**What it does not fix (said plainly):** people who never notice the line, a boss overruling a worker (Jason Daniels, below), and sag changes after measuring. The tip-over circle covers wind gusts only partly.

---

## 4. Why only glasses

| Strength | Use |
|---|---|
| Shares your view | Your head ray is the measuring instrument. Look straight up while standing under the wire, then sight it from the side. Real in the preview. |
| Draws in the world | The sleeve sits on the real wire in the sky, and the ladder's arc stands at your feet at true length. |
| Leaves your body free | You are holding a 28 ft ladder. A phone is not an option. |

---

## 5. The one spatial moment (v2, supersedes the v1 table below)

**v2 changes:**
1. **Measure from the poles, not by standing under the wire.**
2. **Paint a red/amber/green map on the ground instead of drawing arcs in the air.**
3. **A carry mode with a hum that rises near the line.**
4. **One physics "what if it tips" replay as the wow.**

**Measure (4 pinches, nobody stands under the line):**
1. Look at the base of pole A and pinch. A World Query hit on the ground gives its exact 3D position.
2. Do the same for pole B. The two bases define the vertical plane the span hangs in.
3. Sight the wire at 2 to 3 points along the span. Each head ray meets that plane at a real 3D point on the wire.
4. A catenary fit through those points gives the sag and the lowest point.

**The ground map (the core view):** the lawn is painted in true position, for the chosen ladder length L, sleeve radius r and local wire height h, at horizontal distance x from the wire:

| Band | Rule | What it tells you |
|---|---|---|
| **Red** | An upright ladder here reaches the sleeve: x < r when L >= h, else sqrt(x^2 + (h-L)^2) < r | Never stand it up here |
| **Amber** | A tip from here reaches the sleeve: sqrt(x^2 + h^2) < L + r | Raise and lower with help, carry flat (this is NIOSH's own advice, now given a place on the ground) |
| **Green** | Neither | Work here |

Worked example: L = 8 m, h = 7 m, r = 3 m gives red at x < 3 m and amber out to x of about 8.5 m. **[Inference, computed]** The "reveal" is how small the green area actually is.

**Carry mode:** while you walk with the ladder (one pinch: "carrying"), the band under your feet sets a low hum, louder as you move toward red. Power lines really do hum, and your eyes are on the ladder, so audio is the right channel.

**Wow:** the "What if it tips?" button drops a physics ghost ladder from where you stand. It falls toward the line, and sparks appear where it crosses the sleeve. This is the same replay idea Joe praised in Aftershock.

**Persona (one):** a painter or handyman with an extension ladder, which matches most FACE cases and the CPSC homeowner deaths. Farm augers, the Indian terrace iron rod and pool poles are named only as "same geometry, change L".

## 5b. The one spatial moment (v1)

Sam is about to paint a gable. The street line runs 4 m from the wall.

| Step | Sam does | Sam sees | Where |
|---|---|---|---|
| 1 Mark | Stands under the wire, looks straight up, pinches. Takes three steps along it, repeats. | A thin line on the ground under the wire | On the ground, true position |
| 2 Sight | Steps 4 to 6 m to the side, puts the dot on the wire, pinches | The wire wrapped in a translucent red sleeve with a label "6.9 m up, +/-0.3 m" | On the wire, 6 to 12 m away |
| 3 Pick | Pinches one big button: ladder 6 m / 8 m / 10 m, or "long pole" | | A card at waist height, 0.8 m ahead |
| 4 Check | Walks to the spot where the ladder will stand | A ghost ladder rises from his feet along its raise arc, and its tip-over circle (radius = ladder length) appears on the ground. Wherever the arc enters the sleeve it turns red, plus a chime. A floor ring says "Move 1.4 m from the line" or turns green: "Clear by 1.1 m". | At his feet, true scale |
| 5 Gone | Picks up the real ladder | Only the green floor ring stays. Everything else fades. | |

The sleeve radius is 3 m (10 ft, the OSHA rule up to 50 kV) plus the measurement uncertainty. The tool never shows less than the rule, and never says "safe to touch".

---

## 6. The maths (real, testable)

- Ground line under the wire: two "look straight up" pinches (pitch of 85° or more). Aiming within 2° under a 7 m wire puts the ground point within about 0.25 m. **[Inference, computed]**
- Height: from the sighting point at horizontal distance d from the ground line, with elevation angle theta: h = eye height + d * tan(theta). At d = 5 m, h = 7 m and a 1° aiming error, the height error is about 0.19 m. Combined with the ground-point error, it is about 0.3 m (root sum of squares). The sleeve is inflated by twice that. **[Inference, computed]**
- Sweep: the ladder raise is a quarter-disc in the vertical plane through its foot. Tip-over is a full circle of radius L. Clearance is the minimum distance between those shapes and the wire's line segment, minus the sleeve radius.
- All of this lives in pure TypeScript (`WireModel`, `Sleeve`, `SweepCheck`, `Uncertainty`) with Node tests. The tests include FACE-like geometry, such as the MI FACE Case 26 numbers: wire 22 ft 8 in up, 64 in horizontally from the foundation, a 32 ft ladder. That case must come out red.

---

## 7. Real versus stand-in in the preview

| Element | Preview | Label |
|---|---|---|
| Head direction, walking | **Real** | "Your head is the measuring tool." |
| Wire, poles, house | Stand-in yard with a street line at 6.9 m, 4 m from a gable wall | "Stand-in line" |
| Ladder | Ghost only. The real ladder is in your hands. | |
| Line voltage | Assumed up to 50 kV. If unknown: "ask your utility" | |

---

## 8a. Done criteria v2 (supersede 8)

1. Pinching two pole bases (World Query hits on the stand-in ground) plus three wire sightings produces a fitted wire whose lowest point is within 0.2 m of the true stand-in wire.
2. With L = 8 m, the ground map paints red within 3.0 m (+/-0.1) of the wire's ground line, amber out to 8.5 m (+/-0.2), green beyond.
3. Changing L to 6 m shrinks the amber band to the computed value within 1 s.
4. In carry mode, moving the head pose from green into red raises the hum gain monotonically and hits its maximum inside red.
5. "What if it tips?" from an amber spot shows sparks at the sleeve within 3 s. From a green spot it shows none.
6. The MI FACE Case 26 geometry (wire 22 ft 8 in, ladder 32 ft, 64 in from the foundation) puts the ladder foot in red.

## 8. Done criteria (LEAF, using pose override, v1)

1. Two pose overrides looking straight up (pitch 88°) at two points under the stand-in wire, each with a pinch, create a ground line within 0.3 m of the true line.
2. A sighting pinch from 5 m to the side gives a height within 0.3 m of 6.9 m, and the sleeve appears with radius at least 3.0 m.
3. Picking an 8 m ladder while standing 3 m from the wall shows a red arc and "Move ... m". Standing at the safe spot turns the floor ring green.
4. The MI FACE Case 26 geometry, loaded as a test scene, shows red.
5. Grabbing the real-ladder stand-in fades everything except the floor ring.

---

## 9. Build notes

- `/scene-construction` (yard, house, poles, line), `/specs-build-ui` after `/icon-selector` + `/font-selector` (three buttons, labels), `/vfx-graph` (sleeve shimmer, arc), `/specs-audio` + `/build-sfx` (chime from the contact point), `/verify-preview`, `/specs-leaf-write-scenarios`, `/specs-leaf-run-in-preview`.
- Hero sponsor feature: LEAF pose override on a measurement task (the same pattern Footlight used, applied to real geometry). VRS on the sleeve is optional and needs Lens Studio 5.25.

---

## 10. Video (under 3 min)

| Time | Shot |
|---|---|
| 0:00 to 0:06 | "Overhead power line contact: the #1 cause of workplace electrical deaths in the US. Often the line was clearly visible." |
| 0:06 to 0:30 **Wow, uncut** | Look up at the wire, two pinches, one sighting: the red sleeve snaps onto the wire. Pick an 8 m ladder at the gable: the ghost ladder rises and its tip cuts through the red. Caption: "Looks fine from the ground. It isn't." Two steps back and it turns green. |
| 0:30 to 1:30 | Full loop uncut, plus the tip-over circle (Washington FACE 2021: a gust blew a 48 ft ladder onto the line) |
| 1:30 to 2:20 | Steep-drop table, the maths, Node tests including the MI FACE Case 26 geometry, LEAF 5/5 |
| 2:20 to 2:50 | Limits: it is a measurement aid, not a licence; call the utility when red |

---

## 11. Scores and gates

| Criterion | /10 | Why |
|---|---|---|
| Design | 9.0 | Three pinches, one answer, then the view empties. Content sits on the wire and at your feet. |
| Technical | 9.0 | Real geometry with honest uncertainty, testable against FACE case numbers |
| Innovation | 8.5 | New for consumers and trades. Utility-grade AR exists (Section 12). |
| Presentation | 9.0 | 24-second self-explaining wow and one striking statistic |

| Gate | Result |
|---|---|
| G1 Real | Pass |
| G2 Widely felt | Pass: ESFI, CPWR, NIOSH, CPSC (quantitative), NCRB context; 12 first-hand people across 7 platforms, 1992 to 2026 (Section 13) |
| G3 Preview | Pass: the instrument is head pose |
| G4 Novelty | Pass, medium (Section 12) |
| G5 Glasses-native | Pass |
| G6 Sponsor tech | Pass |
| G7 Wow | Pass |
| G8 Consent | Pass: it looks at wires, not people, and records nothing |
| **New: steep drop** | Pass (Section 3) |

---

## 12. Novelty audit (11 queries this round)

| Near miss | Difference |
|---|---|
| Trimble SiteVision for AEP, PLS-GRID AR, vGIS on HoloLens, NV5 | Enterprise utility tools, built on GIS models and survey GNSS, used for vegetation and design. Not for the person holding the ladder. |
| Tulane phone AR for line sag; LineSmarts; Safdarinezhad 2022 | Measure sag or height for utility monitoring. No equipment sweep, no in-world sleeve. |
| Crane proximity alarms (SIGALARM; NIOSH 2008 evaluation) | Electric-field sensors on booms. Hardware, cranes only. |
| SENAR, Immersive Factory, PIXO, Humulo ladder AR/VR | Training sims. Ours works on the real wire, live on site. |
| GroundTruth (Round 1): buried-utility uncertainty corridors | **Closest genre.** Buried lines from paint marks. Ours is overhead, measured by your head, with your equipment's sweep. Judges will notice the family resemblance. |
| VoltTwin AR (SPECS, Devpost) | Switchgear arc-flash and lockout. A different hazard. |
| RayCon, ShramikSevak (Kaya AI hackathon) | Camera-vision safety copilots for Meta glasses. |

Not searched: the Snap Lens Explorer catalogue and the unpublished Round 2 gallery.

---

## 13. First-hand ledger

| # | Person | Platform | Year |
|---|---|---|---|
| 1 | Reddit OP declined a job: aluminium ladder against the service line | Reddit | Oct 2025 |
| 2 | Former eaves/siding worker: "run into this dozens of times", made contact | Reddit, same thread | 2025 |
| 3 | Commenter: knew a man killed moving an aluminium ladder | Reddit, same thread | 2025 |
| 4 | Electrician whose friend's antenna and ladder hit a line in a gust; double amputation | Quora | undated |
| 5 | Jason Daniels: grain auger hit a line, 9 operations | WorkSafe Queensland film | 2017 / 2021 |
| 6 | Cody Conrady: sprayer boom energised, lost an arm and a leg | Safe Electricity | 2021 |
| 7 | Danny Bader: ladder touched a line, friend killed | SJ Magazine | 1992 / 2022 |
| 8 | Curtis Weber: picker truck hit a 14.4 kV line | Safety speaker bureau | 1999 |
| 9 | Renner: drill rig mast contacted a line | Water Well Journal | 2016 |
| 10 | David Simon: lifted a metal pole "without knowing" the HT wire was above | Punch (Nigeria) | 2014 / 2025 |
| 11 | Wife of the church painter, eyewitness testimony | EC&M | 2011 |
| 12 | 22 agricultural pilots in focus groups; 27% misjudged proximity to a known wire | Peer-reviewed (AMHP) | 2024 |

URLs: Reddit snapshot https://reddit.sentinel-team.org/posts/1rx4zpi/snapshots/2026-03-19T09%3A31%3A33.383952Z ; https://www.quora.com/How-can-you-use-an-aluminum-step-ladder-safely ; https://www.worksafe.qld.gov.au/resources/videos/films/jason-daniels-story ; https://safeelectricity.org/videos-library/codyconradystory/ ; https://sjmagazine.net/people/the-revival ; https://topsafetyspeakers.com/speaker-category/injured-in-the-workplace/ ; https://waterwelljournal.com/working-safely-around-electricity/ ; https://punchng.com/i-lost-two-hands-trying-to-save-friends-shop-from-demolition-ebonyi-man/ ; https://www.ecmweb.com/safety/shock-electrocution/article/20898276/the-case-of-the-ladder-and-line-collision

---

## 14. Premortem

1. **"A hackathon lens telling people they're safe near live wires."** Fix: it only ever adds margin. Red means call the utility. It never shows "safe", only "clear of the 3 m rule by X, +/- Y". This is said in the video.
2. **"GroundTruth again."** Fix: in the first 10 seconds, show what GroundTruth could not do: the measurement comes from your head, and the sweep is your own ladder's.
3. **Head-aim accuracy on device is unproven.** Fix: label "logic proven, feel unproven". Error bars are computed and shown, and the sleeve grows with uncertainty.
4. **Sag changes with heat and load.** Fix: a "re-measure today" note, plus a fixed extra margin (setting marked `(default)`).
5. **Four days left.** Day 1: TS core and tests with FACE geometries. Day 2: stand-in scene and sleeve. Day 3: sweep, LEAF 5/5. Day 4: video.

---

## 15. Graveyard

1. **Watchlight** (pool attention mist): fails the steep drop. Putting the phone down is free and nearly as good. Classic over-engineering.
2. **Rise** (floor recovery): common, too close to Footlight.
3. **Lost-home insurance walkthrough**: Wist and Déjà View exist.
4. **Front blind zone**: Circle Check+.
5. **Golf green slope reading**: real perception limit, but SPECS cannot sense a 1 to 2% slope, and the rules ban such devices in play.
6. **Interior sun patches, warning-triangle distance, wildlife distance**: cheap second bests already exist (phone sun apps, German delineator posts every 50 m, the NPS rule of thumb).
