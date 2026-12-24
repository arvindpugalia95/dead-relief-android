#!/usr/bin/env bash
# Installs the APK on a virtual phone, plays for a while, takes pictures and fails if the street is blank or the app has died.
set -x
mkdir -p shots
A=com.arvind.deadrelief
adb install -r out/DeadRelief.apk || exit 1
adb logcat -c
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell am start -W -n $A/.MainActivity
shot(){ adb exec-out screencap -p > "shots/$1.png"; }
for i in $(seq 40); do adb logcat -d -s DeadRelief | grep -q "page ready" && break; sleep 5; done
sleep 25; shot 1-menu
S=$(python3 -c "import struct;d=open('shots/1-menu.png','rb').read(24);print(*struct.unpack('>II',d[16:24]))"); set -- $S; W=$1; H=$2
tap(){ adb shell input tap $((W*$1/1000)) $((H*$2/1000)); }
fire(){ adb shell input swipe $((W*920/1000)) $((H*790/1000)) $((W*905/1000)) $((H*790/1000)) 9000; }
tap 115 720; sleep 20; shot 2-play
for i in 1 2 3 4; do fire; shot "3-fire-$i"; done
adb shell input keyevent BACK; sleep 6; shot 4-back
adb shell pidof $A > shots/pid.txt
adb logcat -d | grep -E " DeadRelief:|AndroidRuntime|FATAL|GL_|context lost|cr_.*[Cc]rash" | tail -60 > shots/log.txt
cat shots/log.txt shots/pid.txt
test -s shots/pid.txt || exit 1
python3 - <<'P'
import glob,sys
from PIL import Image,ImageStat
bad=0
for f in sorted(glob.glob('shots/*.png')):
    m=Image.open(f).convert('L');w,h=m.size
    # a piece of street and sky with no buttons over it
    v=ImageStat.Stat(m.crop((int(w*.27),int(h*.2),int(w*.52),int(h*.42)))).stddev[0]
    print(f,'detail',round(v,1));bad|=v<3
sys.exit(int(bad))
P
