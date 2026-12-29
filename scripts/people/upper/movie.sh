#!/usr/bin/env bash
# Keep each clip small without changing the native size of the 4K camera strips.
set -eu
cd scripts/people/work/upper
font=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
label="drawtext=fontfile=$font:fontcolor=0x1f362a:fontsize=50"
rate=300/17
encode_pair() {
  local file=$1 left=$2 right=$3 distance=$4 caption=$5
  shift 5
  ffmpeg -v error -y -filter_complex_threads 2 "$@" \
    -filter_complex "[0:v][1:v][2:v][3:v]xstack=inputs=4:layout=0_0|1980_0|0_932|1980_932:fill=0xb8c3a8:shortest=1,pad=3840:2160:28:126:color=0xb8c3a8,\
$label:text='$left':x=930-tw/2:y=37,\
$label:text='$right':x=2910-tw/2:y=37,\
$label:text='2 m':x=1920-tw/2:y=530,\
$label:text='$distance':x=1920-tw/2:y=1540,\
drawbox=x=28:y=1022:w=3784:h=2:color=0x93a38a:t=fill,${caption}format=yuv420p,tpad=start_mode=clone:start=8:stop_mode=clone:stop=16" \
    -an -frames:v 60 -c:v libx264 -threads 3 -preset medium -crf 21 -movflags +faststart "$file"
  # A partial capture can still produce a playable yet incomplete video.
  test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$file")" = 60
}
# One gesture lasts for two walking cycles.
encode_pair 01-Spielgroesse-2m-6m.mp4 'Heute' 'Eine Stufe leichter' '6 m' '' \
  -framerate "$rate" -i detail/0-%03d.webp -framerate "$rate" -i detail/1-%03d.webp \
  -stream_loop 1 -framerate "$rate" -i step/0-%03d.webp -stream_loop 1 -framerate "$rate" -i step/1-%03d.webp
# Hold the blink in the lower row to make it visible without pausing playback.
encode_pair 02-Haende-und-Gesicht-2m.mp4 'Eine Stufe leichter' 'Mit feineren Händen und korrigiertem Gesicht' '2 m' \
  "$label:text='Standbild beim Blinzeln':x=(w-tw)/2:y=2018," \
  -framerate "$rate" -i detail/1-%03d.webp -framerate "$rate" -i hybrid/1-%03d.webp \
  -loop 1 -framerate "$rate" -i detail/1-015.webp -loop 1 -framerate "$rate" -i hybrid/1-015.webp
