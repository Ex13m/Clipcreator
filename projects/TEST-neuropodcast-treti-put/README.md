# TEST · Нейроподкаст «Третий путь» — отдельный тестовый проект, НЕ Trout Area CZ (некоммерческое)

- Аватар: HeyGen asset `1a973379d82b4aa19a69a7d8d470f6bc`; голос Igor (instant clone) `2972979c9f514d1081502ed3c256e59b`.
- Seedance 2.5 клипы (9:16, 720p, 8 s): c1 двери `d2ecfd6c385d58109bf40d11e9fb72e5`, c2 адский офис `28ec8f2c536a5aa48f306df35a027736`, c3 левитация `42936ba63e7c5a678ae9d8b4e0a3436c`, c4 облака/кешбэк `60b280e5754a5112a2fa76ab392ccc1e`; talking head 25 s `603079fac5c65f3d96d49457d87421cd`.
- `comp/index.html` v1 (стиль референса: тёмная инфографика + субтитры по слову), `comp/index_v0_trash.html` v0.
- Следующий шаг: 60 s диалог, юмор «американские детские мультики», собеседник — ждём выбор (клон с согласием / вымышленный / мультяшный).

## v2 — нейроподкаст-реакция (2 мин)
Его сторона = настоящие фрагменты референса (без клонирования). Твои реплики (клон Igor) + Seedance lip-sync:
R1 студия e9ca5411d47b5db88a098f1f2e6ddada · R2 пробка c55129ede19955c89f6a824844ef7f8c · R3 кухня 3:00 af111c6ef5aa5bd483d766056c498d1d · R4 планёрка 30d2c26d52f058fa99ded80a7208f928 · R5 крыша 213bc93a96255f6b9e55b0eea973c134 · R6 лифт 3572fd5b01e55141b8a21a0331687518 · R7 облака 15941f53968c573e9b8a147186f526cc · R8 бонг 1ea01e6aae33533ca89f86d5129b455f

## v3 — интервью (Игорь ведущий, гость = его оригинальные фрагменты)
Вопросы Q0–Q7 (r10–r17.wav, студия Seedance, ref studio_ref asset f87be5ce904e4708b14807235ee8df12): 8f63916333c65c1397bb9f36be835ca0, a7cf01aa0eb558acb6e49ff60b9c985a, 1ebf33d289be56388ed125d28cd17b1e, 18df4c9be00a5a9a96727b33bccd9121, 8ea53141a81d59459f9d448491778285, 3137be6ec4be511fac9876e2619c25e3, d274dfb959a5520d81b8fde48c2c4b4f, 12e907999883554db53928e7a6712ad9.
Сборка: `python3 build_v3.py && python3 gen_html_v3.py` → comp3. Клон голоса гостя не делаем (нет согласия).

## v4 — одно интервью (его голос без видео, силуэт гостя, общая музыка, бонг)
Студийные планы (без речи): бонг-передача 7c17bbcfa65c5ba28fb94a37a7c2e1b7 · кальян-запаска 9d9d1aca02dc59d58c95a9a2a174fd6d · слушает/дым 824836afdeae58ae9a0ed5e038d8641a · OTS на силуэт 3b944d03c321530da6c2c99925a52b5f · беззвучный смех 60ba1d8be01a5d87add4b3f7e2028d3c · ECU глаза fa442aa3c46356d697339046a52b363c.
Музыка: HeyGen astral e8f3433560f14294aa16e33df6fe446d (trip-hop 52 s, луп). Голос гостя: demucs htdemucs → ref/sep/.
v4 тексты (глубже): raw/v4/q0–q7.wav (вопросы, студия lip-sync), m1–m7.wav (монолог за кадром в локациях), fin.wav.
Студия Q0 0e9fd468fab452ac9e6f71a8e6fa3036 · Q1 a89b45f4d90c56bb94c288bdf74e8099 · Q2 4f5f169c951c5cf2b48a6ab66ccc0988 · Q3 d153da3138355cefa5ddc3dbd139b2f6 · Q4 6cb441b20234552da25f92d5eb11717e · Q5 596c34f1f6c8526aad336c57e8d29d65 · Q6 60c2f7f5a34c5201b9d6932cd6a470c9 · Q7 = v3 12e907999883554db53928e7a6712ad9 · FIN 786590ad573b5072ba84d07d1ef9cdce.
v4 монолог-локации (без речи): пробка cb8b849438895985bc2d6a36cc47b5b1 · кухня afabbcfe12dc5a4e8859c4dfc47fff18 · офис-улей 76a94583146a515bb6f7a4d645cf89ab · крыша-перекрёсток e022fda3c1f859028ff836148ff201fa · лифт b1e5231ecf085e98810bd58865e957a3. Тембр: voice_match.py (LTAS-EQ ±6 dB) → raw/v4m/.
Решение: аватар/клон реального гостя не делаем без согласия; ждём выбор — силуэт с вымышленным голосом или вымышленный гость с лицом.

## v5 — финальный формат: ты говоришь идею просто, гость (вымышленный силуэт) развивает её заумно
Голос гостя: design_voice fa09c64310654be8b6ba823901c13afe (вымышленный). Аудио raw/v5/i1–i7 (ты), g1–g6 (гость).
Студия-липсинк I1–I7: 15a1d476eab256fd892700aef76bdbc8, 9745e7b91f6b55ee93a748befed3955a, 21148d1d18325345a9daf5e2cbd2c346, 2868c606f955501bbfe715dbd3d74506, fd3dedc2c002566bbcbff457e46af662, c189771d70c85dcabb12019c27d5d166, 6588ce32b34f50c59bc054c46cbcb7ad.

**v5 сдан 11. 12.** `renders/neuropodcast_v5_send.mp4` (2:11, 1080×1920, −14 LUFS). Урок: Seedance lip-sync перетаймливает речь (паузы длиннее, дрейф до 1,7 с) → голос ведущего берём из звука самого клипа (ca_iN.wav), не из TTS. Бонг — content_policy, в кадре кальян (9d9d…), бонг = наклейка.

## v6 — по манифесту (docs/MANIFEST_treti_put.md), ~85 с
Аудио raw/v6/h1–h7 (ведущий), g1–g5 (гость), g6 = v5 g4 («точнее, чем всё…»).
Студия-липсинк h1–h7: 63c99b9491cf54889cd0aedcee347133, 04c43ad092495bb692757d0dcd1a48e2, 91c2f6805adb55b093d4be96a0109adc, b0bba0755d145adb88af23952474179c, 533f9c1732a7585b9c174c59657fa1ab, 2b6ff6ac89a454a3962ac98ea3e9d196, c54076303ee85beb8cd5749657205e34.
Силуэт гостя (короткая стрижка, очки): sil_talk 3e184be3428f5ee595978b0ac19d0fb4 · sil_side 0b9c6b7dfdd45356acb26df6af783b35 · sil_drop (роняет блокнот) 041690f0ead655d08410b825d4a36537.
v6 lip-sync fix (11. 12.): голос ведущего в Seedance-клипах искажён (переозвучка Seedance + эхо в цепочке) → HeyGen create_lipsync (precision) на клипы h1–h7 с чистой TTS-озвучкой клона: 8396098fbb164ea68c25f4a95bb40492, c1d9967e29bf483f9280e8546cefa66f, 7e49f33afc09428e8cbc99aafacbdcbc, c9a982262ddb492086ee15de91007c73, dd96be9b305e4ab5a425414232f00339, 07ce524ebbd747159c4251488035ef05, e342cac6642b45298da6ec854a120108 → raw/v6/vid/ls_hN.mp4. aecho из CHAIN убран. h2–h7 упали (аудио короче видео >15%) → WAV добиты тишиной до длины клипа, перезапуск: a92f6d3b71574a7682138d8582810087, ec167830402b4aa9ae0cb6cea30e40a2, 556abf6bd222419387bc54e08c17fbcb, 6cc8a62392ed41489ce8bd847fa4fbb8, 909ec3d43d084c55ab5e66781fabeba7, 9a0eeae1f3f94e4f89c466b6e1e7f10b. Урок: create_lipsync требует |audio−video| ≤ 15% — паддить аудио заранее.

## v6b (11. 12. 2026)
- Все реплики ведущего: HeyGen create_lipsync (precision) на Seedance-клипы + чистая TTS клона (без переозвучки Seedance, без aecho).
- renders/neuropodcast_v6b_send.mp4 — 1:43.7, −14.0 LUFS, TP −1.8 dBFS, чёрных кадров нет.
- Известное: h3 микрофон частично у рта; жесты Seedance могут не совпадать со словами (аудио заменено).

## v6c (11. 12. 2026)
- По фидбеку: MG-диаграммы убраны (оператор сделает в Remotion → docs/MG_SLOTS_remotion.md), SVG-ракета убрана, кальян оставлен.
- Новые Seedance-кадры курения: inhale `5e506f6eb3225d45805c13275e8e0e0d` (затяжка+облако, в g3), exhale `d14fe717e3ba5b1ea083ec9260121b60` (выдох в профиль + передаёт шланг, аутро). Аутро 4.7 с, карта с 2.6 с.
- Голос/мастеринг утверждён → скилл `.claude/skills/igor-avatar-voice`.

## v6d (11. 12. 2026)
- SFX: синтез заменён библиотекой (raw/sfx): Epidemic Sound (через Higgsfield) — свинья, грустный тромбон, slide whistle, bonk; HeyGen SFX — касса, whoosh, bloop, часы, boom. Хосты pdn.epidemicsound.com и d8j0ntlcm91z4.cloudfront.net добавлены в окружение.
- Прыщ на кадыке (h1, Seedance) — ретушь: трекинг matchTemplate + cv2.inpaint с перьевой маской (ls_h1_orig.mp4 — исходник).
- Затяжка: старый inhale (хват «щепоткой», выдох с мундштуком у рта) убран; новый `da6b022705d658f4984be4d55cfee21b` (кулак, мундштук от рта, потом выдох) → финал. В g3 — выдох в профиль.
- Финал: «Летим на звёзды. … Передай.» (новая TTS, пауза +0.7 с, lipsync `6067816b55834e2ca5b6cc3468d890d3`) → затяжка → дым → галактика с вспышками кораблей (Higgsfield grok_video_v15 job 8b48e632-4606-4d45-ba2a-fc9f263f5bfe, 16:9 → кроп 9:16) → карта.
- HeyGen-кредиты на 11. 12.: 117/1000 — Seedance не проходит (reset 19.05.2027). Higgsfield 324 → ~297.

## v6e (11. 12. 2026)
- Финал переделан: «плохой морфинг» (наплыв на grok-галактику) → Veo 3.1 Lite (Higgsfield) start/end frame: старт = кадр выдоха inhale2@5.4 с, конец = кадр галактики. Непрерывное превращение дыма в галактику со вспышками кораблей. Jobs 239843b4-4870-45cb-92ee-b9adfee74ddc (взят) / e1ee2ba1-d8de-4abc-b36b-fdddc00c1e18. 2×12 кредитов.
- Veo 3.1 (fast/preview) на Higgsfield Basic недоступен — нужен Plus. Хост upload.higgsfield.ai добавлен в окружение.
- Склейка встык: затяжка 0.98→5.4 + морфинг 8 с; карта с 9.7 с аутро.
