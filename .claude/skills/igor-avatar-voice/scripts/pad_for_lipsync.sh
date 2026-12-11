#!/usr/bin/env bash
# usage: pad_for_lipsync.sh tts.wav clip.mp4 out.wav — допаддить TTS тишиной до длины клипа (HeyGen lipsync: разница ≤ 15%)
set -e
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$2")
ffmpeg -v error -y -i "$1" -af apad -t "$d" "$3"
echo "$3 $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$3") (clip $d)"
