import numpy as np,sys
from PIL import Image
L,O=sys.argv[1:3]
im=np.asarray(Image.open(L+'/university-of-cambridge.png').convert('RGBA')).astype(float)/255
rgb=im[...,:3]*im[...,3:]+(1-im[...,3:]);lum=rgb.mean(-1);h,w=lum.shape
# find the gap between shield and wordmark
dark=(lum<.6).any(0);x=250
while dark[x]: x+=1
text=1-lum
sat=rgb.max(-1)-rgb.min(-1)
shield=np.clip(np.where(sat>.35,.38,lum),0,1)            # reds step back, white cross and yellow lions stay bright
shield=np.where((sat>.35)&(rgb[...,1]>.6),.85,shield)
m=text.copy();m[:,:x]=shield[:,:x]
# outside the shield outline is empty
from scipy import ndimage as nd
ink=(lum<.93)[:,:x];fill=nd.binary_fill_holes(ink);m[:,:x]*=fill
Image.fromarray((np.dstack([np.ones((h,w,3)),m])*255).astype('uint8'),'RGBA').resize((640,round(h*640/w)),Image.LANCZOS).save(O+'/cambridge.webp',lossless=True)
