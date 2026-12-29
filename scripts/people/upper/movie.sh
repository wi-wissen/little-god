#!/usr/bin/env bash
# Stitch native 4K strips without resizing. Repeat one walk cycle
# for two close-up gestures, then repeat the assembled shot three times.
set -eu
cd scripts/people/work/upper
font=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
label="drawtext=fontfile=$font:fontcolor=0x1f362a:fontsize=50"
ffmpeg -v error -y -filter_complex_threads 2 \
  -framerate 300/17 -i detail/0-%03d.webp -framerate 300/17 -i detail/1-%03d.webp \
  -stream_loop 1 -framerate 300/17 -i step/0-%03d.webp -stream_loop 1 -framerate 300/17 -i step/1-%03d.webp \
  -filter_complex "[0:v][1:v][2:v][3:v]xstack=inputs=4:layout=0_0|1980_0|0_932|1980_932:fill=0xb8c3a8:shortest=1,pad=3840:2160:28:126:color=0xb8c3a8,\
$label:text='Heute':x=930-tw/2:y=37,\
$label:text='Eine Stufe leichter':x=2910-tw/2:y=37,\
$label:text='2 m':x=1920-tw/2:y=530,\
$label:text='6 m':x=1920-tw/2:y=1540,\
drawbox=x=28:y=1022:w=3784:h=2:color=0x93a38a:t=fill,format=yuv420p" \
  -an -frames:v 36 -c:v libx264 -threads 4 -preset veryfast -crf 13 -bf 0 cycle.mp4
# Compare the reduced assets with the selective replacement on identical poses.
ffmpeg -v error -y -filter_complex_threads 2 \
  -framerate 300/17 -i detail/1-008.webp -framerate 300/17 -i hybrid/1-008.webp \
  -framerate 300/17 -i detail/1-015.webp -framerate 300/17 -i hybrid/1-015.webp \
  -filter_complex "[0:v][1:v][2:v][3:v]xstack=inputs=4:layout=0_0|1980_0|0_932|1980_932:fill=0xb8c3a8,pad=3840:2160:28:126:color=0xb8c3a8,\
$label:text='Eine Stufe leichter':x=930-tw/2:y=37,\
$label:text='Feinere Hände und Hromms volles Gesicht':x=2910-tw/2:y=37,\
$label:text='2 m':x=1920-tw/2:y=530,\
$label:text='2 m':x=1920-tw/2:y=1540,\
drawbox=x=28:y=1022:w=3784:h=2:color=0x93a38a:t=fill,\
$label:text='Oben die Hand und der Mund beim Sprechen   ·   Unten Hromms Augen beim Blinzeln':x=(w-tw)/2:y=2020,format=yuv420p,tpad=stop_mode=clone:stop=63" \
  -an -frames:v 64 -c:v libx264 -threads 4 -preset veryfast -crf 13 -bf 0 fix.mp4
printf 'file cycle.mp4\nfile cycle.mp4\nfile cycle.mp4\nfile fix.mp4\n' > sequence.txt
ffmpeg -v error -y -f concat -safe 0 -i sequence.txt -c copy -movflags +faststart Bewegung-3840x2160.mp4
