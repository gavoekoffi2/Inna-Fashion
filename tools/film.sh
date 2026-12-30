#!/bin/sh
# Three woven strips of runway film in one 1080x640 loop: the creator herself on the left (the walking figures hide the middle one), a model, the satin outfit.
# Usage: sh tools/film.sh <runway film> <workshop film> <output folder>
# The left strip follows the creator (blue headwrap, last in line): walking in, in profile, from behind, then closer.
F="$1"; P="$2"; O="$3"
ffmpeg -v error -y -i "$F" -i "$P" -filter_complex "
[0:v]trim=9.75:13.2,setpts=(PTS-STARTPTS)*1.75,fps=30,scale=360:640,setsar=1,split[a0][a1];[a1]reverse[a2];[a0][a2]concat=n=2,trim=0:12,setpts=PTS-STARTPTS[A];
[0:v]trim=50.7:52.45,setpts=(PTS-STARTPTS)*2.2,crop=168:298:'if(lt(t,2.64),192,if(lt(t,3.3),192-(t-2.64)*27.3,174-(t-3.3)*143))':205,scale=360:640:flags=lanczos,setsar=1,fps=30[b0];
[0:v]trim=58.6:59.15,setpts=(PTS-STARTPTS)*2.6,scale=360:640,setsar=1,fps=30[b1];
[0:v]trim=87:88.35,setpts=(PTS-STARTPTS)*2.2,crop=240:426:'max(0,50-t*90)':135,scale=360:640:flags=lanczos,setsar=1,fps=30[b2];
[0:v]trim=50.85:52.45,setpts=(PTS-STARTPTS)*2.5,crop=140:248:'if(lt(t,2.62),216,if(lt(t,3.37),216-(t-2.62)*32,192-(t-3.37)*126))':205,scale=360:640:flags=lanczos,setsar=1,fps=30[b3];
[b0][b1][b2][b3]concat=n=4,trim=0:12,setpts=PTS-STARTPTS[B];
[1:v]trim=0.6:9.0,setpts=(PTS-STARTPTS)*1.43,fps=30,scale=360:640,setsar=1,trim=0:12,setpts=PTS-STARTPTS[C];
[B][A][C]hstack=inputs=3,eq=brightness=0.035:saturation=1.08:contrast=1.03,format=yuv420p" \
 -an -map_metadata -1 -t 12 -c:v libx264 -preset slow -crf 25 -maxrate 1500k -bufsize 3000k -g 48 -movflags +faststart "$O/defile-2.mp4"
ffmpeg -v error -y -ss 1 -i "$O/defile-2.mp4" -frames:v 1 -c:v libwebp -quality 78 "$O/defile-2.webp"
