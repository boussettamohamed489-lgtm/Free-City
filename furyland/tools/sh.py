import sys; from PIL import Image
o,*f=sys.argv[1:]; n=2 if len(f)<5 else 3; w=1800//n; im=[Image.open(x+'.png').convert('RGB') for x in f]; h=w*im[0].height//im[0].width; W=Image.new('RGB',(1800,h*((len(f)+n-1)//n)))
for i,a in enumerate(im): W.paste(a.resize((w,h)),(i%n*w,i//n*h))
W.save(o+'.png')
