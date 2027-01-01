# Pictures from /tmp/bl into the scripts of the app. Pillow needed.
import base64,io
from PIL import Image
def uri(f,q=80):
    b=io.BytesIO();Image.open(f).save(b,'WEBP',quality=q,method=6);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
o=["'s%d-%s':'%s'"%(z,n,uri('/tmp/bl/s%d-%s.png'%(z,n))) for z in range(3) for n in ('bike','kiosk','barber','base','boots','yard','wall')]
o+=["'club%d':'%s'"%(k,uri('/tmp/bl/s0-club%d.png'%k)) for k in range(5)]
o+=["'start-%s':'%s'"%(m,uri('/tmp/bl/st-%s.png'%m,82)) for m in ('team','duel')]
Image.open('/tmp/bl/st-berlin.png').convert('RGB').save('www/berlin.webp',quality=82,method=6)
open('www/js/street-pictures.js','w').write("/* Shop fronts and club house, rendered in Blender (grafik/street.py). */\nObject.assign(window.KiezPictures,{"+",\n".join(o)+"});\n")
