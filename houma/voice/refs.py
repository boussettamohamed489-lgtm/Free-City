import pyarrow.parquet as pq,glob,io,soundfile as sf,numpy as np,json,librosa,os,sys
S={}
for f in sorted(glob.glob('ds/*.tar')):
    p=pq.ParquetFile(f)
    if f=='ds/dev.tar': print(p.schema_arrow.names)
    for b in p.iter_batches(200,columns=[c for c in ('utt','audio_data','text','spk') if c in p.schema_arrow.names]):
        for r in b.to_pylist():
            n=len(r['audio_data']); S.setdefault(r['spk'],[]).append((r['utt'],r['text'],r['audio_data']))
print({k:len(v) for k,v in S.items()}); os.makedirs('ref',exist_ok=True); out=[]
for k,v in S.items():
    a,sr=sf.read(io.BytesIO(v[0][2])); print(k,sr,a.shape); rng=np.random.default_rng(1); C=[]
    for i in rng.permutation(len(v))[:260]:
        u,t,b=v[i]; a,sr=sf.read(io.BytesIO(b)); a=a if a.ndim==1 else a.mean(1); d=len(a)/sr
        if not 3.2<d<8 or len(t)<22: continue
        e=librosa.feature.rms(y=a,frame_length=1024,hop_length=256)[0]; snr=20*np.log10((np.percentile(e,90)+1e-7)/(np.percentile(e,4)+1e-7)); a16=librosa.resample(a,orig_sr=sr,target_sr=16000); f0=librosa.yin(a16,fmin=65,fmax=400,sr=16000,frame_length=1024); g=librosa.feature.rms(y=a16,frame_length=1024,hop_length=256)[0]; n=min(len(f0),len(g)); f0=f0[:n][g[:n]>np.percentile(g,45)]
        C.append((round(float(np.median(f0))),round(float(np.std(np.log2(f0)))*12,1),round(float(snr)),round(d,1),round(len(t)/d,1),u,t,a,sr))
    C=[c for c in C if c[2]>25] or C; C.sort(key=lambda c:-c[1]); 
    for c in C[:4]+C[len(C)//2:len(C)//2+4]: sf.write(f'ref/{k}_{c[5]}.wav',c[7],c[8]); out.append([k,*c[:7]]); print(k,*c[:7])
json.dump(out,open('ref/index.json','w'),ensure_ascii=False)
