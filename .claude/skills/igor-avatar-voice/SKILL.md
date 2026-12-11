---
name: igor-avatar-voice
description: Голос и мастеринг для роликов с AI-аватаром Игоря (зелёные дреды, белая куртка) — клон голоса HeyGen «Igor Novák (own voice)», Seedance 2.5 сцены, HeyGen lip-sync под чистую озвучку клона и утверждённый мастеринг (голос −19 LUFS, музыка −29 с дакингом, мастер −14 LUFS / TP −1.8). Использовать всегда, когда в ролике говорит аватар Игоря, когда просят «мой голос», «мой аватар», «липсинк», «мастеринг как в нейроподкасте», или собирают новый ролик с этим аватаром — даже если скилл не назван.
---

# Аватар Игоря: голос + мастеринг (утверждено оператором 11. 12. 2026, нейроподкаст v6b)

Главное правило: **голос Игоря = чистая TTS клона.** Аудио из Seedance не использовать никогда — Seedance переозвучивает и сдвигает речь (дрейф до 1.7 с, артефакты, «искажённый голос»). Видео — от Seedance, губы — от HeyGen lip-sync под чистую TTS.

## ID
| что | значение |
|---|---|
| голос-клон Игоря | `2972979c9f514d1081502ed3c256e59b` («Igor Novák (own voice)») |
| аватар-референс (фото) | HeyGen asset `1a973379d82b4aa19a69a7d8d470f6bc` |
| студия-референс | HeyGen asset `f87be5ce904e4708b14807235ee8df12` |
| вымышленный гость (design_voice) | `fa09c64310654be8b6ba823901c13afe` |

## Пайплайн (по фразам, одна фраза = один клип)
1. **TTS**: `create_speech_without_player`, voice_id клона, `expressivenessBoost` 0.8, теги `[pause]`/`[laughs]` по месту. Скачать WAV → `raw/<v>/hN.wav`.
2. **Видео**: `reference_to_video` model `seedance-2.5`, 9:16, 720p, `referenceImages` = [аватар, студия], `referenceAudio` = эта TTS (2–30 с; короче 2 с — допаддить тишиной и залить ассетом). Длительность клипа ≥ длины фразы + ~1 с. Слово «bong» → content_policy; кальян проходит. Фильтр эвфемизмами не обходить.
3. **Липсинк**: `create_lipsync` mode `precision`, video = ассет клипа, audio = TTS **допадденная тишиной до длины клипа** (`scripts/pad_for_lipsync.sh`). Иначе отказ: «audio and video durations differ > 15%». Результат `ls_hN.mp4` = длина аудио.
4. **Сборка**: видео `ls_hN.mp4` и звук `hN.wav` резать от одной точки `lead` (начало речи −0.12 с) до конца речи +0.3 с. Звук из mp4 не брать.
5. **Мастеринг**: `scripts/master_voice.py` (цепочка ниже).

## Мастеринг (утверждён — не менять без оператора)
- Голосовая цепочка (оба голоса, одна «комната»), **без aecho/реверба**:
  `highpass=f=80, equalizer=f=300:t=q:w=1.2:g=-3, equalizer=f=4000:t=q:w=1:g=2.5, acompressor=threshold=-20dB:ratio=2:attack=10:release=150:makeup=2, alimiter=limit=0.5:attack=1:release=30:level=disabled`
- Каждая фраза статично к **−19 LUFS** (не loudnorm-динамика).
- Музыка: луп с кроссфейдом 2 с, уровень **−29 dB RMS**, дакинг 0.72 под голос (огибающая 50 мс, сглаживание 0.3 с), фейд 3 с в конце.
- SFX ×0.8 в миксе (оператору синтез-SFX «так себе» — по возможности брать библиотечные: `search_audio_sounds`).
- Мастер: статический гейн до **−14.0 LUFS integrated**, лимитер по true peak (4× оверсемплинг, look-ahead ~5 мс) до **−1.8 dBTP** — без оверсемплинга межсэмпловые пики доходили до −0.4.
- Отправка: `ffmpeg -i render.mp4 -i master.wav -map 0:v -map 1:a -c:v libx264 -crf 20 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart`.
- Контроль: `ebur128=peak=true` (I ≈ −14.0, TP ≤ −1.7) + `blackdetect` = 0.

## Подводные камни
- HeyGen очередь медленная (Seedance ~10–20 мин/клип, lipsync ~10–15 мин) — ставить `send_later`, не поллить sleep'ом.
- Микрофон в кадре может закрыть рот → в промпте «microphone below chin, mouth fully visible».
- Жесты Seedance сделаны под его переозвучку — после липсинка могут не совпадать со словами; ключевые жесты (счёт на пальцах) лучше не просить.
- Реальных людей аватаром/клоном голоса — только через официальный HeyGen consent flow (`create_digital_twin` + `create_avatar_consent`).

Эталонная реализация: `projects/TEST-neuropodcast-treti-put/build_v6.py`.
