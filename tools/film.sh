#!/bin/sh
# Three woven strips of runway film in one 1080x640 loop (adult model, dress details, embroidery and bags).
# Children only appear as dress details: every crop starts below the neck.
F="$1"; P="$2"; O="$3"
ffmpeg -v error -y -i "$F" -i "$P" -filter_complex "
[0:v]trim=9.75:13.2,setpts=(PTS-STARTPTS)*1.75,fps=30,scale=360:640,setsar=1,split[a0][a1];[a1]reverse[a2];[a0][a2]concat=n=2,trim=0:12,setpts=PTS-STARTPTS[A];
[0:v]trim=2.6:4.5,setpts=(PTS-STARTPTS)*1.6,crop=264:470:190:476,scale=360:640,setsar=1,fps=30[b0];
[0:v]trim=6.1:8.2,setpts=(PTS-STARTPTS)*1.5,crop=300:534:60:386,scale=360:640,setsar=1,fps=30[b1];
[0:v]trim=18.6:21.1,setpts=(PTS-STARTPTS)*2.4,fps=30,scale=360:640,setsar=1[b2];
[b0][b1][b2]concat=n=3,trim=0:12,setpts=PTS-STARTPTS[B];
[1:v]trim=0.6:9.0,setpts=(PTS-STARTPTS)*1.43,fps=30,scale=360:640,setsar=1,trim=0:12,setpts=PTS-STARTPTS[C];
[A][B][C]hstack=inputs=3,eq=brightness=0.035:saturation=1.08:contrast=1.03,format=yuv420p" \
 -an -map_metadata -1 -t 12 -c:v libx264 -preset slow -crf 25 -maxrate 1500k -bufsize 3000k -g 48 -movflags +faststart "$O/defile.mp4"
ffmpeg -v error -y -ss 1 -i "$O/defile.mp4" -frames:v 1 -c:v libwebp -quality 78 "$O/defile.webp"
