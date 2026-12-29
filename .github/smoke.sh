P=app.elevate.personal
shot(){ adb exec-out screencap -p > s.png; python3 -c "import PIL" 2>/dev/null || pip install -q --break-system-packages pillow; python3 -c "
from PIL import Image;i=Image.open('s.png').convert('RGB');i.thumbnail((360,800));i.save('s.jpg',quality=60)"; echo "IMG $1 $(base64 -w0 s.jpg)"; }
sleep 15; adb install -r t.apk; adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb logcat -c; adb shell am start -W -n $P/.MainActivity; sleep 15
echo "PID $(adb shell pidof $P)"; adb shell dumpsys package $P | grep -E 'EXACT|POST_NOT'
S=$(adb shell cat /proc/net/unix | grep -o 'webview_devtools_remote_[0-9]*' | head -1); adb forward tcp:9222 localabstract:$S
js(){ node -e '
const l=await (await fetch("http://127.0.0.1:9222/json")).json();const w=new WebSocket(l.find(x=>x.type=="page").webSocketDebuggerUrl);
await new Promise(r=>w.onopen=r);w.onmessage=m=>{console.log("JS",JSON.stringify(JSON.parse(m.data).result?.result?.value));process.exit()};
w.send(JSON.stringify({id:1,method:"Runtime.evaluate",params:{expression:process.argv[1],awaitPromise:true,returnByValue:true}}))' --input-type=module "$1"; }
shot start
js "localStorage.setItem('gym_welcome',Date.now());localStorage.setItem('gym_tab','workout');navigator.userAgent+' '+Capacitor.isNativePlatform()"
js "setTimeout(()=>location.reload(),100);1"; sleep 5
js "(async()=>{const b=t=>[...document.querySelectorAll('button')].find(x=>(x.getAttribute('aria-label')||x.textContent).includes(t));const w=()=>new Promise(r=>setTimeout(r,250));b('Registra serie').click();await w();for(let i=0;i<4;i++){b('15 secondi in meno').click();await w()}return localStorage.gym_rest_now})()"
sleep 1; shot workout
adb shell input keyevent KEYCODE_HOME; sleep 2; echo ALARM; adb shell dumpsys alarm | grep -A3 "$P" | head -8
sleep 33; echo NOTIF; adb shell dumpsys notification --noredact | grep -E 'Recupero finito|Tocca per|rest' | head; adb shell cmd statusbar expand-notifications; sleep 3; shot notif; adb shell cmd statusbar collapse
adb shell am start -W -n $P/.MainActivity; sleep 3; js "document.visibilityState"
adb shell input keyevent KEYCODE_BACK; sleep 1; js "localStorage.gym_tab"
js "(async()=>{const b=t=>[...document.querySelectorAll('button')].find(x=>(x.getAttribute('aria-label')||x.textContent).includes(t));b('Profilo e settings').click();await new Promise(r=>setTimeout(r,600));b('Esporta').click();await new Promise(r=>setTimeout(r,2500));return document.querySelector('[role=status]').textContent})()"
sleep 2; shot export; adb shell dumpsys activity activities | grep -m2 -E 'topResumed|ResumedActivity'
adb shell input keyevent KEYCODE_BACK; sleep 1; js "(async()=>{const b=t=>[...document.querySelectorAll('button')].find(x=>(x.getAttribute('aria-label')||x.textContent).includes(t));b('Importa')&&0;return [...document.querySelectorAll('[role=status]')].map(x=>x.textContent).join('|')})()"
echo FATAL; adb logcat -d | grep -E 'FATAL|AndroidRuntime|Capacitor.*(rror|xception)' | head -20
