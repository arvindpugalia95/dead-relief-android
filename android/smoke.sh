#!/usr/bin/env bash
# Installs the APK on a virtual phone, plays for a moment and takes pictures.
set -x
mkdir -p shots
adb install -r out/DeadRelief.apk || exit 1
adb logcat -c
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell am start -W -n com.arvind.deadrelief/.MainActivity
sleep 60; adb exec-out screencap -p > shots/1-menu.png
S=$(python3 -c "import struct;d=open('shots/1-menu.png','rb').read(24);print(*struct.unpack('>II',d[16:24]))"); set -- $S; W=$1; H=$2
tap(){ adb shell input tap $((W*$1/1000)) $((H*$2/1000)); }
tap 115 700; sleep 25; adb exec-out screencap -p > shots/2-play.png
adb shell input swipe $((W*920/1000)) $((H*770/1000)) $((W*900/1000)) $((H*770/1000)) 12000; adb exec-out screencap -p > shots/3-fire.png
adb shell input keyevent BACK; sleep 6; adb exec-out screencap -p > shots/4-back.png
adb shell pidof com.arvind.deadrelief > shots/pid.txt
adb logcat -d | grep -E "DeadRelief|AndroidRuntime|FATAL|chromium" | tail -60 > shots/log.txt
cat shots/log.txt shots/pid.txt
test -s shots/pid.txt
