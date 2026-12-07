"""Draws the Devpost gallery: white 3:2 slides, one headline and one line each.

Frames come from take 8 of the film (devpost/img/frames, real-time Lens Studio preview of the
Spectacles display). Figures come from tools/eval/figures.ts, which runs the engine the Lens runs.
Run from the repo root: python3 devpost/make_gallery.py
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "devpost", "img")
FR = os.path.join(IMG, "frames")
OUT = os.path.join(IMG, "gallery")
FONT = "/System/Library/Fonts/Avenir Next.ttc"
BOLD, DEMI, MED, REG = 0, 2, 5, 7
W, H = 1500, 1000
X0 = 80
INK = (17, 20, 26)
GREY = (92, 99, 112)
DIM = (150, 156, 166)
RULE = (226, 229, 234)
RED = (255, 41, 33)
AMBER = (214, 134, 0)  # amber text on white; the Lens amber #FFA814 is for fills
AMBER_FILL = (255, 168, 20)
GREEN = (14, 159, 110)  # green text on white; the Lens green #59FFB8 is for fills
GREEN_FILL = (89, 255, 184)
KC = {"red": RED, "amber": AMBER, "green": GREEN, "grey": GREY}


def f(size, idx=MED):
    return ImageFont.truetype(FONT, size, index=idx)


def wrap(d, text, font, width):
    lines, line = [], ""
    for word in text.split(" "):
        t = (line + " " + word).strip()
        if d.textlength(t, font=font) <= width:
            line = t
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


def para(d, x, y, text, font, width, fill, gap=1.36):
    for ln in wrap(d, text, font, width):
        d.text((x, y), ln, font=font, fill=fill)
        y += int(font.size * gap)
    return y


def slide(kicker, title, sub, color="grey"):
    im = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(im)
    y = 64
    if kicker:
        c = KC[color]
        d.rectangle([X0, y + 5, X0 + 5, y + 25], fill=c)
        d.text((X0 + 16, y), kicker, font=f(22, DEMI), fill=c)
        y += 44
    y = para(d, X0, y, title, f(50, DEMI), W - 2 * X0, INK, 1.18)
    if sub:
        y = para(d, X0, y + 8, sub, f(25, REG), W - 2 * X0, GREY, 1.4)
    return im, d, y


def frame(im, name, x, y, h, label=None, color=INK, sub=None):
    """A film frame with rounded corners and a soft shadow; label under it."""
    fr = Image.open(os.path.join(FR, name + ".jpg")).convert("RGB")
    w = round(fr.width * h / fr.height)
    fr = fr.resize((w, h), Image.LANCZOS)
    r = 18
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=255)
    sh = Image.new("L", (w + 60, h + 60), 0)
    ImageDraw.Draw(sh).rounded_rectangle([30, 36, 30 + w, 36 + h], r, fill=70)
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    im.paste((0, 0, 0), (x - 30, y - 30), sh)
    im.paste(fr, (x, y), mask)
    d = ImageDraw.Draw(im)
    ly = y + h + 16
    if label:
        ly = para(d, x, ly, label, f(23, DEMI), w, color, 1.3)
    if sub:
        para(d, x, ly + 2, sub, f(20, REG), w, GREY, 1.35)
    return w


def row(im, names, y, h, labels, colors=None, subs=None, gap=44):
    ws = [round(864 * h / 1080)] * len(names)
    x = (W - sum(ws) - gap * (len(names) - 1)) // 2
    for i, n in enumerate(names):
        frame(im, n, x, y, h, labels[i], (colors or [INK] * 9)[i], (subs or [None] * 9)[i])
        x += ws[i] + gap


def figure(path, crop_top, box, bg_fix=False):
    """A figure from tools/eval with its own header cut off, fitted into box (x, y, w, h)."""
    fg = Image.open(path).convert("RGB")
    if bg_fix:  # docs/figures uses an off-white page
        bgc = fg.getpixel((3, 3))
        px = fg.load()
        for j in range(fg.height):
            for i in range(fg.width):
                if px[i, j] == bgc:
                    px[i, j] = (255, 255, 255)
    fg = fg.crop((0, crop_top, fg.width, fg.height))
    x, y, w, h = box
    k = min(w / fg.width, h / fg.height)
    fg = fg.resize((round(fg.width * k), round(fg.height * k)), Image.LANCZOS)
    return fg, x + (w - fg.width) // 2, y


def save(im, n, name):
    os.makedirs(OUT, exist_ok=True)
    im.save(os.path.join(OUT, f"{n:02d}-{name}.png"), optimize=True)


def dot(d, x, y, c, r=9):
    d.ellipse([x - r, y - r, x + r, y + r], fill=c)


# 1. Hero
def hero():
    im = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(im)
    d.text((X0, 150), "A LENS FOR SNAP SPECTACLES", font=f(22, DEMI), fill=GREY)
    d.text((X0 - 4, 186), "Clearance", font=f(116, DEMI), fill=INK)
    y = para(d, X0, 350, "Keep your ladder 10 ft from the power line. Clearance draws where that is, on the ground.",
             f(34, MED), 620, INK, 1.3) + 40
    for c, head, body in [
        (RED, "Red.", "Stand the ladder up here and it reaches the 10 ft sleeve round the line. Call your utility."),
        (AMBER_FILL, "Amber.", "It would reach the line if it tipped."),
        (GREEN_FILL, "Clear.", "By how much, with the measuring error already counted."),
    ]:
        dot(d, X0 + 9, y + 17, c)
        d.text((X0 + 34, y), head, font=f(26, DEMI), fill=INK)
        hw = d.textlength(head + " ", font=f(26, DEMI))
        lines = wrap(d, body, f(26, REG), 560 - hw)
        d.text((X0 + 34 + hw, y), lines[0], font=f(26, REG), fill=GREY)
        y += 36
        rest = " ".join(lines[1:])
        if rest:
            y = para(d, X0 + 34, y, rest, f(26, REG), 560, GREY, 1.38)
        y += 16
    d.text((X0, 880), "Five pinches measure the line. Nothing else is needed.", font=f(22, REG), fill=DIM)
    frame(im, "overview", 790, 70, 820)
    d = ImageDraw.Draw(im)
    d.text((790, 904), "Lens Studio preview of the Spectacles display, from the film.", font=f(19, REG), fill=DIM)
    save(im, 1, "clearance")


# 2. The problem
def problem():
    im, d, y = slide("THE PROBLEM", "He looks up and guesses.",
                     "Dev paints houses alone with an 8 m (26 ft) ladder. When a line runs past the house, "
                     "nothing tells him where 10 ft ends.", "red")
    x = X0
    d.text((x - 6, 300), "809", font=f(170, DEMI), fill=INK)
    yy = para(d, x, 520, "US workplace deaths from overhead power line contact, 2011 to 2024. "
              "It is the leading cause of electrical deaths at work: 49% of them.", f(29, MED), 760, INK, 1.34)
    yy = para(d, x, yy + 22, "In many of these cases the line was clearly visible.", f(29, MED), 760, INK, 1.34)
    yy = para(d, x, yy + 22, "Ladder contacts happen most while the ladder is being raised, lowered or moved.",
              f(29, MED), 760, INK, 1.34)
    d.text((x, 900), "ESFI (E1, E2). NIOSH 2007-155 (E4). Dev is the persona from the design brief.",
           font=f(19, REG), fill=DIM)
    frame(im, "sight", 960, 290, 600, "What he sees: a line, about 7 m up.", INK)
    save(im, 2, "problem")


# 3. The gap
def gap():
    im, d, y = slide("THE GAP", "The rule is 10 ft. Nobody can see 10 ft.",
                     "Every rule gives the distance. None of them helps you judge it from the ground.", "red")
    cols = [
        ("10 ft (3.05 m)", "OSHA: people who are not line workers, and the longest conductive thing they hold, "
         "keep 10 ft from lines up to 50 kV.", "OSHA 1910.333(c)(3) (E13)"),
        ("Hard to judge", "Safe Work Australia, Ireland's HSA and Safe Electricity each say the distance to a line "
         "is hard to estimate by eye.", "E7, E8, E9"),
        ("GBP 385", "A cable height meter lists at GBP 385 ex VAT at one UK retailer, and reads the height only "
         "from directly below the cable.", "Suparule 600E (E15)"),
    ]
    cw, gx = 410, 35
    x = X0
    for big, body, src in cols:
        d.rounded_rectangle([x, 330, x + cw, 790], 20, outline=RULE, width=2)
        d.text((x + 34, 370), big, font=f(46, DEMI), fill=INK)
        para(d, x + 34, 460, body, f(26, REG), cw - 68, GREY, 1.42)
        d.text((x + 34, 740), src, font=f(19, REG), fill=DIM)
        x += cw + gx
    para(d, X0, 850, "Clearance measures the line from where you stand, with the glasses already on your head, "
         "and turns the 10 ft rule into ground you can see.", f(28, MED), W - 2 * X0, INK, 1.35)
    save(im, 3, "gap")


# 4. Measure
def measure():
    im, d, y = slide("MEASURE", "Five pinches measure the line.",
                     "Look at the foot of each pole and pinch. Look at the wire and pinch, three times. "
                     "The Lens never sees the wire: it only knows where the head pointed.")
    row(im, ["pole", "sight", "sleeve"], 290, 540,
        ["1, 2. The foot of each pole", "3, 4, 5. Three looks at the wire", "The fit: a sleeve round the wire"],
        subs=["The dots on the card count the pinches.", "A pinch takes the head's ray, nothing else.",
              "10 ft plus twice the measuring error."])
    save(im, 4, "measure")


def figslide(n, name, kicker, title, sub, path, crop, color="grey", bg_fix=False, box=None):
    im, d, y = slide(kicker, title, sub, color)
    fg, x, yy = figure(path, crop, box or (X0 - 20, y + 30, W - 2 * X0 + 40, H - y - 60), bg_fix)
    im.paste(fg, (x, yy))
    save(im, n, name)


# 6. Bands
def bands():
    im, d, y = slide("THE GROUND ANSWERS", "Red, amber, clear: where this ladder can stand.",
                     "The ring under your feet takes the colour of where you stand. The card confirms it in one line.")
    row(im, ["red", "amber", "green"], 270, 540,
        ["Red: Call your utility.", "Amber: tip reach.", "Clear: 4.2 m (13 ft) to spare."], [RED, AMBER, GREEN],
        ["Standing, an 8 m ladder reaches the sleeve. Move 2.8 m (10 ft) from the line.",
         "A tip from here reaches the sleeve. Move 0.7 m (3 ft) from the line.",
         "Clear of the 10 ft rule by 4.2 m (13 ft) (+/-0.9 m), error already counted."])
    save(im, 6, "bands")


# 8. Tip
def tip():
    im, d, y = slide("WHAT IF IT TIPS?", "Watch the ladder fall before it does.",
                     "From amber, press \"What if it tips?\": a ghost ladder falls toward the line from where you "
                     "stand and sparks where it meets the sleeve.", "amber")
    frame(im, "tip1", X0, 300, 580, "It starts to fall...", INK)
    frame(im, "tip2", X0 + 464 + 40, 300, 580, "...and reaches the sleeve.", INK)
    d = ImageDraw.Draw(im)
    tx = X0 + 2 * 464 + 100
    yy = para(d, tx, 330, "Why show it", f(30, DEMI), 400, INK)
    yy = para(d, tx, yy + 6, "NIOSH found ladder contacts happen most while the ladder is raised, lowered or "
              "moved (E4). In the OSHA townhouse case the ladder tipped backward onto the line (F4).",
              f(25, REG), 400, GREY, 1.42)
    yy = para(d, tx, yy + 26, "Tested", f(30, DEMI), 400, INK)
    para(d, tx, yy + 6, "LEAF C5: a tip from amber sparks within 3 s (logged 1.52 to 1.55 s); from clear ground, "
         "none.", f(25, REG), 400, GREY, 1.42)
    save(im, 8, "tip")


# 9. Ladders
def ladders():
    im, d, y = slide("LADDER", "Same spot, three ladders.",
                     "Change the ladder on the card and the bands and the number change with it. "
                     "All three frames stand in the same place.")
    row(im, ["l6", "green", "l10"], 270, 540,
        ["6 m (20 ft) ladder", "8 m (26 ft) ladder", "10 m (33 ft) ladder"],
        [GREEN, GREEN, GREEN],
        ["Clear of the 10 ft rule by 6.2 m (20 ft) (+/-0.9 m).", "Clear of the 10 ft rule by 4.2 m (13 ft) (+/-0.9 m).", "Clear of the 10 ft rule by 2.2 m (7 ft) (+/-0.9 m)."])
    save(im, 9, "ladders")


# 11. Carry
def carry():
    im, d, y = slide("CARRY", "Carry it in, and hear the line.",
                     "Carrying the ladder, the card gets out of the way. A hum from the line starts at the amber "
                     "edge and rises to full in red.")
    fg = Image.open(os.path.join(IMG, "fig-hum.png")).convert("RGB").crop((40, 150, 840, 700))
    k = 840 / fg.width
    fg = fg.resize((round(fg.width * k), round(fg.height * k)), Image.LANCZOS)
    im.paste(fg, (X0 - 30, 300))
    frame(im, "carry", 980, 280, 560, "Carrying: no card, just the ground.", INK)
    d = ImageDraw.Draw(im)
    d.text((X0, 900), "Hum loudness from the engine (humGain), walking at the line with an 8 m ladder. "
           "LEAF C4: rises only, peaks in red.", font=f(19, REG), fill=DIM)
    save(im, 11, "carry")


# 14. What is proven
def proven():
    im, d, y = slide("WHAT IS PROVEN", "Logic proven in Lens Studio. Feel unproven on glasses.",
                     "LEAF in Lens Studio 5.25.1, preview set to SPECS 27, 7 Dec 2026. Values copied from the logs of runs Q to X.",
                     "green")
    rows = [
        ("C1", "Fitted wire's lowest point within 20 cm", "0.00 cm"),
        ("C2", "8 m ladder: red at 1 m with a move hint, clear at 10 m", "move 303 cm"),
        ("C3", "Amber band shrinks for 6 m, grows for 10 m", "1457 / 1972 / 2444 cm"),
        ("C4", "Carrying in, the hum only rises and peaks in red", "0.000 to 1.000"),
        ("C5", "A tip from amber sparks within 3 s; from clear, none", "1.52 to 1.55 s"),
        ("FACE", "MI FACE Case 26 set-up comes out red", "margin -321.4 cm"),
        ("BLIND", "Move the real wire: nothing moves until re-measured", "sleeve moved 100.0 cm"),
        ("CARD", "The ladder button is not a measuring pinch", "ladder 1000 cm"),
        ("PERF", "Band rebuild under 2 ms, fifth sighting under 50 ms", "1.784 ms, 31.48 ms"),
    ]
    ty = 260
    d.line([X0, ty, W - X0, ty], fill=RULE, width=2)
    for code, what, val in rows:
        ty += 12
        dot(d, X0 + 10, ty + 18, GREEN_FILL, 8)
        d.text((X0 + 32, ty + 2), code, font=f(25, DEMI), fill=INK)
        d.text((X0 + 160, ty + 2), what, font=f(25, REG), fill=INK)
        d.text((W - X0, ty + 2), val, font=f(25, DEMI), fill=GREEN, anchor="ra")
        ty += 46
        d.line([X0, ty, W - X0, ty], fill=RULE, width=1)
    ty += 26
    d.text((X0, ty), "Run X, the last, passed 9 of 9. Plus 143 unit tests on the engine in Node.", font=f(25, DEMI), fill=INK)
    ty += 50
    d.rectangle([X0, ty + 6, X0 + 5, ty + 26], fill=AMBER)
    d.text((X0 + 16, ty), "FEEL UNPROVEN", font=f(22, DEMI), fill=AMBER)
    para(d, X0, ty + 38, "Not yet worn on Spectacles. Every frame here is the Lens Studio preview, on a sample street "
         "with stand-in poles and line.", f(24, REG), W - 2 * X0, GREY, 1.4)
    save(im, 14, "proven")


# 15. How it was built
def built():
    im, d, y = slide("HOW IT WAS BUILT", "A blind engine, a thin Lens, and tests that grade it.",
                     "The engine is plain TypeScript with no Lens calls. The same files run in Node for unit tests "
                     "and inside the Lens.")
    boxes = [
        ("Design brief", "One persona, five done criteria, each with a check."),
        ("Core engine", "Fit, sleeve, bands, tip, hum. 143 unit tests in Node."),
        ("Lens", "Pinch input, sleeve, bands, ring, card. Built through the Lens Studio MCP tools."),
        ("LEAF", "9 scenarios in the Lens Studio preview, graded against a stand-in wire."),
        ("Film", "One uncut take, real time, 12 actions on head poses."),
    ]
    bw, gx, by = 236, 30, 330
    x = X0
    for i, (head, body) in enumerate(boxes):
        d.rounded_rectangle([x, by, x + bw, by + 300], 18, outline=RULE, width=2)
        d.text((x + 24, by + 26), str(i + 1), font=f(22, DEMI), fill=DIM)
        d.text((x + 24, by + 62), head, font=f(30, DEMI), fill=INK)
        para(d, x + 24, by + 116, body, f(22, REG), bw - 48, GREY, 1.4)
        if i < len(boxes) - 1:
            ax = x + bw + 4
            d.line([ax, by + 150, ax + gx - 8, by + 150], fill=DIM, width=2)
            d.polygon([(ax + gx - 6, by + 150), (ax + gx - 16, by + 144), (ax + gx - 16, by + 156)], fill=DIM)
        x += bw + gx
    yy = para(d, X0, 700, "The engine is blind.", f(30, DEMI), W - 2 * X0, INK)
    para(d, X0, yy + 6, "It gets head rays and nothing else. Only the stand-in and the LEAF tests know where the "
         "real wire is, and a unit test fails if anything else mentions it. LEAF BLIND moves the real wire after "
         "measuring: the sleeve stays put until you measure again.", f(25, REG), W - 2 * X0, GREY, 1.42)
    save(im, 15, "built")


if __name__ == "__main__":
    hero()
    problem()
    gap()
    measure()
    figslide(5, "fit", "THE FIT", "From five head rays to a wire with an error bar.",
             "The film's five pinches, run through the engine the Lens runs. Sigma 44.9 cm; sleeve radius 4.2 m.",
             os.path.join(IMG, "fig-measure.png"), 130)
    bands()
    figslide(7, "bands-plan", "BANDS", "Bands for an 8 m ladder, from above.",
             "Computed by the engine from the film's pinches. Each 10 cm square is where the ladder's foot would stand.",
             os.path.join(IMG, "fig-bands-plan.png"), 118)
    tip()
    ladders()
    figslide(10, "why-red-amber", "WHY RED, WHY AMBER", "Standing reaches the sleeve: red. Tipping does: amber.",
             "A slice square to the line at its lowest point, 6.9 m up, for three ladders. A longer ladder "
             "widens amber far more than red.", os.path.join(IMG, "fig-ladders.png"), 118)
    carry()
    figslide(12, "incidents", "REAL CASES", "Five documented ladder contacts, replayed.",
             "Wire height, ladder length and where the ladder stood, from NIOSH, state FACE and OSHA reports. "
             "Each comes out red or amber.", os.path.join(IMG, "fig-incidents.png"), 118, "red")
    figslide(13, "accuracy", "AIM", "How steady does the aim need to be?",
             "Simulated, 2,000 tries per point. Bases pinched from 6 m: at 0.75 degrees of wobble the full 10 ft is kept "
             "in 99.6% of tries, at 1.5 degrees in 76%. Head steadiness on real glasses is feel unproven.",
             os.path.join(ROOT, "docs", "figures", "accuracy.png"), 76, bg_fix=True)
    proven()
    built()
    print("wrote", len(os.listdir(OUT)), "slides to", OUT)


def thumbnail():
    """Devpost thumbnail, 3:2: dark plate with the title, the film frame bleeding off the right."""
    im = Image.new("RGB", (1500, 1000), (10, 13, 18))
    fr = Image.open(os.path.join(FR, "overview.jpg")).convert("RGB")
    k = 1000 / fr.height
    fr = fr.resize((round(fr.width * k), 1000), Image.LANCZOS)
    x0 = 1500 - fr.width
    # fade the frame's left edge into the plate
    fade = Image.new("L", (fr.width, 1000), 255)
    fd = ImageDraw.Draw(fade)
    for i in range(160):
        fd.line([(i, 0), (i, 1000)], fill=round(255 * i / 160))
    im.paste(fr, (x0, 0), fade)
    d = ImageDraw.Draw(im)
    d.text((86, 262), "Clearance", font=f(128, DEMI), fill=(240, 242, 245))
    d.text((92, 438), "Mind the line.", font=f(64, DEMI), fill=RED)
    para(d, 92, 540, "The 10 ft rule, drawn on the ground for your ladder.", f(30, REG), 520, (190, 195, 204), 1.34)
    y = 668
    for c, word in [(RED, "Red"), (AMBER_FILL, "Amber"), (GREEN_FILL, "Clear")]:
        dot(d, 104, y + 22, c, 14)
        d.text((134, y), word, font=f(36, DEMI), fill=c)
        y += 62
    d.text((92, 900), "A Lens for Snap Spectacles", font=f(26, MED), fill=(150, 156, 166))
    im.save(os.path.join(IMG, "thumbnail.png"), optimize=True)


if __name__ == "__main__":
    thumbnail()
