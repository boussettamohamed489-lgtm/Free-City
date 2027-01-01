# Every line not taken again: long stops shortened, edges softened.
import json,subprocess,os,numpy as np,soundfile as sf
from smooth import smooth
os.makedirs('v2',exist_ok=True); D=json.load(open('rec.json')); n=sec=0
for k,r in D.items():
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'v/{r[0]}.ogg','-f','f32le','-ar','48000','-ac','1','-'],capture_output=True).stdout,np.float32); b,c,s=smooth(a,48000); n+=c>0; sec+=(len(a)-len(b))/48000; sf.write('/tmp/sm.wav',b,48000); subprocess.run(['ffmpeg','-y','-v','error','-i','/tmp/sm.wav','-c:a','libopus','-b:a','56k',f'v2/{r[0]}.ogg'],check=True); r[1]=round(len(b)/48000,2)
json.dump(D,open('rec_sm.json','w'),ensure_ascii=False); print('joined',n,'seconds out',round(sec,1))
