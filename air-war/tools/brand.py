"""هوية AIR WAR من صورة اللاعب (tools/brand.png): أيقونة، شاشة تحميل بلا شريط مرسوم، وشعار شفاف."""
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); P = D + '/../public/art/'; im = Image.open(D + '/brand.png').convert('RGB')
c = im.crop((649, 2, 1021, 374)).resize((1024, 1024), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 70, 2))
c.resize((512, 512), Image.LANCZOS).save(P + 'icon.png'); c.resize((432, 432), Image.LANCZOS).save(D + '/../android/res/drawable-xxxhdpi/icon.png')
im.crop((0, 8, 1672, 800)).save(P + 'cover.jpg', quality=93) # تحت 800 الشريط المرسوم، والحقيقي يجي مكانه
# الشعار: مضلع حول الحروف والأجنحة ثم حافة ناعمة
S = 4; x0, y0, x1, y1 = 318, 368, 1350, 584; m = Image.new('L', ((x1 - x0) * S, (y1 - y0) * S), 0); d = ImageDraw.Draw(m); q = lambda L: [((x - x0) * S, (y - y0) * S) for x, y in L]
wing = [(640, 398), (796, 398), (796, 452), (672, 455), (700, 462), (515, 464), (324, 464), (352, 489), (384, 492), (410, 515), (384, 520), (408, 541), (466, 543), (452, 552), (468, 577), (836, 579)]
bar = [[(507, 408), (636, 408), (644, 418), (518, 419)], [(526, 426), (655, 426), (663, 438), (538, 439)], [(550, 446), (668, 446), (676, 454), (562, 455)], [(638, 398), (800, 398), (800, 413), (652, 413)], [(660, 420), (800, 420), (800, 436), (676, 436)], [(684, 442), (800, 442), (800, 456), (696, 456)]]
low = [(500, 460), (836, 452), (836, 579), (468, 579), (450, 552), (470, 544), (408, 543), (384, 521), (412, 515), (384, 513), (353, 494), (380, 488), (352, 488), (323, 464)]
mir = lambda L: [(1671 - x, y) for x, y in L]
for b in bar: d.polygon(q(b), fill=255); d.polygon(q(mir(b)), fill=255)
d.polygon(q(low), fill=255); d.polygon(q(mir(low)), fill=255); d.ellipse(q([(792, 374), (880, 456)]), fill=255)
m = m.filter(ImageFilter.GaussianBlur(S * .7)).resize((x1 - x0, y1 - y0), Image.LANCZOS); o = im.crop((x0, y0, x1, y1)); o.putalpha(m); o.save(P + 'mark.png', optimize=True)
