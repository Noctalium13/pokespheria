"""Export the six tested agenda screenshots as a single PDF for visual review."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import base64, io

pages=[]
for width,theme,label in [(1440,'light','PC'),(1440,'dark','PC'),(390,'light','Mobile'),(390,'dark','Mobile'),(320,'light','Petit écran'),(844,'dark','Mobile en paysage')]:
    shot=Image.open(f'actualites-{width}-{theme}.png').convert('RGB')
    w,h=shot.size
    dark=theme=='dark'
    paper,ink,muted=('#081321','#F1F6FF','#A4BFDF') if dark else ('#F0F5FB','#132644','#466082')
    page=Image.new('RGB',(w+48,h+122),paper)
    pen=ImageDraw.Draw(page)
    def line(y,value,size,color,right=False):
        font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',size)
        pen.text((w+24 if right else 24,y),value,font=font,fill=color,anchor='rt' if right else 'lt')
    line(18,'PokéSpheria   /   Agenda',14,muted)
    line(18,f'{len(pages)+1:02}  /  06',12,muted,True)
    line(43,label+'  ·  Mode '+('sombre' if dark else 'clair'),22 if w>400 else 18,ink)
    page.paste(shot,(24,80))
    line(h+95,f'Aperçu   ·   {width} px',11,muted)
    line(h+95,'By Noctalium13',11,muted,True)
    pages.append(page)
    print(width,theme,shot.size)
out=Path('PokeSpheria-Agenda-Visuels.pdf')
pages[0].save(out,save_all=True,append_images=pages[1:],quality=95,subsampling=0,resolution=110,title='PokéSpheria - Agenda illustré')
assert out.read_bytes().count(b'/Type /Page')==7
# Compact contact sheet for remote visual inspection of CI output.
proof=Image.new('RGB',(900,690),'#ccd5de')
for i,page in enumerate(pages):
    page.thumbnail((595,342) if i<2 else (147,342),Image.Resampling.LANCZOS)
    proof.paste(page,(0 if i<2 else 600+(i-2)%2*150,(i%2)*345))
buf=io.BytesIO()
proof.save(buf,'JPEG',quality=78)
encoded=base64.b64encode(buf.getvalue()).decode()
for i in range(0,len(encoded),5000):
    print('AGENDA_JPEG '+encoded[i:i+5000])
