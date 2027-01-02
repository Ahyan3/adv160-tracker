import os,re,shutil,subprocess,pathlib,hashlib,json
# WEB=1 builds the website into site/. Otherwise the phone app goes into www/.
WEB=bool(os.environ.get('WEB'));OUT='site' if WEB else 'www'
assert not(WEB and os.environ.get('OWN_COVER')),'The website is public, so it is never built with OWN_COVER.'
s=open('src-app.html').read()
def r(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
w=pathlib.Path(OUT);shutil.rmtree(w,ignore_errors=True);w.mkdir()
css=''
for fam,pk,ws in(('Onest','onest',(400,500,600,700)),('Familjen Grotesk','familjen-grotesk',(600,700))):
    for k in ws:
        for sub,rng in(('latin-ext','U+0100-02FF,U+1E00-1EFF,U+20A0-20AB,U+20AD-20CF'),('latin','U+0000-00FF,U+2000-206F,U+20AC,U+2122')):
            f=f'{pk}-{sub}-{k}-normal.woff2';shutil.copy(f'node_modules/@fontsource/{pk}/files/{f}',w/f)
            css+=f"@font-face{{font-family:'{fam}';font-weight:{k};src:url({f}) format('woff2');unicode-range:{rng}}}\n"
s=re.sub(r'<link rel="stylesheet"[^>]*>\n','',s)
s=re.sub(r'<meta name="claude:search"[^>]*>\n','',s)
r('<title>Shinro ADV160 log</title>','<title>ADV160 Tracker</title>')
r('initial-scale=1"','initial-scale=1,viewport-fit=cover"')
OWN=os.environ.get('OWN_COVER')
r('<style>\n',('<meta name="own-cover">\n' if OWN else '')+'<style>\n'+css+'@supports not (color:light-dark(#fff,#000)){:root{--bg:#eff4f5!important;--card:#fff!important;--ink:#0c2a34!important;--mute:#4b636c!important;--line:#d6e1e4!important;--soft:#e1ebee!important;--paint:#0f4c5c!important;--paintink:#fff!important;--acc:#0f4c5c!important;--red:#b8232d!important;--ok:#157347!important;--soon:#8a5200!important;--sky:#cfe6ed!important;--road:#2c3d44!important;--barbg:#0e3340!important}.bay,.stage{--s1:#b5dbe7!important;--s2:#e3f1f2!important}}\n')
r('</style>','''body{--top:var(--safe-area-inset-top,env(safe-area-inset-top,0px));--bot:var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))}
nav{padding-bottom:max(4px,var(--bot))}
body:not([data-v=home])::before{content:"";position:fixed;inset:0 0 auto;height:var(--top);background:var(--sky);z-index:4}
main{padding-top:calc(20px + var(--top));padding-bottom:calc(150px + var(--bot))}[data-v=home] main{padding-top:20px}.bay{padding-top:calc(12px + var(--top))}
#fab{bottom:calc(84px + var(--bot))}#toast{bottom:calc(148px + var(--bot))}.end{padding-bottom:max(20px,var(--bot))}
body{-webkit-tap-highlight-color:transparent}button{user-select:none}
#hon ol{margin:0 0 10px;padding-left:22px}#hon li{display:list-item;padding:5px 0;border:0}
#n-store{background:var(--card);border-radius:22px;padding:12px 16px;margin-bottom:20px;font-weight:600}
#n-ck>div{display:flex;gap:10px;align-items:center;padding:8px 0}#n-ck span{flex:1}#n-ck .ok .i{color:var(--ok)}#n-ck .no .i{color:var(--red)}#n-ck p{padding:8px 0}#n-ck button{flex:none}
#v-phone .tm{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--card);border-radius:22px;padding:10px 16px;margin:12px 0 8px;font-weight:600}.tm input{width:auto;min-width:130px;margin:0}
#n-on button,#u-new button{flex:none;white-space:nowrap}#n-on{display:flex;gap:12px;align-items:center;justify-content:space-between;background:var(--card);border-radius:22px;padding:12px 16px;margin-bottom:20px}
</style>
<script src="native.js"></script>''')
r('<section id="v-home">','<section id="v-home"><p id="n-store" role="alert" hidden></p><div id="n-on" hidden><p>Get service alerts on this phone.</p><button id="b-on">Turn on</button></div><div id="u-new" hidden><p id="u-t"></p><button id="u-go">See update</button></div>')
r('<!--phone-->','<p id="n-st" role="status" style="font-weight:600;margin-top:12px"></p><label class="tm">Reminder time<input type="time" id="n-time" required></label><p class="sub">At most one alert a day, around this time. It is set for this phone only.</p><div id="n-ck"></div><div class="acts"><button class="q" id="b-test">Test reminder</button><button class="q" id="b-long">15-minute test</button></div><details class="mix" id="hon"><summary>If alerts do not arrive on an Honor phone</summary><ol><li>Open the phone\'s Settings and search for <b>App launch</b>. It can also be in the Optimizer app or under Battery.</li><li>Find ADV160 Tracker and turn off <b>Manage automatically</b>.</li><li>Turn on <b>Auto-launch</b>, <b>Secondary launch</b> and <b>Run in background</b>.</li><li>Search Settings for <b>Battery optimization</b>, find this app under All apps, and choose <b>Don\'t allow</b>.</li><li>Run the 15-minute test with the app closed and the phone locked.</li></ol><p class="sub">The first four steps come from Honor support. Names can differ by phone version.</p><div class="acts"><button class="q" id="b-app">Open this app in Settings</button></div></details><h2>Backup</h2><p class="sub">Without an account, your log is stored only on this phone. A backup holds everything, with your photos and files. Save one now and then, and before you uninstall.</p><div class="acts"><button id="b-save">Back up</button><button class="q" id="b-load">Restore</button><button class="q" id="b-undo" hidden>Undo restore or reset</button></div><p class="sub" id="b-at"></p><input type="file" id="file" hidden><h2>Reset</h2><p class="sub">Clears everything and starts the app like new.</p><button class="t del" id="b-reset">Reset all data</button>')
r('\nfunction draw(){\n  if(window.shinroHold)return;','\nfunction draw(){\n  if(window.shinroHold)return;\n  if(got.items&&got.logs)window.onShinroDraw?.(...alerts());')
r('<!--intro-->',subprocess.run(['node','--input-type=module','-e','import{INTRO}from"./logo.js";process.stdout.write(INTRO)'],capture_output=True,text=True,check=True).stdout)
if WEB:
    exec(open('web/page.py').read())
(w/'index.html').write_text(s)
subprocess.run('npx esbuild native.js --bundle --format=iife --target=chrome100'+(',safari16.4,firefox115 --minify' if WEB else '')+f' --define:WEB={str(WEB).lower()} --outfile={OUT}/native.js',shell=True,check=True)

import glob
o=w/'ocr';o.mkdir()
for f in ['node_modules/tesseract.js/dist/worker.min.js','ocr/ssd_int.traineddata','ocr/eng.traineddata',*glob.glob('node_modules/tesseract.js-core/*lstm.wasm.js')]:shutil.copy(f,o)
shutil.copy('cover.jpg' if OWN else 'cover.sample.jpg',w/'cover.jpg')
for f in('bike.webp','paint.png','bike3d.bin','hole.png','wheel.webp'):shutil.copy(f,w)
if WEB:exec(open('web/finish.py').read())
