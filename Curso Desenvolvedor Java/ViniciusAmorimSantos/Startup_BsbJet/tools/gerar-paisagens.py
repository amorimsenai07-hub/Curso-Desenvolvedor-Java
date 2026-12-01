#!/usr/bin/env python3
"""Gera as paisagens ilustradas de Brasília em assets/paisagens/*.svg
Uso: python3 tools/gerar-paisagens.py   (só biblioteca padrão)
Cada cena é um SVG 800x1000 com céu em gradiente, silhuetas em camadas,
reflexos e grão de filme. Edite as cores no topo de cada função."""
import math, random, os

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'paisagens')
os.makedirs(OUT, exist_ok=True)

W, H = 800, 1000


def lin(id_, stops, x2=0, y2=1):
    s = ''
    for t in stops:
        o, c = t[0], t[1]
        a = f' stop-opacity="{t[2]}"' if len(t) > 2 else ''
        s += f'<stop offset="{o}" stop-color="{c}"{a}/>'
    return f'<linearGradient id="{id_}" x1="0" y1="0" x2="{x2}" y2="{y2}">{s}</linearGradient>'


def rad(id_, stops):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
    return f'<radialGradient id="{id_}">{s}</radialGradient>'


COMMON = '''
<filter id="blur8"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="blur3"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="blur14"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/></filter>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
<g id="rider" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="-22" cy="-8" r="7" fill="currentColor" stroke="none"/><circle cx="24" cy="-8" r="7" fill="currentColor" stroke="none"/>
  <path d="M-22 -13H22" stroke-width="5"/><path d="M24 -13 19 -62" stroke-width="4"/><path d="M15 -63 24 -61" stroke-width="3.5"/>
  <path d="M-13 -14-8 -39M-3 -14-6 -39" stroke-width="5"/><path d="M-7 -39 2 -64" stroke-width="7"/><path d="M2 -62 18 -60" stroke-width="3.5"/>
  <circle cx="5" cy="-74" r="6.8" fill="currentColor" stroke="none"/>
</g>
'''
FINISH = '<rect width="800" height="1000" filter="url(#grain)" opacity=".35" style="mix-blend-mode:overlay"/><rect width="800" height="1000" fill="url(#vig)"/>'


def svg(title, defs, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="{title}">'
            f'<defs>{COMMON}{defs}</defs>{body}{FINISH}</svg>')


def rider(x, y, s, color, glow=None, flip=1):
    g = ''
    if glow:
        g = (f'<g transform="translate({x} {y}) scale({s*flip} {s})"><circle cx="26" cy="-34" r="38" fill="url(#headglow)"/>'
             f'<path d="M26 -34 190 -8V-62Z" fill="url(#beam)"/></g>')
    return g + f'<use href="#rider" transform="translate({x} {y}) scale({s*flip} {s})" color="{color}"/>'


HEAD = rad('headglow', [(0, '#ffd36b', .9), (1, '#ffd36b', 0)]) + \
    '<linearGradient id="beam" x1="0" x2="1"><stop offset="0" stop-color="#ffd36b" stop-opacity=".5"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></linearGradient>'


def streaks(rng, n, y0, y1, color, op, wmin=160, wmax=420):
    out = ''
    for _ in range(n):
        cx, cy = rng.uniform(-50, 850), rng.uniform(y0, y1)
        rx, ry = rng.uniform(wmin, wmax), rng.uniform(5, 14)
        out += f'<ellipse cx="{cx:.0f}" cy="{cy:.0f}" rx="{rx:.0f}" ry="{ry:.0f}" fill="{color}" opacity="{op*rng.uniform(.5,1):.2f}"/>'
    return f'<g filter="url(#blur8)">{out}</g>'


def stars(rng, n, ymax):
    return ''.join(f'<circle cx="{rng.uniform(0,800):.0f}" cy="{rng.uniform(0,ymax):.0f}" r="{rng.uniform(.5,1.4):.1f}" fill="#fff" opacity="{rng.uniform(.3,.9):.2f}"/>' for _ in range(n))


def ripples(rng, y0, y1, n, color='#fff', op=.18):
    out = ''
    for _ in range(n):
        y = rng.uniform(y0, y1)
        k = (y - y0) / (y1 - y0)
        l = 20 + k * 90 * rng.random()
        x = rng.uniform(0, 800)
        out += f'<rect x="{x:.0f}" y="{y:.0f}" width="{l:.0f}" height="{1+k*1.5:.1f}" fill="{color}" opacity="{op*rng.uniform(.4,1):.2f}"/>'
    return out


def palm(x, y, h, lean, color):
    tx, ty = x + lean, y - h
    out = f'<path d="M{x-4} {y} Q{x+lean*.2} {y-h*.5} {tx-1.5} {ty} L{tx+1.5} {ty} Q{x+lean*.2+4} {y-h*.5} {x+4} {y}Z" fill="{color}"/>'
    for a in range(-80, 100, 24):
        r = math.radians(a - 90)
        L = h * .34
        ex, ey = tx + math.cos(r) * L, ty + math.sin(r) * L * .55 + L * .35 * abs(math.cos(r))
        cx, cy = tx + math.cos(r) * L * .55, ty + math.sin(r) * L * .6 - 8
        out += f'<path d="M{tx} {ty} Q{cx:.0f} {cy:.0f} {ex:.0f} {ey:.0f}" stroke="{color}" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
    return out


def ipe(x, y, s, seed, trunk='#2a1f1c', light='#ffcf3f', mid='#ffb81c', dark='#e39a0b'):
    rng = random.Random(seed)
    out = f'<g transform="translate({x} {y}) scale({s})">'
    out += f'<path d="M-9 0 Q-6 -90 -18 -170 L-6 -165 Q4 -100 9 0Z" fill="{trunk}"/>'
    out += f'<path d="M-12 -150 Q-60 -190 -95 -215 M-8 -150 Q20 -200 70 -230 M-10 -120 Q-50 -140 -80 -150 M0 -130 Q45 -150 85 -140" stroke="{trunk}" stroke-width="6" fill="none" stroke-linecap="round"/>'
    blobs = ''
    for i in range(70):
        a = rng.uniform(0, 6.28)
        r = rng.uniform(0, 1) ** .6
        bx, by = math.cos(a) * 120 * r, -225 + math.sin(a) * 70 * r - (20 if a > 3.14 else 0) * 0
        rr = rng.uniform(16, 32)
        c = rng.choice([light, mid, mid, dark])
        blobs += f'<circle cx="{bx:.0f}" cy="{by:.0f}" r="{rr:.0f}" fill="{c}" opacity="{rng.uniform(.8,1):.2f}"/>'
    out += blobs + '</g>'
    return out


# ------------------------------------------------------------------ 1. CONGRESSO
def congresso():
    rng = random.Random(1)
    hor = 690
    defs = (lin('sky', [(0, '#0e1740'), (.4, '#3a2f7a'), (.72, '#d4684f'), (1, '#ffc468')]) +
            lin('water', [(0, '#c46a52'), (.25, '#4a3470'), (1, '#0a0f2c')]) +
            rad('sunglow', [(0, '#ffd27a', .95), (.35, '#ff9b52', .45), (1, '#ff7a4a', 0)]) + HEAD +
            lin('tw', [(0, '#0b1030'), (1, '#1a1c48')], 1, 0))
    cong = ('<g id="cong" fill="#0a0f2e">'
            '<rect x="105" y="676" width="590" height="16"/><rect x="60" y="690" width="680" height="6"/>'
            '<rect x="372" y="318" width="26" height="372"/><rect x="402" y="318" width="26" height="372"/>'
            '<rect x="372" y="430" width="56" height="7"/><rect x="372" y="560" width="56" height="7"/>'
            '<path d="M130 676A92 92 0 0 1 314 676Z"/><path d="M486 586A92 92 0 0 0 670 586Z"/>'
            '<rect x="480" y="582" width="196" height="8"/></g>')
    defs += cong
    wins = ''.join(f'<rect x="{x}" y="{y}" width="3" height="5" fill="#ffd27a" opacity="{rng.uniform(.4,.95):.2f}"/>'
                   for x in (378, 386, 408, 416, 424) for y in range(340, 680, 17) if rng.random() > .35)
    blocks = ''
    x = -10
    while x < 820:
        h = rng.randint(14, 26)
        blocks += f'<rect x="{x}" y="{hor-h}" width="30" height="{h+2}" fill="#2a2460"/>'
        x += 34
    body = (
        f'<rect width="800" height="{hor}" fill="url(#sky)"/>' + stars(rng, 60, 300) +
        f'<circle cx="520" cy="{hor}" r="340" fill="url(#sunglow)"/>'
        f'<circle cx="520" cy="{hor-26}" r="62" fill="#ffe3a0"/>' +
        streaks(rng, 10, 120, 560, '#ffb08a', .5) + streaks(rng, 6, 420, 640, '#ffd9a0', .45, 200, 380) +
        f'<g opacity=".9">{blocks}</g>'
        f'<use href="#cong"/><g>{wins}</g>'
        # espelho d'água
        f'<rect y="{hor}" width="800" height="{H-hor}" fill="url(#water)"/>'
        f'<g opacity=".4" filter="url(#blur3)"><use href="#cong" transform="translate(0 {hor*2}) scale(1 -1)"/></g>'
        f'<rect x="470" y="{hor}" width="100" height="200" fill="url(#sunglow)" opacity=".35" filter="url(#blur14)"/>' +
        ripples(rng, hor + 4, 880, 90, '#ffd9a0', .3) +
        # calçada
        f'<path d="M0 880 L800 880 L800 1000 L0 1000Z" fill="#0a0e26"/><rect y="880" width="800" height="3" fill="#ffb81c" opacity=".8"/>'
        + rider(150, 960, 1.15, '#05081c', True) + rider(560, 940, .8, '#05081c', True))
    return svg('Congresso Nacional ao entardecer, refletido no espelho d\'água', HEAD + defs, body)


# ------------------------------------------------------------------ 2. CATEDRAL
def catedral():
    rng = random.Random(2)
    hor = 790
    cx = 400
    defs = (lin('sky', [(0, '#050b22'), (.5, '#143a96'), (.86, '#6a7fd0'), (1, '#f0a15e')]) +
            lin('glass', [(0, '#ffe2a8', .85), (1, '#ffb45a', .35)]) +
            lin('floor', [(0, '#1a2d6e'), (1, '#050a1e')]) +
            rad('moon', [(0, '#fff6dc', .8), (1, '#fff6dc', 0)]) + HEAD)
    ribs = ''
    for i in range(16):
        f = i / 15 * 2 - 1
        ribs += f'<path d="M{cx+f*170:.0f} {hor} Q{cx+f*30:.0f} {hor-210} {cx+f*100:.0f} 430" />'
    crown = (f'<g id="cat">'
             f'<path d="M{cx-170} {hor} Q{cx-30} {hor-210} {cx-100} 430 L{cx+100} 430 Q{cx+30} {hor-210} {cx+170} {hor}Z" fill="url(#glass)"/>'
             f'<g stroke="#e8f0ff" stroke-width="5" fill="none" stroke-linecap="round">{ribs}</g>'
             f'<ellipse cx="{cx}" cy="430" rx="100" ry="15" fill="#ffe9b8" opacity=".9"/><ellipse cx="{cx}" cy="430" rx="100" ry="15" fill="none" stroke="#fff" stroke-width="4"/>'
             f'<ellipse cx="{cx}" cy="{hor}" rx="170" ry="22" fill="#cfd9f5"/>'
             f'<rect x="{cx-190}" y="{hor}" width="380" height="14" fill="#dfe6fa"/>'
             f'<g fill="#dfe6fa"><rect x="{cx-285}" y="{hor-190}" width="5" height="190"/><rect x="{cx-268}" y="{hor-190}" width="5" height="190"/><rect x="{cx-251}" y="{hor-190}" width="5" height="190"/><rect x="{cx-234}" y="{hor-190}" width="5" height="190"/></g>'
             f'</g>')
    body = (f'<rect width="800" height="{hor}" fill="url(#sky)"/>' + stars(rng, 140, 520) +
            '<circle cx="610" cy="170" r="150" fill="url(#moon)"/><circle cx="610" cy="170" r="26" fill="#fff6dc"/>' +
            streaks(rng, 5, 560, 760, '#f7b27a', .4, 200, 400) +
            f'<path d="M0 {hor} L0 {hor-26} Q150 {hor-40} 300 {hor-22} T800 {hor-30} V{hor}Z" fill="#0a1740"/>' + crown +
            f'<rect y="{hor+14}" width="800" height="{H-hor-14}" fill="url(#floor)"/>'
            f'<g opacity=".35" filter="url(#blur3)"><use href="#cat" transform="translate(0 {hor*2+28}) scale(1 -1)"/></g>' +
            ripples(rng, hor + 20, 960, 40, '#ffe2a8', .14) +
            rider(250, 970, 1.1, '#040716', True) + rider(660, 945, .75, '#040716', True, -1))
    return svg('Catedral Metropolitana de Brasília na hora azul', defs, body)


# ------------------------------------------------------------------ 3. PONTE JK (dia)
def ponte():
    rng = random.Random(3)
    deck = 640
    defs = (lin('sky', [(0, '#0f47b8'), (.5, '#4d8be0'), (.85, '#b5d6f2'), (1, '#f6ead0')]) +
            lin('lake', [(0, '#6ab4ea'), (.4, '#2c7ccc'), (1, '#123f8a')]) +
            rad('sun', [(0, '#fffbe6', 1), (.3, '#fff2c0', .5), (1, '#fff2c0', 0)]) +
            lin('hill', [(0, '#a8b97c'), (1, '#6f8a52')]))

    def arcs(color, sw, glow=''):
        o = ''
        for x0, x1 in ((-60, 290), (225, 575), (510, 860)):
            m = (x0 + x1) / 2
            o += f'<path d="M{x0} {deck} Q{m} {deck-640} {x1} {deck}" stroke="{color}" stroke-width="{sw}" fill="none" stroke-linecap="round"/>'
            for k in range(1, 22):
                s = k / 22
                x = (1 - s) ** 2 * x0 + 2 * (1 - s) * s * m + s * s * x1
                y = (1 - s) ** 2 * deck + 2 * (1 - s) * s * (deck - 640) + s * s * deck
                o += f'<path d="M{x:.0f} {y:.0f}V{deck}" stroke="{color}" stroke-width="1.3" opacity=".75"/>'
        return o
    clouds = ''
    for _ in range(9):
        x, y = rng.uniform(0, 800), rng.uniform(80, 420)
        for j in range(4):
            clouds += f'<ellipse cx="{x+j*40:.0f}" cy="{y+rng.uniform(-8,8):.0f}" rx="{rng.uniform(50,90):.0f}" ry="{rng.uniform(16,30):.0f}" fill="#fff" opacity=".55"/>'
    shore = (f'<path d="M0 {deck-6} Q120 {deck-50} 260 {deck-26} T520 {deck-34} T800 {deck-22} V{deck+20}H0Z" fill="url(#hill)"/>')
    arcs_front = arcs('#f4f8ff', 8)
    body = (f'<rect width="800" height="{deck+30}" fill="url(#sky)"/><circle cx="610" cy="190" r="260" fill="url(#sun)"/>'
            f'<g filter="url(#blur8)">{clouds}</g>' + shore +
            f'<rect y="{deck+8}" width="800" height="{H-deck-8}" fill="url(#lake)"/>'
            f'<g opacity=".3" filter="url(#blur3)" transform="translate(0 {deck*2+16}) scale(1 -1)">{arcs("#f4f8ff",8)}</g>' +
            ripples(rng, deck + 20, 980, 140, '#fff', .35) +
            f'<rect y="{deck-4}" width="800" height="14" fill="#eef3fb"/><rect y="{deck+10}" width="800" height="4" fill="#b8c6dc"/>' +
            arcs_front + '<g stroke="none">' +
            rider(120, deck - 4, .85, '#0a1633') + rider(340, deck - 4, .85, '#0a1633', False, -1) + rider(600, deck - 4, .85, '#0a1633') + '</g>')
    return svg('Ponte JK sobre o Lago Paranoá durante o dia', defs, body)


# ------------------------------------------------------------------ 4. ALVORADA
def alvorada():
    rng = random.Random(4)
    hor = 700
    defs = (lin('sky', [(0, '#1d2f7c'), (.45, '#7a6fb0'), (.8, '#f0a283'), (1, '#ffd9a0')]) +
            lin('pool', [(0, '#f0b790'), (.3, '#6b5a98'), (1, '#10173f')]) +
            lin('glass', [(0, '#ffd88f'), (1, '#ff9e57')]) +
            rad('sunglow', [(0, '#ffe3a8', .9), (1, '#ffe3a8', 0)]) + HEAD)
    cols = ''
    for i in range(9):
        x = 140 + i * 65
        cols += f'<path d="M{x-17} 500 Q{x-6} 610 {x} {hor-6} Q{x+6} 610 {x+17} 500Z" fill="#f4efe4"/><path d="M{x+6} 500 Q{x+4} 610 {x} {hor-6} Q{x+6} 610 {x+17} 500Z" fill="#cfc7b8"/>'
    pal = ('<g id="pal">'
           '<rect x="80" y="486" width="640" height="16" fill="#f7f2e8"/><rect x="80" y="502" width="640" height="5" fill="#cfc7b8"/>'
           f'<rect x="120" y="507" width="560" height="{hor-507}" fill="url(#glass)" opacity=".9"/>' +
           ''.join(f'<rect x="{120+j*40}" y="507" width="2" height="{hor-507}" fill="#8a5a3a" opacity=".5"/>' for j in range(15)) +
           cols +
           f'<rect x="60" y="{hor-8}" width="680" height="8" fill="#e6dfd0"/>'
           '</g>')
    body = (f'<rect width="800" height="{hor}" fill="url(#sky)"/><circle cx="400" cy="{hor-60}" r="330" fill="url(#sunglow)"/>' +
            streaks(rng, 9, 120, 520, '#ffbfa0', .45) + pal +
            palm(60, hor, 300, 14, '#10153a') + palm(745, hor, 330, -18, '#10153a') + palm(30, hor, 220, -8, '#10153a') +
            f'<rect y="{hor}" width="800" height="{H-hor}" fill="url(#pool)"/>'
            f'<g opacity=".4" filter="url(#blur3)"><use href="#pal" transform="translate(0 {hor*2}) scale(1 -1)"/></g>' +
            ripples(rng, hor + 6, 900, 90, '#ffe3a8', .28) +
            f'<path d="M0 900H800V1000H0Z" fill="#0c1130"/><rect y="900" width="800" height="3" fill="#ffb81c" opacity=".85"/>' +
            rider(240, 972, 1.15, '#04061a', True) + rider(610, 945, .8, '#04061a', True, -1))
    return svg('Palácio da Alvorada e suas colunas ao entardecer', HEAD + defs, body)


# ------------------------------------------------------------------ 5. TORRE DE TV / EIXO
def torre():
    rng = random.Random(5)
    hor = 760
    cx = 400
    defs = (lin('sky', [(0, '#1b1a58'), (.4, '#7c3f84'), (.75, '#f0764f'), (1, '#ffc15f')]) +
            lin('road', [(0, '#2b3350'), (1, '#0d1230')]) +
            rad('sunglow', [(0, '#fff0b8', 1), (.25, '#ffc060', .6), (1, '#ff8040', 0)]) + HEAD)
    blocks = ''
    for side in (-1, 1):
        x = cx + side * 60
        for i in range(12):
            h = rng.randint(14, 30)
            w = 32
            xx = x if side > 0 else x - w
            blocks += f'<rect x="{xx:.0f}" y="{hor-h}" width="{w}" height="{h+2}" fill="#33236a"/>'
            x += side * (w + 4)
    tower = (f'<g fill="#0a0d2a" stroke="#0a0d2a">'
             f'<path d="M{cx-5} {hor} L{cx-2} 420 L{cx+2} 420 L{cx+5} {hor}Z" />'
             f'<path d="M{cx-34} {hor} L{cx-8} 560 M{cx+34} {hor} L{cx+8} 560" stroke-width="5" fill="none"/>'
             f'<path d="M{cx-22} {hor-90} L{cx+22} {hor-90}M{cx-14} {hor-150} L{cx+14} {hor-150}" stroke-width="2" fill="none"/>'
             f'<path d="M{cx-60} 556 H{cx+60} L{cx+44} 580 H{cx-44}Z"/><rect x="{cx-52}" y="544" width="104" height="12"/>'
             f'<path d="M{cx-3} 420 L{cx-1} 170 L{cx+1} 170 L{cx+3} 420Z"/>'
             f'<path d="M{cx-26} 470 H{cx+26}M{cx-18} 500 H{cx+18}" stroke-width="3" fill="none"/>'
             f'<circle cx="{cx}" cy="170" r="4" fill="#ff4d4d" stroke="none"/></g>')
    # perspectiva da via
    lane = (f'<path d="M{cx-14} {hor} L{cx+14} {hor} L930 1000 L-130 1000Z" fill="url(#road)"/>'
            f'<path d="M{cx-14} {hor} L-130 1000 M{cx+14} {hor} L930 1000" stroke="#ffb81c" stroke-width="3" opacity=".9"/>')
    dashes = ''
    for k in range(9):
        t0, t1 = (k / 9) ** 1.9, ((k + .45) / 9) ** 1.9
        y0, y1 = hor + (1000 - hor) * t0, hor + (1000 - hor) * t1
        w0, w1 = 1 + 5 * t0 * 6, 1 + 5 * t1 * 6
        dashes += f'<path d="M{cx-w0} {y0:.0f} L{cx+w0} {y0:.0f} L{cx+w1} {y1:.0f} L{cx-w1} {y1:.0f}Z" fill="#fff" opacity=".8"/>'
    body = (f'<rect width="800" height="{hor}" fill="url(#sky)"/>' + stars(rng, 40, 200) +
            f'<circle cx="{cx}" cy="{hor-40}" r="360" fill="url(#sunglow)"/><circle cx="{cx}" cy="{hor-34}" r="78" fill="#fff1c0"/>' +
            streaks(rng, 10, 100, 600, '#ffa77d', .5) + f'<g>{blocks}</g>' + tower +
            f'<rect y="{hor}" width="800" height="{H-hor}" fill="#20224a"/>'
            f'<rect y="{hor}" width="800" height="40" fill="#ffb060" opacity=".25" filter="url(#blur8)"/>' + lane + dashes +
            ipe(80, 800, .55, 11, '#241a2a') + ipe(700, 805, .5, 12, '#241a2a') + ipe(-20, 960, 1.05, 13, '#241a2a') + ipe(850, 975, 1.1, 14, '#241a2a') +
            rider(345, 930, 1.0, '#04061a', True) + rider(470, 845, .55, '#04061a', True, -1))
    return svg('Torre de TV e Eixo Monumental ao pôr do sol, com ipês amarelos', HEAD + defs, body)


# ------------------------------------------------------------------ 6. IPÊS NO LAGO
def ipes():
    rng = random.Random(6)
    hor = 560
    defs = (lin('sky', [(0, '#3a4fa8'), (.45, '#e08aa0'), (.8, '#ffc486'), (1, '#ffe9b0')]) +
            lin('lake', [(0, '#ffcf96'), (.2, '#c27aa0'), (.6, '#4a4a98'), (1, '#161d52')]) +
            lin('far', [(0, '#6a4f94'), (1, '#8c68a0')]) +
            rad('sunglow', [(0, '#fff2c8', 1), (.3, '#ffd490', .55), (1, '#ffb070', 0)]) + HEAD)
    birds = ''.join(f'<path d="M{x} {y} q8 -9 16 0 q8 -9 16 0" stroke="#2a1f4a" stroke-width="2" fill="none" opacity=".7"/>' for x, y in ((520, 250), (580, 215), (640, 270), (470, 310)))
    far = (f'<path d="M0 {hor} L0 {hor-34} Q150 {hor-60} 300 {hor-30} T600 {hor-36} T800 {hor-28} V{hor}Z" fill="url(#far)"/>')
    # ponte JK ao longe
    jk = ''.join(f'<path d="M{x0} {hor-8} Q{(x0+x1)/2} {hor-92} {x1} {hor-8}" stroke="#4a3a78" stroke-width="3" fill="none"/>' for x0, x1 in ((510, 610), (590, 690), (670, 770)))
    jk += f'<rect x="500" y="{hor-9}" width="300" height="3" fill="#4a3a78"/>'
    petals = ''.join(f'<ellipse cx="{rng.uniform(0,800):.0f}" cy="{rng.uniform(930,1000):.0f}" rx="5" ry="2" fill="#ffcf3f" opacity="{rng.uniform(.5,.95):.2f}"/>' for _ in range(70))
    body = (f'<rect width="800" height="{hor}" fill="url(#sky)"/><circle cx="500" cy="{hor-60}" r="340" fill="url(#sunglow)"/><circle cx="500" cy="{hor-56}" r="52" fill="#fff4cf"/>' +
            streaks(rng, 9, 90, 480, '#ffd0a0', .5) + birds + far + jk +
            f'<rect y="{hor}" width="800" height="{H-hor}" fill="url(#lake)"/>'
            f'<rect x="440" y="{hor}" width="120" height="380" fill="url(#sunglow)" opacity=".5" filter="url(#blur14)"/>' +
            ripples(rng, hor + 4, 900, 140, '#fff2c8', .38) +
            f'<path d="M0 905 Q300 880 800 900 V1000H0Z" fill="#2a2150"/><path d="M0 905 Q300 880 800 900" stroke="#ffb81c" stroke-width="3" fill="none" opacity=".85"/>' + petals +
            ipe(120, 960, 1.55, 21, '#251a24') + ipe(690, 940, .95, 22, '#251a24') +
            rider(430, 960, 1.0, '#0a0818', True))
    return svg('Ipês amarelos às margens do Lago Paranoá no entardecer', HEAD + defs, body)


if __name__ == '__main__':
    for nome, fn in [('congresso', congresso), ('catedral', catedral), ('ponte-jk', ponte),
                     ('alvorada', alvorada), ('torre-tv', torre), ('ipes-lago', ipes)]:
        path = os.path.join(OUT, nome + '.svg')
        open(path, 'w', encoding='utf-8').write(fn())
        print('ok', path)
