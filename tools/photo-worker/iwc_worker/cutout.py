"""Food's tile pictures (D-259): the product alone on a transparent 3 : 4 frame, with its own soft shadow, so the tile's
colour is the page's and never baked in. Every product stands in the same area of the frame (AREA) with the same margins
around it: it is as large as that area allows and in its middle. Only tiles show it; the product's page keeps its photos.

  the shop's own  a photo that came with a transparent backdrop keeps that outline, which is exact
  cut             the outline is BiRefNet's (pipeline.py), on the GPU, held against the photo (check)
  whole           nothing to cut (a close-up of pasta, a pack filling its photo): the photo itself, its corners rounded,
                  in the same area

The colours of the product are never touched; only the half-covered pixels of its outline take the colour of the
product beside them, so no white or dark line of the old backdrop shows on the tile."""

import cv2
import numpy as np
from PIL import Image

from .refresh import flat

W, H = 1200, 1600                 # the frame, 3 : 4 like every tile; a smaller photo gets a smaller frame, never enlarged
MARGIN = 0.09                     # beside and under the product, a share of the frame's width: the same on all three sides
TOP = 0.18                        # above it, twice that: the heart's place
# the product's area: left, top, right, bottom, shares of the frame's width and height
AREA = (MARGIN, TOP * W / H, 1 - MARGIN, 1 - MARGIN * W / H)
SHADOW = (96, 54, 22)             # the tiles' warm brown (globals.css .under), 28 %
SHADOW_ALPHA = 0.28
PLAIN, PLAIN_COLOUR = 0.60, 0.97  # of the border in one colour (white; any other): the backdrop is known
MISSING = 0.01                    # of the product lost before it is filled in
EXTRA, FILLED, EDGE = 0.30, 0.25, 0.12
SCENE_SHARE, SCENE_EDGE = 0.33, 0.03


def own_alpha(img: Image.Image) -> np.ndarray | None:
    """The photo's own transparency (0..1) when it really has a cut-out backdrop."""
    if img.mode not in ("RGBA", "LA", "PA") and "transparency" not in img.info:
        return None
    a = np.array(img.convert("RGBA"))[..., 3].astype(np.float32) / 255
    return a if (a < 0.05).mean() > 0.04 else None


def _clean(mask: np.ndarray) -> np.ndarray:
    """Firm inside and outside, soft only at the outline; loose specks go, a second pack or a bowl stays."""
    m = np.clip((mask - 0.12) / 0.76, 0, 1).astype(np.float32)
    n, labels, stats, _ = cv2.connectedComponentsWithStats((m > 0.5).astype(np.uint8), connectivity=8)
    if n <= 1:
        return m * 0
    area = stats[1:, cv2.CC_STAT_AREA]
    keep = np.isin(labels, 1 + np.where(area >= 0.01 * area.max())[0]).astype(np.uint8)
    return m * cv2.dilate(keep, np.ones((5, 5), np.uint8))


def _edge_colour(rgb: np.ndarray, m: np.ndarray) -> np.ndarray:
    """The outline's half-covered pixels in the colour of the product beside them."""
    x = rgb.astype(np.float32)
    sure = (cv2.erode(m, np.ones((3, 3), np.uint8)) > 0.97).astype(np.float32)
    out, filled = x.copy(), sure.copy()
    for sigma in (1.5, 4.0):
        weight = cv2.GaussianBlur(filled, (0, 0), sigma)
        near = cv2.GaussianBlur(out * filled[..., None], (0, 0), sigma) / np.maximum(weight, 1e-4)[..., None]
        take = (filled < 0.5) & (weight > 0.02)
        out[take] = near[take]
        filled[take] = 1
    return np.where(((m > 0) & (sure < 0.5) & (m < 0.97))[..., None], out, x)


def _backdrop(rgb: np.ndarray) -> tuple[np.ndarray, float, np.ndarray]:
    """How far each pixel is from the photo's own backdrop, and how much of its border is that backdrop (1 = plain),
    and the backdrop. It is one colour, or one per row: the refresh's paper (refresh.py) gets darker downwards."""
    x = rgb.astype(np.float32)
    h, w = x.shape[:2]
    k = max(2, int(0.012 * min(h, w)))
    rows = np.median(np.concatenate([x[:, :k], x[:, -k:]], 1), 1)
    rows = cv2.GaussianBlur(rows[:, None, :], (1, 31), 0)
    ring = np.concatenate([x[:k].reshape(-1, 3), x[-k:].reshape(-1, 3), x[:, :k].reshape(-1, 3), x[:, -k:].reshape(-1, 3)])
    keys = (ring // 8).astype(np.int32) @ np.array([1024, 32, 1])
    common = ring[keys == np.bincount(keys).argmax()].mean(0)
    best, plain, colour = None, -1.0, None
    for back in (rows, common[None, None, :]):
        d = np.abs(x - back).max(2)
        share = float((np.concatenate([d[:k].ravel(), d[-k:].ravel(), d[:, :k].ravel(), d[:, -k:].ravel()]) < 10).mean())
        if share > plain:
            best, plain, colour = d, share, back
    return best, plain, colour


def _outside(like: np.ndarray) -> np.ndarray:
    """The part of `like` joined to the photo's border."""
    _, labels = cv2.connectedComponents(like.astype(np.uint8), connectivity=4)
    border = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    return np.isin(labels, border[border > 0])


def _panel(rgb: np.ndarray) -> tuple[int, int, int, int] | None:
    """The shop's own photo inside a frame the refresh made (`fit`: whole on paper, 0.94 or 0.90 of it, in the middle)."""
    h, w = rgb.shape[:2]
    if abs(w / h - 0.75) > 0.01:
        return None
    d, plain, _ = _backdrop(rgb)
    if plain < 0.95:
        return None
    on = d > 10
    xs, ys = np.where(on.mean(0) > 0.25)[0], np.where(on.mean(1) > 0.45)[0]
    if len(xs) < 9 or len(ys) < 9:
        return None
    x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    share = max((x1 - x0) / w, (y1 - y0) / h)
    middle = abs((y0 + y1) / 2 / h - 0.5) < 0.004 and abs((x0 + x1) / 2 / w - 0.5) < 0.004
    if not middle or min(abs(share - 0.94), abs(share - 0.90)) > 0.008 or on[y0:y1, x0:x1].mean() < 0.93:
        return None
    r = round(0.02 * min(x1 - x0, y1 - y0))  # inside its rounded corners
    return x0 + r, y0 + r, x1 - r, y1 - r


def _shadow(rgb: np.ndarray, back: np.ndarray) -> np.ndarray:
    """The backdrop darkened softly, as under a pack: its own colour, less light, and no edge in it."""
    x = cv2.GaussianBlur(rgb.astype(np.float32), (0, 0), 1.0)
    part = x / np.maximum(back, 1)
    light = x.mean(2)
    steep = np.hypot(cv2.Sobel(light, cv2.CV_32F, 1, 0), cv2.Sobel(light, cv2.CV_32F, 0, 1)) / 8
    return (part.max(2) - part.min(2) < 0.06) & (part.mean(2) > 0.5) & (steep < 2.5)


def check(rgb: np.ndarray, m: np.ndarray) -> tuple[np.ndarray, dict]:
    """The outline held against the photo itself. On a plain backdrop whatever is not backdrop is the product, so a bite
    out of a pack is seen, and filled; backdrop kept as product is seen too. On any other photo only a look can tell."""
    d, plain, back = _backdrop(rgb)
    # a coloured backdrop is seldom one colour all over (a glow, a pattern): it has to be nearly all of the border
    known = plain >= (PLAIN if back.min() > 232 else PLAIN_COLOUR)
    found = {"plain": round(plain, 3), "known": bool(known), "missing": 0.0, "extra": 0.0, "filled": 0.0}
    if not known:
        return m, found
    five = np.ones((5, 5), np.uint8)
    soft = _shadow(rgb, back)

    # backdrop kept as product and running off the photo: a reflection, a white floor
    kept = _outside((d < 10) & (m > 0.5))
    if 0 < kept.sum() < 0.25 * (m > 0.5).sum():
        m = _clean(m * (1 - cv2.dilate(kept.astype(np.uint8), five)))
    area = max(1, int((m > 0.5).sum()))

    # what is not backdrop, joined to the outline: a pack's missing part is, a caption printed beside the pack is not
    solid = cv2.morphologyEx((~_outside((d < 14) | soft)).astype(np.uint8), cv2.MORPH_OPEN, five)
    _, parts = cv2.connectedComponents(solid, connectivity=4)
    ours = np.unique(parts[(m > 0.5) & (solid > 0)])
    solid = np.isin(parts, ours[ours > 0])
    lost = solid & (d > 35) & (m < 0.5)
    found["missing"] = round(float(cv2.erode(lost.astype(np.uint8), five).sum()) / area, 4)
    if found["missing"] > MISSING:
        m = _clean(np.maximum(m, cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 0.8)))
        found["filled"] = round(float((m > 0.5).sum()) / area - 1, 3)
    left = _outside(d < 5) & (m > 0.5)
    found["extra"] = round(float(cv2.erode(left.astype(np.uint8), five).sum()) / area, 4)
    return m, found


def measure(m: np.ndarray) -> dict:
    """What tells an outline from a photo with nothing to cut."""
    on = m > 0.5
    ys, xs = np.where(on)
    if len(xs) == 0:
        return {"share": 0.0, "edge": 1.0, "box": 0.0}
    border = np.concatenate([on[0], on[-1], on[:, 0], on[:, -1]])
    box = (ys.max() - ys.min() + 1) * (xs.max() - xs.min() + 1)
    return {"share": round(float(on.mean()), 3),            # of the photo
            "edge": round(float(border.mean()), 3),         # the photo's edge it touches: a bowl running off it
            "box": round(float(on.sum() / box), 3)}         # 1 = a plain rectangle


def frame(rgb: np.ndarray, m: np.ndarray) -> Image.Image:
    """The product and its shadow on the transparent 3 : 4 frame, filling its area one way and in the middle the other."""
    ys, xs = np.where(m > 0.5)  # its solid part: a faint edge must not shift it
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    m = m.copy()
    m[: max(0, y0 - 2)] = m[y1 + 2:] = 0
    m[:, : max(0, x0 - 2)] = m[:, x1 + 2:] = 0
    crop = np.dstack([_edge_colour(rgb, m)[y0:y1, x0:x1], m[y0:y1, x0:x1] * 255])
    ch, cw = crop.shape[:2]
    left, top, right, bottom = AREA
    # a small photo makes a smaller frame, never a larger product; its place in the frame is the same
    h = min(H, int(np.ceil(max(ch / (bottom - top), cw / ((right - left) * W / H)))))
    w = round(h * W / H)
    aw, ah = (right - left) * w, (bottom - top) * h
    scale = min(aw / cw, ah / ch)
    pw, ph = max(1, round(cw * scale)), max(1, round(ch * scale))
    product = Image.fromarray(np.clip(crop, 0, 255).astype(np.uint8), "RGBA").resize((pw, ph), Image.LANCZOS)
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    layer.paste(product, (round(left * w + (aw - pw) / 2), round(top * h + (ah - ph) / 2)))
    a = np.array(layer)[..., 3].astype(np.float32) / 255
    # the tile's drop shadow (0 5px 6px at about 150 px wide), part of the picture so no page has to draw it
    s = cv2.GaussianBlur(a, (0, 0), w * 0.021)
    down = round(w * 0.034)
    s = np.vstack([np.zeros((down, w), np.float32), s[:-down]]) * SHADOW_ALPHA
    shadow = np.dstack([np.full((h, w), c, np.uint8) for c in SHADOW] + [np.round(s * 255).astype(np.uint8)])
    return Image.alpha_composite(Image.fromarray(shadow, "RGBA"), layer)


def whole(rgb: np.ndarray) -> Image.Image:
    """The whole photo in the product's area, its corners rounded: for one with nothing to cut, or cut wrong."""
    h, w = rgb.shape[:2]
    r = max(2, round(0.045 * min(h, w)))
    m = np.zeros((h * 2, w * 2), np.uint8)
    cv2.rectangle(m, (2 * r, 0), (2 * (w - r), 2 * h), 255, -1)
    cv2.rectangle(m, (0, 2 * r), (2 * w, 2 * (h - r)), 255, -1)
    for x, y in ((r, r), (w - r, r), (r, h - r), (w - r, h - r)):
        cv2.circle(m, (2 * x, 2 * y), 2 * r, 255, -1)
    return frame(rgb, cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255)


def cut(img: Image.Image, mask_of) -> tuple[Image.Image, dict, Image.Image]:
    """The tile picture, what was found, and the whole photo in the same place, for a cut-out turned down. `pass`: safe
    without a look. `mask_of(rgb image)` is the model's outline, 0..1."""
    own = own_alpha(img)
    if own is not None:
        m = _clean(own)
        found = measure(m)
        if found["box"] < 0.985 and found["share"] > 0.02:
            return (frame(np.array(img.convert("RGBA"))[..., :3], m), {**found, "way": "own", "pass": True},
                    whole(np.array(flat(img))))
    photo = flat(img)
    mask = mask_of(photo)
    inside = _panel(np.array(photo))
    if inside:
        x0, y0, x1, y1 = inside
        if (mask[y0:y1, x0:x1] > 0.5).mean() > 0.85:
            inside = None  # not a photo in a frame: a pack that fills it, whose inside is only what is printed on it
        else:
            photo = photo.crop(inside)
            mask = mask_of(photo)
    rgb = np.array(photo)
    m, seen = check(rgb, _clean(mask))
    found = {**measure(m), **seen, "way": "panel" if inside else "cut"}
    if found["share"] < 0.02 or found["share"] > 0.97 or found["edge"] > 0.45:
        return whole(rgb), {**found, "way": "whole", "pass": True}, whole(rgb)
    # safe without a look (600 live foods looked at one by one, 2026-12-31). On a plain backdrop: nothing much added, and
    # little of the backdrop's colour in it (a white pack has some). On any other: a product of a good size, clear of the
    # photo's edge; else the photo may be a pack all over, and the cut-out a bowl or a face printed on it
    plain = found["edge"] <= EDGE and seen["extra"] <= EXTRA and seen["filled"] <= FILLED
    ok = plain if seen["known"] else found["edge"] <= SCENE_EDGE and found["share"] >= SCENE_SHARE
    return frame(rgb, m), {**found, "pass": bool(ok)}, whole(rgb)
