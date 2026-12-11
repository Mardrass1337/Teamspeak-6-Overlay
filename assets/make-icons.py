# Erzeugt App-Icon (icon.png 512px) und Tray-Icon (tray.png 32px). Nur nötig, wenn man das Icon ändern will.
from PIL import Image, ImageDraw
def draw(size):
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=S * 0.22, fill=(32, 34, 37, 255))
    # grüner Sprech-Ring
    c = S / 2
    r = S * 0.30
    d.ellipse([c - r, c - r, c + r, c + r], fill=(88, 101, 242, 255))
    w = S * 0.055
    r2 = S * 0.37
    d.ellipse([c - r2, c - r2, c + r2, c + r2], outline=(35, 165, 90, 255), width=int(w))
    # Mikrofon
    mw = S * 0.07
    d.rounded_rectangle([c - mw, c - S * 0.15, c + mw, c + S * 0.03], radius=mw, fill=(255, 255, 255, 255))
    d.arc([c - S * 0.12, c - S * 0.10, c + S * 0.12, c + S * 0.12], 0, 180, fill=(255, 255, 255, 255), width=int(S * 0.025))
    d.line([c, c + S * 0.12, c, c + S * 0.17], fill=(255, 255, 255, 255), width=int(S * 0.025))
    return im.resize((size, size), Image.LANCZOS)
draw(512).save("icon.png")
draw(32).save("tray.png")
