"""Renders the film's caption overlays and title cards as 1920x1080 PNGs."""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.dirname(os.path.abspath(__file__))
FONT = "/System/Library/Fonts/Avenir Next.ttc"
BOLD, DEMI, MED, REG = 0, 2, 5, 7
W, H = 1920, 1080
BG = (10, 13, 18, 255)
WHITE = (240, 242, 245, 255)
GREY = (150, 156, 166, 255)
DIM = (96, 102, 112, 255)
RED = (255, 41, 33, 255)
AMBER = (255, 168, 20, 255)
GREEN = (89, 255, 184, 255)
COL = {"white": WHITE, "red": RED, "amber": AMBER, "green": GREEN}

VID_X = 150  # the take sits here, 864 wide
PANEL_X = 1110
PANEL_W = 690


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


def para(d, x, y, text, font, width, fill, gap=1.32):
    size = font.size
    for ln in wrap(d, text, font, width):
        d.text((x, y), ln, font=font, fill=fill)
        y += int(size * gap)
    return y


def caption(i, kicker, title, body, color):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = COL[color]
    y = 330
    if kicker:
        d.rectangle([PANEL_X, y + 6, PANEL_X + 6, y + 30], fill=c)
        d.text((PANEL_X + 22, y), kicker, font=f(26, DEMI), fill=c if color != "white" else GREY)
        y += 64
    y = para(d, PANEL_X, y, title, f(54, DEMI), PANEL_W, WHITE, 1.2) + 22
    para(d, PANEL_X, y, body, f(31, REG), PANEL_W, GREY, 1.42)
    im.save(os.path.join(OUT, f"cap{i:02d}.png"))


def frame_base():
    """The canvas under the take: background, the wordmark and the footer."""
    im = Image.new("RGBA", (W, H), BG)
    d = ImageDraw.Draw(im)
    d.text((PANEL_X, 92), "Clearance", font=f(40, DEMI), fill=WHITE)
    d.text((PANEL_X, 146), "A Lens for Snap Spectacles", font=f(24, REG), fill=DIM)
    foot = ("Lens Studio preview of the Spectacles display, uncut and in real time. "
            "The street is a sample scene; the poles and the line are stand-ins.")
    para(d, PANEL_X, 940, foot, f(21, REG), PANEL_W, DIM, 1.45)
    im.save(os.path.join(OUT, "base.png"))


def card(name, draw):
    im = Image.new("RGBA", (W, H), BG)
    d = ImageDraw.Draw(im)
    draw(d)
    im.convert("RGB").save(os.path.join(OUT, name))


def title(d):
    d.text((W // 2, 430), "Clearance", font=f(150, DEMI), fill=WHITE, anchor="mm")
    d.text((W // 2, 560), "Keep your ladder 10 ft from the power line.", font=f(40, REG), fill=GREY, anchor="mm")
    d.text((W // 2, 615), "Clearance draws where that is, on the ground.", font=f(40, REG), fill=GREY, anchor="mm")
    d.text((W // 2, 760), "A Lens for Snap Spectacles", font=f(26, MED), fill=DIM, anchor="mm")


def problem(d):
    x = 260
    d.text((x, 250), "809", font=f(190, DEMI), fill=WHITE)
    y = para(d, x, 480, "US workplace deaths from overhead power line contact, 2011 to 2024. "
             "The leading cause of electrical deaths at work. In many cases the line was clearly visible.",
             f(40, MED), 1400, WHITE, 1.3)
    y = para(d, x, y + 30, "Ladder contacts happen most while the ladder is raised, lowered or moved. "
             "The rule is 10 ft (3.05 m) from the line, and 10 ft is hard to judge by eye at 7 m up.",
             f(32, REG), 1400, GREY, 1.4)
    d.text((x, y + 40), "Sources: ESFI (E1, E2), NIOSH 2007-155 (E4), OSHA 1910.333 (E13), Safe Work Australia (E7).",
           font=f(22, REG), fill=DIM)


def proof(d):
    x, w = 260, 1400
    d.text((x, 170), "What is proven", font=f(64, DEMI), fill=WHITE)
    d.rectangle([x, 300, x + 6, 326], fill=GREEN)
    d.text((x + 22, 292), "LOGIC PROVEN", font=f(28, DEMI), fill=GREEN)
    y = 350
    for t in [
        "143 unit tests pass on the plain TypeScript core, including five documented incidents "
        "(three NIOSH FACE cases, two OSHA geometries): each comes out red or amber.",
        "9 of 9 LEAF scenarios pass inside Lens Studio, 7 Dec 2026: the fitted wire within 20 cm, "
        "red says Call your utility, bands follow the ladder, the hum peaks in red, a tip from amber sparks, "
        "a FACE case comes out red, the card buttons work, and a band rebuild takes 1.8 ms of a 2 ms budget.",
        "BLIND: the engine never reads the wire. Move the stand-in after measuring and the sleeve stays put; "
        "measure again and it follows.",
    ]:
        y = para(d, x, y, t, f(31, REG), w, WHITE, 1.4) + 22
    y += 20
    d.rectangle([x, y + 8, x + 6, y + 34], fill=AMBER)
    d.text((x + 22, y), "FEEL UNPROVEN", font=f(28, DEMI), fill=AMBER)
    para(d, x, y + 58, "Not yet worn on Spectacles. This film is the Lens Studio preview. "
         "Out of scope: tilt and wind on real glasses, more than one wire, live utility data.",
         f(31, REG), w, GREY, 1.4)


def end(d):
    d.text((W // 2, 470), "Clearance", font=f(120, DEMI), fill=WHITE, anchor="mm")
    d.text((W // 2, 590), "Five pinches. Then stand where the ground says.", font=f(40, REG), fill=GREY, anchor="mm")


if __name__ == "__main__":
    caps = json.load(open(sys.argv[1]))
    for i, c in enumerate(caps):
        caption(i, c["kicker"], c["title"], c["body"], c["color"])
    frame_base()
    card("t_title.png", title)
    card("t_problem.png", problem)
    card("t_proof.png", proof)
    card("t_end.png", end)
    print(len(caps), "captions")
