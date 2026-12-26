#!/usr/bin/env python3
"""Prepares what the home page draws from the photos:

- the outlines of the projects: for each photo in `home.projects` of
  js/data.js, the line between the subject and the sky, as a pen stroke,
  and a mask that leaves the sky out;
- the row of the overview: every photo as a line of light, out of focus,
  and small.

Writes js/home-data.js and images/home/. Run it again after adding photos,
or after choosing other photos for the projects:

    python3 scripts/home.py

Needs node (to read js/data.js) and, for Python, numpy, scipy, Pillow and
scikit-image.
"""
import json
import os
import subprocess

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage import color, measure, segmentation

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
IMAGES = os.path.join(ROOT, "images")
OUT = os.path.join(IMAGES, "home")

# The sky is what is calm and touches the top of the photo. When it is not
# found well, a photo can ask for:
#   calm    how much the sky may change and still be sky (clouds: 2 or more)
#   islands pieces of the subject smaller than this share of the photo are
#           sky (birds, wires, bits of cloud)
TUNE = {
    "coppa-pizzeria-2026/05.jpg": {"calm": 2.4},
    "coppa-pizzeria-2026/06.jpg": {"calm": 2.2},
    "pollino/08.jpg": {"islands": 0.004},
}

POINTS = 1300    # points of an outline
SIZE = 1200      # width at which the outlines are found
ROW = 200        # height of the small photos of the row
SHEET = 12000    # width at which a sheet of them is full


def read_site():
    code = (
        "global.window={};require(process.argv[1]);const s=window.SITE;"
        "console.log(JSON.stringify({home:s.home,projects:s.projects,"
        "archive:s.archive,categories:s.categories}))"
    )
    data = subprocess.check_output(["node", "-e", code, os.path.join(ROOT, "js/data.js")])
    return json.loads(data)


def subject(path, calm=1.6, islands=0.0008):
    """The photo without its sky, as a boolean mask."""
    im = Image.open(os.path.join(IMAGES, path)).convert("RGB")
    w, h = SIZE, round(SIZE * im.height / im.width)
    lab = color.rgb2lab(np.asarray(im.resize((w, h), Image.LANCZOS)))
    edges = np.sqrt(sum(nd.gaussian_gradient_magnitude(lab[..., c], 1.0) ** 2 for c in range(3)))
    # sure sky: calm areas that touch the top; sure ground: far from them
    labels, _ = nd.label(nd.gaussian_filter(edges, 2) < calm)
    ids = [i for i in np.unique(labels[:4]) if i]
    sizes = nd.sum(labels > 0, labels, ids)
    sky = np.isin(labels, [i for i, s in zip(ids, sizes) if s > w * h * 0.002])
    sky[int(h * 0.8):] = False
    sky = nd.binary_erosion(sky, iterations=3, border_value=1)
    ground = nd.distance_transform_edt(~nd.binary_dilation(sky, iterations=3)) > 10
    ground = nd.binary_erosion(ground, iterations=2, border_value=1)
    ground[int(h * 0.8):] = True
    # between the two, the border falls on the strongest edge
    seeds = np.zeros((h, w), int)
    seeds[sky], seeds[ground] = 1, 2
    sky = segmentation.watershed(edges, seeds) == 1
    labels, n = nd.label(~sky)
    for i, s in enumerate(nd.sum(~sky, labels, range(1, n + 1)), 1):
        if s < w * h * islands:
            sky[labels == i] = True
    labels, _ = nd.label(sky)
    sky = np.isin(labels, [i for i in np.unique(labels[0]) if i])
    # one piece, without holes
    labels, n = nd.label(~sky)
    body = labels == 1 + int(np.argmax(nd.sum(~sky, labels, range(1, n + 1))))
    return nd.binary_fill_holes(np.pad(body, ((0, 1), (0, 0)), constant_values=True))[:h]


def outline(body):
    """The top edge of the subject, from the left side to the right, as
    steps in 1/2000 of the photo's width and height."""
    h, w = body.shape
    soft = np.pad(nd.gaussian_filter(body.astype(float), 1.1), ((0, 0), (1, 1)), mode="edge")
    line = max(measure.find_contours(soft, 0.5), key=len)[:, ::-1]
    line[:, 0] = np.clip(line[:, 0] - 1, 0, w - 1)
    if line[0, 0] > line[-1, 0]:
        line = line[::-1]
    step = np.abs(np.diff(line[:, 0])) + np.abs(np.diff(line[:, 1])) * 0.8
    run = np.r_[0, np.cumsum(step)]
    at = np.linspace(0, run[-1], POINTS)
    pts = np.c_[np.interp(at, run, line[:, 0]) / (w - 1), np.interp(at, run, line[:, 1]) / h]
    q = np.round(pts * 2000).astype(int)
    return " ".join(f"{x},{y}" for x, y in np.diff(q, axis=0, prepend=[[0, 0]]))


def save_mask(body, name):
    alpha = np.clip((nd.gaussian_filter(body.astype(float), 1.0) - 0.5) * 2.2, 0, 1)
    a = Image.fromarray((alpha * 255).astype(np.uint8))
    black = Image.new("L", a.size, 0)
    Image.merge("RGBA", (black, black, black, a)).save(os.path.join(OUT, name), lossless=True, method=6)


def light_copy(path):
    folder, name = path.rsplit("/", 1)
    small = os.path.join(IMAGES, folder, "640", os.path.splitext(name)[0] + ".webp")
    return small if os.path.exists(small) else os.path.join(IMAGES, path)


def row(site):
    """The photos in the order of the row: by category, and in each from
    dark to light or from light to dark, so that the row reads as one long
    gradient."""
    photos = [("archive/" + a["src"], a["category"]) for a in site["archive"]]
    photos += [(p["slug"] + "/" + i["src"], p["category"]) for p in site["projects"] for i in p["images"]]
    small, order = {}, []
    for path, _ in photos:
        im = Image.open(light_copy(path)).convert("RGB")
        small[path] = im.resize((round(ROW * im.width / im.height), ROW), Image.LANCZOS)
    for n, cat in enumerate(site["categories"]):
        mine = [p for p, c in photos if c == cat["slug"]]
        light = {p: small[p].convert("L").resize((1, 1), Image.BOX).getpixel((0, 0)) for p in mine}
        order += sorted(mine, key=light.get, reverse=n % 4 in (1, 3))
    return order, small


def save_sheets(order, small):
    places, sheets, line, x = [], [], [], 0
    def flush():
        im = Image.new("RGB", (x, ROW))
        for photo, left in line:
            im.paste(photo, (left, 0))
        name = f"row-{len(sheets)}.webp"
        im.save(os.path.join(OUT, name), quality=74, method=6)
        sheets.append(name)
    for path in order:
        im = small[path]
        if x + im.width > SHEET:
            flush()
            line, x = [], 0
        places.append([path, len(sheets), x, im.width])
        line.append((im, x))
        x += im.width
    flush()
    return places, len(sheets)


def save_light(order, small, across, name, upright):
    """Every photo squeezed to `across` pixels (1: a line of light, 6: out
    of focus), side by side for the row, one under the other for phones.
    One more pixel on each side keeps the neighbours from bleeding in."""
    cell, long = across + 2, 150
    size = (len(order) * cell, long) if upright else (long, len(order) * cell)
    sheet = Image.new("RGB", size)
    for i, path in enumerate(order):
        im = small[path].resize((across, long) if upright else (long, across), Image.BOX)
        a = nd.gaussian_filter1d(np.asarray(im).astype(float), long / 26, axis=0 if upright else 1, mode="nearest")
        a = np.pad(a, ((0, 0), (1, 1), (0, 0)) if upright else ((1, 1), (0, 0), (0, 0)), mode="edge")
        at = (i * cell, 0) if upright else (0, i * cell)
        sheet.paste(Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)), at)
    sheet.save(os.path.join(OUT, name), lossless=True, method=6)


def main():
    site = read_site()
    os.makedirs(OUT, exist_ok=True)
    outlines = {}
    for project in site["home"]["projects"]:
        for side in ("wide", "tall"):
            path = project["project"] + "/" + project[side]
            if path in outlines:
                continue
            body = subject(path, **TUNE.get(path, {}))
            name = path.replace("/", "-").rsplit(".", 1)[0] + ".webp"
            save_mask(body, name)
            outlines[path] = {"mask": name, "line": outline(body)}
    order, small = row(site)
    photos, sheets = save_sheets(order, small)
    save_light(order, small, 1, "light-across.webp", True)
    save_light(order, small, 6, "blur-across.webp", True)
    save_light(order, small, 1, "light-down.webp", False)
    save_light(order, small, 6, "blur-down.webp", False)
    data = {"outlines": outlines, "row": {"height": ROW, "sheets": sheets, "photos": photos}}
    with open(os.path.join(ROOT, "js/home-data.js"), "w") as f:
        f.write("/* Made by scripts/home.py from the photos: don't edit by hand. */\n")
        f.write("window.HOME_DATA = " + json.dumps(data, separators=(",", ":")) + ";\n")
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f"{len(outlines)} outlines, {len(photos)} photos in the row, images/home/ {total // 1024} KB")


if __name__ == "__main__":
    main()
