# contact sheet: python sheet.py <size> <from> <to> <out>
import sys,glob
from PIL import Image
s,a,b,o=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
fs=sorted(glob.glob(f'f-{s}-*.png'))[a-1:b]
W=960;ims=[Image.open(f).convert('RGB') for f in fs]
ims=[i.resize((W,int(i.height*W/i.width))) for i in ims];h=ims[0].height
sh=Image.new('RGB',(W*2,h*((len(ims)+1)//2)))
for k,i in enumerate(ims): sh.paste(i,((k%2)*W,(k//2)*h))
sh.save(o);print([f.split('-')[-1] if f.count('-')==3 else f for f in fs])
