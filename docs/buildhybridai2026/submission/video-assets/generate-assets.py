"""Regenerate the Lerno submission image assets.

The logo geometry and colours mirror apps/web/src/lib/assets/lerno-logo.svg so the
app, favicon, gallery, video cards and Devpost thumbnail all show the same mark.
Run with: python docs/buildhybridai2026/submission/video-assets/generate-assets.py
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
SUBMISSION = HERE.parent
SHOTS = SUBMISSION / 'screenshots'
FONT_DIR = Path('C:/Users/User/.config/opencode/skills/canvas-design/canvas-fonts')

PAPER = '#F6F6F1'
INK = '#17233A'
RULE = '#D9DCD4'
MUTED = '#35425C'
YELLOW = '#FFD447'
TEAL = '#0F8F7E'
BLUE = '#3A63C8'
WHITE = '#FFFFFF'


def bold(size):
    return ImageFont.truetype(str(FONT_DIR / 'BricolageGrotesque-Bold.ttf'), size)


def regular(size):
    path = FONT_DIR / 'BricolageGrotesque-Regular.ttf'
    return ImageFont.truetype(str(path if path.exists() else FONT_DIR / 'BricolageGrotesque-Bold.ttf'), size)


BLUE_END = '#2563EB'


def hex_rgb(value):
    value = value.lstrip('#')
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


def gradient_tile(size):
    """Mirror the SVG's diagonal blue gradient."""
    start, end = hex_rgb(BLUE), hex_rgb(BLUE_END)
    tile = Image.new('RGB', (size, size))
    pixels = tile.load()
    denom = max(1, 2 * (size - 1))
    for yy in range(size):
        for xx in range(size):
            t = (xx + yy) / denom
            pixels[xx, yy] = tuple(round(a + (b - a) * t) for a, b in zip(start, end))
    return tile


def draw_logo(im, x, y, size=64):
    """Draw the canonical blue L monogram, scaled to `size`."""
    s = size / 200
    tile = gradient_tile(size)
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, size - 1, size - 1), radius=round(48 * s), fill=255
    )
    im.paste(tile, (x, y), mask)

    overlay = Image.new('RGBA', im.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    width = max(1, round(28 * s))
    radius = 14 * s
    back = [(x + 93*s, y + 38*s), (x + 93*s, y + 119*s), (x + 154*s, y + 119*s)]
    front = [(x + 77*s, y + 54*s), (x + 77*s, y + 135*s), (x + 130*s, y + 135*s)]
    od.line(back, fill=(255, 255, 255, 89), width=width)
    od.line(front, fill=(255, 255, 255, 255), width=width)
    for cx, cy in back:
        od.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=(255, 255, 255, 89))
    for cx, cy in front:
        od.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=(255, 255, 255, 255))
    im.paste(Image.alpha_composite(im.convert('RGBA'), overlay).convert('RGB'), (0, 0))

    d = ImageDraw.Draw(im)
    dot = 13 * s
    d.ellipse((x + 150*s - dot, y + 135*s - dot, x + 150*s + dot, y + 135*s + dot), fill=YELLOW)


def header(im, label, wordmark_x=226, label_right=1780, label_y=112):
    draw_logo(im, 140, 96, 64)
    d = ImageDraw.Draw(im)
    d.text((wordmark_x, 104), 'Lerno', font=bold(34), fill=INK)
    d.text((label_right, label_y), label, font=regular(20), fill=MUTED, anchor='ra')


def ruled(draw, ys, x0=140, x1=1780):
    for y in ys:
        draw.line((x0, y, x1, y), fill=RULE, width=1)


def chip(draw, x, y, text, color, font):
    width = int(draw.textlength(text, font=font)) + 34
    height = 44
    draw.rounded_rectangle((x, y, x + width, y + height), radius=22, fill=color)
    draw.text((x + width / 2, y + height / 2), text, font=font, fill=WHITE, anchor='mm')
    return width


def highlight(draw, x, y, text, font, pad=8, height=None):
    width = draw.textlength(text, font=font)
    height = height or int(font.size * 0.8)
    draw.rectangle((x - pad, y, x + width + pad, y + height), fill=YELLOW)


def make_title_card():
    im = Image.new('RGB', (1920, 1080), PAPER)
    d = ImageDraw.Draw(im)
    header(im, 'Firebase Hybrid AI Hackathon 2026')
    ruled(d, [210, 268, 950])

    font = bold(104)
    d.text((140, 330), 'Study keeps going', font=font, fill=INK)
    prefix = 'when the '
    d.text((140, 470), prefix, font=font, fill=INK)
    px = 140 + d.textlength(prefix, font=font)
    highlight(d, px, 566, "signal doesn't.", font, height=84)
    d.text((px, 470), "signal doesn't.", font=font, fill=INK)

    d.text(
        (140, 650),
        'Notes to flashcards and exam feedback. Private work on-device; deeper answers in the cloud.',
        font=regular(34),
        fill=MUTED,
    )

    w1 = chip(d, 140, 800, 'ON_DEVICE', TEAL, bold(24))
    d.line((140 + w1 + 20, 822, 140 + w1 + 110, 822), fill=INK, width=3)
    chip(d, 140 + w1 + 130, 800, 'IN_CLOUD', BLUE, bold(24))
    d.text((140, 866), 'Every answer shows where it ran.', font=regular(26), fill=MUTED)
    d.text((140, 1010), 'lerno.mudiageo.tech   ·   github.com/mudiageo/lerno', font=regular(22), fill=MUTED)

    out = HERE / 'title-card.png'
    im.save(out)
    print(out.name, im.size)


def make_end_card():
    im = Image.new('RGB', (1920, 1080), PAPER)
    d = ImageDraw.Draw(im)
    header(im, 'Lerno · Apache-2.0')
    ruled(d, [210, 268, 950])
    d.line((960, 300, 960, 900), fill=RULE, width=2)

    font = bold(84)
    d.text((140, 350), 'No account needed', font=font, fill=INK)
    d.text((140, 460), 'to try it.', font=font, fill=INK)
    highlight(d, 140, 548, 'try it.', font, pad=8, height=64)
    d.text((140, 460), 'to try it.', font=font, fill=INK)

    d.text((140, 650), 'Open /hybrid, or sign in to review saved results.', font=regular(34), fill=MUTED)
    d.text((140, 740), 'lerno.mudiageo.tech', font=bold(52), fill=INK)
    d.text((140, 820), 'github.com/mudiageo/lerno', font=regular(34), fill=MUTED)
    d.text((140, 872), 'Apache-2.0 · Web/Chrome', font=regular(26), fill=MUTED)

    d.text((1040, 360), 'PRIVATE FIRST', font=bold(30), fill=TEAL)
    d.text((1040, 430), 'CLOUD WHEN NEEDED', font=bold(30), fill=BLUE)
    d.text((1040, 520), 'Source labels on every result.', font=regular(28), fill=MUTED)
    d.text((1040, 570), 'Review before anything saves.', font=regular(28), fill=MUTED)

    w1 = chip(d, 1040, 700, 'ON_DEVICE', TEAL, bold(24))
    d.line((1040 + w1 + 20, 722, 1040 + w1 + 100, 722), fill=INK, width=3)
    chip(d, 1040 + w1 + 120, 700, 'IN_CLOUD', BLUE, bold(24))

    out = HERE / 'end-card.png'
    im.save(out)
    print(out.name, im.size)


def make_thumbnail():
    im = Image.new('RGB', (1200, 800), PAPER)
    d = ImageDraw.Draw(im)
    draw_logo(im, 72, 56, 64)
    d.text((154, 64), 'Lerno', font=bold(32), fill=INK)
    d.text((1128, 72), 'Firebase Hybrid AI Hackathon 2026', font=regular(18), fill=MUTED, anchor='ra')
    for y in (176, 660):
        d.line((72, y, 1128, y), fill=RULE, width=1)

    font = bold(72)
    d.text((72, 250), 'Study keeps going.', font=font, fill=INK)
    prefix = 'Study '
    px = 72 + d.textlength(prefix, font=font)
    highlight(d, px, 380, 'going.', font, height=58)
    d.text((px, 250), 'going.', font=font, fill=INK)
    d.text((72, 250), prefix, font=font, fill=INK)

    d.text((72, 450), 'On-device first. Cloud when needed. Always labelled.', font=regular(28), fill=MUTED)

    w1 = chip(d, 72, 540, 'ON_DEVICE', TEAL, bold(22))
    d.line((72 + w1 + 18, 562, 72 + w1 + 96, 562), fill=INK, width=3)
    chip(d, 72 + w1 + 116, 540, 'IN_CLOUD', BLUE, bold(22))

    d.text((72, 720), 'lerno.mudiageo.tech   ·   github.com/mudiageo/lerno', font=regular(20), fill=MUTED)

    out = SUBMISSION / 'lerno-thumbnail.jpg'
    im.save(out, quality=92)
    print(out.name, im.size)


def make_contact_sheet():
    items = [
        ('01-landing', '0:00  Opening / new landing'),
        ('02-hybrid-public', '0:15  Public /hybrid + capability'),
        ('03-revision-pack', '0:30  Revision Pack'),
        ('04-private-pass', '1:15  Private Pass'),
        ('05-instant-enhanced', '1:30  Instant + Enhanced'),
        ('06-snap-and-mark', '2:05  Snap-and-Mark'),
        ('07-curriculum', '1:50  Curriculum Bootstrap'),
        ('08-app-feed', '2:15  Signed-in app feed'),
        ('09-ai-tools', '2:20  Signed-in AI Tools'),
        ('10-ai-history', '2:25  History + filters'),
        ('11-courses', '2:30  Courses'),
        ('12-hybrid-signed-in', '2:35  Hybrid signed in'),
    ]
    thumb_w, thumb_h, label_h, gap = 384, 256, 42, 12
    cols, rows = 3, 4
    width = cols * thumb_w + (cols + 1) * gap
    height = rows * (thumb_h + label_h) + (rows + 1) * gap
    sheet = Image.new('RGB', (width, height), PAPER)
    d = ImageDraw.Draw(sheet)
    font = regular(17)
    small = regular(13)

    for index, (name, label) in enumerate(items):
        col, row = index % cols, index // cols
        x = gap + col * (thumb_w + gap)
        y = gap + row * (thumb_h + label_h + gap)
        image = Image.open(SHOTS / f'{name}.jpg').convert('RGB').resize((thumb_w, thumb_h))
        sheet.paste(image, (x, y))
        d.rectangle((x, y + thumb_h, x + thumb_w, y + thumb_h + label_h), fill=BLUE)
        d.text((x + 10, y + thumb_h + 5), label, fill=PAPER, font=font)
        d.text((x + thumb_w - 10, y + thumb_h + 6), f'{index + 1:02d}', fill=WHITE, font=small, anchor='ra')

    out = SUBMISSION / 'video-storyboard.jpg'
    sheet.save(out, quality=90)
    print(out.name, sheet.size)


if __name__ == '__main__':
    make_title_card()
    make_end_card()
    make_thumbnail()
    make_contact_sheet()
