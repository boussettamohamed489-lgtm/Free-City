# Moroccan voices: HADRA (Habibi/F5-TTS trained on the DODa recordings), on the processor.
import sys,types,re,json,os,time,numpy as np,torch,torchaudio,soundfile as sf,importlib.machinery
for n in ('wandb',): m=types.ModuleType(n); m.__spec__=importlib.machinery.ModuleSpec(n,None); sys.modules.setdefault(n,m)
t=types.ModuleType('f5_tts.model.trainer'); t.Trainer=object; sys.modules['f5_tts.model.trainer']=t
from f5_tts.model.cfm import CFM; from f5_tts.model.backbones.dit import DiT; from f5_tts.model.utils import get_tokenizer,convert_char_to_pinyin
from safetensors.torch import load_file; from vocos import Vocos
H=os.path.dirname(os.path.abspath(__file__)); torch.set_num_threads(int(os.environ.get('TH',4))); torch.set_grad_enabled(False)
vm,vs=get_tokenizer(H+'/hadra/vocab.txt','custom')
M=CFM(transformer=DiT(dim=1024,depth=22,heads=16,ff_mult=2,text_dim=512,conv_layers=4,text_num_embeds=vs,mel_dim=100),mel_spec_kwargs=dict(n_fft=1024,hop_length=256,win_length=1024,n_mel_channels=100,target_sample_rate=24000,mel_spec_type='vocos'),vocab_char_map=vm)
s=load_file(H+'/hadra/model.safetensors'); s={k.replace('ema_model.',''):v.float() for k,v in s.items() if k not in('initted','step','update')}; r=M.load_state_dict(s,strict=False); bad=[k for k in r.missing_keys if 'mel_spec' not in k]; assert not bad and not r.unexpected_keys,(bad[:5],r.unexpected_keys[:5]); M.eval()
V=Vocos.from_hparams(H+'/vocos/config.yaml'); V.load_state_dict(torch.load(H+'/vocos/pytorch_model.bin',map_location='cpu',weights_only=True)); V.eval()
NUM={'19':'تسعطاش','14':'ربعطاش','22':'ثنين وعشرين','16':'سطاش','3':'تلاتة'}
def norm(x):
    x=re.sub('[\u064b-\u0652\u0670\u0640]','',x); x=re.sub(r'\d+',lambda m:NUM.get(m[0],m[0]),x); x=re.sub(r'(^|\s)[أآ] ',r'\1ا ',x); return re.sub(r'\s+',' ',x.replace('…','، ').replace('،،','،')).strip()
def ref(u,sp): # the recording whose way of speaking is followed
    a,sr=sf.read(f'{H}/ref/{sp}_{u}.wav'); i=np.flatnonzero(np.abs(a)>.02*np.abs(a).max()); a=a[max(0,i[0]-600):i[-1]+1200]; rms=np.sqrt((a**2).mean()); return torch.tensor(a*(.1/rms if rms<.1 else 1),dtype=torch.float32)[None],[x['text'] for x in TX if x['u']==u][0]
TX=[{'u':r[6],'text':r[7]} for r in json.load(open(H+'/ref/index.json'))] if os.path.exists(H+'/ref/index.json') else []
def say(text,R,speed=.95,nfe=16,cfg=2.,seed=1):
    a,rt=R; t=norm(text); L=a.shape[1]//256; c=lambda s:len(re.sub(r'[\s،.؟!,?]','',s))+1.6*len(re.findall(r'[،.؟!,?]',s)); d=L+int(max(c(t),4)*L/c(rt)/speed)+ (10 if c(t)<12 else 0)
    torch.manual_seed(seed)
    with torch.autocast('cpu',dtype=torch.bfloat16): o,_=M.sample(cond=a,text=convert_char_to_pinyin([rt+'. '+t]),duration=d,steps=nfe,cfg_strength=cfg,sway_sampling_coef=-1.,seed=seed)
    return V.decode(o.float()[:,L:].transpose(1,2))[0].numpy(),24000
