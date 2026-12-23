import sys
from PIL import Image
a=[Image.open(f).convert('RGB') for f in sys.argv[2:]]; h=max(i.height for i in a); o=Image.new('RGB',(sum(i.width+6 for i in a),h)); x=0
for i in a: o.paste(i,(x,0)); x+=i.width+6
o.save(sys.argv[1])
