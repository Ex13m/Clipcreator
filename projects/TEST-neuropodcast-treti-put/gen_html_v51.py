#!/usr/bin/env python3
"""comp51/timeline.json -> comp51/index.html (HyperFrames 1080x1920)."""
import json, os, shutil
ROOT = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(f'{ROOT}/comp51/timeline.json'))
shutil.copy(f'{ROOT}/comp/assets/gsap.min.js', f'{ROOT}/comp51/assets/gsap.min.js')
T, I, O = D['total'], D['intro'], D['outro']
C = D['caps']
for k in range(len(C) - 1):
    C[k][1] = round(min(C[k][1], C[k + 1][0] - 0.03), 3)

vids = [f'<video class="clip" src="assets/intro.mp4" muted playsinline data-start="0" data-duration="{I}" data-track-index="1"></video>',
        f'<video class="clip" src="assets/outro.mp4" muted playsinline data-start="{round(T - O, 3)}" data-duration="{O}" data-track-index="2"></video>']
for k, v in enumerate(D['vis']):
    vids.append(f'<video id="vv{k}" class="clip" src="assets/{v["file"]}" muted playsinline data-start="{v["t"]}" data-duration="{v["d"]}" data-track-index="{3 + k % 2}"></video>')

MG = {
 'attr': '''<div class="mt">аттракторы</div><svg viewBox="0 0 1080 1920">
   <ellipse class="ln p" cx="300" cy="1150" rx="190" ry="60"/><ellipse class="ln p" cx="300" cy="1150" rx="120" ry="36"/><ellipse class="ln p" cx="300" cy="1150" rx="50" ry="15"/>
   <ellipse class="ln p" cx="780" cy="1150" rx="190" ry="60" style="stroke:#888"/><ellipse class="ln p" cx="780" cy="1150" rx="120" ry="36" style="stroke:#888"/><ellipse class="ln p" cx="780" cy="1150" rx="50" ry="15" style="stroke:#888"/>
   <path class="ln p" d="M60 1150 H1020" style="opacity:.35"/>
   <path class="ln p g" d="M540 1150 V520" /><path class="ln p g" d="M510 560 L540 520 L570 560"/>
   <circle class="pt" cx="540" cy="1150" r="16" fill="#fff"/></svg>
   <div class="lb" style="left:150px;top:1240px;color:var(--r)">доминирование</div><div class="lb" style="left:640px;top:1240px;color:#999">диссипация</div>
   <div class="lb" style="left:590px;top:520px;color:var(--g)">новая ось</div>''',
 'nash': '''<div class="mt">равновесие Нэша</div><svg viewBox="0 0 1080 1920">
   <path class="ln p" d="M140 700 C 400 700, 400 1300, 540 1300 C 680 1300, 680 700, 940 700"/>
   <path class="ln p" d="M140 1500 H940" style="stroke:#666"/><path class="ln p r" d="M540 700 V1500"/>
   <g class="cars"></g></svg><div class="lb" style="left:590px;top:1080px;color:var(--r)">новая дорога</div>
   <div class="lb" style="left:560px;top:1420px;color:#aaa">все стоят дольше</div>''',
 'neuron': '''<div class="mt">метауровень</div><svg viewBox="0 0 1080 1920"><g class="net"></g>
   <circle class="ln p g" cx="540" cy="1100" r="330"/><circle class="pt" cx="540" cy="1100" r="22" fill="var(--g)"/></svg>
   <div class="lb" style="left:0;right:0;text-align:center;top:1450px;color:var(--g)">элемент видит систему</div>''',
 'capital': '''<div class="mt">сложный процент сознания</div><svg viewBox="0 0 1080 1920">
   <path class="ln" d="M140 1500 H960 M140 1500 V640" style="opacity:.4"/>
   <path class="ln p" d="M140 1500 C 500 1490, 700 1400, 800 1200 S 920 760, 950 640" style="stroke:var(--g);stroke-width:9"/>
   <path class="ln p" d="M140 1420 L 950 1300" style="stroke:var(--r);stroke-dasharray:14 14"/></svg>
   <div class="lb" style="left:730px;top:1230px;color:var(--r)">энтропия ↓</div><div class="lb" style="left:560px;top:1430px;color:#aaa">годы давления →</div>''',
 'astra': '''<svg viewBox="0 0 1080 1920"><g class="stars"></g><path class="ln p g" d="M540 1500 V600"/></svg>
   <div class="mt" style="top:330px;color:var(--g)">QUACUMQUE VIA</div><div class="mt" style="top:430px;">AD ASTRA</div>''',
}
mg_html = ''.join(f'<div class="ov dk mg" id="mg{k}" data-kind="{m["id"]}"><div class="mgin">{MG[m["id"]]}</div></div>' for k, m in enumerate(D['mgs']))

html = f'''<!doctype html>
<html lang="ru"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" />
<title>Нейроподкаст — Третий путь</title>
<script src="assets/gsap.min.js"></script>
<style>
:root{{--r:#E5372A;--g:#7CFF3A;--w:#F4F4F0;--k:#0D0D10;}}
html,body{{margin:0;background:#000;}}
#root{{position:relative;width:1080px;height:1920px;overflow:hidden;background:var(--k);font-family:'Inter Display','Inter',sans-serif;color:var(--w);}}
.clip{{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover;}}
#vw{{position:absolute;inset:0;transform-origin:50% 40%;}}
.ov{{position:absolute;inset:0;opacity:0;}} .dk{{background:radial-gradient(ellipse at 50% 45%,#17171c,#0b0b0d 70%);}}
svg{{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:visible;}}
.ln{{fill:none;stroke:var(--w);stroke-width:5;stroke-linecap:round;stroke-linejoin:round;}} .ln.g{{stroke:var(--g);stroke-width:9;}} .ln.r{{stroke:var(--r);}}
.mt{{position:absolute;left:0;right:0;top:330px;text-align:center;font-weight:900;font-size:96px;text-transform:uppercase;transform:scaleX(.84);}}
.lb{{position:absolute;font-weight:800;font-size:44px;}}
#cap{{position:absolute;left:46px;right:46px;top:1290px;text-align:center;font-weight:800;font-size:48px;line-height:1.28;color:#fff;text-shadow:0 3px 14px rgba(0,0,0,.9),0 0 2px #000;}}
#cap b{{display:inline-block;background:var(--r);color:#fff;font-weight:900;font-size:66px;padding:0 16px 6px;margin:4px 0;transform:scaleX(.88);text-shadow:none;}}
#cap.low{{top:1290px;}} #who.low{{top:1225px;}}
.mgin{{position:absolute;inset:0;transform:translateY(-150px) scale(.8);transform-origin:540px 960px;}}
#cap.G b{{background:var(--w);color:var(--k);}}
#who{{position:absolute;left:0;right:0;top:1225px;text-align:center;opacity:0;}}
#who span{{display:inline-block;font-weight:900;font-size:26px;letter-spacing:.2em;padding:6px 14px;}}
#brand{{position:absolute;left:44px;top:230px;font-weight:900;font-size:26px;letter-spacing:.12em;padding:8px 14px;background:rgba(0,0,0,.55);border-left:6px solid var(--g);opacity:0;}}
#rec{{position:absolute;right:150px;top:236px;font-weight:800;font-size:26px;color:var(--r);opacity:0;}}
#fl{{position:absolute;inset:0;background:#fff;opacity:0;}}
#grain{{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.02) 0 1px,transparent 1px 3px);}}
#vig{{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,.55));}}
#ttl{{position:absolute;left:0;right:0;top:300px;text-align:center;opacity:1;}}
#ttl .a{{display:inline-block;font-size:108px;font-weight:900;transform:scaleX(.84);background:var(--k);padding:8px 26px 16px;}}
#ttl .b{{display:block;width:max-content;margin:18px auto 0;font-size:44px;font-weight:800;background:var(--g);color:var(--k);padding:8px 22px;}}
#cast{{position:absolute;left:60px;right:60px;top:1450px;opacity:0;}}
#cast div{{font-size:40px;font-weight:800;margin:10px 0;}} #cast i{{font-style:normal;color:#999;font-weight:600;}}
#sticker{{position:absolute;left:470px;top:940px;width:540px;opacity:0;transform:rotate(-7deg);}}
#sticker .s1{{background:#FFE100;color:#111;font-weight:900;font-size:64px;text-align:center;padding:12px 10px 6px;border:8px solid #111;box-shadow:14px 14px 0 #111;}}
#sticker .s2{{background:#111;color:#FFE100;font-weight:800;font-size:30px;text-align:center;padding:10px;}}
#end .q{{position:absolute;left:0;right:0;text-align:center;font-weight:900;}}
#end{{background:rgba(10,10,12,.72);}}
</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{T}" data-width="1080" data-height="1920">
 <div id="vw">{''.join(vids)}</div>
 {mg_html}
 <div id="vig"></div>
 <div id="who"><span id="whoT"></span></div>
 <div id="cap"></div>
 <div id="brand">НЕЙРОПОДКАСТ · ТРЕТИЙ ПУТЬ</div>
 <div id="rec">● REC</div>
 <div id="sticker"><div class="s1">БОНГ</div><div class="s2">передан · подробности вырезаны цензурой</div></div>
 <div id="ttl"><span class="a">НЕЙРОПОДКАСТ</span><span class="b">выпуск: третий путь</span></div>
 <div id="cast"><div>ведущий — Игорь <i>· говорит просто</i></div><div>гость — <span style="background:#fff;color:#111;padding:0 10px;">███████</span> <i>· говорит сложно</i></div></div>
 <div class="ov" id="end">
  <div class="q" style="top:640px;"><span style="display:inline-block;transform:scaleX(.84);font-size:150px;color:var(--g);text-transform:uppercase;">третий путь</span></div>
  <div class="q" style="top:850px;font-size:40px;letter-spacing:.22em;">QUACUMQUE VIA AD ASTRA</div>
  <div class="q" style="top:950px;font-size:34px;font-weight:700;color:#bbb;">не ломать · не растворяться · вверх</div>
  <div class="q" style="top:1380px;font-size:28px;font-weight:600;color:#bbb;padding:0 80px;">Гость и его голос вымышлены. Видео и голоса — AI (Seedance 2.5, HeyGen). Некоммерческая пародия.</div>
 </div>
 <div id="grain"></div><div id="fl"></div>
 <audio id="mix" class="clip" data-start="0" data-duration="{T}" data-track-index="0" src="assets/master.wav" data-volume="1"></audio>
</div>
<script>
 const D={json.dumps(dict(segs=D['segs'], vis=D['vis'], mgs=D['mgs'], caps=C), ensure_ascii=False)};
 // процедурные элементы (детерминированно)
 (function(){{let s=11;const R=()=>{{s=(s*16807)%2147483647;return s/2147483647;}};
  document.querySelectorAll('.net').forEach(g=>{{let h='';const P=[];for(let i=0;i<34;i++){{const a=R()*6.283,r=60+Math.sqrt(R())*250;P.push([540+Math.cos(a)*r,1100+Math.sin(a)*r]);}}
    P.forEach((p,i)=>{{const q=P[(i*5+2)%P.length];h+=`<path class="nl" d="M${{p[0]}} ${{p[1]}} L${{q[0]}} ${{q[1]}}" stroke="#bbb" stroke-width="2" opacity=".5"/>`;}});
    P.forEach(p=>{{h+=`<circle class="nd" cx="${{p[0]}}" cy="${{p[1]}}" r="7" fill="#ddd"/>`;}});g.innerHTML=h;}});
  document.querySelectorAll('.stars').forEach(g=>{{let h='';for(let i=0;i<90;i++)h+=`<circle class="st" cx="${{R()*1080}}" cy="${{R()*1500}}" r="${{1+R()*3.5}}" fill="#fff" opacity="${{.3+R()*.7}}"/>`;g.innerHTML=h;}});
  document.querySelectorAll('.cars').forEach(g=>{{let h='';for(let i=0;i<14;i++)h+=`<circle class="car" cx="0" cy="0" r="11" fill="${{i%3?'#ddd':'var(--r)'}}"/>`;g.innerHTML=h;}});
 }})();
 window.__timelines = window.__timelines || {{}};
 const tl = gsap.timeline({{ paused: true }});
 const F = (sel, from, to, at) => tl.fromTo(sel, from, Object.assign({{immediateRender:false}}, to), at);
 const show = (sel,a,b,fi=.12,fo=.12)=>{{F(sel,{{opacity:0}},{{opacity:1,duration:fi}},a);F(sel,{{opacity:1}},{{opacity:0,duration:fo}},b-fo);}};
 // INTRO
 tl.set('#ttl',{{opacity:1}},0); F('#ttl',{{opacity:1}},{{opacity:0,duration:.2}},{I}-.2); F('#ttl .a',{{scale:1.15}},{{scale:1,duration:.6,ease:'power3.out'}},0);
 F('#ttl .b',{{y:-30,opacity:0}},{{y:0,opacity:1,duration:.3}},.25);
 show('#cast',.5,{I}-.1,.2,.2); F('#cast div',{{x:-400,opacity:0}},{{x:0,opacity:1,duration:.3,stagger:.3,ease:'power3.out'}},.5);
 
 F('#brand',{{opacity:0}},{{opacity:1,duration:.4}},{I}); F('#brand',{{opacity:1}},{{opacity:0,duration:.3}},{T}-{O});
 F('#rec',{{opacity:0}},{{opacity:1,duration:.5,repeat:Math.floor(({T}-{O}-{I})/1),yoyo:true,ease:'steps(1)'}},{I});
 // монтаж: вспышка на каждой склейке; «наезды» моушн-графикой на твоих репликах
 D.vis.forEach(v=>{{ F('#fl',{{opacity:.28}},{{opacity:0,duration:.12}},v.t); }});
 D.segs.filter(s=>s.who==='I').forEach((s,i)=>{{
   F('#vw',{{scale:1.0}},{{scale:1.12,duration:.35,ease:'power3.out'}},s.t);          // punch-in
   F('#vw',{{scale:1.12}},{{scale:1.04,duration:s.d-.35,ease:'none'}},s.t+.35);
   F('#vw',{{x:0,y:0}},{{x:i%2?-14:14,y:-8,duration:.08,yoyo:true,repeat:3}},s.t);   // толчок камеры
 }});
 D.segs.filter(s=>s.who==='G').forEach(s=>{{F('#vw',{{scale:1.04}},{{scale:1.0,duration:s.d,ease:'none'}},s.t);}});
 // моушн-графика
 D.mgs.forEach((m,k)=>{{ const id='#mg'+k; show(id,m.t,m.t+m.d,.15,.15);
   document.querySelectorAll(id+' .p').forEach(el=>{{const L=el.getTotalLength();el.style.strokeDasharray=L;el.style.strokeDashoffset=L;}});
   F(id+' .p',{{strokeDashoffset:(i,el)=>el.getTotalLength()}},{{strokeDashoffset:0,duration:.7,stagger:.18,ease:'power2.out'}},m.t+.1);
   F(id+' .pt',{{scale:0,transformOrigin:'center'}},{{scale:1,duration:.3,stagger:.2,ease:'back.out(3)'}},m.t+.5);
   F(id+' .mt',{{y:40,opacity:0}},{{y:0,opacity:1,duration:.35,stagger:.2}},m.t+.05);
   F(id+' .lb',{{y:20,opacity:0}},{{y:0,opacity:1,duration:.3,stagger:.25}},m.t+.6);
   F(id+' .nl',{{opacity:0}},{{opacity:.5,duration:.8,stagger:.02}},m.t+.1); F(id+' .nd',{{scale:0,transformOrigin:'center'}},{{scale:1,duration:.3,stagger:.02}},m.t+.1);
   F(id+' .st',{{opacity:0}},{{opacity:1,duration:.6,stagger:.01}},m.t);
   F(id+' svg',{{scale:1}},{{scale:1.06,duration:m.d,ease:'none',transformOrigin:'50% 55%'}},m.t);
   document.querySelectorAll(id+' .car').forEach((c,i)=>{{const path=document.querySelector(id+' .p');
     const o={{p:0}};F(o,{{p:0}},{{p:1,duration:m.d,ease:'none',onUpdate(){{const L=path.getTotalLength();const pt=path.getPointAtLength(((o.p*0.35+i/14)%1)*L);c.setAttribute('cx',pt.x);c.setAttribute('cy',pt.y);}}}},m.t);}});
 }});
 // титры + метка говорящего
 const cap=document.getElementById('cap'), who=document.getElementById('whoT'), wd=document.getElementById('who');
 D.caps.forEach(([a,b,h,w])=>{{ tl.call(()=>{{cap.innerHTML=h;cap.className=(w==='g'?'G':'I');}},null,a);
   F('#cap',{{opacity:0,y:16}},{{opacity:1,y:0,duration:.1}},a); F('#cap',{{opacity:1}},{{opacity:0,duration:.06}},b); }});
 D.segs.forEach(s=>{{ tl.call(()=>{{who.textContent=s.who==='G'?'ГОСТЬ':'ИГОРЬ';who.style.background=s.who==='G'?'#F4F4F0':'#7CFF3A';who.style.color='#0D0D10';}},null,s.t);
   const cs=D.caps.filter(c=>c[0]>=s.t-.05&&c[0]<s.t+s.d); if(!cs.length) return; const a=cs[0][0], b=cs[cs.length-1][1];
   F('#who',{{opacity:0}},{{opacity:1,duration:.12}},a); F('#who',{{opacity:1}},{{opacity:0,duration:.1}},Math.min(b,s.t+s.d)-.05); }});
 // бонг-гэг в финальной реплике
 const s7=D.segs[D.segs.length-1]; const kp=D.caps.find(c=>c[2].toLowerCase().includes('передай')); const st0=kp?kp[0]+.3:s7.t+3.7;
 F('#sticker',{{opacity:0,scale:2.4,rotation:20}},{{opacity:1,scale:1,rotation:-7,duration:.25,ease:'back.out(2)'}},st0);
 F('#sticker',{{x:-6}},{{x:6,duration:.06,repeat:9,yoyo:true}},st0+.25);
 F('#sticker',{{opacity:1}},{{opacity:0,duration:.15}},s7.t+s7.d-.05);
 // финал
 show('#end',{T}-{O}+.2,{T}+.3,.4,.01); F('#end .q',{{y:30,opacity:0}},{{y:0,opacity:1,duration:.4,stagger:.25}},{T}-{O}+.4);
 tl.set({{}},{{}},{T});
 window.__timelines["main"] = tl;
</script>
</body></html>'''
open(f'{ROOT}/comp51/index.html', 'w').write(html)
print('ok', T)
