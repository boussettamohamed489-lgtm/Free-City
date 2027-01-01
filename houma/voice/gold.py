import pyarrow.parquet as pq,glob,io,soundfile as sf,json
W={'doda_000000','doda_002000','doda_005000','doda_007005','doda_002731','doda_002802','doda_001002'}; W|={f'doda_0{i}' for i in range(0)}
I=json.load(open('ref/index.json')); have={r[6] for r in I}; n4=0
for f in sorted(glob.glob('ds/*.tar')):
    for b in pq.ParquetFile(f).iter_batches(200,columns=['utt','audio_data','text','spk']):
        for r in b.to_pylist():
            x4=r['spk']=='F4' and n4<4 and 30<len(r['text'])<50
            if (r['utt'] in W or x4) and r['utt'] not in have:
                a,sr=sf.read(io.BytesIO(r['audio_data'])); 
                if x4 and not 3.5<len(a)/sr<6: continue
                n4+=x4; sf.write(f"ref/{r['spk']}_{r['utt']}.wav",a,sr); I.append([r['spk'],0,0,0,round(len(a)/sr,1),0,r['utt'],r['text']]); have.add(r['utt']); print(r['spk'],r['utt'],r['text'],round(len(a)/sr,1))
json.dump(I,open('ref/index.json','w'),ensure_ascii=False)
