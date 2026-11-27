# Image -> 3D (smart topology) -> rig -> idle/walk/wave, for one character. Task ids kept in <out>/state.json (resumable).
import base64, json, os, sys, time, urllib.request
API='https://api.meshy.ai/openapi'
out, image, height = sys.argv[1], sys.argv[2], float(sys.argv[3]); os.makedirs(out, exist_ok=True)
sp=os.path.join(out,'state.json'); st=json.load(open(sp)) if os.path.exists(sp) else {}
def save(): json.dump(st,open(sp,'w'),indent=1)
def call(m,p,b=None):
    r=urllib.request.Request(API+p,method=m,data=json.dumps(b).encode() if b is not None else None,headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(r,timeout=120) as x: return json.loads(x.read())
def wait(p):
    while True:
        try: t=call('GET',p)
        except Exception as e: print('poll error',e,flush=True); time.sleep(10); continue
        if t['status']=='SUCCEEDED': print(p,'SUCCEEDED credits',t.get('consumed_credits'),flush=True); return t
        if t['status'] in('FAILED','CANCELED'): raise SystemExit(out+' '+p+' '+t['status']+' '+json.dumps(t.get('task_error')))
        time.sleep(10)
def fetch(u,name):
    d=os.path.join(out,name)
    if not os.path.exists(d): urllib.request.urlretrieve(u,d)
if 'model' not in st:
    data='data:image/png;base64,'+base64.b64encode(open(image,'rb').read()).decode()
    st['model']=call('POST','/v1/image-to-3d',{'image_url':data,'name':'eduworld-'+os.path.basename(out),'model_type':'smart-topology','ai_model':'meshy-t2.5','target_polycount':12000,'texture_model':'meshy-n1','should_texture':True,'pose_mode':'a-pose','origin_at':'bottom'})['result']; save()
m=wait('/v1/image-to-3d/'+st['model']); fetch(m['model_urls']['glb'],'model.glb')
if m.get('thumbnail_url'): fetch(m['thumbnail_url'],'thumb.png')
if 'rig' not in st: st['rig']=call('POST','/v1/rigging',{'input_task_id':st['model'],'height_meters':height})['result']; save()
r=wait('/v1/rigging/'+st['rig']); fetch(r['result']['rigged_character_glb_url'],'rigged.glb')
if 'anim' not in st: st['anim']=call('POST','/v1/animations',{'rig_task_id':st['rig'],'action_ids':[243,30,290]})['result']; save()
a=wait('/v1/animations/'+st['anim']); fetch(a['result']['animation_glb_url'],'animated.glb')
print(out,'DONE credits',m.get('consumed_credits'),r.get('consumed_credits'),a.get('consumed_credits'),flush=True)
