#!/usr/bin/env python3
"""comp6/timeline.json -> comp6/index.html (HyperFrames 1080x1920)."""
import json, os, shutil
ROOT = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(f'{ROOT}/comp6/timeline.json'))
shutil.copy(f'{ROOT}/comp/assets/gsap.min.js', f'{ROOT}/comp6/assets/gsap.min.js')
T, I, O = D['total'], D['intro'], D['outro']
C = D['caps']
for k in range(len(C) - 1):
    C[k][1] = round(min(C[k][1], C[k + 1][0] - 0.03), 3)

vids = [f'<video class="clip" src="assets/outro.mp4" muted playsinline data-start="{round(T - O, 3)}" data-duration="{O}" data-track-index="2"></video>']
for k, v in enumerate(D['vis']):
    vids.append(f'<video id="vv{k}" class="clip" src="assets/{v["file"]}" muted playsinline data-start="{v["t"]}" data-duration="{v["d"]}" data-track-index="{3 + k % 2}"></video>')

MG = {
 'zerosum': '''<div class="mt">игра с нулевой суммой</div><svg viewBox="0 0 1080 1920">
   <circle class="ln p" cx="540" cy="1050" r="260"/>
   <path class="ln p r" d="M540 1050 L540 790"/><path class="ln p r" d="M540 1050 L765 1180"/><path class="ln p r" d="M540 1050 L315 1180"/>
   <circle class="pt" cx="540" cy="1050" r="14" fill="#fff"/></svg>
   <div class="lb" style="left:0;right:0;text-align:center;top:1360px;color:#aaa">бухгалтерия одной комнаты: +1 = −1</div>''',
 'vector': '''<div class="mt">сменить вектор</div><svg viewBox="0 0 1080 1920">
   <path class="ln p" d="M540 1150 H170" style="stroke:#888"/><path class="ln p" d="M200 1120 L170 1150 L200 1180" style="stroke:#888"/>
   <path class="ln p" d="M540 1150 H910" style="stroke:#888"/><path class="ln p" d="M880 1120 L910 1150 L880 1180" style="stroke:#888"/>
   <path class="ln p g" d="M540 1150 V600"/><path class="ln p g" d="M505 640 L540 600 L575 640"/>
   <circle class="pt" cx="540" cy="1150" r="16" fill="#fff"/></svg>
   <div class="lb" style="left:110px;top:1190px;color:#999">не влево</div><div class="lb" style="left:740px;top:1190px;color:#999">не вправо</div>
   <div class="lb" style="left:580px;top:600px;color:var(--g)">вверх: 0 → +</div>''',
 'three': '''<div class="mt">три цели</div><svg viewBox="0 0 1080 1920">
   <path class="ln p g" d="M540 1150 L540 640"/><path class="ln p g" d="M540 1150 L190 1380"/><path class="ln p g" d="M540 1150 L890 1380"/>
   <circle class="pt" cx="540" cy="640" r="26" fill="var(--g)"/><circle class="pt" cx="190" cy="1380" r="26" fill="var(--g)"/><circle class="pt" cx="890" cy="1380" r="26" fill="var(--g)"/>
   <circle class="pt" cx="540" cy="1150" r="14" fill="#fff"/></svg>
   <div class="lb" style="left:590px;top:610px;">космос · Кардашёв</div><div class="lb" style="left:60px;top:1420px;">разум · экзоскелет</div><div class="lb" style="left:650px;top:1420px;white-space:nowrap;">время · старение</div>''',
 'values': '''<div class="mt">целевая функция</div>
   <div class="tbl"><div class="row"><span class="o">обладание</span><span class="a">→</span><span class="n">созидание</span></div>
   <div class="row"><span class="o">потребление</span><span class="a">→</span><span class="n">познание</span></div>
   <div class="row"><span class="o">господство</span><span class="a">→</span><span class="n">самостоятельность</span></div>
   <div class="row"><span class="o">деньги = смысл</span><span class="a">→</span><span class="n">деньги = инструмент</span></div></div>''',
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
.tbl{{position:absolute;left:80px;right:80px;top:600px;}} .tbl .row{{display:flex;align-items:center;gap:22px;font-weight:800;font-size:46px;margin:34px 0;}} .tbl .o{{flex:1;text-align:right;color:#888;text-decoration:line-through;text-decoration-color:var(--r);}} .tbl .a{{color:var(--g);}} .tbl .n{{flex:1;color:var(--g);}}
.mgin{{position:absolute;inset:0;transform:translateY(-150px) scale(.8);transform-origin:540px 960px;}}
#cap.G b{{background:var(--w);color:var(--k);}}
#who{{position:absolute;left:0;right:0;top:1225px;text-align:center;opacity:0;}}
#who span{{display:inline-block;font-weight:900;font-size:26px;letter-spacing:.2em;padding:6px 14px;}}
#brand{{position:absolute;left:44px;top:230px;font-weight:900;font-size:26px;letter-spacing:.12em;padding:8px 14px;background:rgba(0,0,0,.55);border-left:6px solid var(--g);opacity:0;}}
#rec{{position:absolute;right:150px;top:236px;font-weight:800;font-size:26px;color:var(--r);opacity:0;}}
#fl{{position:absolute;inset:0;background:#fff;opacity:0;}}
#grain{{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.02) 0 1px,transparent 1px 3px);}}
#vig{{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,.55));}}
#ttl{{position:absolute;left:0;right:0;top:300px;text-align:center;opacity:0;}}
#ttl .a{{display:inline-block;font-size:108px;font-weight:900;transform:scaleX(.84);background:var(--k);padding:8px 26px 16px;}}
#ttl .b{{display:block;width:max-content;margin:18px auto 0;font-size:44px;font-weight:800;background:var(--g);color:var(--k);padding:8px 22px;}}
#cast{{position:absolute;left:60px;right:60px;top:330px;opacity:0;}}
#cast div{{font-size:40px;font-weight:800;margin:10px 0;}} #cast i{{font-style:normal;color:#999;font-weight:600;}}
#rk{{position:absolute;left:660px;top:430px;width:330px;height:700px;opacity:0;}} #rk svg{{position:absolute;inset:0;width:100%;height:100%;}}
#trail{{position:absolute;left:0;top:0;width:1080px;height:1920px;opacity:0;}}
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
 <svg id="trail" viewBox="0 0 1080 1920"><defs><radialGradient id="pg"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".6" stop-color="#e9e6f2" stop-opacity=".45"/><stop offset="1" stop-color="#e9e6f2" stop-opacity="0"/></radialGradient></defs><g id="puffs"></g></svg>
 <div id="rk"><svg viewBox="0 0 360 760">
  <defs><linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#cfe9ff" stop-opacity=".55"/><stop offset=".45" stop-color="#ffffff" stop-opacity=".9"/><stop offset="1" stop-color="#9fc6e8" stop-opacity=".5"/></linearGradient>
   <radialGradient id="fl" cx=".5" cy=".1" r=".9"><stop offset="0" stop-color="#fff6b0"/><stop offset=".35" stop-color="#ffb02e"/><stop offset="1" stop-color="#ff3d1f" stop-opacity="0"/></radialGradient></defs>
  <g id="flame"><path d="M135 640 Q180 760 225 640 Q205 700 180 740 Q155 700 135 640Z" fill="url(#fl)"/></g>
  <path d="M110 560 L40 650 Q60 560 120 470Z" fill="#111" stroke="#222" stroke-width="3"/><path d="M250 560 L320 650 Q300 560 240 470Z" fill="#111" stroke="#222" stroke-width="3"/>
  <path d="M180 20 Q270 140 262 420 L250 640 L110 640 L98 420 Q90 140 180 20Z" fill="url(#gl)" stroke="#e8f4ff" stroke-width="4"/>
  <path d="M120 150 Q180 95 240 150 Q215 175 180 230 Q150 175 120 150Z" fill="#1a1a1a" opacity=".85"/>
  <path d="M128 152 L140 170 L150 150 L162 172 L174 150 L186 172 L198 150 L210 172 L222 150 L234 170" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
  <path d="M128 152 L140 170 L150 150 L162 172 L174 150 L186 172 L198 150 L210 172 L222 150 L234 170" fill="none" stroke="#E5372A" stroke-width="2"/>
  <g fill="#2a2a2a" opacity=".8"><rect x="140" y="270" width="18" height="20" rx="3"/><rect x="200" y="270" width="18" height="20" rx="3"/><rect x="140" y="320" width="18" height="20" rx="3"/><rect x="200" y="320" width="18" height="20" rx="3"/><rect x="140" y="370" width="18" height="20" rx="3"/><rect x="200" y="370" width="18" height="20" rx="3"/></g>
  <path d="M110 470 L60 520 Q50 490 75 470 Q85 455 105 450" fill="none" stroke="#e8f4ff" stroke-width="10" stroke-linecap="round" opacity=".9"/>
  <ellipse cx="62" cy="515" rx="22" ry="14" fill="url(#gl)" stroke="#e8f4ff" stroke-width="3"/>
  <path d="M110 300 Q120 330 112 420" stroke="#fff" stroke-width="6" opacity=".6" fill="none"/>
 </svg></div>
 <div id="sticker"><div class="s1">БОНГ</div><div class="s2">передан · подробности вырезаны цензурой</div></div>
 <div id="ttl"><span class="a">НЕЙРОПОДКАСТ</span><span class="b">выпуск: третий путь</span></div>
 <div id="cast"><div>ведущий — Игорь <i>· говорит просто</i></div><div>гость — <span style="background:#fff;color:#111;padding:0 10px;">███████</span> <i>· говорит сложно</i></div></div>
 <div class="ov" id="end">
  <div class="q" style="top:640px;"><span style="display:inline-block;transform:scaleX(.84);font-size:150px;color:var(--g);text-transform:uppercase;">третий путь</span><div style="font-size:46px;margin-top:14px;color:#fff;">ЗА ДВИЖЕНИЕ ЧЕЛОВЕЧЕСТВА <span style=\"color:var(--g)\">ВВЕРХ.</span></div><div style="font-size:40px;margin-top:8px;color:#bbb;">NOT LEFT. NOT RIGHT. <span style=\"color:var(--g)\">UP.</span></div></div>
  <div class="q" style="top:1010px;font-size:40px;letter-spacing:.22em;">QUACUMQUE VIA AD ASTRA</div>
  <div class="q" style="top:1080px;font-size:34px;font-weight:700;color:#bbb;">не ломать · не растворяться · вверх</div>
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
 tl.set('#ttl',{{opacity:0}},0); F('#ttl',{{opacity:1}},{{opacity:0,duration:.2}},{I}-.2); F('#ttl .a',{{scale:1.15}},{{scale:1,duration:.6,ease:'power3.out'}},0);
 F('#ttl .b',{{y:-30,opacity:0}},{{y:0,opacity:1,duration:.3}},.25);
 show('#cast',.3,3.2,.2,.3); F('#cast div',{{x:-400,opacity:0}},{{x:0,opacity:1,duration:.3,stagger:.3,ease:'power3.out'}},.5);
 
 F('#brand',{{opacity:0}},{{opacity:1,duration:.4}},.1); F('#brand',{{opacity:1}},{{opacity:0,duration:.3}},{T}-{O});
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
   F(id+' .row',{{opacity:0,x:-60}},{{opacity:1,x:0,duration:.35,stagger:.45,ease:'power3.out'}},m.t+.4);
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
 (function(){{let s=3;const R=()=>{{s=(s*16807)%2147483647;return s/2147483647;}};let h='';
   for(let i=0;i<26;i++)h+=`<circle class="pf" cx="${{825+(R()-.5)*140}}" cy="${{1150-i*48}}" r="${{55+R()*70}}" fill="url(#pg)" opacity="0"/>`;
   document.getElementById('puffs').innerHTML=h;}})();
 F('#rk',{{opacity:0,x:-520,rotation:-25}},{{opacity:1,x:0,rotation:0,duration:.45,ease:'back.out(1.6)'}},st0);
 F('#rk',{{rotation:0}},{{rotation:3,duration:.07,repeat:9,yoyo:true}},st0+.5);
 F('#flame',{{scaleY:.6,transformOrigin:'180px 640px'}},{{scaleY:1.3,duration:.08,repeat:40,yoyo:true}},st0+1.1);
 F('#rk',{{y:0}},{{y:-2100,duration:1.6,ease:'power2.in'}},st0+1.2);
 F('#trail',{{opacity:0}},{{opacity:1,duration:.1}},st0+1.2);
 F('.pf',{{opacity:0,scale:.3,transformOrigin:'center'}},{{opacity:.85,scale:1,duration:.5,stagger:-.05,ease:'power2.out'}},st0+1.25);
 F('#trail',{{opacity:1}},{{opacity:0,duration:.8}},{T}-{O}+.6);
 // финал
 show('#end',{T}-{O}+.2,{T}+.3,.4,.01); F('#end .q',{{y:30,opacity:0}},{{y:0,opacity:1,duration:.4,stagger:.25}},{T}-{O}+.4);
 tl.set({{}},{{}},{T});
 window.__timelines["main"] = tl;
</script>
</body></html>'''
open(f'{ROOT}/comp6/index.html', 'w').write(html)
print('ok', T)
