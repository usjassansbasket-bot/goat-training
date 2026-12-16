# Génère les icônes PNG de l'appli (fond bleu, éclair stylisé blanc).
from PIL import Image, ImageDraw
import sys
out = sys.argv[1]
ORANGE = (37, 99, 255)  # bleu accent MonSport
def icon(size, maskable=False):
    img = Image.new('RGB', (size, size), ORANGE)
    d = ImageDraw.Draw(img)
    s = size / 512
    pad = 0.18 if maskable else 0
    def P(x, y):
        x = 256 + (x - 256) * (1 - pad * 1.4)
        y = 256 + (y - 256) * (1 - pad * 1.4)
        return (x * s, y * s)
    # « M » dynamique formé de deux pics, comme un tracé de dénivelé
    pts = [P(96, 380), P(176, 150), P(256, 300), P(336, 150), P(416, 380)]
    d.line(pts, fill='white', width=int(56 * s * (1 - pad)), joint='curve')
    r = 28 * s * (1 - pad)
    for (x, y) in (pts[0], pts[-1]):
        d.ellipse([x - r, y - r, x + r, y + r], fill='white')
    return img
for size in (180, 192, 512):
    icon(size).save(f'{out}/icon-{size}.png')
icon(512, True).save(f'{out}/icon-maskable-512.png')
