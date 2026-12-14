"""
Livre-jeu "4 en ligne" — modèle paramétrique (CadQuery).

Le livre a trois épaisseurs : BAC 1 / GRILLE / BAC 2.
  * la GRILLE est soudée au milieu du DOS, à angle droit ;
  * chaque BAC est relié à un bord du dos par une charnière à piano
    (axe = un bout de filament 1,75 mm).
En ouvrant le livre à plat, le dos se pose sur la table, la grille se retrouve
debout au milieu et les deux bacs (un par joueur) s'étalent de chaque côté.
Les deux bacs sont identiques : on imprime deux fois le même fichier.

Repère (livre fermé, posé à plat) :
  x = le long du dos (hauteur du livre)
  y = du dos vers la tranche (largeur)
  z = vers le haut (bac 1 en bas, grille, bac 2 en haut)

Lancer :  python3 livre_4_en_ligne.py   -> fichiers dans ./stl et ./rendus
"""
import math
import os

import cadquery as cq

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "stl")
os.makedirs(OUT, exist_ok=True)

# ----------------------------------------------------------------- paramètres
TITRE = "4 EN LIGNE"
POLICE = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# jetons
JD = 26.0            # diamètre d'un jeton
JT = 5.2             # épaisseur d'un jeton
COLS, ROWS = 7, 6

# grille
FP = 2.4             # plaque côté bac 1
SLOT = 6.4           # fente où glissent les jetons
BP = 2.4             # plaque côté bac 2
TB = FP + SLOT + BP  # épaisseur de la moitié grille
COLW = JD + 1.2      # largeur d'une colonne
DIV = 2.8            # cloison entre colonnes
PITCH = COLW + DIV
FRAME = 10.4         # cadre latéral
HOLE = 22.0          # trous de la grille
DROP = 28.0          # zone de chute (sans plaques) sous la tirette
BAR_Y0, BAR_Y1 = 30.0, 36.0   # rainure de la tirette
GROOVE = 1.0         # profondeur de la rainure dans chaque plaque
ROW0 = BAR_Y1        # les jetons reposent sur la tirette

H = 2 * FRAME + COLS * COLW + (COLS - 1) * DIV   # 228 : hauteur du livre
W = 205.0                                        # largeur d'une moitié

# bac
TA = 10.0            # épaisseur d'un bac (21 jetons à plat)
WALL = 2.4
FLOOR = 2.4
YB = 0.3             # jeu entre le dos et le bac

# couverture / dos
S = 3.0              # épaisseur du dos
OV = 1.5             # débord de la couverture (chasse)
INLAY = 0.6          # profondeur du titre incrusté

# charnière
YA, ZA = 1.0, 4.0    # position de l'axe
RK = 4.0             # rayon des charnons
RC = 4.5             # rayon de dégagement
PIN = 2.1            # trou pour filament 1,75 mm
GAP = 0.4
NSEG = 11
SEG = (H - (NSEG - 1) * GAP) / NSEG

# aimants 6 x 3 mm
MAG_D, MAG_H = 6.2, 3.2
MAG_POS = [(5.5, W - 7.0), (H - 5.5, W - 7.0)]

# hauteurs utiles de la grille (repère livre fermé)
Z0 = TA
ZF = TA + FP
ZB = TA + FP + SLOT
ZT = TA + TB
T = 2 * TA + TB      # épaisseur du livre fermé
ZC = T - ZA          # axe de la charnière du bac 2


# ------------------------------------------------------------------- helpers
def box(x0, x1, y0, y1, z0, z1):
    return (cq.Workplane("XY")
            .box(x1 - x0, y1 - y0, z1 - z0, centered=False)
            .translate((x0, y0, z0)))


def cyl_x(x0, x1, y, z, r):
    return (cq.Workplane("YZ", origin=(x0, 0, 0))
            .center(y, z).circle(r).extrude(x1 - x0))


def cyls_z(points, z0, z1, r):
    return (cq.Workplane("XY", origin=(0, 0, z0))
            .pushPoints(points).circle(r).extrude(z1 - z0))


def segments():
    """(début, fin, propriétaire) ; 'S' = dos/grille, 'A' = bac."""
    out = []
    for k in range(NSEG):
        s = k * (SEG + GAP)
        out.append((s, s + SEG, "S" if k % 2 == 0 else "A"))
    return out


def page_grooves(x0, x1, y0, y1, z0, z1, faces):
    """Fines rainures horizontales imitant les pages sur les faces données."""
    cut = None
    z = z0
    while z + 0.4 <= z1:
        for f in faces:
            if f == "x0":
                b = box(x0 - 1, x0 + 0.3, y0, y1, z, z + 0.4)
            elif f == "x1":
                b = box(x1 - 0.3, x1 + 1, y0, y1, z, z + 0.4)
            else:  # "y1"
                b = box(x0, x1, y1 - 0.3, y1 + 1, z, z + 0.4)
            cut = b if cut is None else cut.union(b)
        z += 1.0
    return cut


# ----------------------------------------------------------------------- BAC
def make_bac():
    """Bac 1 (en bas). Le bac 2 est le même, retourné."""
    a = box(0, H, YB, W, 0, TA)
    a = a.cut(box(WALL, H - WALL, YB + WALL, W - WALL, FLOOR, TA + 1))
    # couverture avec débord
    a = a.union(box(-OV, H + OV, YB, W + OV, 0, FLOOR))
    # plots + trous d'aimants
    for xc, yc in MAG_POS:
        x0 = 0 if xc < H / 2 else H - 11
        a = a.union(box(x0, x0 + 11, W - 13, W, 0, TA))
    a = a.cut(cyls_z(MAG_POS, TA - MAG_H, TA + 1, MAG_D / 2))
    # pages
    a = a.cut(page_grooves(0, H, YB + 3, W, FLOOR + 0.8, TA - 0.8,
                           ["x0", "x1", "y1"]))
    # charnière
    for s, e, who in segments():
        if who == "A":
            a = a.union(cyl_x(s, e, YA, ZA, RK))
        else:
            a = a.cut(cyl_x(s - GAP, e + GAP, YA, ZA, RC))
    a = a.cut(cyl_x(-5, H + 5, YA, ZA, PIN / 2))
    return a


# -------------------------------------------------------- GRILLE + DOS
def col_x0(j):
    return FRAME + j * PITCH


def make_grille():
    b = box(0, H, 0, W, Z0, ZT)
    # fente de toutes les colonnes
    b = b.cut(box(FRAME, H - FRAME, -1, W + 1, ZF, ZB))
    # cloisons
    for j in range(COLS - 1):
        x0 = col_x0(j) + COLW
        b = b.union(box(x0, x0 + DIV, BAR_Y1 + 0.2, W, ZF, ZB))
    # zone de chute : ouverte des deux côtés
    b = b.cut(box(FRAME, H - FRAME, -1, DROP, Z0 - 1, ZT + 1))
    # rainure + passage de la tirette (borgne à gauche, ouvert à droite)
    b = b.cut(box(FRAME - 2.6, H + 1, BAR_Y0, BAR_Y1, ZF - GROOVE, ZB + GROOVE))
    # poche pour attraper la tirette
    b = b.cut(box(H - 6, H + 1, BAR_Y0 - 5, BAR_Y1 + 5, Z0 + 0.8, ZT - 0.8))
    # trous de la grille
    pts = [(col_x0(j) + COLW / 2, ROW0 + JD / 2 + i * JD)
           for j in range(COLS) for i in range(ROWS)]
    b = b.cut(cyls_z(pts, Z0 - 1, ZT + 1, HOLE / 2))
    # chanfreins d'entrée des jetons
    for zc, sgn in ((ZF, -1), (ZB, 1)):
        tri = (cq.Workplane("YZ", origin=(FRAME, 0, 0))
               .polyline([(W - 2.5, zc), (W + 0.1, zc), (W + 0.1, zc + sgn * 1.4)])
               .close().extrude(H - 2 * FRAME))
        b = b.cut(tri)
    # aimants, sur les deux faces
    b = b.cut(cyls_z(MAG_POS, Z0 - 1, Z0 + MAG_H, MAG_D / 2))
    b = b.cut(cyls_z(MAG_POS, ZT - MAG_H, ZT + 1, MAG_D / 2))
    # pages sur les côtés
    b = b.cut(page_grooves(0, H, 3, W, Z0 + 0.6, ZT - 0.6, ["x0", "x1"]))
    # dos, sur toute l'épaisseur du livre
    b = b.union(box(-OV, H + OV, -S, 0, ZA + 1.0, ZC - 1.0))
    for s, e, who in segments():
        for za in (ZA, ZC):
            if who == "S":
                b = b.union(cyl_x(s, e, YA, za, RK))
            else:
                b = b.cut(cyl_x(s - GAP, e + GAP, YA, za, RC))
    for za in (ZA, ZC):
        b = b.cut(cyl_x(-5, H + 5, YA, za, PIN / 2))
    return b


def make_titre():
    zc = T / 2
    plane = cq.Plane(origin=(H / 2, -S, zc), xDir=(1, 0, 0), normal=(0, -1, 0))
    t = cq.Workplane(plane).text(TITRE, 10, -INLAY, combine=False,
                                 fontPath=POLICE, halign="center",
                                 valign="center")
    for xc in (16.0, H - 16.0):
        t = t.union(box(xc - 1.0, xc + 1.0, -S, -S + INLAY, 9.5, T - 9.5))
        t = t.union(box(xc - 5.0, xc - 4.0, -S, -S + INLAY, 9.5, T - 9.5))
    return t


def make_tirette():
    t = box(FRAME - 2.4, H - 0.6, BAR_Y0 + 0.2, BAR_Y1 - 0.2,
            ZF - GROOVE + 0.2, ZB + GROOVE - 0.2)
    t = t.cut(cyls_z([(H - 4.0, (BAR_Y0 + BAR_Y1) / 2)], 0, 60, 1.6))
    return t


def make_jeton():
    j = (cq.Workplane("XY").circle(JD / 2).extrude(JT)
         .edges().chamfer(0.6))
    ring = (cq.Workplane("XY", origin=(0, 0, JT - 0.4))
            .circle(9.5).circle(8.5).extrude(1))
    return j.cut(ring)


# -------------------------------------------------------------------- export
def export(shape, name):
    path = os.path.join(OUT, name)
    cq.exporters.export(shape, path, tolerance=0.02, angularTolerance=0.15)
    print("  ->", name)


def build():
    print(f"Livre : {H + 2*OV:.1f} x {W + OV + S:.1f} x {T:.1f} mm")
    bac = make_bac()
    grille = make_grille()
    titre = make_titre()
    grille = grille.cut(titre)
    tirette = make_tirette()
    jeton = make_jeton()
    bac2 = bac.mirror("XY", (0, 0, T / 2))
    return dict(bac=bac, bac2=bac2, grille=grille, titre=titre,
                tirette=tirette, jeton=jeton)


def split_colors(p):
    """Sépare les pièces en corps 'couverture' (couleur) et 'pages' (blanc)."""
    big = 1000
    low = box(-big, big, -big, big, -1, FLOOR)
    high = box(-big, big, -big, big, T - FLOOR, T + 1)
    spine = box(-big, big, -big, 0, -big, big)
    return dict(
        bac_cov=p["bac"].intersect(low), bac_pag=p["bac"].cut(low),
        bac2_cov=p["bac2"].intersect(high), bac2_pag=p["bac2"].cut(high),
        gr_cov=p["grille"].intersect(spine), gr_pag=p["grille"].cut(spine))


def grille_for_print(shape):
    """La grille s'imprime debout, le dos (et le titre) contre le plateau."""
    return shape.rotate((0, 0, 0), (1, 0, 0), 90).translate((0, 0, S))


def to_bed(shape):
    bb = shape.combine().val().BoundingBox()
    return shape.translate((-bb.xmin, -bb.ymin, -bb.zmin))


def ouvre_grille(s):
    """Livre ouvert : le dos (et la grille) pivotent de 90° autour de l'axe du bac 1."""
    return s.rotate((0, YA, ZA), (1, YA, ZA), 90)


def ouvre_bac2(s, ang=90):
    return ouvre_grille(s.rotate((0, YA, ZC), (1, YA, ZC), ang))


if __name__ == "__main__":
    p = build()
    c = split_colors(p)

    print("Fichiers d'impression :")
    export(c["bac_cov"], "1_bac_couverture_x2.stl")
    export(c["bac_pag"], "1_bac_pages_x2.stl")
    export(grille_for_print(c["gr_cov"]), "2_grille_dos.stl")
    export(grille_for_print(c["gr_pag"]), "2_grille_pages.stl")
    export(grille_for_print(p["titre"]), "2_grille_titre.stl")
    export(to_bed(p["tirette"]), "3_tirette.stl")
    export(p["jeton"], "4_jeton.stl")

    # pièces de test (rapides) : un bout de charnière + une colonne
    xs = 2 * (SEG + GAP) + SEG
    test_box = box(-5, xs, -10, 16, -5, TA + 3)
    export(p["bac"].intersect(test_box), "0_test_charniere_bac.stl")
    export(to_bed(grille_for_print(p["grille"].intersect(test_box))),
           "0_test_charniere_dos.stl")
    col_box = box(-5, FRAME + PITCH + 4, 24, 100, 0, 40)
    export(to_bed(grille_for_print(p["grille"].intersect(col_box))),
           "0_test_colonne.stl")
    export(box(FRAME - 2.4, FRAME + PITCH + 4, BAR_Y0 + 0.2, BAR_Y1 - 0.2,
               ZF - GROOVE + 0.2, ZB + GROOVE - 0.2)
           .translate((-(FRAME - 2.4), -(BAR_Y0 + 0.2), -(ZF - GROOVE + 0.2))),
           "0_test_tirette.stl")

    # scènes pour les rendus
    R = os.path.join(HERE, "rendus", "scene")
    os.makedirs(R, exist_ok=True)
    for f in os.listdir(R):
        os.remove(os.path.join(R, f))

    def rexp(shape, name):
        cq.exporters.export(shape, os.path.join(R, name),
                            tolerance=0.08, angularTolerance=0.3)

    for k in ("bac_cov", "bac_pag", "bac2_cov", "bac2_pag", "gr_cov", "gr_pag"):
        rexp(c[k], f"ferme_{k}.stl")
    rexp(p["titre"], "ferme_titre.stl")
    rexp(p["tirette"], "ferme_tirette.stl")

    for k in ("gr_cov", "gr_pag"):
        rexp(ouvre_grille(c[k]), f"ouvert_{k}.stl")
    rexp(ouvre_grille(p["titre"]), "ouvert_titre.stl")
    rexp(ouvre_grille(p["tirette"]), "ouvert_tirette.stl")
    for k in ("bac2_cov", "bac2_pag"):
        rexp(ouvre_bac2(c[k]), f"ouvert_{k}.stl")

    # une partie en cours + les jetons restants dans chaque bac
    zc = (ZF + ZB) / 2 - JT / 2
    rouges, jaunes = None, None

    def add(acc, s):
        return s if acc is None else acc.union(s)

    partie = [(3, 0, "r"), (3, 1, "j"), (2, 0, "j"), (4, 0, "r"), (4, 1, "j"),
              (3, 2, "r"), (5, 0, "j"), (2, 1, "r"), (1, 0, "r")]
    for j, i, col in partie:
        x = col_x0(j) + COLW / 2
        y = ROW0 + JD / 2 + i * JD
        s = ouvre_grille(p["jeton"].translate((x, y, zc)))
        if col == "r":
            rouges = add(rouges, s)
        else:
            jaunes = add(jaunes, s)
    for k in range(16):
        x = 30 + (k % 6) * 30
        y = 40 + (k // 6) * 32
        rouges = add(rouges, p["jeton"].translate((x, y, FLOOR)))
        jaunes = add(jaunes, ouvre_bac2(
            p["jeton"].translate((x + 10, y + 12, T - FLOOR - JT))))
    rexp(rouges, "ouvert_rouges.stl")
    rexp(jaunes, "ouvert_jaunes.stl")
    print("OK")
