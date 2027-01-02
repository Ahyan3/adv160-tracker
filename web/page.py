# Run by build.py on the finished page: what the website shows instead of the phone-only parts.
APK='https://github.com/Ahyan3/adv160-tracker/releases/latest'
r('<title>ADV160 Tracker</title>','''<title>ADV160 Tracker</title>
<meta name="description" content="Maintenance log and reminders for a Honda ADV160: what is due next, fuel, costs and repairs. Free, works offline, and no account is needed.">
<meta property="og:title" content="ADV160 Tracker"><meta property="og:description" content="Maintenance log and reminders for a Honda ADV160."><meta property="og:type" content="website"><meta property="og:image" content="preview.png">
<meta name="theme-color" content="#0e3340"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">
<script>try{if(sessionStorage.getItem('shinro-seen'))window.shinroCalm=true;sessionStorage.setItem('shinro-seen','1')}catch(e){}</script>''')
r('</style>',open('web/web.css').read()+'</style>')
r('<p>Get service alerts on this phone.</p><button id="b-on">Turn on</button>','<p>Your log is kept only in this browser. Log in to save it online and see it on your phone too.</p><div class="two2"><button class="t" id="b-no">Not now</button><button id="b-on">Log in</button></div>')
r('See update</button>','Reload</button>')
# The phone's own alert tools stay in the page, hidden, because the shared code expects them.
i=s.index('<p class="sub">At most one alert a day');j=s.index('<h2>Backup</h2>',i)
s=s[:i]+f'<p class="sub">The calendar reminds you at this time a week before, a day before, and on the day. Items counted only by distance are not in it.</p><div class="acts"><button id="b-cal">Add to calendar</button><a class="btn" href="{APK}" target="_blank" rel="noopener">Get the Android app</a></div><p class="sub">A website cannot alert you while it is closed. The Android app can, every day.</p><div hidden>'+s[i:j]+'</div>'+s[j:]
r('and before you uninstall.','and before you clear your browser.')
r('uninstalling removes it.','clearing your browser removes it.')
row=lambda i,h,ic,t,d,x='':f'<li{i}><a href="{h}"{x}><span class="ic"><svg class="i" data-i-c="{ic}"></svg></span><span><b>{t}</b><span>{d}</span></span><svg class="i" data-i-c="go"></svg></a></li>'
r('<li><a href="#profile-about">',row(' id="r-in" hidden','#profile','home','Install on this device','Opens in its own window, also without internet')+row('',APK,'down','Android app','Daily alerts and a home screen widget',' target="_blank" rel="noopener"')+'<li><a href="#profile-about">')
