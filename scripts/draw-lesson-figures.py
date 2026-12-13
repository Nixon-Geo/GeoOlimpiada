"""Generate offline lesson diagrams. Run from the project root with Pillow."""
from pathlib import Path
from math import atan2, cos, sin, pi
from random import Random
from PIL import Image, ImageDraw, ImageFont

OUT = Path("public/materialy/schematy")
FONT = Path("/usr/share/fonts/truetype/dejavu")
INK, TEAL, BLUE, SAND, RUST, DARK, ICE = (
    "#123c40", "#19736e", "#6dbbcf", "#eac98e", "#c47855", "#61493c", "#d4edf1"
)
W, H = 1040, 340

def font(size, bold=False):
    return ImageFont.truetype(str(FONT / ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf")), size)

def arrow(draw, points, color=TEAL, width=6):
    draw.line(points, fill=color, width=width, joint="curve")
    x, y = points[-1]
    px, py = points[-2]
    angle = atan2(y-py, x-px)
    tip = [(x, y), *[(x-16*cos(angle+a), y-16*sin(angle+a)) for a in (-0.55,0.55)]]
    draw.polygon(tip, fill=color)

def label(draw, point, value, size=23, bold=False, anchor="mm", fill=INK):
    draw.text(point, value, font=font(size,bold), fill=fill, anchor=anchor)

def art(name, key, center):
    x, y = center
    def poly(points, fill):
        name.polygon([(x+a,y+b) for a,b in points], fill=fill)
    def rect(a,b,c,d, fill):
        name.rectangle((x+a,y+b,x+c,y+d),fill=fill)
    def line(points,fill=INK,width=4):
        name.line([(x+a,y+b) for a,b in points],fill=fill,width=width)
    def vec(points, color=TEAL):
        arrow(name,[(x+a,y+b) for a,b in points],color)
    if key in ("flow","layers","folds","hard"):
        rect(-100,-5,100,75,SAND)
        for i in range(4):
            poly([(-100, i*19-4), (0,i*19), (100,i*19-5), (100,i*19+5), (0,i*19+11), (-100,i*19+5)], (RUST, DARK, RUST, DARK)[i])
        if key == "flow":
            poly([(-100,-55),(-30,-31),(3,0),(100,0),(100,9),(-100,3)], "#b9dce6")
            vec([(-88,-48),(-47,-38),(-8,-11),(60,-6)])
        if key == "folds":
            for j in range(3):
                line([(-98,16+j*18),(-57,15+j*18),(-11,-37+j*18),(30,-28+j*18),(90,13+j*18)],TEAL,5)
            vec([(-99,-35),(-67,-35)])
            vec([(98,-35),(62,-35)])
        if key == "hard":
            poly([(-100,0),(-57,-18),(-9,-54),(37,-45),(100,1)],SAND)
            rect(-17,-18,29,60,DARK)
    elif key in ("magma","contact","volcano"):
        rect(-102,1,102,75,RUST)
        poly([(-102,1),(-53,-12),(-10,-52),(12,-52),(56,-12),(102,1)], DARK)
        if key == "contact":
            poly([(-46,74),(-42,23),(-23,-10),(21,-15),(38,16),(52,74)],SAND)
            poly([(-27,74),(-23,23),(-8,7),(14,7),(25,23),(34,74)],"#ad4e4b")
        else:
            poly([(-35,74),(-18,50),(-8,-27),(8,-27),(17,49),(39,74)],"#ed9475")
            vec([(0,62),(0,26),(0,-26)],"#874a31")
    elif key in ("forest","sand","till","soils","darksoil","lightsoil","clay","calcareous","loose","sorbed"):
        palette = {
            "forest": (DARK,RUST,SAND), "sand": (DARK,SAND,SAND), "till": (DARK,RUST,"#ba9275"),
            "soils": (DARK,RUST,SAND), "darksoil": ("#302c29",DARK,RUST),
            "lightsoil": (DARK,"#eae3cf","#a65336"), "clay": (DARK,SAND,"#a95b3d"),
            "calcareous": (DARK,"#d4b895","#e0dbc7"), "loose": (SAND,"#dba56f",RUST),"sorbed": (DARK,RUST,DARK)
        }[key]
        for j,c in enumerate(palette):
            rect(-83,-35+j*35,83,j*35,c)
        rng = Random(key)
        for j in range(36):
            a,b=rng.randint(-77,77),rng.randint(-31,65)
            if key in ("till","calcareous","loose","sorbed"):
                r=rng.randint(2,7)
                name.ellipse((x+a-r,y+b-r,x+a+r,y+b+r),fill=("#f3dac0" if j%2 else "#8d6048"))
        if key in ("forest","soils","darksoil","clay"):
            vec([(4,-57),(4,-22),(4,36)],BLUE)
        if key == "sand":
            vec([(-102,-48),(1,-48),(91,-42)])
    elif key in ("mountain","ice","valley","wind","snow","plants"):
        poly([(-104,58),(-64,-14),(-41,13),(10,-64),(44,-29),(104,58)],"#a58d75")
        if key in ("ice","snow","valley"):
            poly([(-63,-14),(-45,0),(-35,19),(-14,-14),(10,-64),(40,-31),(52,-8),(20,-1),(10,22),(-1,43),(-23,65),(-46,64),(-19,22)],ICE)
            vec([(14,1),(-4,28),(-35,54)], BLUE)
        if key == "wind":
            vec([(-101,21),(-52,-22),(4,-71),(54,-48),(99,7)])
        if key == "plants":
            for j in range(5):
                a=-64+j*32
                poly([(a-7,52),(a,32),(a+7,52)],TEAL)
    elif key in ("island","reef","atoll"):
        rect(-104,-2,104,75,"#a8daea")
        shape=[(-105,70),(-59,25),(-32,-13),(0,-57),(35,-21),(67,32),(104,70)]
        if key == "reef": shape=[(-105,70),(-59,41),(-35,13),(0,-23),(35,13),(67,40),(104,70)]
        if key == "atoll": shape=[(-105,70),(-59,42),(-34,28),(0,19),(35,27),(67,41),(104,70)]
        poly(shape,DARK)
        if key in ("reef","atoll"):
            a=53 if key=="reef" else 44
            line([(-100,11),(-a,1)],"#d3897c",10); line([(a,1),(100,11)],"#d3897c",10)
        line([(-104,-2),(104,-2)],"#3184a0",3)
    elif key in ("water","river","stage"):
        poly([(-104,58),(-75,-15),(-44,13),(-12,-44),(30,-17),(104,58)],"#c3d6c3")
        vec([(-86,-10),(-30,20),(9,40),(75,57)],"#277d9f")
        vec([(74,-18),(32,13),(10,37)],"#277d9f")
    elif key in ("pressure","height","number","chart","time"):
        line([(-86,-60),(-86,66),(91,66)],TEAL)
        if key == "pressure":
            for j in range(23):
                a=-71+(j%5)*30;b=51-(j//5)*23
                if b < 14 and j%2:continue
                name.ellipse((x+a-4,y+b-4,x+a+4,y+b+4),fill=BLUE)
        elif key == "time":
            for j in range(4):
                rect(-82+j*42,8,-51+j*42,61, (SAND,RUST,TEAL,BLUE)[j])
        else:
            vec([(-80,44),(-49,31),(-12,33),(19,7),(45,9),(81,-29)],TEAL)
    elif key in ("ridge","terrace","dune"):
        points = {
            "ridge": [(-104,50),(-61,55),(-40,20),(-20,-14),(12,-17),(59,12),(104,50)],
            "terrace": [(-104,-30),(-55,-30),(-54,-4),(-9,-4),(-6,24),(41,24),(43,49),(104,49)],
            "dune": [(-104,52),(-65,42),(-19,10),(20,-22),(43,-30),(61,0),(90,49),(104,52)]
        }[key]
        poly(points+[(104,74),(-104,74)],SAND)
        if key == "dune": vec([(-90,-42),(-43,-40),(22,-37)])
        if key == "terrace": line([(18,34),(40,34),(44,50),(103,50)],BLUE,6)
    else:
        raise ValueError(key)

PANELS = {
    "rock-history": [("layers","Powstanie materiału"),("folds","Wypiętrzenie"),("hard","Odsłonięcie skał")],
    "rock-evidence": [("layers","Obserwacja"),("contact","Mechanizm"),("time","Datowanie")],
    "three-rocks": [("contact","Hornfels"),("volcano","Nefelinit"),("layers","Piaskowiec kwarcytowy")],
    "atoll": [("island","Wyspa wulkaniczna"),("reef","Rafa barierowa"),("atoll","Rafa z laguną")],
    "mountain-history": [("magma","Krystalizacja"),("folds","Ruchy skorupy"),("valley","Erozja i lodowce")],
    "mountain-origins": [("layers","Osady morskie"),("volcano","Wulkanizm"),("till","Osady lądolodu")],
    "glacial-transport": [("ice","Transport przez lód"),("river","Wody roztopowe"),("dune","Transport wiatrowy")],
    "landforms": [("ridge","Wał ozu"),("terrace","Stopnie teras"),("dune","Wydma")],
    "wind-effects": [("wind","Silny wiatr"),("snow","Transport śniegu"),("plants","Zmiany na stokach")],
    "soil-factors": [("calcareous","Skała macierzysta"),("water","Przepływ wody"),("forest","Rozwój profilu")],
    "soil-two": [("calcareous","Rędzina"),("darksoil","Czarnoziem")],
    "soil-three": [("soils","Rdzawa"),("lightsoil","Bielica"),("clay","Płowa")],
    "soil-water": [("loose","Pory w piasku"),("sorbed","Woda i jony w glebie")],
    "pressure-reference": [("pressure","Ciśnienie na trasie"),("height","Poziom odniesienia")],
}

def cards(filename, items):
    image = Image.new("RGB",(W,H),"#eef6f5")
    draw=ImageDraw.Draw(image)
    margin,gap=20,38
    size=(W-2*margin-gap*(len(items)-1))//len(items)
    for i,(icon,title) in enumerate(items):
        l=margin+i*(size+gap)
        draw.rounded_rectangle((l,17,l+size,320),radius=19,fill="#fcfffe",outline="#d1e4e0",width=2)
        art(draw,icon,(l+size//2,142))
        label(draw,(l+size//2,274),title,21,True)
        if i and filename in ("rock-history","atoll","mountain-history","wind-effects","soil-factors","rock-evidence"):
            arrow(draw,[(l-gap+7,142),(l-6,142)],TEAL,4)
    image.save(OUT/(filename+".png"),optimize=True)

def custom(filename, kind):
    image=Image.new("RGB",(W,H),"#f3faf9")
    d=ImageDraw.Draw(image)
    if kind == "foehn":
        d.polygon([(70,270),(276,185),(480,73),(548,99),(765,199),(960,270)],fill="#ddcbb6")
        arrow(d,[(92,248),(252,169),(417,61),(481,42),(572,65),(748,159),(942,247)],TEAL)
        for x,y in [(354,77),(385,66),(417,78)]: d.ellipse((x-18,y-16,x+18,y+16),fill=BLUE)
        for x in (350,379,408):d.line([(x,101),(x-8,122)],fill=BLUE,width=4)
        label(d,(210,294),"Nawietrzna",25,True);label(d,(833,294),"Zawietrzna",25,True)
        label(d,(166,214),"12°C",31,True);label(d,(495,117),"1°C",31,True)
        label(d,(891,211),"16°C",31,True)
    elif kind == "foehn-plot":
        ox,oy=134,261
        arrow(d,[(ox,oy),(934,oy)],TEAL)
        arrow(d,[(ox,oy),(ox,42)],TEAL)
        label(d,(76,56),"°C",20,True)
        label(d,(842,302),"Trasa przez grzbiet",20)
        points=[(200,111),(365,165),(600,231),(890,66)]
        for i in range(len(points)-1):
            arrow(d,points[i:i+2],BLUE if i<2 else RUST,7)
        for (x,y),t in zip(points,("12°C","7°C","1°C","16°C")):
            d.ellipse((x-8,y-8,x+8,y+8),fill=INK)
            label(d,(x,y-24),t,22,True)
        label(d,(365,290),"Kondensacja",19)
        label(d,(600,290),"Grzbiet",19)
    elif kind == "magma":
        d.rectangle((40,92,1000,158),fill="#8da7a3")
        d.rectangle((40,158,1000,306),fill="#eac27d")
        d.polygon([(331,306),(433,229),(451,160),(481,131),(494,99),(512,99),(536,154),(571,231),(647,306)], fill="#db895f")
        arrow(d,[(492,291),(502,223),(500,153),(503,99)],"#8e4130")
        d.polygon([(410,92),(473,60),(490,47),(516,47),(535,62),(602,92)],fill=DARK)
        label(d,(193,125),"Płyta oceaniczna",22,True)
        label(d,(757,260),"Unoszenie płaszcza",24,True)
        label(d,(725,192),"Spadek ciśnienia",23)
    elif kind == "turbidite":
        d.polygon([(34,45),(255,62),(418,160),(570,221),(735,223),(735,304),(34,304)],fill="#caa17b")
        d.polygon([(34,34),(735,34),(735,223),(569,221),(418,160),(255,62),(34,45)],fill="#b9dded")
        arrow(d,[(115,58),(224,59),(368,147),(501,196),(691,213)],"#277d9f",11)
        label(d,(286,117),"Prąd zawiesinowy",22,True)
        for y,col,text in [(222,SAND,"grubszy piasek"),(159,"#d89969","drobny piasek"),(100,"#785c4f","muł")]:
            d.rectangle((770,y,987,y+48),fill=col)
            label(d,(880,y+24),text,19,True,fill="white" if y==100 else INK)
        arrow(d,[(748,230),(748,102)],TEAL,4)
        label(d,(864,62),"Jedna warstwa",24,True)
    elif kind in ("speed","periods","barometer"):
        d.rounded_rectangle((28,32,1012,310),radius=20,fill="#fcfffe",outline="#d1e4e0",width=2)
        start,end=132,880
        y=168
        arrow(d,[(start,y),(end+40,y)],TEAL)
        if kind=="speed":
            for x,t,a in [(245,"młodszy","0 km"),(798,"starszy","300 km")]:
                d.ellipse((x-12,y-12,x+12,y+12),fill=RUST)
                label(d,(x,y-38),t,26,True);label(d,(x,y+40),a,20)
            label(d,(520,264),"300 km ÷ 4 mln lat = 7,5 cm/rok",29,True)
        if kind=="periods":
            for x,t in [(216,"145"),(678,"66"),(883,"0")]:
                d.line([(x,y-9),(x,y+13)],fill=INK,width=4);label(d,(x,y+44),t,21)
            d.rounded_rectangle((216,78,678,128),radius=9,fill="#bfdfd9")
            label(d,(445,102),"Kreda",25,True)
            label(d,(597,237),"80 mln lat",22,True)
            arrow(d,[(597,220),(597,147)],RUST,4)
            label(d,(876,273),"mln lat temu",17)
        if kind=="barometer":
            for x,t,p in [(168,"Poziom morza","1000 hPa"),(534,"Typowy punkt","970 hPa"),(878,"Najwyższy punkt","967 hPa")]:
                d.ellipse((x-11,y-11,x+11,y+11),fill=RUST)
                label(d,(x,y-36),t,21,True);label(d,(x,y+41),p,23)
            label(d,(517,258),"Wysokość rośnie, ciśnienie spada",25,True)
    elif kind in ("river","triple"):
        if kind == "river":
            labels=[("Morawa","Dunaj","Morze Czarne"),("Nysa Kłodzka","Odra","Bałtyk"),("Cicha Orlica","Łaba","Morze Północne")]
            for i,row in enumerate(labels):
                cy=72+i*98
                for j,word in enumerate(row):
                    cx=173+j*345
                    d.rounded_rectangle((cx-138,cy-31,cx+138,cy+31),radius=11,fill="#e0f0ef")
                    label(d,(cx,cy),word,23,True)
                    if j:arrow(d,[(cx-204,cy),(cx-148,cy)],TEAL,5)
        else:
            d.ellipse((482,134,558,210),fill="#c4aa8c")
            label(d,(520,77),"Trójmorski Wierch",31,True)
            for x,y,word in [(166,250,"Bałtyk · Odra"),(520,285,"Morze Północne · Łaba"),(874,250,"Morze Czarne · Dunaj")]:
                arrow(d,[(520,172),((520+x)//2,208),(x,y-25)],"#267a94",5)
                label(d,(x,y),word,22,True)
    image.save(OUT/(filename+".png"),optimize=True)

if __name__ == "__main__":
    OUT.mkdir(parents=True,exist_ok=True)
    for filename,items in PANELS.items():
        cards(filename,items)
    for name in ("foehn","foehn-plot","magma","turbidite","speed","periods","barometer","river","triple"):
        custom(name,name)

    official = Path("public/materialy/illustrations/OG_052_II_P1_1ABC_cwiczenie.png")
    with Image.open(official) as image:
        image.crop((672,337,1216,607)).save(OUT / "gujot-z-arkusza.png",optimize=True)
