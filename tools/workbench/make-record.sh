#!/usr/bin/env bash
# Makes the record the Workbench plays: workbench/record/{morning,afternoon,evening}.mp3.
#
# Each is the whole of record/holo-table-music.mp3 with two things mixed into it, so that
# what a visitor hears is one ordinary sound file and nothing has to be timed or turned
# down by the page (a phone will not let a page do either reliably):
#   - a spoken greeting over the count-in, placed so its last word ends as the guitar comes in
#   - from 20 seconds, the music eased down to a quarter of its level
#
# To change the music: replace record/holo-table-music.mp3, set RIFF to the second its
# guitar comes in, and run this (it needs ffmpeg). To change a greeting: replace its .wav
# and set how many seconds into that file its last word ends.
set -euo pipefail
cd "$(dirname "$0")"
src=record
out=../../workbench/record
RIFF=5.755          # where the guitar comes in
SETTLE=20           # when the music steps back
EASE=2.5            # over how many seconds
LEVEL=0.25          # to what share of its level
GAP=0.04            # how long before the guitar the last word ends
mkdir -p "$out"
for line in morning:1.40 afternoon:1.75 evening:1.59; do
  part=${line%%:*}; ends=${line##*:}
  begin_ms=$(awk -v r=$RIFF -v e=$ends -v g=$GAP 'BEGIN { printf "%d", (r - e - g) * 1000 }')
  ffmpeg -v error -y -i "$src/holo-table-music.mp3" -i "$src/good-$part.wav" -filter_complex "
    [0:a]volume='if(lt(t,$SETTLE),1,if(lt(t,$SETTLE+$EASE),1-(1-$LEVEL)*(t-$SETTLE)/$EASE,$LEVEL))':eval=frame[music];
    [1:a]adelay=${begin_ms}:all=1,volume=1.35[voice];
    [music][voice]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.97:level=false[out]" \
    -map '[out]' -map_metadata -1 -ar 48000 -ac 2 -c:a libmp3lame -b:a 160k "$out/$part.mp3"
  echo "$part: greeting begins at ${begin_ms} ms"
done
