"""App icons (home screen, favicon, Android).

  npm run icons                                  built-in mark (ring + sparkle) on black
  npm run icons -- path/to/logo.png              your own image on a white background
  npm run icons -- logo.webp --background black  choose the background colour

Icons made from your image get rounded corners, except the iPhone Home Screen icon
(icon-180) and the Android maskable icon: their systems round those themselves and
would show transparent corners as black.

Also writes mark.png: the logo alone, dark on transparent, for the side menu.
"""
from PIL import Image, ImageDraw, ImageColor
import argparse, math, os

ROOT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons')
S = 1024


def sparkle(d, cx, cy, r, fill):
    pts = []
    for i in range(400):
        t = i / 400 * 2 * math.pi
        x = cx + r * math.copysign(abs(math.cos(t)) ** 3.2, math.cos(t))
        y = cy + r * math.copysign(abs(math.sin(t)) ** 3.2, math.sin(t))
        pts.append((x, y))
    d.polygon(pts, fill=fill)


def builtin(pad):
    im = Image.new('RGBA', (S, S), (0, 0, 0, 255))
    d = ImageDraw.Draw(im)
    scale, c = 1 - pad, S / 2
    r, w = 330 * scale, int(44 * scale)
    d.ellipse([c - r, c - r, c + r, c + r], outline=(255, 255, 255), width=w)
    sparkle(d, c, c, 205 * scale, (255, 255, 255))
    return im


def from_file(path, background):
    src = Image.open(path).convert('RGBA')
    bbox = src.getchannel('A').getbbox() or (0, 0, *src.size)
    src = src.crop(bbox)
    side = max(src.size)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(src, ((side - src.width) // 2, (side - src.height) // 2), src)
    fill = ImageColor.getrgb(background) + (255,)

    def make(scale):
        im = Image.new('RGBA', (S, S), fill)
        inner = int(S * scale)
        art = sq.resize((inner, inner), Image.LANCZOS)
        im.alpha_composite(art, ((S - inner) // 2, (S - inner) // 2))
        return im

    make.source = sq
    return make


def mark_from(sq_or_builtin):
    im = sq_or_builtin.resize((96, 96), Image.LANCZOS)
    alpha = im.getchannel('A')
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.putalpha(alpha)
    out.save(os.path.join(ROOT, 'mark.png'))


def rounded(im, radius=0.225):
    # Supersampled mask for smooth curved corners.
    big = S * 4
    mask = Image.new('L', (big, big), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, big - 1, big - 1], radius=int(big * radius), fill=255)
    out = im.copy()
    out.putalpha(mask.resize((S, S), Image.LANCZOS))
    return out


def save(im, size, name, keep_alpha):
    im = im.resize((size, size), Image.LANCZOS)
    (im if keep_alpha else im.convert('RGB')).save(os.path.join(ROOT, name))


ap = argparse.ArgumentParser()
ap.add_argument('image', nargs='?')
ap.add_argument('--background', default='white')
ap.add_argument('--logo-size', type=float, default=0.62, help='logo width as a share of the icon')
args = ap.parse_args()

os.makedirs(ROOT, exist_ok=True)
if args.image:
    make = from_file(args.image, args.background)
    plain = make(args.logo_size)
    save(plain, 180, 'icon-180.png', False)  # iOS rounds it itself
    save(rounded(plain), 192, 'icon-192.png', True)
    save(rounded(plain), 512, 'icon-512.png', True)
    save(rounded(make(min(0.8, args.logo_size * 1.25))), 32, 'favicon-32.png', True)  # bigger logo reads better tiny
    save(make(args.logo_size * 0.8), 512, 'maskable-512.png', False)  # Android masks it
    mark_from(make.source)
else:
    for size in (180, 192, 512):
        save(builtin(0), size, f'icon-{size}.png', False)
    save(builtin(0.2), 512, 'maskable-512.png', False)
    save(builtin(0), 32, 'favicon-32.png', False)
    m = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(m)
    d.ellipse([182, 182, 842, 842], outline=(0, 0, 0, 255), width=44)
    sparkle(d, S / 2, S / 2, 205, (0, 0, 0, 255))
    mark_from(m)
print('icons written')
