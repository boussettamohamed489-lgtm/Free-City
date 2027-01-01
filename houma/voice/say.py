import sherpa_onnx as s,numpy as np,soundfile as sf
def load(n=4):
    m=s.OfflineTtsSupertonicModelConfig(duration_predictor='m/duration_predictor.onnx',text_encoder='m/text_encoder.onnx',vector_estimator='m/vector_estimator.onnx',vocoder='m/vocoder.onnx',tts_json='m/tts.json',unicode_indexer='m/unicode_indexer.bin',voice_style='m/voice.bin')
    return s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=m,num_threads=n)))
def gen(t,text,sid,speed=1.,steps=12):
    g=s.GenerationConfig(); g.sid=sid; g.speed=speed; g.num_steps=steps; g.extra={'lang':'ar'}; a=t.generate(text,g); return np.array(a.samples),a.sample_rate
def f0(x,sr):
    n=int(.04*sr); o=[]
    for i in range(0,len(x)-n,n//2):
        w=x[i:i+n]
        if np.sqrt((w**2).mean())<.03: continue
        w=w-w.mean(); r=np.correlate(w,w,'full')[n-1:]; a,b=int(sr/400),int(sr/70); k=a+r[a:b].argmax()
        if r[k]>.45*r[0]: o.append(sr/k)
    return np.median(o) if o else 0
