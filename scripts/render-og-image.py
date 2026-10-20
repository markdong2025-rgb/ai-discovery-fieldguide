"""Render public/og-image.png at 1200×630.

Share-card copy sells clarity and verifiable fixes. It must not claim an AI
mention, citation, or recommendation.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

WIDTH = 1200
HEIGHT = 630
OUT = Path(__file__).resolve().parents[1] / "public" / "og-image.png"

BG = (247, 246, 243)
CARD = (255, 255, 255)
INK = (32, 36, 40)
PRIMARY = (31, 107, 86)
MUTED = (90, 96, 102)
RULE = (214, 210, 202)

EYEBROW = "PRODUCT CLARITY AUDIT"
HEADLINE = "Public-page evidence."
SELL = "Actionable fixes you can verify."

INTER_SEMI = "/usr/share/fonts/truetype/macos/Inter-SemiBold.ttf"
INTER_REG = "/usr/share/fonts/truetype/macos/Inter-Regular.ttf"
MONO = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Medium.ttf"


def main() -> None:
    image = Image.new("RGB", (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, 16, HEIGHT), fill=PRIMARY)

    eyebrow = ImageFont.truetype(MONO, 22)
    headline = ImageFont.truetype(INTER_SEMI, 64)
    sell = ImageFont.truetype(INTER_SEMI, 40)
    card_font = ImageFont.truetype(INTER_REG, 24)

    x = 72
    draw.text((x, 118), EYEBROW, font=eyebrow, fill=PRIMARY)
    draw.text((x, 176), HEADLINE, font=headline, fill=INK)
    draw.text((x, 268), SELL, font=sell, fill=INK)

    cards = (
        (72, "Public pages"),
        (444, "Fixes you can check"),
        (816, "Not mention monitoring"),
    )
    card_width = 352
    for left, label in cards:
        draw.rounded_rectangle(
            (left, 400, left + card_width, 512),
            radius=20,
            fill=CARD,
            outline=RULE,
            width=2,
        )
        draw.rectangle((left, 420, left + 8, 492), fill=PRIMARY)
        draw.text((left + 36, 438), label, font=card_font, fill=INK)

    checks = (
        (EYEBROW, eyebrow, 1040),
        (HEADLINE, headline, 1040),
        (SELL, sell, 1040),
        *[(label, card_font, 290) for _, label in cards],
    )
    for label, font, limit in checks:
        box = draw.textbbox((0, 0), label, font=font)
        width = box[2] - box[0]
        if width > limit:
            raise SystemExit(f"text too wide ({width}px, limit {limit}): {label}")

    image.save(OUT, "PNG")
    print(f"wrote {OUT} {image.size}")


if __name__ == "__main__":
    main()
