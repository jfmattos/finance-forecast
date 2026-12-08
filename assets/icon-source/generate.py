# Draws the app icon as SVGs (b-icon, b-fg, b-bg, b-mono, b-splash), rendered to PNG with headless Chrome.
# Run: python3 generate.py, then screenshot each SVG at 1024x1024 with a transparent background.
# Icon B: a white calendar with a teal header whose days carry the balance colors
PATTERN = ['g2','g2','g1','g1', 'g1','y','y','r1', 'r1','r2','r1','g2']
VIVID = {'g2':'#2E9E5B','g1':'#8FD4A4','y':'#F5C842','r1':'#F29A9A','r2':'#D64545'}

def calendar(x, y, w, h, s, mono=False, shadow=True):
    """The calendar drawn in a box; s scales radii and strokes (1 = the 1024 icon)"""
    rx, hh = 104*s, 168*s
    card, header, ring = ('#FFFFFF', '#0F7B6C', '#16181D') if not mono else ('none', '#FFFFFF', '#FFFFFF')
    out = []
    if mono:
        out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="none" stroke="#FFFFFF" stroke-width="{26*s}"/>')
    else:
        out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{card}"' + (' filter="url(#sh)"' if shadow else '') + '/>')
        out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="none" stroke="#E6E8EC" stroke-width="{6*s}"/>')
    out.append(f'<clipPath id="c"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}"/></clipPath>')
    out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" fill="{header}" clip-path="url(#c)"/>')
    for cx in (x + w*0.3, x + w*0.7):
        out.append(f'<rect x="{cx-22*s}" y="{y-44*s}" width="{44*s}" height="{104*s}" rx="{22*s}" fill="{ring}"/>')
    pad, gap = 56*s, 26*s
    gx, gy = x + pad, y + hh + pad - 8*s
    cw = (w - 2*pad - 3*gap) / 4
    ch = (y + h - pad - gy - 2*gap) / 3
    for i, k in enumerate(PATTERN):
        c, r = i % 4, i // 4
        fill = '#FFFFFF' if mono else VIVID[k]
        out.append(f'<rect x="{gx+c*(cw+gap):.1f}" y="{gy+r*(ch+gap):.1f}" width="{cw:.1f}" height="{ch:.1f}" rx="{30*s:.1f}" fill="{fill}"/>')
    return '\n'.join(out)

HEAD = '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EEF0F3"/></linearGradient><filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="24" flood-color="#000" flood-opacity="0.18"/></filter></defs>'

def box(scale):
    """The calendar centered in 1024, scaled from its 720×704 size (rings stick out 44 above)"""
    w, h = 720*scale, 704*scale
    return (512 - w/2, 512 - h/2 + 22*scale, w, h, scale)

files = {
    'icon': HEAD + '<rect width="1024" height="1024" fill="url(#bg)"/>' + calendar(152, 176, 720, 704, 1) + '</svg>',
    # Android keeps the middle 66% of the foreground visible under any mask shape
    'fg': HEAD + calendar(*box(0.62)) + '</svg>',
    'bg': HEAD + '<rect width="1024" height="1024" fill="url(#bg)"/></svg>',
    'mono': HEAD + calendar(*box(0.62), mono=True) + '</svg>',
    'splash': HEAD + calendar(*box(1.3), shadow=False) + '</svg>',
}
for k, v in files.items():
    open(f'b-{k}.svg', 'w').write(v)
