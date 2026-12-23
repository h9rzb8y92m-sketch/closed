import sys
from PIL import Image
n=int(sys.argv[1]); pre=sys.argv[2] if len(sys.argv)>2 else 'l'
ims=[Image.open(f'/tmp/{pre}{i}.jpg').resize((800,400)) for i in range(n)]
W=Image.new('RGB',(1600,400*((n+1)//2)))
for i,m in enumerate(ims): W.paste(m,((i%2)*800,(i//2)*400))
W.save('/tmp/sheet.jpg',quality=84)
