"""Gera os ícones do app Lista de Mercado (carrinho azul + check, fundo escuro)."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops

OUT = Path(sys.argv[1])
S = 4  # supersampling
ACCENT = (59, 130, 246, 255)  # azul (#3B82F6)
ACCENT_LIGHT = (96, 165, 250, 255)  # azul claro (#60A5FA)
DARK = (11, 15, 20, 255)
BG_TOP = (22, 33, 44)
BG_BOTTOM = (8, 11, 15)


def P(pts):
    return [(x * S, y * S) for x, y in pts]


def stroke(d, pts, w, color):
    pts = P(pts)
    d.line(pts, fill=color, width=w * S, joint="curve")
    r = w * S / 2
    for x, y in (pts[0], pts[-1]):
        d.ellipse([x - r, y - r, x + r, y + r], fill=color)


def rounded_polygon(size, pts, radius, color):
    """Polígono com cantos arredondados: polígono encolhido + contorno grosso com juntas redondas."""
    cx = sum(x for x, _ in pts) / len(pts)
    cy = sum(y for _, y in pts) / len(pts)
    inner = []
    for x, y in pts:  # puxa cada vértice ~radius em direção ao centro
        dx, dy = cx - x, cy - y
        n = (dx * dx + dy * dy) ** 0.5
        inner.append((x + dx / n * radius * 1.3, y + dy / n * radius * 1.3))
    layer = Image.new("L", size, 0)
    ld = ImageDraw.Draw(layer)
    ip = P(inner)
    ld.polygon(ip, fill=255)
    ld.line(ip + [ip[0], ip[1]], fill=255, width=int(radius * S * 2), joint="curve")
    r = radius * S
    for x, y in ip:
        ld.ellipse([x - r, y - r, x + r, y + r], fill=255)
    solid = Image.new("RGBA", size, color)
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    out.paste(solid, (0, 0), layer)
    return out


def cart(mono=False):
    """Carrinho num canvas 1024 (supersampled). Retorna RGBA recortado ao conteúdo."""
    size = (1024 * S, 1024 * S)
    green = (255, 255, 255, 255) if mono else ACCENT
    img = Image.new("RGBA", size, (0, 0, 0, 0))

    # cesto
    basket = [(318, 380), (800, 380), (742, 640), (382, 640)]
    img.alpha_composite(rounded_polygon(size, basket, 26, green))
    # brilho no topo do cesto
    if not mono:
        hl = rounded_polygon(size, [(330, 380), (790, 380), (778, 432), (342, 432)], 14, ACCENT_LIGHT)
        mask = rounded_polygon(size, basket, 26, (255, 255, 255, 255)).getchannel("A")
        hl.putalpha(ImageChops.multiply(hl.getchannel("A"), mask))
        img.alpha_composite(hl)

    d = ImageDraw.Draw(img)
    # alça + lateral + base
    stroke(d, [(215, 300), (290, 300), (382, 640), (402, 700), (740, 700)], 52, green)
    # rodas
    for cx in (440, 700):
        r = 52
        d.ellipse(P([(cx - r, 780 - r), (cx + r, 780 + r)]), fill=green)
        if not mono:
            r2 = 20
            d.ellipse(P([(cx - r2, 780 - r2), (cx + r2, 780 + r2)]), fill=DARK)

    # check dentro do cesto
    check = [(456, 505), (535, 578), (680, 440)]
    if mono:
        # recorta o check (transparente) na silhueta
        cut = Image.new("L", size, 0)
        stroke(ImageDraw.Draw(cut), check, 50, 255)
        img.putalpha(ImageChops.subtract(img.getchannel("A"), cut))
    else:
        stroke(d, check, 50, DARK)

    return img.crop(img.getbbox())


def place(content, canvas, width_frac, bg=None, y_offset=0.0):
    """Centraliza o conteúdo (já supersampled) num canvas final do tamanho dado."""
    W = canvas
    big = Image.new("RGBA", (W * S, W * S), (0, 0, 0, 0)) if bg is None else bg.resize((W * S, W * S))
    cw = int(W * S * width_frac)
    ch = int(content.height * cw / content.width)
    c = content.resize((cw, ch), Image.LANCZOS)
    x = (W * S - cw) // 2
    y = (W * S - ch) // 2 + int(y_offset * W * S)
    big.alpha_composite(c, (x, y))
    return big.resize((W, W), Image.LANCZOS)


def background(W, glow=True):
    """Gradiente vertical escuro com brilho azul suave atrás do carrinho."""
    img = Image.new("RGBA", (W, W))
    px = img.load()
    for y in range(W):
        t = y / (W - 1)
        c = tuple(int(BG_TOP[i] * (1 - t) + BG_BOTTOM[i] * t) for i in range(3))
        for x in range(W):
            px[x, y] = (*c, 255)
    if glow:
        g = Image.new("RGBA", (W, W), (0, 0, 0, 0))
        r = W * 0.30
        ImageDraw.Draw(g).ellipse([W / 2 - r, W / 2 - r, W / 2 + r, W / 2 + r], fill=(59, 130, 246, 80))
        g = g.filter(ImageFilter.GaussianBlur(W * 0.12))
        img.alpha_composite(g)
    return img


color = cart()
mono = cart(mono=True)

# Ícone principal (iOS / legado): fundo cheio, o sistema arredonda os cantos
icon = place(color, 1024, 0.62, bg=background(1024), y_offset=0.0)
icon.convert("RGB").save(OUT / "icon.png")

# Android adaptativo: conteúdo dentro da zona segura (círculo central de 66%)
background(512).convert("RGB").save(OUT / "android-icon-background.png")
place(color, 512, 0.50).save(OUT / "android-icon-foreground.png")
place(mono, 432, 0.50).save(OUT / "android-icon-monochrome.png")

# Splash (sobre fundo #0B0F14 definido no app.json) e favicon
place(color, 1024, 0.80).save(OUT / "splash-icon.png")
place(color, 48, 0.78, bg=background(48, glow=False)).save(OUT / "favicon.png")

# Prévia: ícone redondo, squircle e monocromático lado a lado
prev = Image.new("RGBA", (1400, 480), (30, 30, 30, 255))
fg = Image.open(OUT / "android-icon-foreground.png").convert("RGBA")
bgi = Image.open(OUT / "android-icon-background.png").convert("RGBA")
adaptive = bgi.copy(); adaptive.alpha_composite(fg)
adaptive = adaptive.resize((400, 400), Image.LANCZOS)
m = Image.new("L", (400, 400), 0); ImageDraw.Draw(m).ellipse([0, 0, 399, 399], fill=255)
prev.paste(adaptive, (40, 40), m)
m2 = Image.new("L", (400, 400), 0); ImageDraw.Draw(m2).rounded_rectangle([0, 0, 399, 399], 90, fill=255)
prev.paste(icon.resize((400, 400), Image.LANCZOS), (500, 40), m2)
mono_prev = Image.new("RGBA", (400, 400), (60, 70, 80, 255))
mono_prev.alpha_composite(Image.open(OUT / "android-icon-monochrome.png").convert("RGBA").resize((400, 400), Image.LANCZOS))
prev.paste(mono_prev, (960, 40), m)
prev.convert("RGB").save(OUT.parent / "icon-preview.png")
print("ok")
