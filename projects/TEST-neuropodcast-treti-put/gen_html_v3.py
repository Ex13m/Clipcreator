#!/usr/bin/env python3
"""comp3/timeline.json -> comp3/index.html (HyperFrames, 1080x1920)."""
import json, os, re, shutil
ROOT = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(f'{ROOT}/comp3/timeline.json'))
shutil.copy(f'{ROOT}/comp/assets/gsap.min.js', f'{ROOT}/comp3/assets/gsap.min.js')
T = D['total']; I = D['intro']; O = D['outro']

vids = []
for k, s in enumerate(D['segs']):
    vids.append(f'<video id="v{k}" class="clip" src="assets/{s["file"]}" muted playsinline data-start="{s["t"]}" data-duration="{s["d"]}" data-track-index="{1 + k % 2}"></video>')
for k, (a, b, c) in enumerate(D['broll']):
    vids.append(f'<video id="b{k}" class="clip broll" src="assets/{c}.mp4" muted playsinline data-start="{a}" data-duration="{round(b - a, 3)}" data-track-index="{3 + k % 2}"></video>')

def cap_html(txt):
    # склеиваем подряд идущие КАПС-слова в одну плашку
    return re.sub(r'((?:[А-ЯЁ][А-ЯЁ,.!?…—-]+\s?)+)', lambda m: f'<b>{m.group(1).strip()}</b> ', txt).strip()
CAPS = [[a, b, cap_html(t)] for a, b, t in D['caps'] if not any(da - .05 <= a < db for da, db, _ in D['diag'])]
first_H = next(s['t'] for s in D['segs'] if s['kind'] == 'H')
first_R = next(s['t'] for s in D['segs'] if s['kind'] == 'R')
r8 = next(s for s in D['segs'] if s['kind'] == 'R' and s['id'] == 8)

html = f'''<!doctype html>
<html lang="ru"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" />
<title>Нейроподкаст — Третий путь</title>
<script src="assets/gsap.min.js"></script>
<style>
:root{{--r:#E5372A;--g:#7CFF3A;--w:#F4F4F0;--k:#0E0E0F;}}
html,body{{margin:0;background:#000;}}
#root{{position:relative;width:1080px;height:1920px;overflow:hidden;background:var(--k);font-family:'Inter Display','Inter',sans-serif;color:var(--w);}}
.clip{{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover;}}
#vw{{position:absolute;inset:0;}}
.ov{{position:absolute;inset:0;opacity:0;}}
.dk{{background:var(--k);}}
.h{{position:absolute;left:0;right:0;text-align:center;font-weight:800;line-height:1.06;}}
.cond{{display:inline-block;transform:scaleX(.84);text-transform:uppercase;font-weight:900;}}
svg{{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:visible;}}
.ln{{fill:none;stroke:var(--w);stroke-width:5;stroke-linecap:round;}}
#cap{{position:absolute;left:50px;right:50px;top:1210px;text-align:center;font-weight:800;font-size:50px;line-height:1.25;color:#fff;text-shadow:0 3px 12px rgba(0,0,0,.85),0 0 2px #000;}}
#cap b{{display:inline-block;background:var(--r);color:#fff;font-weight:900;font-size:84px;padding:2px 20px 8px;margin:6px 0;transform:scaleX(.86);text-shadow:none;}}
#brand{{position:absolute;left:44px;top:60px;font-weight:900;font-size:26px;letter-spacing:.12em;padding:8px 14px;background:rgba(0,0,0,.55);border-left:6px solid var(--g);opacity:0;}}
.lt{{position:absolute;left:44px;top:1500px;opacity:0;}}
.lt .n{{display:inline-block;font-size:44px;font-weight:900;background:var(--w);color:var(--k);padding:6px 16px;text-transform:uppercase;}}
.lt .s{{display:block;margin-top:6px;font-size:28px;font-weight:700;background:var(--r);color:#fff;padding:4px 14px;width:max-content;}}
#fl{{position:absolute;inset:0;background:#fff;opacity:0;}}
#grain{{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.02) 0 1px,transparent 1px 3px);pointer-events:none;}}
#sticker{{position:absolute;left:150px;top:520px;width:780px;opacity:0;transform:rotate(-7deg);}}
#sticker .s1{{background:#FFE100;color:#111;font-weight:900;font-size:86px;text-align:center;padding:18px 10px 10px;border:8px solid #111;box-shadow:14px 14px 0 #111;}}
#sticker .s2{{background:#111;color:#FFE100;font-weight:800;font-size:34px;text-align:center;padding:10px;}}
/* intro */
#in .half{{position:absolute;top:0;width:540px;height:1920px;overflow:hidden;}}
#in .half img{{position:absolute;left:-270px;top:0;width:1080px;height:1920px;object-fit:cover;filter:grayscale(.25) contrast(1.1);}}
#inL{{left:0;}} #inR{{left:540px;}}
#inR img{{filter:none;}}
#seam{{position:absolute;left:532px;top:0;width:16px;height:1920px;background:var(--k);}}
#vs{{position:absolute;left:340px;top:760px;width:400px;height:400px;}}
#ttl{{position:absolute;left:0;right:0;top:220px;text-align:center;}}
#ttl .a{{display:inline-block;font-size:128px;font-weight:900;letter-spacing:-.01em;background:var(--k);padding:10px 26px 18px;transform:scaleX(.84);}}
#ttl .b{{display:block;margin:18px auto 0;width:max-content;font-size:44px;font-weight:800;background:var(--r);padding:8px 22px;}}
#inTags .t{{position:absolute;top:1560px;font-size:40px;font-weight:900;background:var(--k);padding:8px 16px;text-transform:uppercase;}}
/* outro */
#out .q{{position:absolute;left:0;right:0;font-weight:900;text-align:center;}}
</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{T}" data-width="1080" data-height="1920">
 <div id="vw">
  {chr(10).join(vids)}
 </div>

 <!-- dark diagrams -->
 <div class="ov dk" id="dg2">
  <div class="h" style="top:330px;font-size:64px;">есть</div><div class="h" style="top:410px;"><span class="cond" style="font-size:130px;">два пути</span></div>
  <svg viewBox="0 0 1080 1920"><path class="ln p" d="M540 1420 L540 1120 L230 800"/><path class="ln p" d="M540 1120 L850 800"/><circle cx="540" cy="1120" r="16" fill="#fff"/>
   <circle class="pt" cx="230" cy="800" r="24" fill="var(--r)"/><circle class="pt" cx="850" cy="800" r="24" fill="#888"/></svg>
  <div class="h" style="top:690px;left:40px;right:auto;width:400px;font-size:54px;">ломать<br><span style="color:var(--r)">систему</span></div>
  <div class="h" style="top:690px;right:40px;left:auto;width:400px;font-size:54px;color:#999;">раствориться<br>в ней</div>
 </div>
 <div class="ov dk" id="dg3">
  <svg viewBox="0 0 1080 1920"><path class="ln" d="M540 1420 L540 1120 L230 800" style="opacity:.25"/><path class="ln" d="M540 1120 L850 800" style="opacity:.25"/>
   <path class="ln p" d="M540 1120 L540 560" style="stroke:var(--g);stroke-width:12;"/><circle cx="540" cy="1120" r="16" fill="#fff"/><circle class="pt" cx="540" cy="560" r="30" fill="var(--g)"/></svg>
  <div class="h" style="top:360px;"><span class="cond" style="font-size:140px;color:var(--g);">третий путь</span></div>
 </div>

 <div id="cap"></div>
 <div id="brand">НЕЙРОПОДКАСТ · ТРЕТИЙ ПУТЬ</div>
 <div class="lt" id="ltH"><span class="n">Гость</span><span class="s">теория: человечество = Скайнет</span></div>
 <div class="lt" id="ltR"><span class="n">Игорь</span><span class="s">ведущий · третий путь · 20 лет стажа страданий</span></div>
 <div id="sticker"><div class="s1">БОНГ</div><div class="s2">вырезан цензурой нейросети</div></div>

 <!-- intro -->
 <div class="ov" id="in" style="opacity:1;">
  <div class="half" id="inL"><img src="assets/him.jpg"></div>
  <div class="half" id="inR"><img src="assets/me.jpg"></div>
  <div id="seam"></div>
  <svg id="vs" viewBox="0 0 400 400"><polygon points="200,10 240,140 390,120 270,210 360,350 210,280 120,390 140,250 10,200 150,160" fill="#FFE100" stroke="#111" stroke-width="10"/>
   <text x="200" y="245" text-anchor="middle" font-family="Inter Display" font-weight="900" font-size="120" fill="#111">VS</text></svg>
  <div id="ttl"><span class="a">НЕЙРОПОДКАСТ</span><span class="b">ведущий — Игорь · Скайнет против Третьего пути</span></div>
  <div id="inTags"><span class="t" style="left:40px;">человечество = Скайнет</span><span class="t" style="right:40px;color:var(--g);">третий путь</span></div>
 </div>

 <!-- outro -->
 <div class="ov dk" id="out">
  <div class="q" style="top:600px;"><span class="cond" style="font-size:150px;color:var(--g);">третий путь</span></div>
  <div class="q" style="top:800px;font-size:40px;letter-spacing:.22em;">QUACUMQUE VIA AD ASTRA</div>
  <div class="q" style="top:900px;font-size:34px;font-weight:700;color:#bbb;">не ломать · не растворяться · вверх</div>
  <div class="q" style="top:1560px;font-size:24px;font-weight:600;color:#777;line-height:1.4;padding:0 80px;">Ответы гостя — фрагменты его оригинального видео.<br>Вопросы ведущего и локации — AI (Seedance 2.5). Некоммерческая пародия.</div>
 </div>

 <div id="grain"></div>
 <div id="fl"></div>
 <audio id="mix" class="clip" data-start="0" data-duration="{T}" data-track-index="0" src="assets/master.wav" data-volume="1"></audio>
</div>
<script>
 const D={json.dumps(dict(caps=CAPS, diag=D['diag'], cuts=D['cuts'], segs=[dict(kind=s['kind'], id=s['id'], t=s['t'], d=s['d']) for s in D['segs']]), ensure_ascii=False)};
 window.__timelines = window.__timelines || {{}};
 const tl = gsap.timeline({{ paused: true }});
 const F = (sel, from, to, at) => tl.fromTo(sel, from, Object.assign({{immediateRender:false}}, to), at);
 const show = (sel,a,b,fi=.1,fo=.1)=>{{F(sel,{{opacity:0}},{{opacity:1,duration:fi}},a);F(sel,{{opacity:1}},{{opacity:0,duration:fo}},b-fo);}};

 // INTRO
 F('#inL img',{{scale:1.15,x:-40}},{{scale:1.0,x:0,duration:{I},ease:'none'}},0);
 F('#inR img',{{scale:1.15,x:40}},{{scale:1.0,x:0,duration:{I},ease:'none'}},0);
 F('#inL',{{x:-560}},{{x:0,duration:.45,ease:'power3.out'}},0.2);
 F('#inR',{{x:560}},{{x:0,duration:.45,ease:'power3.out'}},0.2);
 F('#ttl .a',{{opacity:0,scale:2.2}},{{opacity:1,scale:1,duration:.35,ease:'power4.in'}},1.2);
 F('#ttl .b',{{opacity:0,y:-30}},{{opacity:1,y:0,duration:.3}},1.8);
 F('#vs',{{opacity:0,scale:0,rotation:-200}},{{opacity:1,scale:1,rotation:0,duration:.45,ease:'back.out(2.5)'}},3.0);
 F('#vs',{{scale:1}},{{scale:1.08,duration:.12,yoyo:true,repeat:5}},3.5);
 F('#inTags .t',{{opacity:0,y:40}},{{opacity:1,y:0,duration:.25,stagger:.25}},2.2);
 F('#in',{{opacity:1}},{{opacity:0,duration:.2}},{I}-.2);
 F('#fl',{{opacity:.9}},{{opacity:0,duration:.2}},1.2);

 // brand + lower thirds
 F('#brand',{{opacity:0}},{{opacity:1,duration:.4}},{I}+.3);
 F('#brand',{{opacity:1}},{{opacity:0,duration:.3}},{T}-{O});
 show('#ltH',{first_H}+.6,{first_H}+4.2,.2,.2); F('#ltH',{{x:-500}},{{x:0,duration:.35,ease:'power3.out'}},{first_H}+.6);
 show('#ltR',{first_R}+.4,{first_R}+3.6,.2,.2); F('#ltR',{{x:-500}},{{x:0,duration:.35,ease:'power3.out'}},{first_R}+.4);

 // cuts: punch-in + flash on every switch
 D.segs.forEach((s,k)=>{{ if(k===0) return; F('#fl',{{opacity:s.kind==='R'?.55:.3}},{{opacity:0,duration:.14}},s.t);
   F('#vw',{{scale:1.06}},{{scale:1,duration:.3,ease:'power2.out'}},s.t); }});
 // slow push on Igor segments
 D.segs.filter(s=>s.kind==='R').forEach(s=>F('#vw',{{scale:1}},{{scale:1.05,duration:s.d-.3,ease:'none'}},s.t+.3));

 // diagrams
 D.diag.forEach(([a,b,id])=>{{ show('#'+id,a,b,.08,.08);
   document.querySelectorAll('#'+id+' .p').forEach(el=>{{const L=el.getTotalLength();el.style.strokeDasharray=L;}});
   F('#'+id+' .p',{{strokeDashoffset:(i,el)=>el.getTotalLength()}},{{strokeDashoffset:0,duration:.45,stagger:.25,ease:'power2.out'}},a+.05);
   F('#'+id+' .pt',{{scale:0,transformOrigin:'center'}},{{scale:1,duration:.25,stagger:.25,ease:'back.out(3)'}},a+.3);
 }});

 // captions (Igor only; his clips have burned-in captions)
 const cap=document.getElementById('cap');
 D.caps.forEach(([a,b,h])=>{{ tl.call(()=>{{cap.innerHTML=h;}},null,a);
   F('#cap',{{opacity:0,y:18,scale:.96}},{{opacity:1,y:0,scale:1,duration:.12}},a);
   F('#cap',{{opacity:1}},{{opacity:0,duration:.06}},b); }});

 // bong sticker
 F('#sticker',{{opacity:0,scale:2.5,rotation:20}},{{opacity:1,scale:1,rotation:-7,duration:.25,ease:'back.out(2)'}},{r8['t']}+2.55);
 F('#sticker',{{opacity:1}},{{opacity:0,duration:.15}},{r8['t'] + r8['d']}-.1);
 F('#sticker',{{x:-6}},{{x:6,duration:.06,repeat:9,yoyo:true}},{r8['t']}+2.8);

 // OUTRO
 show('#out',{T}-{O},{T}+.2,.3,.01);
 F('#out .q',{{opacity:0,y:30}},{{opacity:1,y:0,duration:.4,stagger:.25}},{T}-{O}+.2);
 tl.set({{}},{{}},{T});
 window.__timelines["main"] = tl;
</script>
</body></html>
'''
open(f'{ROOT}/comp3/index.html', 'w').write(html)
print('ok', T)
