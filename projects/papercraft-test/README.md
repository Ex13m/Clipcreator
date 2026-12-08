# papercraft-test — pop-up trout area (TEST)

Testovací 15s klip ve stylu papírového pop-up dioramatu (skill **papercraft**, MIT, kopie v
`projects/_shared/skills/papercraft/`). Oválný revír (put-and-take, podzimní ráno), stanoviště s papírovými
rybáři, vlajky, rozhodčí stan, pstruzi vyskakující z tištěné vody. Bez textu, log a reálných lidí.

## Výstupy
- `renders/papercraft_test_16x9.mp4` — 1920×1080, 30 fps, 15 s, H.264 + AAC (felt-piano + papírové zvuky)
- `frames/` — review stills (`rise`, `leap`, `mid`, `end`) + kontrolní snímky z MP4

## Jak to běží
- `index.html` + `scene.js` (vlastní svět) + `harness.js` a `lib/` (kit skillu beze změn).
- three r187 z lokálního `node_modules/` (CDN je v kontejneru blokované): `npm install`.
- `scripts/capture.py` — kopie ze skillu s dvěma lokálními úpravami: spouští předinstalovaný Chromium
  (`/opt/pw-browsers/chromium-1243/...`, nebo `PC_CHROME=...`) se SwiftShaderem a čeká na `ready` intervalovým
  pollingem (raf-polling při ~1,5 s/snímek softwarového GL nikdy nedoběhl).

```sh
python3 -m pip install playwright pillow numpy        # bez `playwright install`
python3 scripts/capture.py . rise:time=1.6 leap:time=5.4 mid:time=8.5 end:time=14.5 --size 1600x900
python3 scripts/capture.py . papercraft_test_16x9:timeline=15,30 --size 1080p --audio --verify-frames 4
```

## Paper spec
```text
BRIEF    Czech trout area, autumn morning (~8 am, low warm sun, cool air, mist on the water); a competition:
         pegs round an oval pond, small anglers with bent rods, red/white/navy flags, a judge tent. No text,
         logos or real people. Film 16:9, ~15 s: rise on hinges, camera glide round the pond, fish leaps, wide end.
SUBJECT  the pond and its ring of anglers; twist: paper trout leaping out of PRINTED water.
STOCK    smooth cardstock (kit fibre 1), watercolour ground sheet.
PALETTE  ground #d6cba6 / wash #b6ad84; lead = birch gold #e2a634, larch amber #cf7a2e, rowan rust #b8552c;
         pines #52704a; water #3a8c9c / deep #276879, clay bank #e2d3ae; accents red #d42a2a + navy #1c2a5a
         (flags, tent, a cap, a jacket); cream #f3ead6; ink #3a2414; leak #8e5634; haze #d8d2bf.
LIGHT    key #ffd6a2 x3.0 from the left-front (~38 deg up), fill #c8d0d8 x0.75, sky #f2ead8 x0.4, leak #8e5634.
LENS     fov 26, pitch 44-51, focusBand 0.3 / ramp 0.32, maxBlur 16 px, highlightBoost 0.1.
FORMAT   1920x1080, 30 fps, 15 s, MP4 H.264 High + AAC 48 kHz.
GROUND   straw meadow washes, leaf drifts, gravel bank ring + track to the tent, printed plank mats at pegs.
LAYOUT   pond rx 12 / rz 7 in the middle; 8 pegs; tent + flags on the right bank; bunting on the far bank;
         two rows of birch / rowan / pine crosses behind and at the sides; low groups elsewhere.
MOTION   world rises 0.7-2.4 s nearest first; competition layer 2.3-3.6 s; one camera glide (azimuth -29..+29 deg,
         dolly 64 -> 47 -> 61, pitch 51 -> 45 -> 49), holds 0.6 s and 1.8 s; trout leaps at 4.9 / 7.6 / 10.4 s.
LIFE     falling leaves, mist over the water, floating mallards, a perched heron, leaping trout.
TYPES    trees = full crosses (crossTurn 40), bushes = layered cards, everything else drawn facing cards,
         tent = prism fold + pyramid roof, water/paths/mats printed.
SOUND    kit flaps ('warm') per rise + a small flap per leap; felt piano 80 bpm D major, paper 18 dB under.
BANNED   look.md 12 + sky/horizon, text, logos, saturated green, grey shadows, glossy water.
```

## Známé limity (test)
- Rybáři jsou ploché kartičky (profil), ne 3D modely; vlasec není (tenká linka by byla „sliver“).
- Hejno ptáků bylo vyřazeno (v rozostření dávalo bílé čárky). Původní vlajka s „vlaštovčím“ ocasem a tenké lanko
  girlandy dávaly NaN pixely v bokeh (bílé skvrny) → zjednodušeno.
