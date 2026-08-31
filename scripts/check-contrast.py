import re, sys, colorsys, pathlib

def hsl_to_rgb(h,s,l):
    r,g,b = colorsys.hls_to_rgb(h/360.0, l/100.0, s/100.0)
    return (r,g,b)

def rel_lum(rgb):
    def f(c):
        return c/12.92 if c <= 0.03928 else ((c+0.055)/1.055)**2.4
    r,g,b = (f(c) for c in rgb)
    return 0.2126*r + 0.7152*g + 0.0722*b

def ratio(a,b):
    la, lb = rel_lum(a), rel_lum(b)
    hi, lo = max(la,lb), min(la,lb)
    return (hi+0.05)/(lo+0.05)

def parse(block):
    out = {}
    for m in re.finditer(r"--([\w-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%;", block):
        n,h,s,l = m.group(1), float(m.group(2)), float(m.group(3)), float(m.group(4))
        out[n] = hsl_to_rgb(h,s,l)
    return out

text = pathlib.Path('src/styles/tokens.css').read_text()
root = text[text.index(':root {'):text.index('.dark {')]
dark = text[text.index('.dark {'):]
themes = {'light': parse(root), 'dark': parse(dark)}

# (foreground, background, minimum, label)
PAIRS = [
    ('foreground','background',4.5,'body text on page'),
    ('foreground','card',4.5,'body text on card'),
    ('muted-foreground','card',4.5,'secondary text on card'),
    ('muted-foreground','background',4.5,'secondary text on page'),
    ('muted-foreground','muted',4.5,'secondary text on muted fill'),
    ('primary','card',4.5,'link/primary text on card'),
    ('primary-foreground','primary',4.5,'button label on primary'),
    ('healthy','card',4.5,'healthy text on card'),
    ('healthy','healthy-soft',4.5,'healthy text on its tint'),
    ('healthy-foreground','healthy',4.5,'label on healthy fill'),
    ('warning','card',4.5,'warning text on card'),
    ('warning','warning-soft',4.5,'warning text on its tint'),
    ('warning-foreground','warning',4.5,'label on warning fill'),
    ('critical','card',4.5,'critical text on card'),
    ('critical','critical-soft',4.5,'critical text on its tint'),
    ('critical-foreground','critical',4.5,'label on critical fill'),
    ('info','card',4.5,'info text on card'),
    ('ai','card',4.5,'AI text on card'),
    ('ai','ai-soft',4.5,'AI text on its tint'),
    ('ai-foreground','ai',4.5,'label on AI fill'),
    ('sidebar-foreground','sidebar',4.5,'nav item'),
    ('sidebar-muted','sidebar',4.5,'nav section label'),
    ('sidebar-active-foreground','sidebar-active',4.5,'active nav item'),
    ('primary','primary-soft',4.5,'primary text on its tint'),
    ('chart-1','card',3.0,'chart series 1'),
    ('chart-2','card',3.0,'chart series 2'),
    ('chart-3','card',3.0,'chart series 3'),
    ('chart-4','card',3.0,'chart series 4'),
    ('chart-5','card',3.0,'chart series 5'),
    ('chart-6','card',3.0,'chart series 6'),
    ('border','card',1.2,'hairline visible on card'),
    ('border','background',1.15,'hairline visible on page'),
]

fails = 0
for theme, tok in themes.items():
    print(f"\n--- {theme} ---")
    for fg,bg,minimum,label in PAIRS:
        if fg not in tok or bg not in tok:
            print(f"  ?? missing token {fg} or {bg}"); fails += 1; continue
        r = ratio(tok[fg], tok[bg])
        ok = r >= minimum
        if not ok: fails += 1
        print(f"  {'ok ' if ok else 'FAIL'} {r:5.2f}:1 (min {minimum})  {label}")
print(f"\n{'ALL PASS' if fails==0 else str(fails)+' FAILURES'}")
sys.exit(1 if fails else 0)
