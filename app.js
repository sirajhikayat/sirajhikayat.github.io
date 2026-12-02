/* flex-gap probe: Safari <14.1 ignores gap in flexbox */
(function(){try{var d=document.createElement('div');d.style.cssText='display:flex;position:absolute;left:-9999px;top:0;gap:2px';d.innerHTML='<i style="width:1px;height:1px"></i><i style="width:1px;height:1px"></i>';document.documentElement.appendChild(d);var ok=d.offsetWidth>=4;d.parentNode.removeChild(d);if(!ok)document.documentElement.classList.add('no-flexgap')}catch(e){}})();
(function () {
'use strict';
const $ = s => document.querySelector(s), app = $('#app');
const store = {
  get(k, d) { try { const v = localStorage.getItem('siraj.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('siraj.' + k, JSON.stringify(v)); } catch (e) {} }
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const CHANNEL = 'https://www.youtube.com/@sirajhikayat-kids';
const SITE = 'https://sites.google.com/view/siraj-alhikayat';
const VIDEOS = [
  { id: 'CVLeNfVoyuk', t: 'قصة سيدنا هود', s: 2 },
  { id: 'srj19rPQn08', t: 'قصة سيدنا صالح', s: 3 },
  { id: 'jIfafQofuZY', t: 'قصة سيدنا إبراهيم', s: 4 },
  { id: 'lBbkX12iN9Q', t: 'مشمش - الحلقة ٣', s: -1 },
  { id: '7DPfMwovTgg', t: 'قصة سيدنا يوسف', s: 5 }
];
const CITIES = [
  ['دمنهور', 31.0341, 30.4682], ['القاهرة', 30.0444, 31.2357], ['الإسكندرية', 31.2001, 29.9187], ['الجيزة', 30.0131, 31.2089],
  ['المنصورة', 31.0409, 31.3785], ['طنطا', 30.7865, 31.0004], ['الزقازيق', 30.5877, 31.502], ['بورسعيد', 31.2653, 32.3019],
  ['السويس', 29.9668, 32.5498], ['الإسماعيلية', 30.5965, 32.2715], ['دمياط', 31.4165, 31.8133], ['كفر الشيخ', 31.1107, 30.9388],
  ['مرسى مطروح', 31.3543, 27.2373], ['الفيوم', 29.3084, 30.8428], ['بني سويف', 29.0661, 31.0994], ['المنيا', 28.1099, 30.7503],
  ['أسيوط', 27.1783, 31.1859], ['سوهاج', 26.5569, 31.6948], ['قنا', 26.1551, 32.716], ['الأقصر', 25.6872, 32.6396],
  ['أسوان', 24.0889, 32.8998], ['الغردقة', 27.2579, 33.8116], ['شرم الشيخ', 27.9158, 34.33], ['العريش', 31.1316, 33.7984],
  ['مكة المكرمة', 21.3891, 39.8579], ['المدينة المنورة', 24.5247, 39.5692]
];

/* ---------- location ---------- */
function getLoc() { return store.get('loc', { name: 'دمنهور', lat: 31.0341, lng: 30.4682, auto: false }); }
function setLoc(l) { store.set('loc', l); }
function locate(cb, err) {
  if (!navigator.geolocation) return err && err('المتصفح لا يدعم تحديد الموقع');
  navigator.geolocation.getCurrentPosition(p => {
    const l = { name: 'موقعي الحالي', lat: p.coords.latitude, lng: p.coords.longitude, auto: true };
    setLoc(l); cb(l);
  }, e => err && err('لم نقدر نحدد موقعك. اسمح للموقع من إعدادات المتصفح أو اختار مدينتك من القائمة.'), { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
}

/* ---------- helpers ---------- */
const fmt = d => d ? d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit', hour12: true }) : '--';
function hijri() { try { return new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch (e) { return ''; } }
const PRAYERS = [['fajr', 'الفجر', '🌅'], ['sunrise', 'الشروق', '☀️'], ['dhuhr', 'الظهر', '🌤️'], ['asr', 'العصر', '⛅'], ['sunset', 'المغرب', '🌇'], ['isha', 'العشاء', '🌙']];
function times() {
  const l = getLoc(), now = new Date();
  const today = PT.calc(now, l.lat, l.lng);
  let next = null;
  for (const p of PRAYERS) if (today[p[0]] && today[p[0]] > now) { next = { k: p[0], n: p[1], at: today[p[0]] }; break; }
  if (!next) { const tm = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12); const t2 = PT.calc(tm, l.lat, l.lng); next = { k: 'fajr', n: 'الفجر (غدًا)', at: t2.fajr }; }
  return { today, next, loc: l };
}
function countdown(at) {
  let s = Math.max(0, Math.floor((at - new Date()) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return (h ? AR(h) + ' س ' : '') + AR(m) + ' د';
}
let timer = null;
function setTimer(f) { if (timer) clearInterval(timer); timer = f ? setInterval(f, 15000) : null; }
let stopCompass = null;

/* ---------- pages ---------- */
const pages = {};
pages.home = function () {
  const t = times();
  app.innerHTML = `
  <section class="hero">
    <h2>السلام عليكم 👋</h2>
    <p>${esc(hijri())}</p>
    <div class="nx">الصلاة القادمة: <b>${t.next.n}</b><br><span id="cd"></span> · ${fmt(t.next.at)}</div>
    <p class="note" style="color:#fff;opacity:.8;margin-top:8px">${esc(t.loc.name)}</p>
  </section>
  <div class="install" id="inst">📲 ثبّت التطبيق على شاشتك: <button class="btn gold" id="instBtn">تثبيت</button></div>
  <div class="grid">
    <a class="tile" href="#/quran"><i style="background:#e0f3ea">📖</i><b>القرآن الكريم</b><small>١١٤ سورة</small></a>
    <a class="tile" href="#/prayer"><i style="background:#fff0c9">🕌</i><b>مواقيت الصلاة</b><small>حسب موقعك</small></a>
    <a class="tile" href="#/qibla"><i style="background:#e4eefc">🧭</i><b>اتجاه القبلة</b><small>بوصلة</small></a>
    <a class="tile" href="#/adhkar"><i style="background:#e8f5ef">📿</i><b>الأذكار</b><small>الصباح والمساء وأذكار متنوعة</small></a>
    <a class="tile" href="#/fiqh"><i style="background:#fff0c9">⚖️</i><b>الفقه</b><small>المذاهب الأربعة</small></a>
    <a class="tile" href="#/stories/videos"><i style="background:#fde8e1">🎬</i><b>حكايات الأنبياء</b><small>فيديوهات للأطفال</small></a>
    <a class="tile" href="#/stories/ask"><i style="background:#efe6fb">❓</i><b>اسأل سراج</b><small>أسئلة وأجوبة من القرآن</small></a>
    <a class="tile" href="#/stories/quiz"><i style="background:#e6f7d9">🏆</i><b>اختبر نفسك</b><small>أسئلة لكل قصة</small></a>
    <a class="tile" href="#/stories/list"><i style="background:#fff0c9">🌙</i><b>قصص الأنبياء</b><small>٨ قصص، لكل قصة أسئلة</small></a>
    <a class="tile" href="#/night" style="background:#101a3a;border-color:#2b3a6e;color:#e8e6f7"><i style="background:#1c2a55">🌙</i><b style="color:#f4e8b8">حكاية قبل النوم</b><small style="color:#aab3dd">قصة مسموعة بصوت هادئ ومؤقّت للنوم</small></a>
    <a class="tile" href="#/tasbih"><i style="background:#e4eefc">📿</i><b>المسبحة</b><small>عدّاد التسبيح</small></a>
  </div>
  <div class="card"><b>🌟 آية اليوم</b><div id="vod" style="font-family:AmiriQ,serif;font-size:24px;line-height:2.2;text-align:center;margin-top:6px"></div></div>`;
  const tick = () => { const e = $('#cd'); if (e) e.textContent = 'باقي ' + countdown(t.next.at); };
  tick(); setTimer(tick);
  // verse of the day: cycles through a fixed set of short well-known verses by exact position (surah, ayah)
  const V = [[112, 1], [112, 2], [94, 5], [94, 6], [2, 255], [93, 3], [65, 3], [2, 286], [103, 1], [55, 13], [20, 25], [20, 26], [3, 173], [2, 152], [13, 28]];
  const day = Math.floor(Date.now() / 864e5), v = V[day % V.length];
  let txt = '';
  if (v[0] === 2 && v[1] === 255) txt = QURAN[1][254]; else txt = QURAN[v[0] - 1][v[1] - 1];
  $('#vod').innerHTML = esc(txt) + ` <span class="no">${AR(v[1])}</span><div class="note" style="font-family:system-ui">سورة ${esc(SURAHS[v[0] - 1][1])} · الآية ${AR(v[1])}</div>`;
  if (window.__deferred) { $('#inst').classList.add('on'); $('#instBtn').onclick = () => window.__deferred.prompt(); }
  else if (/iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone) { const i = $('#inst'); i.classList.add('on'); i.innerHTML = '📲 على الآيفون: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».'; }
};

pages.quran = function (arg) {
  setTimer(null);
  if (arg) return reader(+arg);
  const last = store.get('last', null);
  app.innerHTML = `<input type="search" id="q" placeholder="🔍 ابحث باسم السورة أو رقمها">
  ${last ? `<a class="card sr" href="#/quran/${last.s}" style="background:#fff7df"><span class="n">↩</span><div><b>أكمل القراءة</b><small>سورة ${esc(SURAHS[last.s - 1][1])}</small></div></a>` : ''}
  <div id="hits"></div><div class="surahs" id="list"></div><p class="note" style="text-align:center">النص: المصحف بالرسم العثماني (مصدر: Tanzil عبر alquran.cloud)</p>`;
  const norm = s => s.normalize('NFD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const draw = q => {
    const nq = norm(q.trim());
    $('#list').innerHTML = SURAHS.filter(s => !nq || String(s[0]) === nq || norm(s[1]).includes(nq) || AR(s[0]) === nq).map(s =>
      `<a class="sr" href="#/quran/${s[0]}"><span class="n">${AR(s[0])}</span><div><b>${esc(s[1])}</b><small>${s[2] === 'Meccan' ? 'مكية' : 'مدنية'} · ${AR(s[3])} آية</small></div></a>`).join('') || '<p class="empty">لا نتائج</p>';
  };
  const nrm = s => s.normalize('NFD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const search = q => {
    const nq = nrm(q.trim()); const H = $('#hits'); H.innerHTML = '';
    if (nq.length < 3 || /^[\d٠-٩]+$/.test(nq)) return;
    let out = [], total = 0;
    for (let s = 0; s < 114; s++) for (let a = 0; a < QURAN[s].length; a++) if (nrm(QURAN[s][a]).includes(nq)) { total++; if (out.length < 20) out.push([s, a]); }
    H.innerHTML = `<div class="note">نتائج في الآيات: ${AR(total)}${total > 20 ? ' (أول ٢٠)' : ''}</div>` + out.map(([s, a]) => `<a class="card" style="display:block;text-decoration:none;color:inherit;font-family:AmiriQ,serif;font-size:21px;line-height:2.1" href="#/quran/${s + 1}">${esc(QURAN[s][a])} <span class="note" style="font-family:system-ui">﴿${esc(SURAHS[s][1])} ${AR(a + 1)}﴾</span></a>`).join('');
  };
  draw(''); $('#q').oninput = e => { draw(e.target.value); search(e.target.value); };
};
function reader(n) {
  const s = SURAHS[n - 1]; if (!s) return location.hash = '#/quran';
  const size = store.get('fs', 26);
  const a = QURAN[n - 1];
  const bsm = (n !== 1 && n !== 9) ? '<div class="bsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : '';
  app.innerHTML = `<div class="title"><b>سورة ${esc(s[1])}</b><small>${s[2] === 'Meccan' ? 'مكية' : 'مدنية'} · ${AR(s[3])} آية</small></div>
  <div class="tools"><button id="sm">أ-</button><button id="lg">أ+</button></div>
  <div class="mushaf" id="mus" style="font-size:${size}px">${bsm}${a.map((t, i) => `<span class="ay" data-i="${i + 1}">${esc(t)}</span><span class="no">${AR(i + 1)}</span> `).join('')}</div>
  <div class="tools" style="margin-top:14px">${n > 1 ? `<a class="btn ghost" href="#/quran/${n - 1}">السورة السابقة</a>` : ''}${n < 114 ? `<a class="btn" href="#/quran/${n + 1}">السورة التالية</a>` : ''}</div>`;
  const set = d => { const v = Math.max(18, Math.min(44, store.get('fs', 26) + d)); store.set('fs', v); $('#mus').style.fontSize = v + 'px'; };
  $('#sm').onclick = () => set(-2); $('#lg').onclick = () => set(2);
  app.querySelectorAll('.ay').forEach(e => e.onclick = () => { store.set('last', { s: n, a: +e.dataset.i }); app.querySelectorAll('.ay.sel').forEach(x => x.classList.remove('sel')); e.classList.add('sel'); });
  store.set('last', { s: n, a: 1 });
  window.scrollTo(0, 0);
}

pages.prayer = function () {
  const draw = () => {
    const t = times(), l = t.loc;
    app.innerHTML = `<div class="card"><b>📍 ${esc(l.name)}</b>
      <select id="city"><option value="">اختر مدينتك…</option>${CITIES.map((c, i) => `<option value="${i}">${c[0]}</option>`).join('')}</select>
      <button class="btn gold" id="gps">📡 استخدم موقعي الحالي</button><div class="note" id="msg"></div></div>
      <div class="pt next"><i>⏳</i><b>القادمة: ${t.next.n}</b><span>${fmt(t.next.at)}</span></div>
      <div class="note" style="text-align:center" id="cd2"></div>
      ${PRAYERS.map(p => `<div class="pt"><i>${p[2]}</i><b>${p[1]}</b><span>${fmt(t.today[p[0]])}</span></div>`).join('')}
      <p class="note">طريقة الحساب: الهيئة المصرية العامة للمساحة (الفجر ١٩٫٥° والعشاء ١٧٫٥°). قد يختلف عن التقويم المحلي بدقيقة أو دقيقتين.</p>`;
    $('#city').onchange = e => { if (e.target.value === '') return; const c = CITIES[+e.target.value]; setLoc({ name: c[0], lat: c[1], lng: c[2], auto: false }); draw(); };
    $('#gps').onclick = () => { $('#msg').textContent = 'جاري تحديد موقعك…'; locate(() => draw(), m => $('#msg').textContent = m); };
    const tick = () => { const e = $('#cd2'); if (e) e.textContent = 'باقي ' + countdown(t.next.at); }; tick(); setTimer(tick);
  };
  draw();
};

pages.qibla = function () {
  setTimer(null);
  const l = getLoc(), q = PT.qibla(l.lat, l.lng);
  app.innerHTML = `<div class="card"><b>📍 ${esc(l.name)}</b> <button class="chip gold" id="gps">استخدم موقعي</button><div class="note" id="msg"></div></div>
  <div class="big">${AR(Math.round(q))}° <small style="font-size:16px;color:var(--mut)">من الشمال</small></div>
  <div class="compass"><div class="dial" id="dial">
    <span style="top:4px;left:50%;transform:translateX(-50%)">ش</span><span style="bottom:4px;left:50%;transform:translateX(-50%)">ج</span>
    <span style="right:10px;top:50%;transform:translateY(-50%)">ق</span><span style="left:10px;top:50%;transform:translateY(-50%)">غ</span>
    <div class="needle" id="needle" style="transform:rotate(${q}deg)"></div></div><div class="hub"></div></div>
  <p class="note" id="hint" style="text-align:center">لتشغيل البوصلة اضغط الزر، وحرّك الموبايل بشكل ٨ مرة. لما تلف الموبايل لحد ما المكعب الأسود (الكعبة) يبقى فوق، تبقى متجه للقبلة.</p>
  <div style="text-align:center"><button class="btn" id="go">تشغيل البوصلة</button></div>`;
  $('#gps').onclick = () => { $('#msg').textContent = 'جاري تحديد موقعك…'; locate(() => pages.qibla(), m => $('#msg').textContent = m); };
  let on = false;
  const handler = e => {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
    else if (e.absolute && e.alpha != null) h = 360 - e.alpha;
    else if (e.alpha != null && !handler.absSeen) h = 360 - e.alpha;
    if (h == null) return;
    $('#dial').style.transform = `rotate(${-h}deg)`;
    const diff = Math.abs(((q - h + 540) % 360) - 180);
    $('#hint').textContent = diff < 6 ? '✅ أنت متجه للقبلة الآن' : 'لف الموبايل لحد ما الكعبة تبقى فوق';
    $('#hint').style.color = diff < 6 ? '#1b8a4b' : '';
  };
  const start = async () => {
    try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') { $('#hint').textContent = 'لم يتم السماح بالبوصلة. الاتجاه الموضح أعلاه من الشمال.'; return; } } } catch (e) {}
    if (on) return; on = true;
    window.addEventListener('deviceorientationabsolute', e => { handler.absSeen = true; handler(e); }, true);
    window.addEventListener('deviceorientation', handler, true);
    $('#go').textContent = 'البوصلة شغالة';
    setTimeout(() => { if (!$('#dial').style.transform) $('#hint').textContent = 'جهازك لا يرسل بيانات البوصلة. الاتجاه الموضح: ' + AR(Math.round(q)) + '° من الشمال (ناحية الشرق قليلًا نحو الجنوب).'; }, 2500);
  };
  $('#go').onclick = start;
};

/* stories: videos / ask / quiz */
pages.stories = function (arg, arg2) {
  setTimer(null);
  const tab = arg || 'list';
  const seg = `<div class="seg"><button data-t="list" class="${tab === 'list' ? 'on' : ''}">🌙 القصص</button><button data-t="videos" class="${tab === 'videos' ? 'on' : ''}">🎬 فيديو</button><button data-t="ask" class="${tab === 'ask' ? 'on' : ''}">❓ اسأل سراج</button><button data-t="quiz" class="${tab === 'quiz' ? 'on' : ''}">🏆 اختبر نفسك</button></div>`;
  app.innerHTML = seg + '<div id="body"></div>';
  app.querySelectorAll('.seg button').forEach(b => b.onclick = () => location.hash = '#/stories/' + b.dataset.t);
  const B = $('#body');
  if (tab === 'list') {
    const best = store.get('best', {});
    B.innerHTML = '<p class="note">اختار قصة: شوف الفيديو، اقرأ الأسئلة والأجوبة من القرآن، وبعدين اختبر نفسك.</p>' + QA.map((sec, i) => {
      const v = VIDEOS.find(x => x.s === i), qn = sec.qs.length;
      return `<a class="card story" href="#/story/${i}" style="background:${sec.bg};border-color:${sec.color}55">
        <div class="si" style="background:${sec.color}">${sec.icon}</div>
        <div class="sb"><b>${esc(sec.title)}</b><small>${AR(qn)} أسئلة${v ? ' · 🎬 فيديو' : ''}${best[i] != null ? ' · ⭐ ' + AR(best[i]) + '/' + AR(QUIZ[i].qs.length) : ''}</small></div><span class="ar">‹</span></a>`;
    }).join('');
  } else if (tab === 'videos') {
    B.innerHTML = `<p class="note">قناة «سراج الحكايات للصغار» على يوتيوب. قصص الأنبياء بصوت هادئ ومشاهد جميلة، من غير تجسيد للأنبياء أو الأشخاص.</p>` +
      VIDEOS.map(v => `<div class="card vid"><a class="th" href="https://youtu.be/${v.id}" target="_blank" rel="noopener"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" onerror="this.remove()"></a>
        <div class="bd"><b>${esc(v.t)}</b><div class="row"><a class="chip" href="https://youtu.be/${v.id}" target="_blank" rel="noopener">▶ شاهد</a>${v.s >= 0 ? `<a class="chip gold" href="#/story/${v.s}">❓ أسئلة واختبار</a>` : ''}</div></div></div>`).join('') +
      `<p style="text-align:center"><a class="btn" href="${CHANNEL}" target="_blank" rel="noopener">زيارة القناة على يوتيوب</a></p>`;
  } else if (tab === 'ask') {
    B.innerHTML = `<input type="search" id="s" placeholder="🔍 اكتب كلمة، مثل: سفينة، عصا، فرعون">
      <p class="note">كل الأجوبة مراجعة ومأخوذة من القرآن الكريم مع ذكر السورة والآية. للأسئلة الفقهية اسأل أهل العلم أو دار الإفتاء.</p><div id="qa"></div>`;
    const norm = s => s.normalize('NFD').replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    const draw = q => {
      const nq = norm(q.trim()); let any = false;
      $('#qa').innerHTML = QA.map((sec, si) => {
        const items = sec.qs.filter(x => !nq || norm(x.q + ' ' + x.a.join(' ')).includes(nq));
        if (!items.length) return ''; any = true;
        return `<div class="sec" id="sec${si}" style="background:${sec.bg}"><h3>${sec.icon} ${esc(sec.title)}</h3>` + items.map(x => `<details class="q"><summary>${esc(x.q)}</summary><div class="a">${x.a.map(p => `<p>${esc(p)}</p>`).join('')}${x.ref.map(r => `<span class="ref">📖 ${esc(r.replace(/^📖\s*/, ''))}</span>`).join('')}</div></details>`).join('') + '</div>';
      }).join('') || '<p class="empty">ما لقيناش نتيجة. جرّب كلمة تانية.</p>';
    };
    draw(''); $('#s').oninput = e => draw(e.target.value);
    if (arg2 != null) setTimeout(() => { const e = document.getElementById('sec' + arg2); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
  } else quizPage(B, arg2);
};

function quizPage(B, pick) {
  const best = store.get('best', {});
  if (pick == null) {
    B.innerHTML = '<p class="note">اختار قصة وجاوب على الأسئلة. كل الأسئلة من صفحة «اسأل سراج».</p>' + QUIZ.map((q, i) => {
      const b = best[i]; return `<a class="card sr" href="#/stories/quiz/${i}" style="background:${QA[i].bg}"><span class="n" style="background:${QA[i].color}">${QA[i].icon}</span><div><b style="font-family:inherit;font-size:17px">${esc(q.name)}</b><small>${AR(q.qs.length)} أسئلة${b != null ? ' · أفضل نتيجة: ' + AR(b) + '/' + AR(q.qs.length) : ''}</small></div></a>`;
    }).join('');
    return;
  }
  const qz = QUIZ[+pick]; let i = 0, score = 0;
  const show = () => {
    if (i >= qz.qs.length) {
      const prev = store.get('best', {}); if (prev[pick] == null || score > prev[pick]) { prev[pick] = score; store.set('best', prev); }
      const stars = score === qz.qs.length ? 3 : score >= qz.qs.length * 0.6 ? 2 : 1;
      B.innerHTML = `<div class="card" style="text-align:center"><div class="stars">${'⭐'.repeat(stars)}</div><h2>${score === qz.qs.length ? 'ما شاء الله! أحسنت' : 'أحسنت!'}</h2><p style="font-size:20px">نتيجتك: <b>${AR(score)}</b> من ${AR(qz.qs.length)}</p>
        <a class="btn" href="#/stories/quiz/${pick}" id="again">إعادة الاختبار</a> <a class="btn ghost" href="#/stories/quiz">قصة أخرى</a></div>`;
      $('#again').onclick = e => { e.preventDefault(); i = 0; score = 0; show(); };
      return;
    }
    const q = qz.qs[i];
    B.innerHTML = `<div class="card"><small class="note">${esc(qz.name)} · سؤال ${AR(i + 1)} من ${AR(qz.qs.length)}</small><div class="bar"><i style="width:${i / qz.qs.length * 100}%"></i></div>
      <div class="quiz-q">${esc(q.q)}</div>${q.a.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}<div id="fb"></div></div>`;
    B.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k; B.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (+x.dataset.k === q.c) x.classList.add('ok'); });
      if (k === q.c) score++; else b.classList.add('no');
      $('#fb').innerHTML = `<p>${k === q.c ? '✅ إجابة صحيحة!' : '❌ الإجابة الصحيحة مظللة بالأخضر.'}</p><span class="ref" style="background:#fff0c9;border-radius:10px;padding:2px 10px">📖 ${esc(q.r.replace(/^📖\s*/, '').replace(/^المرجع:\s*/, 'المرجع: '))}</span><p><button class="btn" id="nx">${i + 1 < qz.qs.length ? 'السؤال التالي' : 'شوف نتيجتك'}</button></p>`;
      $('#nx').onclick = () => { i++; show(); };
    });
  };
  show();
}

pages.story = function (i) {
  setTimer(null); i = +i; const sec = QA[i]; if (!sec) return location.hash = '#/stories/list';
  const v = VIDEOS.find(x => x.s === i), best = store.get('best', {})[i];
  app.innerHTML = `<div class="title" style="background:linear-gradient(135deg,${sec.color},#0f5e4d)"><b style="font-family:inherit;font-size:26px">${sec.icon} ${esc(sec.title)}</b><small>${AR(sec.qs.length)} أسئلة من القرآن الكريم</small></div>
  ${v ? `<div class="card vid"><a class="th" href="https://youtu.be/${v.id}" target="_blank" rel="noopener"><img alt="" src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" onerror="this.remove()"></a><div class="bd"><b>فيديو القصة</b><div class="row"><a class="chip" href="https://youtu.be/${v.id}" target="_blank" rel="noopener">▶ شاهد على يوتيوب</a></div></div></div>` : ''}
  <h3>❓ أسئلة وأجوبة</h3>
  ${sec.qs.map(x => `<details class="q"><summary>${esc(x.q)}</summary><div class="a">${x.a.map(p => `<p>${esc(p)}</p>`).join('')}${x.ref.map(r => `<span class="ref">📖 ${esc(r.replace(/^📖\s*/, ''))}</span>`).join('')}</div></details>`).join('')}
  <div style="text-align:center;margin:18px 0"><a class="btn gold" href="#/stories/quiz/${i}">🏆 اختبر نفسك${best != null ? ' (أفضل نتيجة ' + AR(best) + '/' + AR(QUIZ[i].qs.length) + ')' : ''}</a></div>
  <div class="tools">${i > 0 ? `<a class="btn ghost" href="#/story/${i - 1}">القصة السابقة</a>` : ''}${i < QA.length - 1 ? `<a class="btn ghost" href="#/story/${i + 1}">القصة التالية</a>` : ''}</div>`;
};

pages.tasbih = function () {
  setTimer(null);
  const P = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'أستغفر الله'];
  let st = store.get('tasbih', { i: 0, n: 0, total: 0 });
  const draw = () => {
    app.innerHTML = `<div class="seg" style="flex-wrap:wrap">${P.map((p, k) => `<button data-k="${k}" class="${st.i === k ? 'on' : ''}">${p}</button>`).join('')}</div>
    <div class="card" style="text-align:center"><div style="font-family:AmiriQ,serif;font-size:34px">${P[st.i]}</div>
    <button id="tap" class="tapb"><span id="cnt">${AR(st.n)}</span></button>
    <div class="bar"><i style="width:${Math.min(100, st.n % 33 === 0 && st.n ? 100 : (st.n % 33) / 33 * 100)}%"></i></div>
    <p class="note">الدورة: ${AR(st.n % 33 || (st.n ? 33 : 0))} / ٣٣ · الإجمالي: ${AR(st.total)}</p>
    <button class="btn ghost" id="rst">تصفير</button></div>`;
    app.querySelectorAll('.seg button').forEach(b => b.onclick = () => { st.i = +b.dataset.k; st.n = 0; store.set('tasbih', st); draw(); });
    $('#tap').onclick = () => { st.n++; st.total++; store.set('tasbih', st); if (navigator.vibrate) navigator.vibrate(st.n % 33 === 0 ? [60, 40, 60] : 15); draw(); };
    $('#rst').onclick = () => { st.n = 0; store.set('tasbih', st); draw(); };
  };
  draw();
};

/* ---------- adhkar ---------- */
const ADH_TABS = [['morning', '🌅 الصباح والمساء'], ['prayer', '🕌 بعد الصلاة'], ['mix', '📿 أذكار متنوعة']];
const dhikrCard = it => `<div class="card dhk"><div class="dtx">${esc(it.t)}</div><div class="dft"><span class="chip gold">${it.n > 2 ? 'تُقال ' + AR(it.n) + ' مرات' : it.n === 2 ? 'تُقال مرتين' : 'تُقال مرة'}</span>${it.n > 1 ? `<button class="cnt" data-n="${it.n}">عدّ</button>` : ''}</div></div>`;
function bindCounters() {
  app.querySelectorAll('.cnt').forEach(b => { let c = 0; const n = +b.dataset.n; b.onclick = () => { c++; if (c >= n) { b.textContent = 'تم ✓'; b.classList.add('done'); } else b.textContent = AR(c) + '/' + AR(n); }; });
}
const ADH_ICON = { sleep: '🌙', wake: '☀️', wc_in: '🚪', wc_out: '🚪', wudu: '💧', out: '🏠', 'in': '🏠', ms_in: '🕌', ms_out: '🕌', food_b: '🍽️', food_a: '🍽️', sneeze: '🤧', majlis: '🗣️', ride: '🚗', travel: '✈️', sad: '😔', karb: '😰', debt: '💰', istighfar: '🤲', tasbih: '📿' };
const ADH_SRC = '<p class="note">المصدر: «حصن المسلم من أذكار الكتاب والسنة» للشيخ سعيد بن علي بن وهف القحطاني. <a href="https://www.hisnmuslim.com" target="_blank" rel="noopener">hisnmuslim.com</a></p>';
pages.adhkar = function (arg, arg2) {
  setTimer(null);
  if (arg === 'c' && arg2) {
    const c = ADHKAR.find(x => x.k === arg2); if (!c) return location.hash = '#/adhkar';
    app.innerHTML = `<div class="title"><b style="font-family:inherit;font-size:24px">${esc(c.t)}</b><small>${AR(c.items.length)} ذكر</small></div>${c.items.map(dhikrCard).join('')}${ADH_SRC}<div class="tools"><a class="btn ghost" href="#/adhkar/mix">كل الأذكار</a></div>`;
    bindCounters(); return;
  }
  const tab = (arg === 'prayer' || arg === 'mix') ? arg : 'morning';
  app.innerHTML = `<div class="seg">${ADH_TABS.map(t => `<button data-t="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div><div id="body"></div>`;
  app.querySelectorAll('.seg button').forEach(b => b.onclick = () => location.hash = '#/adhkar/' + b.dataset.t);
  const B = $('#body');
  if (tab === 'mix') {
    B.innerHTML = '<p class="note">اختار الأذكار اللي تناسب موقفك.</p><div class="grid" style="margin-top:6px">' + ADHKAR.filter(x => x.k !== 'morning' && x.k !== 'prayer').map(x => `<a class="tile" href="#/adhkar/c/${x.k}"><i style="background:#e8f5ef">${ADH_ICON[x.k] || '📿'}</i><b style="font-size:15px">${esc(x.t)}</b><small>${AR(x.items.length)} ذكر</small></a>`).join('') + '</div>' + ADH_SRC;
    return;
  }
  const c = ADHKAR.find(x => x.k === tab);
  B.innerHTML = (tab === 'morning' ? '<p class="note">أذكار الصباح والمساء كما وردت في حصن المسلم، تُقرأ في الصباح والمساء.</p>' : '') + c.items.map(dhikrCard).join('') + ADH_SRC;
  bindCounters();
};

/* ---------- fiqh ---------- */
pages.fiqh = function (k) {
  setTimer(null);
  if (!k) {
    app.innerHTML = `<div class="card ag"><b>⚖️ الفقه بين المذاهب الأربعة</b><p>هنا نعرض ما اتفق عليه أئمة المذاهب الأربعة وما اختلفوا فيه، منقولًا من كتب أهل العلم، بدون ترجيح ولا فتوى.</p><p class="note">لو عندك مسألة في حياتك، اسأل عالمًا تثق به.</p></div>
    ${FIQH.map(f => `<a class="card sr" href="#/fiqh/${f.k}"><span class="n">${f.icon}</span><div><b>${esc(f.t)}</b><small>اتفاق الأئمة واختلافهم</small></div></a>`).join('')}
    <p class="note">المصدر الأساسي: «الفقه على المذاهب الأربعة» للشيخ عبد الرحمن الجزيري، و«شرح بلوغ المرام» للشيخ عطية سالم، عبر المكتبة الشاملة.</p>`;
    return;
  }
  const f = FIQH.find(x => x.k === k); if (!f) return location.hash = '#/fiqh';
  app.innerHTML = `<div class="title"><b style="font-family:inherit;font-size:24px">${f.icon} ${esc(f.t)}</b></div>
  <div class="card ag"><b>✅ ما اتفق عليه الأئمة</b><p>${esc(f.agree)}</p></div>
  ${f.rows.map(r => `<div class="card fqr"><b>${esc(r[0])}</b><p>${esc(r[1])}</p></div>`).join('')}
  ${f.note ? `<div class="card"><b>📌 ملاحظة</b><p>${esc(f.note)}</p></div>` : ''}
  <div class="card"><b>📚 المصدر</b><p class="note">${esc(f.src[0])}</p><p><a class="chip" href="${f.src[1]}" target="_blank" rel="noopener">الصفحة على المكتبة الشاملة</a></p></div>
  <p class="note">هذه مقارنة منقولة، وليست فتوى.</p>
  <div class="tools"><a class="btn ghost" href="#/fiqh">كل المسائل</a></div>`;
};

pages.about = function () { app.innerHTML = `<div class="card"><img src="logo.png" alt="" style="width:96px;border-radius:24px;display:block;margin:0 auto 8px"><h2 style="text-align:center">واذكر</h2><p>تطبيق إسلامي للعائلة والأطفال: القرآن الكريم، مواقيت الصلاة، القبلة، الأذكار، الفقه بين المذاهب الأربعة، وحكايات الأنبياء. بدون ذكاء اصطناعي، وبدون تجسيد للأنبياء أو الأشخاص.</p><p><a href="${CHANNEL}" target="_blank" rel="noopener">قناة اليوتيوب</a> · <a href="${SITE}" target="_blank" rel="noopener">الموقع</a></p></div>`; };


/* ---------- حكاية قبل النوم ---------- */
var NIGHT = { au: null, id: null, tInt: null, endAt: 0, min: 0 };
function nightCleanup() {
  if (NIGHT.tInt) { clearInterval(NIGHT.tInt); NIGHT.tInt = null; }
  if (NIGHT.au) { try { NIGHT.au.pause(); NIGHT.au.src = ''; } catch (e) {} NIGHT.au = null; }
  NIGHT.id = null; NIGHT.endAt = 0; NIGHT.min = 0;
}
function nightFmt(ms) {
  ms = Math.max(0, ms); var s = Math.ceil(ms / 1000);
  return AR(Math.floor(s / 60)) + ':' + ('0' + (s % 60)).slice(-2).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
}
var __NA_URLS = {};
function nightSrc(id) {
  if (!window.__NA || !__NA.length) return 'audio/night/' + id + '.mp3';
  if (__NA_URLS[id]) return __NA_URLS[id];
  var L = { younus: [0, 1178541], nuh: [1178541, 1457901], musa: [2636442, 1139661] };
  var bin = atob(__NA.join(''));
  var off = L[id][0], len = L[id][1];
  var u = new Uint8Array(len);
  for (var i = 0; i < len; i++) u[i] = bin.charCodeAt(off + i);
  var url = URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' }));
  __NA_URLS[id] = url;
  return url;
}
pages.night = function (arg) {
  nightCleanup();
  if (!arg) {
    app.innerHTML = '<div class="nwrap"><div class="nstars"></div>' +
      '<div class="nhead"><span class="nmoon">🌙</span><h2>حكاية قبل النوم</h2>' +
      '<p>حكايات من القرآن الكريم بصوتٍ هادئ، مع مؤقّت يطفي الصوت لما تنام.</p></div>' +
      NIGHT_STORIES.map(function (s) {
        return '<a class="ncard" href="#/night/' + s.id + '" style="border-color:' + s.color + '66">' +
          '<span class="nic" style="background:' + s.color + '">' + s.icon + '</span>' +
          '<span class="nbd"><b>' + esc(s.title) + '</b><small>' + esc(s.sub) + '</small></span>' +
          '<span class="nplay">▶</span></a>';
      }).join('') +
      '<p class="nnote">كل الحكايات من القرآن فقط، بدون تجسيد للأنبياء. تعمل بدون إنترنت.</p></div>';
    return;
  }
  const s = NIGHT_STORIES.find(function (x) { return x.id === arg; });
  if (!s) { location.hash = '#/night'; return; }
  app.innerHTML = '<div class="nwrap"><div class="nstars"></div>' +
    '<a class="nback" href="#/night">‹ كل الحكايات</a>' +
    '<div class="nplayer" style="border-color:' + s.color + '88">' +
    '<div class="np-head"><span class="nic" style="background:' + s.color + '">' + s.icon + '</span>' +
    '<span class="nbd"><b>' + esc(s.title) + '</b><small>' + esc(s.sub) + '</small></span></div>' +
    '<button class="np-btn" id="np-play" aria-label="تشغيل">▶</button>' +
    '<div class="np-bar" id="np-bar"><i id="np-fill"></i></div>' +
    '<div class="np-time"><span id="np-cur">٠:٠٠</span><span id="np-dur">--:--</span></div>' +
    '<div class="np-err" id="np-err" style="display:none">الصوت مش متوفّر دلوقتي — ممكن تقرأ الحكاية تحت.</div>' +
    '<div class="np-timer-label">⏱ مؤقّت النوم</div>' +
    '<div class="np-chips">' +
    '<button data-m="0" class="on">بدون</button><button data-m="15">١٥ د</button><button data-m="30">٣٠ د</button><button data-m="45">٤٥ د</button>' +
    '</div><div class="np-left" id="np-left"></div></div>' +
    '<div class="ntext">' + s.lines.map(function (l) {
      if (l.a) return '<p class="nay">' + esc(l.t) + (l.ref ? ' <span class="nref">﴿' + esc(l.ref) + '﴾</span>' : '') + '</p>';
      return '<p class="nln">' + esc(l.t) + '</p>';
    }).join('') + '</div></div>';

  const au = new Audio(nightSrc(s.id));
  au.preload = 'auto';
  NIGHT.au = au; NIGHT.id = s.id;
  const playBtn = $('#np-play'), fill = $('#np-fill'), bar = $('#np-bar'), cur = $('#np-cur'), durEl = $('#np-dur'), left = $('#np-left'), err = $('#np-err');

  au.addEventListener('loadedmetadata', function () { durEl.textContent = nightFmt(au.duration * 1000); });
  au.addEventListener('error', function () { err.style.display = 'block'; playBtn.disabled = true; playBtn.style.opacity = .4; });
  au.addEventListener('ended', function () { playBtn.textContent = '▶'; nightSetTimer(0, true); });
  au.addEventListener('timeupdate', function () {
    if (au.duration) { fill.style.width = (au.currentTime / au.duration * 100) + '%'; cur.textContent = nightFmt(au.currentTime * 1000); }
  });

  function nightSetTimer(min, silent) {
    NIGHT.min = min;
    app.querySelectorAll('.np-chips button').forEach(function (b) { b.classList.toggle('on', +b.dataset.m === min); });
    if (NIGHT.tInt) { clearInterval(NIGHT.tInt); NIGHT.tInt = null; }
    if (!min) { NIGHT.endAt = 0; if (au) au.volume = 1; left.textContent = ''; return; }
    NIGHT.endAt = Date.now() + min * 60000;
    NIGHT.tInt = setInterval(function () {
      const rem = NIGHT.endAt - Date.now();
      if (rem <= 0) {
        clearInterval(NIGHT.tInt); NIGHT.tInt = null; NIGHT.endAt = 0;
        au.pause(); au.volume = 1; playBtn.textContent = '▶';
        left.textContent = '🌙 انتهى وقت النوم — تصبح على خير';
        return;
      }
      left.textContent = 'هيطفي الصوت بعد ' + nightFmt(rem);
      if (rem <= 20000) au.volume = Math.max(0, rem / 20000); else if (au.volume < 1 && !silent) au.volume = 1;
    }, 500);
  }
  app.querySelectorAll('.np-chips button').forEach(function (b) { b.onclick = function () { nightSetTimer(+b.dataset.m); }; });

  playBtn.onclick = function () {
    if (au.paused) {
      au.play().then(function () { playBtn.textContent = '❚❚'; }).catch(function () { err.style.display = 'block'; err.textContent = 'المتصفح مانع التشغيل — دوس تاني.'; });
    } else { au.pause(); playBtn.textContent = '▶'; }
  };
  bar.onclick = function (e) {
    if (!au.duration) return;
    const r = bar.getBoundingClientRect();
    let frac = (r.right - e.clientX) / r.width; // RTL: اليمين هو البداية
    frac = Math.min(1, Math.max(0, frac));
    au.currentTime = frac * au.duration;
  };
};
window.__nightCleanup = nightCleanup;


/* ---------- router ---------- */
const TITLES = { story: 'القصة', tasbih: 'المسبحة', home: 'واذكر', quran: 'القرآن الكريم', prayer: 'مواقيت الصلاة', qibla: 'اتجاه القبلة', stories: 'حكايات الأنبياء', adhkar: 'الأذكار', fiqh: 'الفقه', about: 'عن التطبيق', night: 'حكاية قبل النوم' };
function route() {
  if (stopCompass) { stopCompass(); stopCompass = null; }
  if (window.__nightCleanup) window.__nightCleanup();
  const h = (location.hash || '#/home').replace(/^#\/?/, '').split('/'), k = pages[h[0]] ? h[0] : 'home';
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.k === (k === 'story' ? 'stories' : k)));
  $('#ttl').textContent = k === 'quran' && h[1] && SURAHS[h[1] - 1] ? 'سورة ' + SURAHS[h[1] - 1][1] : TITLES[k];
  $('#back').classList.toggle('on', k !== 'home');
  $('#hij').textContent = k === 'home' ? '' : hijri();
  pages[k](h[1], h[2]);
  if (!(k === 'quran' && h[1])) window.scrollTo(0, 0);
}
$('#back').onclick = () => { if (history.length > 1) history.back(); else location.hash = '#/home'; };
window.addEventListener('hashchange', route);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__deferred = e; });
route();
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(() => {});
let __swRef = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (__swRef) return; __swRef = true; location.reload(); }); }
})();
