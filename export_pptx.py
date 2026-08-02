"""
QueueFlow - Smart Queue Management System
Premium PowerPoint Presentation Generator
Taranveer Kaur | UID 232706104 | BCA (Honours) | Akal University
Internship: TechCadd, Mohali | July 2026
"""

import os
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.oxml.ns import qn
from lxml import etree
import copy

# ── Colour Palette ──────────────────────────────────────────────────────────
C_WHITE       = RGBColor(0xFF, 0xFF, 0xFF)
C_BG          = RGBColor(0xF8, 0xFA, 0xFC)   # #F8FAFC
C_CARD        = RGBColor(0xFF, 0xFF, 0xFF)
C_BORDER      = RGBColor(0xE2, 0xE8, 0xF0)   # #E2E8F0
C_PRIMARY     = RGBColor(0x25, 0x63, 0xEB)   # #2563EB  blue
C_PRIMARY_L   = RGBColor(0xDB, 0xEA, 0xFE)   # #DBEAFE  light blue
C_ACCENT      = RGBColor(0x0E, 0xA5, 0xE9)   # #0EA5E9  sky
C_SUCCESS     = RGBColor(0x10, 0xB9, 0x81)   # #10B981  green
C_SUCCESS_L   = RGBColor(0xDC, 0xFC, 0xE7)   # #DCFCE7  light green
C_WARNING     = RGBColor(0xF5, 0x9E, 0x0B)   # #F59E0B  amber
C_WARNING_L   = RGBColor(0xFF, 0xF7, 0xED)   # #FFF7ED
C_PURPLE      = RGBColor(0x7C, 0x3A, 0xED)   # #7C3AED
C_PURPLE_L    = RGBColor(0xED, 0xE9, 0xFE)   # #EDE9FE
C_RED         = RGBColor(0xEF, 0x44, 0x44)   # #EF4444
C_RED_L       = RGBColor(0xFE, 0xE2, 0xE2)
C_DARK        = RGBColor(0x0F, 0x17, 0x2A)   # #0F172A
C_DARK_BG     = RGBColor(0x1E, 0x29, 0x3B)   # #1E293B
C_MID         = RGBColor(0x33, 0x41, 0x55)   # #334155
C_LIGHT       = RGBColor(0x64, 0x74, 0x8B)   # #64748B
C_MUTED       = RGBColor(0x94, 0xA3, 0xB8)   # #94A3B8
C_CODE_BG     = RGBColor(0x0F, 0x17, 0x2A)
C_CODE_KW     = RGBColor(0x81, 0x8C, 0xF8)
C_CODE_FN     = RGBColor(0x34, 0xD3, 0x99)
C_CODE_STR    = RGBColor(0xFB, 0x92, 0x3C)
C_CODE_CMT    = RGBColor(0x47, 0x55, 0x69)
C_CODE_NUM    = RGBColor(0xF4, 0x72, 0xB6)
C_CODE_TXT    = RGBColor(0xE2, 0xE8, 0xF0)

# Slide dimensions: 16:9 widescreen
W = Inches(13.33)   # 960 px  @ 72 dpi
H = Inches(7.5)     # 540 px  @ 72 dpi

SCREENSHOTS = os.path.join(os.path.dirname(__file__), "presentation", "screenshots")

def ss(name):
    """Return full path for screenshot or None."""
    p = os.path.join(SCREENSHOTS, name)
    return p if os.path.exists(p) else None

# ── Low-level XML helpers ────────────────────────────────────────────────────

def _solidFill(color):
    """Return an <a:solidFill> lxml element. color is RGBColor or (r,g,b) tuple."""
    sf = etree.Element(qn('a:solidFill'))
    srgb = etree.SubElement(sf, qn('a:srgbClr'))
    srgb.set('val', f'{color[0]:02X}{color[1]:02X}{color[2]:02X}')
    return sf

def _gradFill(stops):
    """Return a simple linear gradient fill.  stops = [(pos%, R,G,B), ...]"""
    gf = etree.Element(qn('a:gradFill'))
    gsLst = etree.SubElement(gf, qn('a:gsLst'))
    for pos, r, g, b in stops:
        gs = etree.SubElement(gsLst, qn('a:gs'))
        gs.set('pos', str(pos * 1000))
        sc = etree.SubElement(gs, qn('a:srgbClr'))
        sc.set('val', f'{r:02X}{g:02X}{b:02X}')
    lin = etree.SubElement(gf, qn('a:lin'))
    lin.set('ang', '5400000')  # 90 degrees top to bottom
    lin.set('scaled', '0')
    return gf

def set_shape_fill(shape, color: RGBColor):
    sp = shape._element
    spPr = sp.find(qn('p:spPr'))
    if spPr is None:
        spPr = etree.SubElement(sp, qn('p:spPr'))
    # remove existing fill
    for child in list(spPr):
        if child.tag in (qn('a:solidFill'), qn('a:gradFill'), qn('a:noFill')):
            spPr.remove(child)
    sf = _solidFill(color)
    spPr.append(sf)

def set_shape_grad(shape, stops):
    sp = shape._element
    spPr = sp.find(qn('p:spPr'))
    if spPr is None:
        spPr = etree.SubElement(sp, qn('p:spPr'))
    for child in list(spPr):
        if child.tag in (qn('a:solidFill'), qn('a:gradFill'), qn('a:noFill')):
            spPr.remove(child)
    gf = _gradFill(stops)
    spPr.append(gf)

def set_shape_border(shape, color: RGBColor, width_pt=0.75):
    sp = shape._element
    spPr = sp.find(qn('p:spPr'))
    if spPr is None:
        spPr = etree.SubElement(sp, qn('p:spPr'))
    # remove existing ln
    for child in list(spPr):
        if child.tag == qn('a:ln'):
            spPr.remove(child)
    ln = etree.SubElement(spPr, qn('a:ln'))
    ln.set('w', str(int(width_pt * 12700)))
    sf = _solidFill(color)
    ln.append(sf)

def remove_border(shape):
    sp = shape._element
    spPr = sp.find(qn('p:spPr'))
    if spPr is None:
        return
    for child in list(spPr):
        if child.tag == qn('a:ln'):
            spPr.remove(child)
    ln = etree.SubElement(spPr, qn('a:ln'))
    nf = etree.SubElement(ln, qn('a:noFill'))

def set_shape_no_fill(shape):
    sp = shape._element
    spPr = sp.find(qn('p:spPr'))
    if spPr is None:
        spPr = etree.SubElement(sp, qn('p:spPr'))
    for child in list(spPr):
        if child.tag in (qn('a:solidFill'), qn('a:gradFill'), qn('a:noFill')):
            spPr.remove(child)
    nf = etree.SubElement(spPr, qn('a:noFill'))

def set_shape_round(shape, radius_emu=76200):
    """Set rounded corners on a shape."""
    sp = shape._element
    spPr = sp.find(qn('p:spPr'))
    if spPr is None:
        spPr = etree.SubElement(sp, qn('p:spPr'))
    prstGeom = spPr.find(qn('a:prstGeom'))
    if prstGeom is not None:
        spPr.remove(prstGeom)
    prstGeom = etree.SubElement(spPr, qn('a:prstGeom'))
    prstGeom.set('prst', 'roundRect')
    avLst = etree.SubElement(prstGeom, qn('a:avLst'))
    gd = etree.SubElement(avLst, qn('a:gd'))
    gd.set('name', 'adj')
    # adj is a percentage in 1/100000ths; typical 8% = 8000
    gd.set('fmla', 'val 20000')

# ── Text helpers ─────────────────────────────────────────────────────────────

def add_text(slide, text, left, top, width, height,
             size=14, bold=False, italic=False, color=None,
             align=PP_ALIGN.LEFT, wrap=True, font_name='Calibri'):
    txb = slide.shapes.add_textbox(left, top, width, height)
    tf = txb.text_frame
    tf.word_wrap = wrap
    p = tf.paragraphs[0]
    p.alignment = align
    r = p.add_run()
    r.text = text
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.italic = italic
    r.font.name = font_name
    if color:
        r.font.color.rgb = color
    remove_border(txb)
    set_shape_no_fill(txb)
    return txb

def add_para(tf, text, size=11, bold=False, color=None,
             align=PP_ALIGN.LEFT, font_name='Calibri', space_before=0):
    from pptx.util import Pt as _Pt
    p = tf.add_paragraph()
    p.alignment = align
    p.space_before = _Pt(space_before)
    r = p.add_run()
    r.text = text
    r.font.size = _Pt(size)
    r.font.bold = bold
    r.font.name = font_name
    if color:
        r.font.color.rgb = color
    return p

# ── Slide helpers ─────────────────────────────────────────────────────────────

def blank_slide(prs):
    blank_layout = prs.slide_layouts[6]  # blank
    return prs.slides.add_slide(blank_layout)

def bg_rect(slide, color=None, grad_stops=None):
    """Full-slide background rectangle."""
    sh = slide.shapes.add_shape(1, 0, 0, W, H)
    remove_border(sh)
    if color:
        set_shape_fill(sh, color)
    elif grad_stops:
        set_shape_grad(sh, grad_stops)
    sh.zorder = 0
    return sh

def header_bar(slide, num, title, subtitle, badge_text, badge_bg=None, badge_fg=None):
    """Standard slide header with slide number, title, subtitle, badge."""
    badge_bg = badge_bg or C_PRIMARY_L
    badge_fg = badge_fg or C_PRIMARY

    # Slide number badge
    nb = slide.shapes.add_shape(1, Inches(0.45), Inches(0.28), Inches(0.47), Inches(0.47))
    set_shape_fill(nb, C_PRIMARY)
    remove_border(nb)
    set_shape_round(nb)
    tf = nb.text_frame
    tf.word_wrap = False
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = f'{num:02d}'
    r.font.size = Pt(13); r.font.bold = True; r.font.color.rgb = C_WHITE; r.font.name = 'Calibri'

    # Title
    add_text(slide, title, Inches(1.02), Inches(0.22), Inches(9.5), Inches(0.3),
             size=20, bold=True, color=C_DARK, font_name='Calibri')
    # Subtitle
    add_text(slide, subtitle, Inches(1.02), Inches(0.55), Inches(9.5), Inches(0.2),
             size=11, color=C_LIGHT, font_name='Calibri')

    # Right badge
    bw = Inches(1.6); bh = Inches(0.32)
    bb = slide.shapes.add_shape(1, W - bw - Inches(0.35), Inches(0.32), bw, bh)
    set_shape_fill(bb, badge_bg)
    remove_border(bb)
    set_shape_round(bb)
    tf = bb.text_frame; tf.word_wrap = False
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = badge_text
    r.font.size = Pt(11); r.font.bold = True; r.font.color.rgb = badge_fg; r.font.name = 'Calibri'

    # Divider line
    ln = slide.shapes.add_shape(1, Inches(0.4), Inches(0.85), W - Inches(0.8), Inches(0.012))
    set_shape_fill(ln, C_BORDER)
    remove_border(ln)

def card(slide, left, top, width, height, bg=None, border=True):
    sh = slide.shapes.add_shape(1, left, top, width, height)
    set_shape_fill(sh, bg or C_WHITE)
    if border:
        set_shape_border(sh, C_BORDER, 0.75)
    else:
        remove_border(sh)
    set_shape_round(sh)
    return sh

def card_title(slide, text, left, top, width, icon='', color=C_DARK):
    # icon badge
    if icon:
        ib = slide.shapes.add_shape(1, left + Inches(0.12), top + Inches(0.1),
                                     Inches(0.28), Inches(0.28))
        set_shape_fill(ib, C_PRIMARY_L)
        remove_border(ib)
        set_shape_round(ib)
        tf = ib.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = icon; r.font.size = Pt(12)
        add_text(slide, text, left + Inches(0.48), top + Inches(0.08), width - Inches(0.5),
                 Inches(0.28), size=12.5, bold=True, color=color, font_name='Calibri')
    else:
        add_text(slide, text, left + Inches(0.18), top + Inches(0.08), width - Inches(0.2),
                 Inches(0.28), size=12.5, bold=True, color=color, font_name='Calibri')

def bullet_list(slide, items, left, top, width, size=11, color=C_MID, dot_color=C_PRIMARY):
    y = top
    for item in items:
        # bullet dot
        dot = slide.shapes.add_shape(1, left, y + Pt(4.5).emu, Pt(5).emu, Pt(5).emu)
        set_shape_fill(dot, dot_color)
        remove_border(dot)
        # text
        tb = add_text(slide, item, left + Inches(0.22), y, width - Inches(0.22),
                      Inches(0.26), size=size, color=color, wrap=True, font_name='Calibri')
        y += Inches(0.27)
    return y

def step_item(slide, num, title, desc, left, top, width, accent=C_PRIMARY):
    h = Inches(0.65)
    bg = slide.shapes.add_shape(1, left, top, width, h)
    set_shape_fill(bg, C_WHITE)
    set_shape_border(bg, C_BORDER, 0.75)
    set_shape_round(bg)

    # Number badge
    nb = slide.shapes.add_shape(1, left + Inches(0.12), top + Inches(0.14),
                                  Inches(0.33), Inches(0.33))
    set_shape_fill(nb, accent)
    remove_border(nb)
    set_shape_round(nb)
    tf = nb.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = str(num); r.font.size = Pt(11); r.font.bold = True
    r.font.color.rgb = C_WHITE; r.font.name = 'Calibri'

    # Title
    add_text(slide, title, left + Inches(0.56), top + Inches(0.07), width - Inches(0.68),
             Inches(0.25), size=12, bold=True, color=C_DARK, font_name='Calibri')
    # Desc
    add_text(slide, desc, left + Inches(0.56), top + Inches(0.32), width - Inches(0.68),
             Inches(0.3), size=10, color=C_LIGHT, wrap=True, font_name='Calibri')
    return top + h + Inches(0.1)

def tech_pill(slide, text, left, top, bg=C_BG, fg=C_MID):
    w = Inches(1.35); h = Inches(0.28)
    sh = slide.shapes.add_shape(1, left, top, w, h)
    set_shape_fill(sh, bg)
    set_shape_border(sh, C_BORDER, 0.5)
    set_shape_round(sh)
    tf = sh.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = text; r.font.size = Pt(10.5); r.font.bold = True
    r.font.color.rgb = fg; r.font.name = 'Calibri'

def stat_card(slide, num_text, label, left, top, width=Inches(2.8), height=Inches(0.95),
              num_color=None):
    num_color = num_color or C_PRIMARY
    bg = slide.shapes.add_shape(1, left, top, width, height)
    set_shape_fill(bg, C_WHITE)
    set_shape_border(bg, C_BORDER, 0.75)
    set_shape_round(bg)
    add_text(slide, num_text, left, top + Inches(0.08), width, Inches(0.45),
             size=26, bold=True, color=num_color, align=PP_ALIGN.CENTER, font_name='Calibri')
    add_text(slide, label, left, top + Inches(0.55), width, Inches(0.28),
             size=9.5, color=C_LIGHT, align=PP_ALIGN.CENTER, font_name='Calibri')

def add_screenshot(slide, img_path, left, top, width, height):
    if img_path and os.path.exists(img_path):
        # Frame
        frame = slide.shapes.add_shape(1, left - Inches(0.04), top - Inches(0.04),
                                        width + Inches(0.08), height + Inches(0.08))
        set_shape_fill(frame, C_WHITE)
        set_shape_border(frame, C_BORDER, 0.75)
        set_shape_round(frame)
        # Image
        slide.shapes.add_picture(img_path, left, top, width, height)
    else:
        # Placeholder
        ph = slide.shapes.add_shape(1, left, top, width, height)
        set_shape_fill(ph, C_BG)
        set_shape_border(ph, C_BORDER, 0.75)
        add_text(slide, '[Screenshot]', left, top + height/2 - Inches(0.15),
                 width, Inches(0.3), size=12, color=C_MUTED, align=PP_ALIGN.CENTER)

# ═══════════════════════════════════════════════════════════════════════════
# SLIDE BUILDERS
# ═══════════════════════════════════════════════════════════════════════════

def slide_01_title(prs):
    """Title Slide — elegant light gradient + metadata"""
    sl = blank_slide(prs)
    bg_rect(sl, grad_stops=[(0,240,246,255),(50,232,240,254),(100,240,253,249)])

    # Decorative circles
    for cx, cy, sz, op in [(Inches(0.5), Inches(1), Inches(2.5), C_PRIMARY_L),
                            (Inches(12.3), Inches(6), Inches(2), C_SUCCESS_L)]:
        c = sl.shapes.add_shape(9, cx, cy, sz, sz)  # 9 = oval
        set_shape_fill(c, op)
        remove_border(c)

    # Live badge
    bw = Inches(3.8); bh = Inches(0.33)
    bb = sl.shapes.add_shape(1, (W - bw)/2, Inches(0.6), bw, bh)
    set_shape_fill(bb, C_PRIMARY_L)
    remove_border(bb)
    set_shape_round(bb)
    tf = bb.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = '  Six Months Industrial Training Project | BCA (H)'
    r.font.size = Pt(11); r.font.bold = True; r.font.color.rgb = C_PRIMARY; r.font.name = 'Calibri'

    # Main title
    add_text(sl, 'Smart Queue', (W - Inches(10))/2, Inches(1.1), Inches(10), Inches(1.0),
             size=58, bold=True, color=C_DARK, align=PP_ALIGN.CENTER, font_name='Calibri')
    add_text(sl, 'Management System', (W - Inches(10))/2, Inches(1.95), Inches(10), Inches(1.0),
             size=58, bold=True, color=C_PRIMARY, align=PP_ALIGN.CENTER, font_name='Calibri')

    # Subtitle
    add_text(sl, 'A comprehensive MERN Stack platform digitizing customer flow\nfor banks, hospitals & service centers',
             (W - Inches(9))/2, Inches(2.95), Inches(9), Inches(0.7),
             size=16, color=C_LIGHT, align=PP_ALIGN.CENTER, font_name='Calibri')

    # Divider
    dv = sl.shapes.add_shape(1, (W - Inches(0.8))/2, Inches(3.75), Inches(0.8), Inches(0.04))
    set_shape_fill(dv, C_PRIMARY); remove_border(dv)

    # Meta row
    meta = [
        ('STUDENT', 'Taranveer Kaur'),
        ('UID', '232706104'),
        ('PROGRAM', 'BCA (Honours)'),
        ('UNIVERSITY', 'Akal University'),
        ('COMPANY', 'TechCadd, Mohali'),
        ('YEAR', 'July 2026'),
    ]
    total_w = Inches(12); item_w = total_w / len(meta)
    sx = (W - total_w) / 2
    for i, (lbl, val) in enumerate(meta):
        x = sx + i * item_w
        add_text(sl, lbl, x, Inches(3.98), item_w, Inches(0.2),
                 size=9, color=C_LIGHT, align=PP_ALIGN.CENTER, font_name='Calibri')
        add_text(sl, val, x, Inches(4.18), item_w, Inches(0.28),
                 size=13, bold=True, color=C_DARK, align=PP_ALIGN.CENTER, font_name='Calibri')

    # Divider 2
    dv2 = sl.shapes.add_shape(1, (W - Inches(0.8))/2, Inches(4.6), Inches(0.8), Inches(0.04))
    set_shape_fill(dv2, C_ACCENT); remove_border(dv2)

    # Tech pills row
    pills = ['React 18', 'Node.js', 'MongoDB', 'Express.js', 'Vite 7', 'JWT Auth', 'RBAC', 'node-cron']
    pw = Inches(1.3); ph_ = Inches(0.3); gap = Inches(0.15)
    total_pw = len(pills) * pw + (len(pills)-1) * gap
    px = (W - total_pw) / 2
    for pill in pills:
        p_sh = sl.shapes.add_shape(1, px, Inches(4.77), pw, ph_)
        set_shape_fill(p_sh, C_WHITE)
        set_shape_border(p_sh, C_BORDER, 0.5)
        set_shape_round(p_sh)
        tf = p_sh.text_frame; pp = tf.paragraphs[0]; pp.alignment = PP_ALIGN.CENTER
        r = pp.add_run(); r.text = pill; r.font.size = Pt(11); r.font.bold = True
        r.font.color.rgb = C_MID; r.font.name = 'Calibri'
        px += pw + gap

    # Supervisor / Guide
    add_text(sl, 'Internship Supervisor: Sandeep Kaur  |  Guide: Ms. Rajdeep Kaur',
             Inches(0.5), Inches(5.25), W - Inches(1), Inches(0.28),
             size=11, color=C_MUTED, align=PP_ALIGN.CENTER, font_name='Calibri')

    return sl


def slide_02_problem(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 2, 'Problem Statement', 'Why traditional queue systems fail', '? Problem')

    # 4 pain stats
    pains = [
        ('Paper Tokens', C_RED, C_RED_L),
        ('Unpredictable Waits', C_WARNING, C_WARNING_L),
        ('Queue Conflicts', C_RED, C_RED_L),
        ('Manual Registers', C_WARNING, C_WARNING_L),
    ]
    sw = (W - Inches(1.0)) / 4 - Inches(0.12)
    for i, (lbl, fc, bc) in enumerate(pains):
        x = Inches(0.5) + i * (sw + Inches(0.12))
        stat_card(sl, '!', lbl, x, Inches(1.0), sw, Inches(0.75), fc)

    # Two cards
    cw = (W - Inches(1.1)) / 2
    cy = Inches(1.9)
    ch = H - cy - Inches(0.3)

    # Problems card
    card(sl, Inches(0.45), cy, cw, ch)
    card_title(sl, 'Core Problems in Traditional Systems', Inches(0.45), cy, cw, '!')
    items_l = [
        'Paper tokens create data duplication and inaccuracy',
        'Walk-in visitors & phone appointments not coordinated',
        'No real-time communication between reception & counters',
        'Customers cannot predict wait times — causing frustration',
        'Performance reports require time-consuming manual work',
        'No accountability for counter assignments per shift',
        'Customer satisfaction plummets due to long unpredictable waits',
    ]
    bullet_list(sl, items_l, Inches(0.55), cy + Inches(0.52), cw - Inches(0.15))

    # Solution card
    card(sl, Inches(0.55) + cw, cy, cw, ch, C_WHITE)
    card_title(sl, 'Our Solution — QueueFlow', Inches(0.55) + cw, cy, cw, '!')
    items_r = [
        'Centralised digital platform replaces all paper queues',
        'RBAC: Admin, Staff & User get isolated dashboards',
        'AI-driven wait-time calculator using live historical data',
        'Live Queue Tracker — customers track turns in real-time',
        'Automated daily analytics — zero manual compilation',
        'Cron converts appointments to tokens daily at 7:00 AM',
        'express-rate-limit protects against DDoS & brute-force',
    ]
    bullet_list(sl, items_r, Inches(0.65) + cw, cy + Inches(0.52), cw - Inches(0.15),
                dot_color=C_SUCCESS)
    return sl


def slide_03_about(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 3, 'About the Project', 'QueueFlow — Smart Queue Management System', 'QueueFlow')

    cw = (W - Inches(1.1)) / 2
    cy = Inches(1.0)

    # Left col
    c1h = Inches(1.7)
    card(sl, Inches(0.45), cy, cw, c1h)
    card_title(sl, 'Project Overview', Inches(0.45), cy, cw, '')
    add_text(sl, 'QueueFlow is a comprehensive MERN stack web platform developed during a 6-month '
             'internship at TechCadd, Mohali. It replaces chaotic manual paper queues with an '
             'intelligent, automated, role-driven digital queue system for banks, hospitals & '
             'service centers.',
             Inches(0.6), cy + Inches(0.38), cw - Inches(0.25), Inches(1.2),
             size=11, color=C_MID, wrap=True, font_name='Calibri')

    # Key Highlights
    c2y = cy + c1h + Inches(0.12)
    c2h = H - c2y - Inches(0.3)
    card(sl, Inches(0.45), c2y, cw, c2h)
    card_title(sl, 'Key Highlights', Inches(0.45), c2y, cw, '')
    items = [
        'Full MERN Stack: MongoDB + Express + React 18 + Node.js',
        '3 Roles: Admin / Staff / User — each with isolated dashboards',
        'QR Code walk-in tokens + advance appointment booking',
        'AI wait-time prediction: (Tokens Ahead x Avg Time) / Counters',
        'Live Queue Tracker with real-time status updates',
        'Cron scheduler: appointment to token at 7 AM daily',
    ]
    bullet_list(sl, items, Inches(0.6), c2y + Inches(0.48), cw - Inches(0.2))

    # Right col
    rx = Inches(0.55) + cw
    # TechCadd card
    tc_h = Inches(2.0)
    card(sl, rx, cy, cw, tc_h)
    card_title(sl, 'TechCadd — Internship Company', rx, cy, cw, '')
    items_t = [
        'Emerging IT services & training organization in web dev',
        'MERN Stack, Custom Software & API Development specialists',
        'Focus: Digitizing business workflows for institutions',
        'Project-based real-industry learning environment',
        'Internship Supervisor: Sandeep Kaur',
    ]
    bullet_list(sl, items_t, rx + Inches(0.15), cy + Inches(0.48), cw - Inches(0.2))

    # Impact card
    imp_y = cy + tc_h + Inches(0.12)
    imp_h = H - imp_y - Inches(0.3)
    card(sl, rx, imp_y, cw, imp_h)
    card_title(sl, 'Project Impact', rx, imp_y, cw, '')

    impact_pills = [
        ('Zero Paper Tokens', C_PRIMARY_L, C_PRIMARY),
        ('Reduced Wait Times', C_SUCCESS_L, C_SUCCESS),
        ('Real-Time Tracking', C_PURPLE_L, C_PURPLE),
        ('Daily Analytics', C_WARNING_L, C_WARNING),
        ('Secure RBAC', C_PRIMARY_L, C_PRIMARY),
        ('Auto Scheduling', C_SUCCESS_L, C_SUCCESS),
    ]
    pw_ = Inches(1.3); ph_ = Inches(0.3); gap_ = Inches(0.1)
    cols = 2; row_h = Inches(0.42)
    for idx, (txt, bg_, fg_) in enumerate(impact_pills):
        col = idx % cols; row = idx // cols
        x = rx + Inches(0.15) + col * (pw_ + gap_)
        y = imp_y + Inches(0.48) + row * row_h
        p_sh = sl.shapes.add_shape(1, x, y, pw_, ph_)
        set_shape_fill(p_sh, bg_)
        remove_border(p_sh)
        set_shape_round(p_sh)
        tf = p_sh.text_frame; pp = tf.paragraphs[0]; pp.alignment = PP_ALIGN.CENTER
        r = pp.add_run(); r.text = txt
        r.font.size = Pt(10); r.font.bold = True; r.font.color.rgb = fg_; r.font.name = 'Calibri'

    return sl


def slide_04_roles(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 4, 'System Roles & Access Control (RBAC)',
               'Three completely isolated dashboards based on user role', 'RBAC Security',
               C_PURPLE_L, C_PURPLE)

    roles = [
        {
            'title': 'Administrator',
            'sub': 'Full system control & analytics',
            'icon_bg': C_PRIMARY_L, 'icon_fg': C_PRIMARY,
            'items': [
                'Create & manage branches and services',
                'Configure service counters per branch',
                'Create and manage Staff accounts',
                'Real-time queue analytics dashboard',
                'Generate QR Code posters for branches',
                'Access daily performance reports',
                'Monitor staff productivity metrics',
            ]
        },
        {
            'title': 'Staff / Service Agent',
            'sub': 'Counter operations & queue processing',
            'icon_bg': C_SUCCESS_L, 'icon_fg': C_SUCCESS,
            'items': [
                'Open / Close service counter',
                'Click "Call Next Token" button',
                'Mark tokens: Serving -> Complete',
                'Mark No-Show for absent customers',
                'Transfer tokens to other counters',
                'Enable Break Mode (pauses queue)',
                'View current serving history',
            ]
        },
        {
            'title': 'User / Customer',
            'sub': 'Self-service tokens & appointments',
            'icon_bg': C_PURPLE_L, 'icon_fg': C_PURPLE,
            'items': [
                'Register & login to personal account',
                'Scan QR Code to get walk-in token',
                'Pre-book advance appointments',
                'Track live queue position real-time',
                'See estimated wait time',
                'Receive alerts when turn arrives',
                'View service history and past visits',
            ]
        },
    ]

    cw = (W - Inches(1.0)) / 3 - Inches(0.08)
    cy = Inches(1.05); ch = H - cy - Inches(0.22)
    colors = [C_PRIMARY, C_SUCCESS, C_PURPLE]
    color_l = [C_PRIMARY_L, C_SUCCESS_L, C_PURPLE_L]

    for i, role in enumerate(roles):
        x = Inches(0.4) + i * (cw + Inches(0.12))
        card(sl, x, cy, cw, ch)

        # Icon badge
        ib = sl.shapes.add_shape(9, x + Inches(0.2), cy + Inches(0.18), Inches(0.6), Inches(0.6))
        set_shape_fill(ib, role['icon_bg'])
        remove_border(ib)

        # Title
        add_text(sl, role['title'], x + Inches(0.15), cy + Inches(0.88), cw - Inches(0.2),
                 Inches(0.3), size=14, bold=True, color=C_DARK, font_name='Calibri')
        add_text(sl, role['sub'], x + Inches(0.15), cy + Inches(1.18), cw - Inches(0.2),
                 Inches(0.22), size=10.5, color=C_LIGHT, font_name='Calibri')

        # Divider
        dv = sl.shapes.add_shape(1, x + Inches(0.15), cy + Inches(1.45), cw - Inches(0.3), Inches(0.01))
        set_shape_fill(dv, color_l[i]); remove_border(dv)

        # Items
        bullet_list(sl, role['items'], x + Inches(0.18), cy + Inches(1.58),
                    cw - Inches(0.25), size=11, dot_color=colors[i])

    return sl


def slide_05_features(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 5, 'Key Features', 'Core functionalities of the QueueFlow system', 'Features')

    features = [
        ('QR Code Walk-In Tokens', C_PRIMARY_L, C_PRIMARY,
         'Admin generates branch-specific QR poster. Customer scans and instantly gets digital '
         'token with queue position and estimated wait time. Zero paperwork required.'),
        ('Advance Appointment Booking', C_SUCCESS_L, C_SUCCESS,
         'Users pre-book future date slots. Cron runs daily at 7:00 AM and automatically converts '
         "that day's appointments into active queue tokens. Zero manual effort."),
        ('AI Wait-Time Calculator', C_PURPLE_L, C_PURPLE,
         'Formula: (Tokens Ahead x Avg Service Duration) / Active Counters. Predicts precise '
         'wait using live historical data. Updates in real-time as the queue moves.'),
        ('Priority Queue System', C_WARNING_L, C_WARNING,
         'Smart routing: Emergency (1) -> VIP (2) -> Senior Citizen (3) -> Normal (4). '
         'MongoDB sorts by priority -> queuePosition -> createdAt automatically.'),
        ('Live Queue Tracker', C_PRIMARY_L, C_PRIMARY,
         'Real-time dashboard showing current token status (waiting/called/serving), tokens '
         'ahead count, and instant notification when customer turn arrives. No page reload needed.'),
        ('Security & Rate Limiting', C_SUCCESS_L, C_SUCCESS,
         'JWT + HTTP-only cookies. express-rate-limit: 10 login attempts/10 min, 30 auth/15 min, '
         '1000 API calls/15 min. Blocks DDoS & brute-force attacks completely.'),
    ]

    cols = 2; rows = 3
    cw = (W - Inches(1.0)) / cols - Inches(0.08)
    ch = (H - Inches(1.15)) / rows - Inches(0.1)

    for idx, (title, bg_, fg_, desc) in enumerate(features):
        col = idx % cols; row = idx // cols
        x = Inches(0.4) + col * (cw + Inches(0.18))
        y = Inches(1.05) + row * (ch + Inches(0.1))
        c_sh = card(sl, x, y, cw, ch)
        # accent top bar
        ab = sl.shapes.add_shape(1, x, y, cw, Inches(0.055))
        set_shape_fill(ab, fg_); remove_border(ab)
        # title
        add_text(sl, title, x + Inches(0.15), y + Inches(0.1), cw - Inches(0.2),
                 Inches(0.28), size=12.5, bold=True, color=fg_, font_name='Calibri')
        # desc
        add_text(sl, desc, x + Inches(0.15), y + Inches(0.42), cw - Inches(0.22),
                 ch - Inches(0.52), size=10.5, color=C_MID, wrap=True, font_name='Calibri')

    return sl


def slide_06_techstack(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 6, 'Technology Stack', 'Full MERN Stack — modern, scalable, and maintainable', 'Tech Stack')

    tech = [
        ('Frontend', [
            ('React 18', 'Component-based UI library'),
            ('Vite 7', 'Lightning-fast build tool'),
            ('Tailwind CSS v4', 'Utility-first styling'),
            ('React Router v6', 'Client-side routing'),
            ('Axios', 'HTTP client for API calls'),
            ('QRCode.react', 'QR code generation'),
        ], C_PRIMARY_L, C_PRIMARY),
        ('Backend', [
            ('Node.js (ES Modules)', 'JavaScript runtime'),
            ('Express.js 5', 'Web application framework'),
            ('node-cron', 'Job scheduler (7 AM daily)'),
            ('express-rate-limit', 'DDoS protection'),
            ('cookie-parser', 'HTTP cookie middleware'),
            ('cors', 'Cross-origin resource sharing'),
        ], C_SUCCESS_L, C_SUCCESS),
        ('Database', [
            ('MongoDB', 'NoSQL document database'),
            ('Mongoose 9', 'ODM with schema validation'),
            ('Compound Indexes', 'Priority sort optimization'),
            ('ObjectId References', 'Document relationships'),
            ('Schema Validators', 'NoSQL injection prevention'),
            ('7 Collections', 'Normalized data architecture'),
        ], C_WARNING_L, C_WARNING),
        ('Auth & Security', [
            ('JSON Web Tokens', 'Stateless authentication'),
            ('bcrypt', 'Password hashing'),
            ('HTTP-only Cookies', 'XSS prevention'),
            ('AdminRoute Guard', 'Role-based middleware'),
            ('ManagerRoute Guard', 'Staff-level middleware'),
            ('Input Validation', 'Mongoose schema checks'),
        ], C_PURPLE_L, C_PURPLE),
        ('Background Jobs', [
            ('node-cron', 'Background scheduler'),
            ('0 7 * * *', 'Daily at 7:00 AM'),
            ('0 * * * *', 'Hourly token cleanup'),
            ('Auto Token Generation', 'From appointments'),
            ('Stale Token Cleanup', 'Auto-cancel expired'),
            ('Zero Manual Effort', 'Fully automated'),
        ], C_PRIMARY_L, C_ACCENT),
        ('Dev Tools', [
            ('VS Code', 'Code editor'),
            ('Postman', 'API testing'),
            ('Git & GitHub', 'Version control'),
            ('npm', 'Package manager'),
            ('dotenv', 'Environment variables'),
            ('nodemon', 'Dev auto-restart'),
        ], C_SUCCESS_L, C_MID),
    ]

    cols = 3; rows = 2
    cw = (W - Inches(1.0)) / cols - Inches(0.08)
    ch = (H - Inches(1.15)) / rows - Inches(0.12)

    for idx, (title, items, bg_, fg_) in enumerate(tech):
        col = idx % cols; row = idx // cols
        x = Inches(0.4) + col * (cw + Inches(0.12))
        y = Inches(1.05) + row * (ch + Inches(0.12))
        card(sl, x, y, cw, ch, bg_)
        # title
        add_text(sl, title, x + Inches(0.15), y + Inches(0.08), cw - Inches(0.2),
                 Inches(0.28), size=13, bold=True, color=fg_, font_name='Calibri')
        # items grid
        iw = (cw - Inches(0.3)) / 2
        for ii, (name, _desc) in enumerate(items):
            col2 = ii % 2; row2 = ii // 2
            ix = x + Inches(0.15) + col2 * iw
            iy = y + Inches(0.42) + row2 * Inches(0.32)
            p_sh = sl.shapes.add_shape(1, ix, iy, iw - Inches(0.06), Inches(0.25))
            set_shape_fill(p_sh, C_WHITE)
            set_shape_border(p_sh, C_BORDER, 0.5)
            set_shape_round(p_sh)
            tf = p_sh.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
            r = p.add_run(); r.text = name
            r.font.size = Pt(9.5); r.font.bold = True; r.font.color.rgb = C_MID; r.font.name = 'Calibri'

    return sl


def slide_07_architecture(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 7, 'System Architecture — MVC Pattern',
               'Model-View-Controller with centralised routing entry point', 'Architecture')

    # Left: MVC flow diagram
    lw = Inches(5.5)
    layers = [
        ('View Layer (React Frontend)', 'Admin Dashboard  |  Staff Counter  |  User Live Tracker', C_PRIMARY_L, C_PRIMARY),
        ('Controller Layer (Express.js)', 'auth  |  token  |  counter  |  appointment  |  dashboard', C_SUCCESS_L, C_SUCCESS),
        ('Model Layer (Mongoose Schemas)', 'User  |  QueueToken  |  Appointment  |  Counter  |  VisitHistory', C_PURPLE_L, C_PURPLE),
        ('MongoDB — Central Database', 'All roles, tokens, analytics, history — single source of truth', C_WARNING_L, C_WARNING),
    ]
    arrows = ['HTTP Request via Axios', 'Mongoose Query', 'Read / Write']
    lx = Inches(0.45); ly = Inches(1.08); box_h = Inches(0.72); gap = Inches(0.38)

    for i, (title, sub, bg_, fg_) in enumerate(layers):
        by = ly + i * (box_h + gap)
        bx_sh = sl.shapes.add_shape(1, lx, by, lw, box_h)
        set_shape_fill(bx_sh, bg_)
        set_shape_border(bx_sh, fg_, 1.0)
        set_shape_round(bx_sh)
        add_text(sl, title, lx + Inches(0.15), by + Inches(0.06), lw - Inches(0.2),
                 Inches(0.3), size=12.5, bold=True, color=fg_, font_name='Calibri')
        add_text(sl, sub, lx + Inches(0.15), by + Inches(0.38), lw - Inches(0.2),
                 Inches(0.28), size=10, color=C_MID, font_name='Calibri')
        if i < len(arrows):
            ay = by + box_h
            add_text(sl, f'    {arrows[i]}', lx, ay, lw, gap,
                     size=10, color=C_LIGHT, align=PP_ALIGN.CENTER, font_name='Calibri')

    # Right: Models + Routing
    rx = lx + lw + Inches(0.3)
    rw = W - rx - Inches(0.35)

    # Models card
    mc_h = Inches(3.1)
    card(sl, rx, Inches(1.05), rw, mc_h)
    card_title(sl, 'Key Models (7 Collections)', rx, Inches(1.05), rw, '')
    models = [
        'User.model.js  —  Admin, Staff & User accounts with roles',
        'QueueToken.model.js  —  Tokens + status lifecycle',
        'Appointment.model.js  —  Advance booking management',
        'Counter.model.js  —  Physical counter & staff assignment',
        'VisitHistory.model.js  —  Completed logs for analytics',
        'Branch.model.js & Service.model.js  —  Config data',
    ]
    bullet_list(sl, models, rx + Inches(0.15), Inches(1.52), rw - Inches(0.2), size=10.5)

    # Routing card
    ry2 = Inches(1.05) + mc_h + Inches(0.12)
    rc_h = H - ry2 - Inches(0.25)
    card(sl, rx, ry2, rw, rc_h)
    card_title(sl, 'Centralised Routing (index.js)', rx, ry2, rw, '')
    routes = [
        'All requests enter via single index.js entry point',
        'JWT middleware validates every protected route',
        '/api/auth  ->  authentication + registration',
        '/api/token  ->  queue token generation & tracking',
        '/api/staff  ->  counter & queue processing routes',
        '/api/admin  ->  branch, service, counter management',
    ]
    bullet_list(sl, routes, rx + Inches(0.15), ry2 + Inches(0.52), rw - Inches(0.2), size=10.5)

    return sl


def slide_08_db_design(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 8, 'Database Design',
               'MongoDB schemas, relationships & data architecture', 'Database')

    lw = (W - Inches(1.0)) / 2 - Inches(0.06)
    ly = Inches(1.05)

    # Collections card
    card(sl, Inches(0.45), ly, lw, Inches(3.1))
    card_title(sl, 'Main Collections (7 Models)', Inches(0.45), ly, lw, '')
    collections = [
        'users  —  role, name, email, hashedPassword, branchId',
        'queuetokens  —  tokenNumber, userId, status, priority, queuePosition, serviceId, counterId',
        'appointments  —  userId, branchId, serviceId, scheduledDate, slot, status',
        'branches  —  name, location, isActive, QR config data',
        'services  —  name, branchId, avgServiceDuration',
        'counters  —  name, staffId, serviceId, isOccupied, isOpen',
        'visithistories  —  tokenId, waitMins, serviceMins, date',
    ]
    bullet_list(sl, collections, Inches(0.58), ly + Inches(0.52), lw - Inches(0.18), size=10.5)

    # Relationships card
    rel_y = ly + Inches(3.22)
    rel_h = H - rel_y - Inches(0.25)
    card(sl, Inches(0.45), rel_y, lw, rel_h)
    card_title(sl, 'Data Relationships', Inches(0.45), rel_y, lw, '')
    add_text(sl,
             'Branch  ->  has many Services\n'
             'Service  ->  has many Counters\n'
             'User  ->  generates QueueTokens\n'
             'Token  ->  linked to Service + Counter\n'
             'Completed Token  ->  spawns VisitHistory\n'
             'VisitHistory  ->  powers Analytics reports',
             Inches(0.58), rel_y + Inches(0.45), lw - Inches(0.18), rel_h - Inches(0.5),
             size=11, color=C_MID, wrap=True, font_name='Calibri')

    # Code block (right side)
    rx = Inches(0.51) + lw
    code_h = H - ly - Inches(0.25)
    code_bg = sl.shapes.add_shape(1, rx, ly, lw, code_h)
    set_shape_fill(code_bg, C_CODE_BG)
    set_shape_border(code_bg, RGBColor(0x1E, 0x29, 0x3B), 0.5)
    set_shape_round(code_bg)

    lines = [
        ('// QueueToken Schema (core model)', C_CODE_CMT),
        ('const tokenSchema = new Schema({', C_CODE_TXT),
        ('  tokenNumber: { type: String, required: true },', C_CODE_TXT),
        ('  userId:     { type: ObjectId, ref: "User" },', C_CODE_TXT),
        ('  serviceId:  { type: ObjectId, ref: "Service" },', C_CODE_TXT),
        ('  counterId:  { type: ObjectId, ref: "Counter" },', C_CODE_TXT),
        ('  status: {', C_CODE_TXT),
        ('    type: String,', C_CODE_TXT),
        ('    enum: ["waiting","called","serving","served","no-show"],', C_CODE_STR),
        ('    default: "waiting"', C_CODE_STR),
        ('  },', C_CODE_TXT),
        ('  priority:  { type: Number, default: 4 },', C_CODE_TXT),
        ('  // 1=Emergency 2=VIP 3=Senior 4=Normal', C_CODE_CMT),
        ('  queuePosition: { type: Number },', C_CODE_TXT),
        ('  arrivedAt: Date, calledAt: Date, servedAt: Date,', C_CODE_TXT),
        ('  source: { enum: ["walkin","appointment"] }', C_CODE_TXT),
        ('}, { timestamps: true });', C_CODE_TXT),
        ('', C_CODE_TXT),
        ('// Compound index for fast priority sort', C_CODE_CMT),
        ('tokenSchema.index({', C_CODE_TXT),
        ('  priority: 1, queuePosition: 1, createdAt: 1', C_CODE_FN),
        ('});', C_CODE_TXT),
    ]

    txb = sl.shapes.add_textbox(rx + Inches(0.15), ly + Inches(0.18),
                                  lw - Inches(0.28), code_h - Inches(0.3))
    tf = txb.text_frame; tf.word_wrap = False
    remove_border(txb); set_shape_no_fill(txb)
    for ii, (ln_text, c_) in enumerate(lines):
        if ii == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        r = p.add_run(); r.text = ln_text
        r.font.size = Pt(9.5); r.font.color.rgb = c_; r.font.name = 'Consolas'

    return sl


def slide_09_user_flow(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 9, 'User / Customer Workflow',
               'Complete step-by-step journey from arrival to service completion', 'User Flow')

    # Left steps
    lw = (W - Inches(1.0)) / 2 - Inches(0.06)
    y = Inches(1.08)
    steps_l = [
        ('1', 'Register & Login', 'Create account (Name, Email, Phone). JWT token issued. Redirected to personal User dashboard.'),
        ('2', 'Choose Path: Walk-in OR Appointment', 'Option A: Scan QR Code at branch for instant walk-in token. Option B: Pre-book future date/slot online.'),
        ('3', 'Token Generated', 'Backend atomically allocates unique token (e.g. SERV-005). Priority queue sorting applied automatically.'),
        ('4', 'Live Queue Tracking', 'Dashboard shows: Token Status (waiting/called/serving), Tokens Ahead count, and Estimated Wait Time.'),
    ]
    for n, title, desc in steps_l:
        y = step_item(sl, n, title, desc, Inches(0.45), y, lw)

    # AI formula highlight
    hl = sl.shapes.add_shape(1, Inches(0.45), y + Inches(0.05), lw, Inches(0.72))
    set_shape_fill(hl, C_PRIMARY_L)
    set_shape_border(hl, C_PRIMARY, 1.0)
    set_shape_round(hl)
    add_text(sl, 'AI Wait-Time Formula', Inches(0.6), y + Inches(0.1), lw - Inches(0.2),
             Inches(0.25), size=12, bold=True, color=C_PRIMARY, font_name='Calibri')
    add_text(sl, 'Wait = (Tokens Ahead x Avg Duration) / Active Counters  — updated real-time',
             Inches(0.6), y + Inches(0.36), lw - Inches(0.2), Inches(0.28),
             size=10.5, color=C_MID, font_name='Calibri')

    # Right steps
    rx = Inches(0.51) + lw
    y2 = Inches(1.08)
    steps_r = [
        ('5', 'Alert: Your Turn!', 'Staff calls token -> status -> "called" -> screen alert fires -> customer walks to counter.'),
        ('6', 'Service at Counter', 'Staff starts serving -> token becomes "serving" -> service request processed by agent.'),
        ('7', 'Transfer or Complete', 'If secondary help needed -> transfer. Otherwise Staff marks "Complete" -> counter freed.'),
        ('8', 'Visit History Saved', 'Token archived to VisitHistory with wait time, service time & staff data for analytics.'),
    ]
    for n, title, desc in steps_r:
        y2 = step_item(sl, n, title, desc, rx, y2, lw, C_SUCCESS)

    return sl


def slide_10_staff_admin_flow(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 10, 'Staff & Admin Workflow',
               'Counter operations and system administration flows', 'Operations')

    lw = (W - Inches(1.0)) / 2 - Inches(0.06)

    # Staff section
    sb = sl.shapes.add_shape(1, Inches(0.45), Inches(1.05), Inches(0.9), Inches(0.3))
    set_shape_fill(sb, C_SUCCESS_L); remove_border(sb); set_shape_round(sb)
    tf = sb.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = 'STAFF WORKFLOW'; r.font.size = Pt(10); r.font.bold = True
    r.font.color.rgb = C_SUCCESS; r.font.name = 'Calibri'

    y = Inches(1.45)
    staff_steps = [
        ('1', 'Login & Open Counter', 'Staff logs in, sees assigned counter, clicks "Open Counter" to join the active queue pool.'),
        ('2', 'Call Next Token', 'Backend queries: waiting tokens sorted by Priority -> queuePosition -> createdAt. Highest priority first.'),
        ('3', 'Serve -> Complete / No-Show', 'Mark "Start Serving" -> process request -> "Complete" or "No-Show" if customer absent.'),
        ('4', 'Break Mode / Close Counter', 'Staff takes break -> queue pauses for this counter. End of shift -> "Close Counter".'),
        ('5', 'Token Transfer', 'If unable to serve -> transfer token to another counter. Customer retains position.'),
    ]
    for n, title, desc in staff_steps:
        y = step_item(sl, n, title, desc, Inches(0.45), y, lw, C_SUCCESS)

    # Admin section
    rx = Inches(0.51) + lw
    ab_ = sl.shapes.add_shape(1, rx, Inches(1.05), Inches(0.9), Inches(0.3))
    set_shape_fill(ab_, C_PRIMARY_L); remove_border(ab_); set_shape_round(ab_)
    tf = ab_.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = 'ADMIN WORKFLOW'; r.font.size = Pt(10); r.font.bold = True
    r.font.color.rgb = C_PRIMARY; r.font.name = 'Calibri'

    y2 = Inches(1.45)
    admin_steps = [
        ('1', 'Initial System Setup', 'Admin creates branch -> adds services -> configures service counters for that branch.'),
        ('2', 'Create Staff Accounts', 'Admin registers Staff -> assigns to specific counters -> defines services and permissions.'),
        ('3', 'Generate QR Code Poster', 'Admin generates printable QR for branch -> customers scan to get walk-in tokens instantly.'),
        ('4', 'Monitor & Analytics', 'Real-time dashboard: daily tokens served, average wait times, staff efficiency, cancellations.'),
        ('5', 'System Configuration', 'Update branch hours, add/remove services, reassign staff, view historical performance data.'),
    ]
    for n, title, desc in admin_steps:
        y2 = step_item(sl, n, title, desc, rx, y2, lw, C_PRIMARY)

    return sl


def slide_11_cron_security(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 11, 'Background Jobs & Security Logic',
               'Automated cron scheduler + JWT + rate limiting explained', 'Automation')

    lw = (W - Inches(1.0)) / 2 - Inches(0.06)
    cy = Inches(1.05)

    # Cron card
    cron_h = Inches(2.8)
    card(sl, Inches(0.45), cy, lw, cron_h)
    card_title(sl, 'Cron Scheduler (appointmentScheduler.js)', Inches(0.45), cy, lw, '')
    cron_items = [
        'Daily 7:00 AM (0 7 * * *)  ->  Auto-converts today\'s appointments to QueueTokens',
        'Hourly (0 * * * *)  ->  Scans stale/expired tokens, marks cancelled, cleans DB',
        'Runs silently in background every day, zero manual intervention needed',
        'appointmentScheduler.js — registered at server startup in index.js',
    ]
    bullet_list(sl, cron_items, Inches(0.58), cy + Inches(0.52), lw - Inches(0.18))

    # Priority queue sort
    pq_y = cy + cron_h + Inches(0.12)
    pq_h = H - pq_y - Inches(0.25)
    card(sl, Inches(0.45), pq_y, lw, pq_h)
    card_title(sl, 'Priority Queue Sort Order', Inches(0.45), pq_y, lw, '')
    priorities = [
        ('1', 'Emergency', C_RED, C_RED_L),
        ('2', 'VIP Customer', C_WARNING, C_WARNING_L),
        ('3', 'Senior Citizen', C_PURPLE, C_PURPLE_L),
        ('4', 'Normal', C_SUCCESS, C_SUCCESS_L),
    ]
    for idx_, (num_, lbl_, fg_, bg_) in enumerate(priorities):
        px_ = Inches(0.58)
        py_ = pq_y + Inches(0.52) + idx_ * Inches(0.55)
        pb = sl.shapes.add_shape(1, px_, py_, lw - Inches(0.2), Inches(0.45))
        set_shape_fill(pb, bg_); remove_border(pb); set_shape_round(pb)
        add_text(sl, f'Priority {num_}: {lbl_}', px_ + Inches(0.15), py_ + Inches(0.09),
                 lw - Inches(0.4), Inches(0.25), size=11.5, bold=True, color=fg_, font_name='Calibri')

    # Right: Security
    rx = Inches(0.51) + lw
    sec_h = Inches(2.5)
    card(sl, rx, cy, lw, sec_h)
    card_title(sl, 'Security — JWT & Rate Limiting', rx, cy, lw, '')
    sec_items = [
        'Login Limiter  ->  Max 10 failed logins per 10 min per IP (blocks brute force)',
        'Auth Limiter  ->  Max 30 auth requests per 15 minutes',
        'API Limiter  ->  Max 1000 API calls per 15 min (blocks DDoS)',
        'HTTP-only cookies  ->  XSS token theft prevention',
        'Mongoose validators  ->  NoSQL injection prevention',
        'CORS configured  ->  Only frontend origin allowed',
    ]
    bullet_list(sl, sec_items, rx + Inches(0.15), cy + Inches(0.52), lw - Inches(0.2))

    # Visit archival
    va_y = cy + sec_h + Inches(0.12)
    va_h = H - va_y - Inches(0.25)
    card(sl, rx, va_y, lw, va_h)
    card_title(sl, 'Visit Archival & Analytics Logic', rx, va_y, lw, '')
    va_items = [
        'Token marked "Served" -> counter released (isOccupied = false)',
        'Total Wait = calledAt - arrivedAt  (in minutes)',
        'Service Time = servedAt - calledAt  (in minutes)',
        'VisitHistory document auto-created for lifetime reporting',
        'Admin sees daily averages from accumulated VisitHistory',
    ]
    bullet_list(sl, va_items, rx + Inches(0.15), va_y + Inches(0.52), lw - Inches(0.2))

    return sl


def slide_12_ss_login_dashboard(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 12, 'Application Screenshots — Login & Dashboard',
               'Login page and Admin Dashboard overview', 'Screenshots')

    lw = (W - Inches(1.1)) / 2
    sh = H - Inches(1.4)

    # Login
    add_text(sl, 'Login Page', Inches(0.45), Inches(1.0), lw, Inches(0.28),
             size=12, bold=True, color=C_DARK, font_name='Calibri')
    add_screenshot(sl, ss('login.png'), Inches(0.45), Inches(1.32), lw, sh)

    # Dashboard
    rx = Inches(0.55) + lw
    add_text(sl, 'Admin Dashboard', rx, Inches(1.0), lw, Inches(0.28),
             size=12, bold=True, color=C_DARK, font_name='Calibri')
    add_screenshot(sl, ss('admin_dashboard.png'), rx, Inches(1.32), lw, sh)
    return sl


def slide_13_ss_branches_counters(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 13, 'Application Screenshots — Branches & Counters',
               'Branch management and counter configuration screens', 'Screenshots')

    lw = (W - Inches(1.1)) / 2
    sh = H - Inches(1.4)
    add_text(sl, 'Branches Management', Inches(0.45), Inches(1.0), lw, Inches(0.28),
             size=12, bold=True, color=C_DARK, font_name='Calibri')
    add_screenshot(sl, ss('branches_page.png'), Inches(0.45), Inches(1.32), lw, sh)

    rx = Inches(0.55) + lw
    add_text(sl, 'Service Counters', rx, Inches(1.0), lw, Inches(0.28),
             size=12, bold=True, color=C_DARK, font_name='Calibri')
    add_screenshot(sl, ss('counters_page.png'), rx, Inches(1.32), lw, sh)
    return sl


def slide_14_ss_tokens(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 14, 'Application Screenshots — Queue Tokens & Appointments',
               'Token management and appointment booking screens', 'Screenshots')

    lw = (W - Inches(1.1)) / 2
    sh = H - Inches(1.4)
    add_text(sl, 'Queue Tokens Management', Inches(0.45), Inches(1.0), lw, Inches(0.28),
             size=12, bold=True, color=C_DARK, font_name='Calibri')
    add_screenshot(sl, ss('tokens_page.png'), Inches(0.45), Inches(1.32), lw, sh)

    rx = Inches(0.55) + lw
    add_text(sl, 'Appointment Booking', rx, Inches(1.0), lw, Inches(0.28),
             size=12, bold=True, color=C_DARK, font_name='Calibri')
    add_screenshot(sl, ss('appointments_page.png'), rx, Inches(1.32), lw, sh)
    return sl


def slide_15_ss_analytics(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 15, 'Application Screenshots — Analytics & Users',
               'Visit history analytics and user management screens', 'Screenshots')

    lw = (W - Inches(1.1)) / 2
    sh = H - Inches(1.4)
    add_text(sl, 'Analytics / Visit History', Inches(0.45), Inches(1.0), lw, Inches(0.28),
             size=12, bold=True, color=C_DARK, font_name='Calibri')
    add_screenshot(sl, ss('analytics_page.png'), Inches(0.45), Inches(1.32), lw, sh)

    rx = Inches(0.55) + lw
    add_text(sl, 'Users Management', rx, Inches(1.0), lw, Inches(0.28),
             size=12, bold=True, color=C_DARK, font_name='Calibri')
    add_screenshot(sl, ss('users_page.png'), rx, Inches(1.32), lw, sh)
    return sl


def slide_16_challenges(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 16, 'Challenges & Solutions',
               'Key technical problems encountered and how they were solved', 'Challenges')

    challenges = [
        ('Race Conditions in Token Allocation',
         'Multiple users booking same queue position simultaneously caused data conflicts.',
         'Implemented atomic MongoDB operations using findOneAndUpdate with $inc and sorted queries to guarantee unique queue positions without collisions.'),
        ('Real-Time Queue Updates Without WebSockets',
         'Customers needed live updates but adding WebSocket layer would increase complexity.',
         'Used React polling intervals with Axios for periodic status checks, providing near-real-time feel without full WebSocket infrastructure.'),
        ('Cron Job Appointment Conversion',
         'Ensuring daily 7 AM appointment-to-token conversion runs reliably every day.',
         'Used node-cron with idempotent logic — checks if token already exists before creating to prevent duplicates on re-runs.'),
        ('Priority Queue Sorting at Scale',
         'Sorting tokens by 3 fields (priority, queuePosition, createdAt) efficiently.',
         'Added compound MongoDB index on {priority:1, queuePosition:1, createdAt:1} ensuring O(log n) sort performance instead of O(n).'),
        ('Role-Based Route Protection',
         'Ensuring staff cannot access admin routes and vice versa across all API endpoints.',
         'Created separate AdminRoute and ManagerRoute middlewares applied per router, with JWT role claim verification at each protected endpoint.'),
        ('Environment Variable Management',
         'Managing DB credentials, JWT secrets across dev and prod environments safely.',
         'Used dotenv with .env.example template. Separate .env files for backend/frontend with strict .gitignore to prevent secret leakage.'),
    ]

    cols = 2
    cw = (W - Inches(1.0)) / cols - Inches(0.08)
    rows = 3
    ch = (H - Inches(1.15)) / rows - Inches(0.1)

    for idx, (title, prob, sol) in enumerate(challenges):
        col = idx % cols; row = idx // cols
        x = Inches(0.4) + col * (cw + Inches(0.18))
        y = Inches(1.05) + row * (ch + Inches(0.1))
        card(sl, x, y, cw, ch)
        # accent top bar
        ab = sl.shapes.add_shape(1, x, y, cw, Inches(0.055))
        set_shape_fill(ab, C_WARNING); remove_border(ab)
        add_text(sl, title, x + Inches(0.15), y + Inches(0.1), cw - Inches(0.2),
                 Inches(0.28), size=12, bold=True, color=C_DARK, font_name='Calibri')
        add_text(sl, 'Challenge: ' + prob,
                 x + Inches(0.15), y + Inches(0.4), cw - Inches(0.22), Inches(0.5),
                 size=9.5, color=C_RED, wrap=True, font_name='Calibri')
        add_text(sl, 'Solution: ' + sol,
                 x + Inches(0.15), y + Inches(0.9), cw - Inches(0.22), ch - Inches(1.0),
                 size=9.5, color=C_MID, wrap=True, font_name='Calibri')

    return sl


def slide_17_learning(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 17, 'Learning Outcomes & Work Culture',
               'Skills gained during 6-month TechCadd internship', 'Learning')

    lw = (W - Inches(1.0)) / 2 - Inches(0.06)
    cy = Inches(1.05)
    ch = H - cy - Inches(0.25)

    # Technical skills
    card(sl, Inches(0.45), cy, lw, ch)
    add_text(sl, 'Technical Skills Acquired', Inches(0.6), cy + Inches(0.1), lw - Inches(0.2),
             Inches(0.3), size=14, bold=True, color=C_PRIMARY, font_name='Calibri')

    tech_skills = [
        ('MERN Stack', 'Full-stack app development from scratch with MongoDB, Express, React & Node'),
        ('RBAC Design', 'Designing role-based access control systems with JWT middleware chains'),
        ('MongoDB Indexes', 'Creating compound indexes for multi-field priority sorting performance'),
        ('Background Jobs', 'Implementing cron schedulers with node-cron for automated workflows'),
        ('Security Practices', 'JWT auth, bcrypt hashing, HTTP-only cookies, rate limiting setup'),
        ('API Design', 'RESTful API architecture with proper status codes and error handling'),
        ('Version Control', 'Professional Git workflow with feature branches and pull requests'),
    ]
    y_ = cy + Inches(0.48)
    for skill, desc in tech_skills:
        # skill badge
        sb = sl.shapes.add_shape(1, Inches(0.58), y_, Inches(1.3), Inches(0.22))
        set_shape_fill(sb, C_PRIMARY_L); remove_border(sb); set_shape_round(sb)
        tf = sb.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = skill; r.font.size = Pt(9.5); r.font.bold = True
        r.font.color.rgb = C_PRIMARY; r.font.name = 'Calibri'
        add_text(sl, desc, Inches(1.98), y_, lw - Inches(1.65), Inches(0.3),
                 size=10, color=C_MID, wrap=True, font_name='Calibri')
        y_ += Inches(0.55)

    # Work culture & soft skills
    rx = Inches(0.51) + lw
    card(sl, rx, cy, lw, ch)
    add_text(sl, 'Work Culture & Soft Skills', rx + Inches(0.15), cy + Inches(0.1), lw - Inches(0.2),
             Inches(0.3), size=14, bold=True, color=C_SUCCESS, font_name='Calibri')

    soft = [
        'Professional code review processes and feedback integration',
        'Daily standups and sprint planning with project milestones',
        'Documentation-first approach for all APIs and modules',
        'Client requirement analysis and translating to tech specs',
        'Debugging complex async issues in production-like environment',
        'Time management: delivering features within sprint deadlines',
        'Team collaboration using Git branches and code reviews',
        'Presenting demos to supervisors and incorporating feedback',
    ]
    bullet_list(sl, soft, rx + Inches(0.15), cy + Inches(0.52), lw - Inches(0.22),
                dot_color=C_SUCCESS)

    # TechCadd details at bottom
    tc_y = cy + ch - Inches(1.1)
    tc_bg = sl.shapes.add_shape(1, rx + Inches(0.15), tc_y, lw - Inches(0.3), Inches(0.9))
    set_shape_fill(tc_bg, C_SUCCESS_L); remove_border(tc_bg); set_shape_round(tc_bg)
    add_text(sl, 'TechCadd, Mohali — Internship Duration: 6 Months\nSupervisor: Sandeep Kaur  |  Period: Jan–July 2026',
             rx + Inches(0.25), tc_y + Inches(0.12), lw - Inches(0.5), Inches(0.65),
             size=11, bold=True, color=C_SUCCESS, wrap=True, font_name='Calibri')

    return sl


def slide_18_future(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 18, 'Future Scope & Enhancements',
               'Planned improvements and upcoming features for QueueFlow', 'Future Scope')

    future = [
        ('SMS / WhatsApp Notifications', C_PRIMARY_L, C_PRIMARY,
         'Integrate Twilio or MSG91 to send real-time SMS/WhatsApp alerts when token is called. '
         'Customers can step away from the waiting area and return just in time.'),
        ('Mobile App (React Native)', C_SUCCESS_L, C_SUCCESS,
         'Build cross-platform mobile app for Android/iOS using React Native. Customers can '
         'scan QR, book appointments, and track queue status all from their phone.'),
        ('Advanced AI Analytics', C_PURPLE_L, C_PURPLE,
         'ML model to predict peak hours, staff staffing requirements, and suggest optimal '
         'counter configuration based on historical visit pattern data.'),
        ('Multi-Branch Admin Panel', C_WARNING_L, C_WARNING,
         'Super-Admin role to oversee all branches from single unified dashboard with '
         'cross-branch analytics, performance comparison and centralized config.'),
        ('Customer Rating System', C_PRIMARY_L, C_ACCENT,
         'Post-service customer feedback and star rating system. Staff performance metrics '
         'calculated from customer satisfaction scores and service speed KPIs.'),
        ('Digital Display Board Integration', C_SUCCESS_L, C_MID,
         'Large display screens at branches showing live token queue in real-time. '
         'WebSocket-based live updates so physical display mirrors system state instantly.'),
    ]

    cols = 2; rows = 3
    cw = (W - Inches(1.0)) / cols - Inches(0.08)
    ch = (H - Inches(1.15)) / rows - Inches(0.1)

    for idx, (title, bg_, fg_, desc) in enumerate(future):
        col = idx % cols; row = idx // cols
        x = Inches(0.4) + col * (cw + Inches(0.18))
        y = Inches(1.05) + row * (ch + Inches(0.1))
        card(sl, x, y, cw, ch, bg_)
        # number
        nb = sl.shapes.add_shape(1, x + Inches(0.12), y + Inches(0.1), Inches(0.32), Inches(0.32))
        set_shape_fill(nb, fg_); remove_border(nb); set_shape_round(nb)
        tf = nb.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = str(idx + 1); r.font.size = Pt(11); r.font.bold = True
        r.font.color.rgb = C_WHITE; r.font.name = 'Calibri'
        add_text(sl, title, x + Inches(0.52), y + Inches(0.12), cw - Inches(0.65),
                 Inches(0.28), size=12.5, bold=True, color=fg_, font_name='Calibri')
        add_text(sl, desc, x + Inches(0.15), y + Inches(0.46), cw - Inches(0.22),
                 ch - Inches(0.55), size=10.5, color=C_MID, wrap=True, font_name='Calibri')

    return sl


def slide_19_conclusion(prs):
    sl = blank_slide(prs)
    bg_rect(sl, C_BG)
    header_bar(sl, 19, 'Conclusion',
               'Summary of achievements and impact of QueueFlow', 'Conclusion')

    # Big summary card
    lw = (W - Inches(1.0)) / 2 - Inches(0.06)
    cy = Inches(1.05)
    ch = H - cy - Inches(0.25)
    card(sl, Inches(0.45), cy, lw, ch)
    add_text(sl, 'What Was Built', Inches(0.6), cy + Inches(0.1), lw - Inches(0.2),
             Inches(0.3), size=14, bold=True, color=C_PRIMARY, font_name='Calibri')

    summary = [
        'Full MERN stack web application built from scratch in 6 months',
        'Complete RBAC with Admin, Staff and User isolated dashboards',
        'QR Code walk-in tokens and advance appointment booking system',
        'AI wait-time formula using live historical data prediction',
        'Automated cron scheduler for daily token conversion at 7 AM',
        'Priority queue system (Emergency -> VIP -> Senior -> Normal)',
        'Visit history archival for daily analytics and performance metrics',
        'JWT + HTTP-only cookie security with multi-tier rate limiting',
        '7 MongoDB collections with compound indexes for performance',
        'Full deployment-ready MERN stack with dotenv configuration',
    ]
    bullet_list(sl, summary, Inches(0.58), cy + Inches(0.52), lw - Inches(0.18))

    # Right: key metrics
    rx = Inches(0.51) + lw
    card(sl, rx, cy, lw, Inches(1.7))
    add_text(sl, 'Project Metrics', rx + Inches(0.15), cy + Inches(0.1), lw - Inches(0.2),
             Inches(0.3), size=14, bold=True, color=C_DARK, font_name='Calibri')

    metrics = [('7', 'DB Collections'), ('3', 'User Roles'), ('6', 'Months Developed'), ('20+', 'API Endpoints')]
    mw = (lw - Inches(0.3)) / 4
    for mi, (num_, lbl_) in enumerate(metrics):
        mx = rx + Inches(0.15) + mi * mw
        add_text(sl, num_, mx, cy + Inches(0.48), mw, Inches(0.45),
                 size=26, bold=True, color=C_PRIMARY, align=PP_ALIGN.CENTER, font_name='Calibri')
        add_text(sl, lbl_, mx, cy + Inches(0.98), mw, Inches(0.25),
                 size=9, color=C_LIGHT, align=PP_ALIGN.CENTER, font_name='Calibri')

    # Skills cards
    skills_y = cy + Inches(1.82)
    skills_h = H - skills_y - Inches(0.25)
    card(sl, rx, skills_y, lw, skills_h)
    add_text(sl, 'Skills Gained', rx + Inches(0.15), skills_y + Inches(0.1), lw - Inches(0.2),
             Inches(0.3), size=13, bold=True, color=C_DARK, font_name='Calibri')

    skill_tags = [
        'MERN Stack', 'RBAC Design', 'MongoDB', 'JWT Auth',
        'node-cron', 'REST APIs', 'React 18', 'Express.js',
        'Git/GitHub', 'Rate Limiting', 'Mongoose', 'Vite 7',
    ]
    pw_ = Inches(1.3); ph_ = Inches(0.26); cols_ = 3; gap_ = Inches(0.08)
    for si, st in enumerate(skill_tags):
        sc = si % cols_; sr = si // cols_
        sx = rx + Inches(0.15) + sc * (pw_ + gap_)
        sy = skills_y + Inches(0.48) + sr * Inches(0.36)
        p_sh = sl.shapes.add_shape(1, sx, sy, pw_, ph_)
        set_shape_fill(p_sh, C_BG); set_shape_border(p_sh, C_BORDER, 0.5); set_shape_round(p_sh)
        tf = p_sh.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = st; r.font.size = Pt(10); r.font.bold = True
        r.font.color.rgb = C_MID; r.font.name = 'Calibri'

    return sl


def slide_20_thankyou(prs):
    sl = blank_slide(prs)
    bg_rect(sl, grad_stops=[
        (0, 15, 23, 42),
        (60, 30, 41, 59),
        (100, 15, 23, 42),
    ])

    # Decorative glow
    for cx, cy, sz, c_ in [
        (Inches(1), Inches(2), Inches(3), RGBColor(0x1D, 0x4E, 0xD8)),
        (Inches(11), Inches(5), Inches(2.5), RGBColor(0x06, 0x6B, 0x6B)),
    ]:
        c_sh = sl.shapes.add_shape(9, cx, cy, sz, sz)
        set_shape_fill(c_sh, c_); remove_border(c_sh)

    # Thank You
    add_text(sl, 'Thank You', Inches(0.5), Inches(0.9), W - Inches(1), Inches(1.4),
             size=72, bold=True, color=C_WHITE, align=PP_ALIGN.CENTER, font_name='Calibri')
    add_text(sl, 'Questions & Discussion Welcome',
             Inches(0.5), Inches(2.35), W - Inches(1), Inches(0.45),
             size=20, color=C_MUTED, align=PP_ALIGN.CENTER, font_name='Calibri')

    # Divider
    dv = sl.shapes.add_shape(1, (W - Inches(0.8))/2, Inches(2.92), Inches(0.8), Inches(0.04))
    set_shape_fill(dv, C_ACCENT); remove_border(dv)

    # Contact info
    contacts = [
        ('STUDENT', 'Taranveer Kaur'),
        ('UID', '232706104'),
        ('PROGRAM', 'BCA (Honours)'),
        ('UNIVERSITY', 'Akal University'),
        ('INTERNSHIP', 'TechCadd, Mohali'),
        ('PERIOD', 'July 2026'),
    ]
    cw_ = Inches(2); gap_ = Inches(0.06)
    total_ = len(contacts) * cw_ + (len(contacts)-1) * gap_
    sx = (W - total_) / 2
    for i, (lbl_, val_) in enumerate(contacts):
        x = sx + i * (cw_ + gap_)
        add_text(sl, lbl_, x, Inches(3.18), cw_, Inches(0.2),
                 size=9, color=RGBColor(0x47, 0x55, 0x69), align=PP_ALIGN.CENTER, font_name='Calibri')
        add_text(sl, val_, x, Inches(3.38), cw_, Inches(0.3),
                 size=13.5, bold=True, color=C_WHITE, align=PP_ALIGN.CENTER, font_name='Calibri')

    # Project badge
    bw = Inches(4); bh = Inches(0.42)
    bb = sl.shapes.add_shape(1, (W - bw)/2, Inches(3.95), bw, bh)
    set_shape_fill(bb, C_PRIMARY); remove_border(bb); set_shape_round(bb)
    tf = bb.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = 'QueueFlow — Smart Queue Management System'
    r.font.size = Pt(13); r.font.bold = True; r.font.color.rgb = C_WHITE; r.font.name = 'Calibri'

    # Tech pills bottom
    pills = ['React 18', 'Node.js', 'MongoDB', 'Express.js', 'Vite 7', 'JWT', 'RBAC']
    pw_ = Inches(1.2); ph_ = Inches(0.28); gap_p = Inches(0.1)
    total_p = len(pills) * pw_ + (len(pills)-1) * gap_p
    px = (W - total_p) / 2
    for pill in pills:
        p_sh = sl.shapes.add_shape(1, px, Inches(4.55), pw_, ph_)
        set_shape_fill(p_sh, RGBColor(0x1E, 0x29, 0x3B))
        set_shape_border(p_sh, RGBColor(0x33, 0x41, 0x55), 0.5)
        set_shape_round(p_sh)
        tf = p_sh.text_frame; pp_ = tf.paragraphs[0]; pp_.alignment = PP_ALIGN.CENTER
        r = pp_.add_run(); r.text = pill; r.font.size = Pt(10.5); r.font.bold = True
        r.font.color.rgb = C_MUTED; r.font.name = 'Calibri'
        px += pw_ + gap_p

    # Supervisor & guide line
    add_text(sl, 'Internship Supervisor: Sandeep Kaur  |  University Guide: Ms. Rajdeep Kaur',
             Inches(0.5), Inches(5.05), W - Inches(1), Inches(0.28),
             size=11, color=RGBColor(0x47, 0x55, 0x69), align=PP_ALIGN.CENTER, font_name='Calibri')

    # Six months badge
    sm = sl.shapes.add_shape(1, (W - Inches(3.5))/2, Inches(5.45), Inches(3.5), Inches(0.32))
    set_shape_fill(sm, RGBColor(0x1E, 0x29, 0x3B)); set_shape_border(sm, RGBColor(0x33, 0x41, 0x55), 0.5)
    set_shape_round(sm)
    tf = sm.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = 'Six Months Industrial Training | BCA (Honours) | Akal University'
    r.font.size = Pt(10); r.font.color.rgb = C_MUTED; r.font.name = 'Calibri'

    return sl


# ═══════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════

def build():
    prs = Presentation()
    prs.slide_width = W
    prs.slide_height = H

    builders = [
        slide_01_title,
        slide_02_problem,
        slide_03_about,
        slide_04_roles,
        slide_05_features,
        slide_06_techstack,
        slide_07_architecture,
        slide_08_db_design,
        slide_09_user_flow,
        slide_10_staff_admin_flow,
        slide_11_cron_security,
        slide_12_ss_login_dashboard,
        slide_13_ss_branches_counters,
        slide_14_ss_tokens,
        slide_15_ss_analytics,
        slide_16_challenges,
        slide_17_learning,
        slide_18_future,
        slide_19_conclusion,
        slide_20_thankyou,
    ]

    for i, fn in enumerate(builders, 1):
        print(f"Building slide {i:02d}/{len(builders)} — {fn.__name__[8:].replace('_', ' ').title()}")
        fn(prs)

    out = os.path.join(os.path.dirname(__file__), 'presentation.pptx')
    prs.save(out)
    print(f"\n[SUCCESS] Saved: {out}")
    print(f"Total slides: {len(builders)}")

if __name__ == '__main__':
    build()
