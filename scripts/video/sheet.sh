#!/bin/bash
# uso: sheet.sh cena  -> mp4 + contact sheet com N quadros
n=$1; ffmpeg -v error -y -f concat -safe 0 -i frames/$n.txt -fps_mode cfr -r 30 -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p $n.mp4
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $n.mp4); echo "$n $d s"
k=${2:-8}; python3 - "$n" "$d" "$k" <<'P'
import sys,subprocess
from PIL import Image
n,d,k=sys.argv[1],float(sys.argv[2]),int(sys.argv[3])
ims=[]
for i in range(k):
    t=d*(i+0.5)/k; f=f'/tmp/cs_{i}.png'
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',f'{n}.mp4','-frames:v','1','-vf','scale=270:480',f],check=True)
    ims.append(Image.open(f))
w=Image.new('RGB',(270*k,480)); [w.paste(im,(i*270,0)) for i,im in enumerate(ims)]; w.save(f'sheet_{n}.png')
P
