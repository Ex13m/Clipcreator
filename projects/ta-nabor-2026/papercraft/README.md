# Nábor LONG — papercraft verze (FÁZE 1: build + stills)

Papírová pop-up verze náborového videa „Nábor LONG“ (3:34), střižená na **stejný zvuk** `../proto/assets/mix_long.wav`
(214,09 s, Suno + české VO). Skill **papercraft** (`projects/_shared/skills/papercraft/`), three.js r187 lokálně.

## Struktura
- `timing.js` — GENEROVÁNO `node scripts/timing.mjs` z `../scripts/build_long.mjs` (BARS) + `../03_MUSIC/track_long.beats.json`,
  stejný převod BAR(n) jako v build_long.mjs. Konec CTA = konec audia 214,09 s.
- `scene.js` — svět: jedna potištěná stránka (louka) s 19 dioramaty („stanice“, hadovitě 5×4, rozestup 72 j.).
  Scéna = stanice: kusy se zvednou na pantech po taktu, kamera pracuje se záběrem, ~1,1 s před dalším taktem se složí
  a kamera přejede jeřábem na další stanici ([b−0,4; b+0,6]).
- `hud.js` — titulky jako vystřižené papírové karty na pantech (top/left/bottom), kresleno do téhož WebGL canvasu po
  objektivu (lokální patch `harness.js`: `H.onOverlay`) → capture.py drží rychlou WebCodecs cestu, titulky neblurují.
- „Velká obrazovka“ (`bigScreen` ve scene.js): papírový billboard na sloupcích (navy rám, krémová pasparta, červený
  parapet, karta s logem TA nahoře); obraz = potištěný list (paperMaterial), snímek se mění na fixních hodinách
  (videa 12 fps = stop-motion kadence, fotky pomalý pan).
- `scripts/screen_frames.py` — reálné záběry z v12 (`../proto/assets/vid`, `photos`) převedené do „papírového tisku“
  (omezená paleta 16 inkoustů stažená k paletě světa, inkoustové hrany, vlákno papíru, mírná vinětace) → `assets/screen/<clip>/fNNN.jpg`.
- `scripts/capture.py` — kit + lokální patche (SwiftShader Chromium; čekání na `ready` 30 s / polling 1 s).
- `scripts/stills.sh` — 19 stillů `frames/scene_<name>.png` + `frames/_sheet.png`.

## Příkazy
```sh
npm install                     # three@0.187 (node_modules není v gitu)
node scripts/timing.mjs         # jen když se změní BARS / beats
python3 scripts/screen_frames.py
./scripts/stills.sh
python3 scripts/capture.py . papercraft_test_0-20:timeline=20,30 --size 1920x1080 --out renders
ffmpeg -i renders/papercraft_test_0-20.mp4 -ss 0 -t 20 -i ../proto/assets/mix_long.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest renders/papercraft_test_0-20_av.mp4
# FÁZE 2 (nespouštět bez schválení): timeline=214.09,30 + mux mix_long.wav
```

## Pravidla dodržená v obraze
Žádné fotky/podoby reálných lidí jako papírové figurky (generické), na obrazovce reálné záběry z v12 v papírovém
stylu (bez klipu s rybářem v šedé čepici z duel.mp4 — použit jen úsek 7,6–12,2 s); loga jen TA + partneři z v12;
text jen česky; ryby nikdy v rukou (podběrák → voda).
