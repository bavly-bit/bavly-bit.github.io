(function () {
  'use strict';
  if (window.__marhabFarm) return;

  var FARM_KEYS = ['landelike01', 'landelike02'];
  var BAR_H = 116, TOP = 46, DESIGN_W = 1400, RIGHT_W = 228, SLOT_X = 48, SLOT_STEP = 88, TABS_END = 484, GAP_MS = 1100;
  var ATLAS = '/assets/farm/farmhud1.png';
  var P = {
    GIFT: [0, 202, 40, 42], HOUSE: [42, 202, 45, 41], TAB_FACE: [89, 202, 46, 30], TAB_HEART: [137, 202, 44, 28],
    TAB_HAND: [183, 202, 44, 28], TAB_EXCL: [229, 202, 44, 27], CHEV_DOWN: [275, 202, 43, 29], CHEV_UP: [320, 202, 43, 29],
    I_MUSIC: [365, 202, 17, 17], I_TRACTOR: [384, 202, 21, 16], I_WINDOWS: [407, 202, 18, 15], I_EYE: [427, 202, 21, 17],
    I_CAMERA: [450, 202, 18, 15], I_ZOOMIN: [470, 202, 19, 18], I_ZOOMOUT: [491, 202, 19, 18], T_HAND: [512, 202, 40, 42],
    T_SHOVEL: [0, 246, 40, 42], T_PUZZLE: [42, 246, 40, 42], T_REMOVE: [84, 246, 40, 42], T_BARN: [126, 246, 40, 42],
    T_SHOP: [168, 246, 40, 42], T_TROPHY: [210, 246, 40, 42], RPANEL: [252, 246, 187, 89],
    S_MUSIC_ON: [441, 246, 21, 20], S_MUSIC_OFF: [464, 246, 22, 20], S_SFX_ON: [488, 246, 13, 22], S_SFX_OFF: [503, 246, 21, 22],
    PLANK: [280, 91, 189, 44], SEARCH: [0, 171, 136, 29], FRAME_ON: [0, 91, 62, 78], FRAME: [64, 91, 71, 75], FACE: [208, 91, 70, 70],
    OK_CHECK: [526, 246, 39, 37], CANCEL: [0, 337, 37, 40]
  };
  var CELL = 18.07, ISO_X = 0.9483255309738488, ISO_Y = 0.31729905027145594;
  var PLOW_W = 440, PLOW_BATCH = 20, REMOVE_BATCH = 100, PLOW_GAP_MS = 1150;
  var TAB_TIPS = ['الجيران', 'الهدايا', 'المساعدة', 'التنبيهات'];
  var ICON_TIPS = ['الصوت', 'الماكينات', 'شاشة كاملة', 'إخفاء الناس', 'صورة للشاشة', 'تقريب', 'تبعيد'];
  var TOOL_TIPS = ['الإيد', 'الفأس', 'تحريك', 'شيل', 'الحظيرة', 'السوق', 'المخزن', 'الإنجازات'];
  var ICONS = ['I_MUSIC', 'I_TRACTOR', 'I_WINDOWS', 'I_EYE', 'I_CAMERA', 'I_ZOOMIN', 'I_ZOOMOUT'];
  var TOOLS = ['T_HAND', 'T_SHOVEL', 'T_PUZZLE', 'T_REMOVE', 'T_BARN', 'T_SHOP', 'GIFT', 'T_TROPHY'];
  var TABS = ['TAB_FACE', 'TAB_HEART', 'TAB_HAND', 'TAB_EXCL'];
  var FONT = '"Co Text Bold","Co Text",Tahoma,Arial,sans-serif';

  var atlas = new Image();
  var atlasReady = false;
  atlas.onload = function () { atlasReady = true; dirty = true; };
  atlas.src = ATLAS;

  var st = null;
  var dirty = true;
  var collapsed = false;
  var lastRoom = '';
  var faces = {};
  var faceCount = 0;
  var lastFriendsAt = -1e9, lastLevelAt = -1e9, clickAt = -1e9;
  var tipEl = null, root = null, cv = null, ctx = null, search = null, bubble = null;
  var hits = [];
  var hover = null;
  var geo = null;
  var hudSentAt = 0, hudKey = '';
  var pl = null, plSeq = 0, plSes = 0, plLastSend = -1e9, plTapAt = 0, tapOn = false, ownAt = 0, ownOn = false;
  var pv = null, pctx = null, ph = null, hctx = null, pp = null, ppx = null, lastPtr = { x: -1, y: -1, mouse: false };

  function ex() {
    var r = window.__teavmRef;
    return r && r.instance && r.instance.exports && r.instance.exports.mf_str ? r.instance.exports : null;
  }
  function str(k) { try { var e = ex(); var v = e ? e.mf_str(k) : null; return v == null ? '' : String(v); } catch (x) { return ''; } }
  function num(k) { try { var e = ex(); return e ? Number(e.mf_num(k)) || 0 : 0; } catch (x) { return 0; } }
  function send(cmd, data) { try { var e = ex(); return e ? e.mf_send(cmd, JSON.stringify(data || {})) === 1 : false; } catch (x) { return false; } }
  function act(k) { try { var e = ex(); if (e) e.mf_do(k); } catch (x) {} }
  function gameTip(t) { try { var e = ex(); if (e) e.mf_tip(String(t)); } catch (x) {} }
  function hudSet(on, x, y, ty) { try { var e = ex(); if (e) e.mf_hud(on ? 1 : 0, x, y, ty); } catch (x) {} }
  function levelSet(lv, text, prog, flags, tip) { try { var e = ex(); if (e) e.mf_level(lv, text, prog, flags, tip); } catch (x) {} }
  function now() { return Date.now(); }

  function clean(v) {
    if (v == null) return '';
    var s = String(v).replace(/[\x00-\x1F\x7F]/g, ' ').split('<').join('‹').split('>').join('›').split('&').join('+').trim();
    return s.length > 40 ? s.substr(0, 40) : s;
  }

  var handlers = {};
  // nextRequest اللي في كل رد: الكلينت نفسه بيمنع الطلب الجاي من نفس الأمر قبله (من غير ما يقول)، فكل طابور هنا بيستناه.
  var nr = {};
  function readyIn(cmd) { return Math.max(0, (nr[cmd] || 0) - now()); }
  window.__marhabFarm = {
    input: function (cmd, json) {
      setTimeout(function () {
        var o = null;
        try { o = JSON.parse(json); } catch (x) { return; }
        if (o && o.nextRequest != null && Number(o.nextRequest) > 0) nr[cmd] = now() + Number(o.nextRequest);
        var h = handlers[cmd];
        if (h) { try { h(o); } catch (x) {} }
      }, 0);
    },
    tap: function (s) {
      setTimeout(function () {
        var p = String(s).split(',');
        if (p.length === 2) onTap(parseInt(p[0], 10), parseInt(p[1], 10));
      }, 0);
    },
    plot: function (id, state) {
      setTimeout(function () { onPlot(parseInt(id, 10), String(state)); }, 0);
    }
  };

  // ======================= زرع Family Farm (ff_...) جوه حتة الأرض (migration 101، docs/farm/README.md §6i) =======================
  // الكلينت (FarmProperty.update لما الحالة تتغير) بيبعت crop(entry, "id|clip|state|expire|prod|pol") في أي أوضة (المزارع والمقاهي).
  // الزرعة اللي ملهاش فريم في القطعة بتبان تربة (IDLE)، وصورة مرحلتها من crops1/<clip>.dat بتتحط Tile جوه القطعة نفسها
  // (mf_cropbmp / mf_croptile)، فبتتحرك وتترتب وتتداس معاها. بتكبر زيهم: مراحل 1..N-1 بالوقت، N جاهزة، وبعدها الناشفة.
  // (dx, dy) في الملف من نقطة القطعة؛ التربة (IDLE) بتبدأ عند (-33, -18)، فالـ Tile = مكان التربة + (dx + 33, dy + 18).
  // الزرعة اللي النحل لقّحها (item.pol = 1، migration 104) بتترسم من crops1/<clip>_pol.dat (stage_6 بتاعتهم: ورد البرسيم
  // بيبقى برتقاني)، وبالملف العادي لحد ما ده يوصل. كلينت الـ WASM بيشيل pol من التحديث (farmstatuschanged) ويسيب quantity، فالسيرفر
  // بيكتبها 2 كمان (الحقل السابع = n وإلا quantity): زرعة مش حيوان والسابع 2 = ملقّحة، فالزائر بيشوف اللون على طول.
  var cr = { reg: {}, n: 0, data: {}, loading: {}, bmp: {}, names: null, namesAt: -1e9, room: '', timer: 0 };
  // names.json = زرع Family Farm، names2.json = منتجات المصانع (ffp_) والمصانع (ffm، migration 118)، names3.json = الشجر
  // (fft_) وثماره (migration 125).
  function cropNames() {
    if (cr.names || now() - cr.namesAt < 60000 || !fsRoot()) return;
    cr.namesAt = now();
    var got = {}, left = 3, any = false;
    ['names.json', 'names2.json', 'names3.json'].forEach(function (f) {
      fetch(fsRoot() + '/static/farmhud/crops1/' + f).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
        .then(function (o) {
          if (!o || typeof o !== 'object') return;
          for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) { got[k] = String(o[k]); any = true; }
        })
        .catch(function () {})
        .then(function () {
          if (--left > 0 || !any) return;
          cr.names = got;
          dirty = true;
          if (pan) pan.dirty = true;
        });
    });
  }
  function cropLoad(clip) {
    if (cr.data[clip] || cr.loading[clip] === true || !/^[A-Za-z0-9_]{1,60}$/.test(clip) || !fsRoot()) return;
    cr.loading[clip] = true;
    if (typeof DecompressionStream === 'undefined') return;
    fetch(fsRoot() + '/static/farmhud/crops1/' + clip + '.dat').then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      var b = new Uint8Array(buf);
      if (b.length < 8 || String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'FCR1') throw new Error('not a crop file');
      var n = ((b[4] << 24) >>> 0) + (b[5] << 16) + (b[6] << 8) + b[7];
      var z = b.subarray(8, 8 + n), png = b.subarray(8 + n);
      var ds = new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate')));
      return ds.text().then(function (json) {
        var data = JSON.parse(json);
        return new Promise(function (ok, bad) {
          var img = new Image();
          var url = URL.createObjectURL(new Blob([png], { type: 'image/png' }));
          img.onload = function () { URL.revokeObjectURL(url); data.img = img; ok(data); };
          img.onerror = function () { URL.revokeObjectURL(url); bad(new Error('png')); };
          img.src = url;
        });
      });
    }).then(function (data) {
      if (!data.f || data.f.length < 3) return;
      cr.data[clip] = data;
      for (var k in cr.reg) {
        if (Object.prototype.hasOwnProperty.call(cr.reg, k) && (cr.reg[k].clip === clip || cr.reg[k].clip + '_pol' === clip)) {
          cr.reg[k].shown = false;
          cropApply(cr.reg[k]);
        }
      }
    }).catch(function () {});
  }
  function cropBmp(clip, i) {
    var key = clip + ':' + i, b = cr.bmp[key];
    if (b) return b;
    var e = ex(), d = cr.data[clip], f = d && d.f[i];
    if (!e || !e.mf_cropbmp || !f) return null;
    var c = document.createElement('canvas');
    c.width = Math.max(1, f[2]);
    c.height = Math.max(1, f[3]);
    c.getContext('2d').drawImage(d.img, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
    try { b = e.mf_cropbmp(c); } catch (x) { b = null; }
    if (b) cr.bmp[key] = b;
    return b;
  }
  function cropIdx(it, d) {
    var n = d.f.length - 1;
    if (it.state === 'DRY') return n;
    if (it.state === 'PRODUCT') return n - 1;
    var left = it.exp - srvNow(), i = it.prod > 0 ? Math.floor((it.prod - left) / it.prod * (n - 1)) : 0;
    return Math.max(0, Math.min(n - 2, i));
  }
  function cropApply(it) {
    var e = ex();
    if (!e || !e.mf_croptile) return;
    if (!it.ff) {
      if (it.shown) { try { e.mf_croptile(it.obj, null, 0, 0); } catch (x) {} }
      it.shown = false;
      return;
    }
    var dk = it.clip;
    if (it.pol || bz.marked[it.id + ':' + it.exp]) {
      if (cr.data[it.clip + '_pol']) dk = it.clip + '_pol';
      else cropLoad(it.clip + '_pol');
    }
    var d = cr.data[dk];
    if (!d) { cropLoad(it.clip); return; }
    var i = cropIdx(it, d);
    if (it.shown && it.idx === i && it.dk === dk) return;
    var b = cropBmp(dk, i), f = d.f[i];
    if (!b) return;
    var ok = 0;
    var base = cropBase(it.clip);
    try { ok = e.mf_croptile(it.obj, b, f[4] + base[0], f[5] + base[1]); } catch (x) { ok = 0; }
    it.shown = ok === 1;
    it.idx = i;
    it.dk = dk;
  }
  // مكان أول بكسل في القطعة من نقطتها: التربة (-33, -18)، والحيوان أو الآلة من ANIMALS (كل فريماتها على صندوق واحد).
  function cropBase(clip) { var a = animalOf(clip); return a ? ANIMALS[a].base : isTreeClip(clip) ? TREE_BASE : [33, 18]; }
  function cropTick() {
    var room = str(10) || '';
    if (room !== cr.room) { cr.room = room; cr.reg = {}; cr.n = 0; }
    for (var k in cr.reg) if (Object.prototype.hasOwnProperty.call(cr.reg, k) && cr.reg[k].ff) cropApply(cr.reg[k]);
  }
  // الرد للعبة (H_CROPX): "EAT" = الحيوان بياكل (القطعة على EAT)، وإلا "". عشة الفراخ: "EAT3" = 3 فراخ بتنقر (item.n).
  window.__marhabFarm.crop = function (obj, s) {
    var label = '';
    try {
      var q = String(s).split('|');
      // الشجرة (migration 125): القطعة على IDLE (فريمها الوحيد) والصورة من crops1/fft_....dat.
      if (q.length >= 5 && isTreeClip(q[1])) label = 'IDLE';
      if (q.length >= 5 && animalOf(q[1])) {
        label = cowNow(q[1], Number(q[3]) || 0, Number(q[4]) || 0)[2] >= 0 ? 'EAT' : 'IDLE';
        if (ANIMALS[animalOf(q[1])].coop) label += coopCount(q[6]);
      }
    } catch (x) { label = ''; }
    setTimeout(function () {
      var p = String(s).split('|');
      if (p.length < 5 || !obj) return;
      var id = parseInt(p[0], 10);
      if (!(id > 0)) return;
      var room = str(10) || '';
      if (room !== cr.room) { cr.room = room; cr.reg = {}; cr.n = 0; }
      var old = cr.reg[id], clip = p[1] === '-' ? '' : p[1];
      var it = { id: id, obj: obj, clip: clip, state: p[2], exp: Number(p[3]) || 0, prod: Number(p[4]) || 0,
        pol: p[5] === '1' || Number(p[6]) === 2 && !animalOf(clip),
        n: coopCount(p[6]),
        ff: clip.indexOf('ff_') === 0 || isTreeClip(clip) || !!animalOf(clip),
        idx: -1, shown: false };
      if (old && old.obj === obj) it.shown = old.shown;
      if (!old) cr.n++;
      if (cr.n > 600) { cr.reg = {}; cr.n = 1; }
      cr.reg[id] = it;
      if (it.ff) cropNames();
      cropApply(it);
      if (!cr.timer) cr.timer = setInterval(cropTick, 4000);
    }, 0);
    return label;
  };

  // ======================= الحيوانات والآلات (migrations 102 و 103، docs/farm/README.md §6j و §6k) =======================
  // زي Family Farm: كل دوسة من صاحب المزرعة (farmfeed) بتلم حاجة جاهزة للمخزن (جركن لبن من البقرة، جبنة من آلة الجبنة)،
  // وإلا بتحط أكل من المخزن (برسيمة للبقرة، لبن للآلة؛ 3 بالكتير)، وكل واحدة بتبقى منتج بعد وقته (دقيقتين اللبن، دقيقة
  // الجبنة). الحالة "زرعة" <القطعة>_<أكل>_<جاهز> على القطعة (FarmRepository.animalNow)، فالصورة بتترسم زي الزرع
  // (crops1/farmcow_F_R.dat و cheesemaster_F_R.dat) والقطعة على EAT وهي شغالة. الدوسة بتيجي من H_FARMX → cow(id, state).
  // base = مكان أول بكسل في فريمات القطعة من نقطتها (gameSource في farmcow_3.json و cheesemaster_3.json بالسالب).
  var ANIMALS = {
    farmcow: { product: 'ff_milk', base: [53, 57] },
    cheesemaster: { product: 'ff_cheese', base: [49, 97], machine: true },
    farmhive: { product: 'ff_honey', base: [56, 108], hive: true },
    chickencoop: { product: 'ff_egg', base: [69, 65], coop: true },
    farmsheep: { product: 'ff_wool', base: [48, 40], sheep: true },
    // مصانع Family Farm (migration 118، docs/farm/machines-ff-plan.md): نفس حالة آلة الجبنة <القطعة>_F_R، بس وصفات كتير.
    ffmweaver: { base: [52, 93], factory: true }, ffmcream: { base: [46, 108], factory: true },
    ffmcoffee: { base: [59, 91], factory: true }, ffmtea: { base: [49, 96], factory: true },
    ffmmill: { base: [58, 119], factory: true }, ffmbaker: { base: [51, 81], factory: true },
    ffmjuice: { base: [50, 93], factory: true }, ffmjam: { base: [45, 98], factory: true },
    ffmicecream: { base: [56, 90], factory: true }, ffmsauce: { base: [59, 89], factory: true },
    ffmsugar: { base: [43, 85], factory: true }, ffmperfume: { base: [54, 104], factory: true },
    ffmflowers: { base: [50, 76], factory: true }, ffmpie: { base: [54, 97], factory: true },
    ffmcake: { base: [56, 93], factory: true }, ffmyogurt: { base: [43, 65], factory: true },
    ffmoil: { base: [41, 115], factory: true }
  };
  var FACTORY_NAMES = { ffmweaver: 'النول', ffmcream: 'آلة الكريمة', ffmcoffee: 'آلة القهوة', ffmtea: 'آلة الشاي', ffmmill: 'الطاحونة',
    ffmbaker: 'الفرن', ffmjuice: 'آلة العصير', ffmjam: 'آلة المربى', ffmicecream: 'آلة الآيس كريم', ffmsauce: 'آلة الصوصات',
    ffmsugar: 'آلة السكر', ffmperfume: 'آلة البرفان', ffmflowers: 'آلة تغليف الورد', ffmpie: 'آلة الفطير', ffmcake: 'آلة الكيك',
    ffmyogurt: 'آلة الزبادي', ffmoil: 'معصرة الزيت' };
  // خروف الصوف (migration 109): خروف الأضحية بتاعنا (b_8) بنظام Family Farm Sheep، دوسة البقرة بالقمح والصوف (50 ث للصوفة).
  // عشة الفراخ (migration 107، §6m): زي البقرة بالدرة والبيض، وفيها من 1 لـ 5 فراخ (item.n؛ مش مكتوب = 1)، والبيضة أسرع بكل
  // فرخة. القطعة chickencoop_3.json فيها فريم لكل عدد: IDLE1..5 و EAT1..5.
  function coopCount(n) { var c = parseInt(n, 10); return c > 0 ? Math.min(5, c) : 1; }
  var COW_SLOTS = 3;
  // اسم القطعة من الحالة (farmcow_1_0 → farmcow) أو من اسمها، وإلا null.
  function animalOf(clip) {
    var c = String(clip || ''), u = c.indexOf('_'), k = u > 0 ? c.substr(0, u) : c;
    return Object.prototype.hasOwnProperty.call(ANIMALS, k) ? k : null;
  }
  // 'cow' / 'machine' / 'hive' للقطعة دي (من حالتها أو من farmplots)، وإلا من الأكل اللي في الرد.
  function kindAt(id, food) {
    var reg = cr.reg[id], p = plotById(id);
    var k = animalOf(reg && reg.clip) || animalOf(p && p.clip) || animalOf(p && p.piece);
    if (k) return ANIMALS[k].factory ? 'factory' : ANIMALS[k].hive ? 'hive' : ANIMALS[k].machine ? 'machine' : ANIMALS[k].coop ? 'coop' : ANIMALS[k].sheep ? 'sheep' : 'cow';
    return food === 'ff_milk' ? 'machine' : food === 'corn' ? 'coop' : food === 'wheat' ? 'sheep' : 'cow';
  }
  function isMachineAt(id, food) { return kindAt(id, food) === 'machine'; }
  // اسم المصنع ده (من حالته أو من farmplots).
  function factoryOf(id) {
    var reg = cr.reg[id], p = plotById(id);
    var k = animalOf(reg && reg.clip) || animalOf(p && p.clip) || animalOf(p && p.piece);
    return k && ANIMALS[k].factory ? k : null;
  }
  var cw = { queue: [], wait: false, busy: false, at: -1e9, last: 0, timer: 0 };
  // [برسيم، لبن، ثواني لحد الجركن الجاي (-1 = مفيش)] دلوقتي، بنفس حساب السيرفر.
  function cowNow(clip, exp, prod) {
    var feed = 0, ready = 0;
    if (animalOf(clip) === clip) feed = 1;
    else {
      var p = String(clip).split('_');
      if (p.length !== 3 || !animalOf(p[0])) return [0, 0, -1];
      feed = Math.max(0, Math.min(COW_SLOTS, p[1] | 0));
      ready = Math.max(0, Math.min(COW_SLOTS, p[2] | 0));
    }
    var m = Math.min(feed, COW_SLOTS - ready);
    if (m <= 0) return [feed, ready, -1];
    var per = prod / m, start = exp - m * per, t = srvNow();
    var k = per > 0 ? Math.max(0, Math.min(m, Math.floor((t - start) / per))) : m;
    feed -= k;
    ready += k;
    return [feed, ready, feed > 0 && ready < COW_SLOTS ? start + (k + 1) * per - t : -1];
  }
  function clock(sec) {
    var x = Math.max(0, Math.ceil(sec)), h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), ss = x % 60;
    return (h > 0 ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (ss < 10 ? '0' : '') + ss;
  }
  window.__marhabFarm.cow = function (sid, state) {
    try {
      var id = parseInt(sid, 10);
      if (!st || !(id > 0)) return '0';
      var p = plotById(id), reg = cr.reg[id];
      // أداة شغالة (الرشاشة والسماد والفأس والتحريك والفرخة): الأداة هي اللي بتاخد الدوسة (tap)، مش لم الشجرة.
      if (p && p.t || reg && isTreeClip(reg.clip)) { if (!(fe || pl || mv || ck)) treeTap(id); return '1'; }
      if (!(p && p.a) && !(reg && animalOf(reg.clip))) return '0';
      var c = reg && reg.clip ? cowNow(reg.clip, reg.exp, reg.prod) : p && p.clip ? cowNow(p.clip, p.expire, p.prod) : [0, 0, -1];
      var kind = kindAt(id, '');
      if (own()) {
        if (ck) ckTap(id, kind === 'coop');
        else if (kind === 'factory' && c[1] === 0) machineOpen(id);
        else cowTap(id);
        return '1';
      }
      if (kind === 'factory') {
        var fname = FACTORY_NAMES[factoryOf(id)] || 'المصنع';
        gameTip(c[0] === 0 && c[1] === 0 ? fname + ' واقف، صاحب المزرعة بيختار يعمل فيه إيه.'
          : fname + ' فيه ' + c[0] + ' في الشغل و ' + c[1] + ' جاهز' + (c[2] >= 0 ? '، الجاي بعد ' + clock(c[2]) : ''));
      } else if (kind === 'sheep') {
        gameTip(c[0] === 0 && c[1] === 0 ? 'الخروف جعان، صاحب المزرعة بيأكّله قمح.'
          : 'الخروف معاه ' + c[0] + ' قمح و ' + c[1] + ' صوف جاهز' + (c[2] >= 0 ? '، الصوفة الجاية بعد ' + clock(c[2]) : ''));
      } else if (kind === 'coop') {
        var hens = reg ? reg.n || 1 : 1;
        gameTip(c[0] === 0 && c[1] === 0 ? 'عشة الفراخ فيها ' + hens + ' فراخ جعانة، صاحب المزرعة بيأكّلهم درة.'
          : 'عشة الفراخ فيها ' + hens + ' فراخ و ' + c[0] + ' درة و ' + c[1] + ' بيض جاهز' + (c[2] >= 0 ? '، البيضة الجاية بعد ' + clock(c[2]) : ''));
      } else if (kind === 'hive') {
        gameTip(c[1] > 0 ? 'خلية النحل فيها ' + c[1] + ' عسل جاهز' + (c[2] >= 0 ? '، والنحل راجع بعسل تاني بعد ' + clock(c[2]) : '') + '.'
          : c[0] > 0 ? 'النحل فوق البرسيم بيجمع رحيق، وراجع بالعسل بعد ' + clock(Math.max(0, c[2])) + '.'
          : 'النحل بيلقّح البرسيم الجاهز في المزرعة وبيعمله عسل.');
      } else if (kind === 'machine') {
        gameTip(c[0] === 0 && c[1] === 0 ? 'آلة الجبنة واقفة، صاحب المزرعة بيحط فيها لبن.'
          : 'آلة الجبنة فيها ' + c[0] + ' لبن و ' + c[1] + ' جبنة جاهزة' + (c[2] >= 0 ? '، الجبنة الجاية بعد ' + clock(c[2]) : ''));
      } else {
        gameTip(c[0] === 0 && c[1] === 0 ? 'البقرة جعانة، صاحب المزرعة بيأكّلها برسيم.'
          : 'البقرة معاها ' + c[0] + ' برسيم و ' + c[1] + ' لبن جاهز' + (c[2] >= 0 ? '، اللبن الجاي بعد ' + clock(c[2]) : ''));
      }
      return '1';
    } catch (x) { return '0'; }
  };
  // الدوسات بتستنى في طابور (3 لكل بقرة)، طلب واحد في المرة و 0.7 ث بينهم: 3 دوسات ورا بعض = 3 برسيم.
  function cowTap(id) {
    var n = 0;
    for (var i = 0; i < cw.queue.length; i++) if (cw.queue[i] === id) n++;
    if (n >= COW_SLOTS) return;
    cw.queue.push(id);
    cowPump();
  }
  function cowPump() {
    if (cw.busy || cw.wait || cw.queue.length === 0 || !st) return;
    var gen = st.gen, wait = Math.max(700 - (now() - cw.at), readyIn('farmfeed') > 0 ? readyIn('farmfeed') + 40 : 0);
    if (wait > 0) {
      cw.wait = true;
      setTimeout(function () { cw.wait = false; if (st && st.gen === gen) cowPump(); }, wait);
      return;
    }
    var id = cw.queue.shift();
    cw.at = now();
    cw.busy = true;
    cw.last = id;
    clearTimeout(cw.timer);
    cw.timer = setTimeout(function () { cw.busy = false; if (st && st.gen === gen) cowPump(); }, 6000);
    if (!send('farmfeed', { id: id })) { cw.busy = false; clearTimeout(cw.timer); }
  }
  handlers.farmfeed = function (o) {
    if (!st || !o) return;
    cw.busy = false;
    clearTimeout(cw.timer);
    var id = Number(o.id) || cw.last, kind = kindAt(id, o.food != null ? String(o.food) : ''), machine = kind === 'machine';
    var coop = kind === 'coop', sheep = kind === 'sheep';
    if (o.ok === true && o.act === 'milk' && o.barn && o.barn.clip) {
      cropIcon(String(o.barn.clip));
      flies.push({ clip: String(o.barn.clip), add: Math.max(1, o.barn.add | 0), t0: now(), from: null, fromId: id });
      if (pan && pan.kind === 'barn') barnChanged();
      if (pan && pan.kind === 'machine') machChanged();
    } else if (o.ok === true) {
      if (sheep) {
        gameTip('حطيت قمحة للخروف (' + (o.feed | 0) + ' من ' + COW_SLOTS + ')'
          + (Number(o.next) > 0 ? '، الصوفة الجاية بعد ' + clock(Number(o.next) - srvNow()) : '') + ' - فاضل ' + (o.left | 0) + ' قمح في المخزن');
      } else if (coop) {
        gameTip('حطيت كوز درة للفراخ (' + (o.feed | 0) + ' من ' + COW_SLOTS + ')'
          + (Number(o.next) > 0 ? '، البيضة الجاية بعد ' + clock(Number(o.next) - srvNow()) : '') + ' - فاضل ' + (o.left | 0) + ' درة في المخزن');
      } else if (machine) {
        gameTip('حطيت لبن في آلة الجبنة (' + (o.feed | 0) + ' من ' + COW_SLOTS + ')'
          + (Number(o.next) > 0 ? '، الجبنة الجاية بعد ' + clock(Number(o.next) - srvNow()) : '') + ' - فاضل ' + (o.left | 0) + ' لبن في المخزن');
      } else {
        gameTip('حطيت برسيمة للبقرة (' + (o.feed | 0) + ' من ' + COW_SLOTS + ')'
          + (Number(o.next) > 0 ? '، اللبن الجاي بعد ' + clock(Number(o.next) - srvNow()) : '') + ' - فاضل ' + (o.left | 0) + ' برسيم في المخزن');
      }
      floatTips(id, o.xp | 0, 0, '');
      if (pan && pan.kind === 'barn') barnChanged();
    } else {
      var code = failCode(o);
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') {
        if (cw.last) cw.queue.unshift(cw.last);
        cw.last = 0;
        cowPump();
        return;
      }
      cw.queue = [];
      if (code === 'PANEL') machineOpen(id);
      else if (code === 'FACTORIES_OFF') gameTip('المصانع جاية قريباً.');
      else if (code === 'BEES') {
        gameTip(Number(o.feed) > 0 ? 'النحل فوق البرسيم بيجمع رحيق' + (Number(o.next) > 0 ? '، وراجع بالعسل بعد ' + clock(Number(o.next) - srvNow()) : '') + '.'
          : 'لسه مفيش عسل. النحل بيروح لوحده للبرسيم اللي استوى في مزرعتك وإنت جواها: ازرع برسيم وسيبه لما يطلع.');
      } else if (code === 'BEES_OFF') gameTip('خلية النحل جاية قريباً.');
      else if (code === 'COOPS_OFF') gameTip('عشة الفراخ جاية قريباً.');
      else if (code === 'SHEEP_OFF') gameTip('الخروف جاي قريباً.');
      else if (code === 'NO_FEED' && sheep) gameTip('الخروف محتاج قمح من المخزن. ازرع قمح واحصده، وبعدين أكّله.');
      else if (code === 'FULL' && sheep) gameTip('المعلف مليان (3 قمح)' + (Number(o.next) > 0 ? '، الصوفة الجاية بعد ' + clock(Number(o.next) - srvNow()) : '') + '.');
      else if (code === 'NO_FEED' && coop) gameTip('الفراخ محتاجة درة من المخزن. ازرع درة واحصدها، وبعدين أكّلهم.');
      else if (code === 'FULL' && coop) gameTip('المعلف مليان (3 درة)' + (Number(o.next) > 0 ? '، البيضة الجاية بعد ' + clock(Number(o.next) - srvNow()) : '') + '.');
      else if (code === 'NO_FEED' && machine) gameTip('آلة الجبنة محتاجة لبن من المخزن. أكّل البقرة برسيم ولم اللبن، وبعدين حطه في الآلة.');
      else if (code === 'NO_FEED') gameTip('البقرة محتاجة برسيم من المخزن. ازرع برسيم واحصده، وبعدين أكّلها.');
      else if (code === 'FULL' && machine) gameTip('الآلة مليانة (3 لبن)' + (Number(o.next) > 0 ? '، الجبنة الجاية بعد ' + clock(Number(o.next) - srvNow()) : '') + '.');
      else if (code === 'FULL') gameTip('المعلف مليان (3 برسيم)' + (Number(o.next) > 0 ? '، اللبن الجاي بعد ' + clock(Number(o.next) - srvNow()) : '') + '.');
      else if (code === 'ANIMALS_OFF') gameTip('الحيوانات جاية قريباً.');
      else if (code === 'MACHINES_OFF') gameTip('الآلات جاية قريباً.');
      else gameTip(kind === 'factory' ? 'مقدرناش نلم من المصنع، جرب تاني.' : sheep ? 'مقدرناش نأكّل الخروف، جرب تاني.' : coop ? 'مقدرناش نأكّل الفراخ، جرب تاني.' : kind === 'hive' ? 'مقدرناش نلم العسل، جرب تاني.' : machine ? 'مقدرناش نشغّل الآلة، جرب تاني.' : 'مقدرناش نأكّل البقرة، جرب تاني.');
    }
    cowPump();
  };

  // ======================= شجر المزرعة (migration 125، طلب صاحب اللعبة 11-27 «نبدا بالشجر … زي لعبة بالظبط») =======================
  // كل الشجر قطعة واحدة (farmtree، 2×2)؛ نوعها في حالتها (fft_<اسمهم>) والصورة من crops1/fft_....dat زي الزرع (cropApply).
  // الدوسة (H_FARMX → cow) بتروح farmtree: في مزرعتي الشجرة اللي طرحت ثمرتها بتطير للمخزن وبتطرح من الأول، واللي لسه بتطرح
  // بتقول فاضل قد إيه (ومين من أصحابي سقاها)؛ في مزرعة صاحبي الدوسة بتسقيها مرة في الطرحة (onWaterByFriends بتاعهم).
  var TREE_BASE = [35, 18];
  var MAIN_LABELS = ['البذور', 'الشجر', 'السماد', 'الحيوانات', 'الآلات'], MAIN_PAGES = ['seeds', 'trees', 'aids', 'animals', 'machines'];
  var TAB_W = 112;
  function isTreeClip(clip) { return String(clip || '').indexOf('fft_') === 0; }
  var tw = { queue: [], wait: false, busy: false, at: -1e9, last: 0, timer: 0 };
  // دوسات ورا بعض على شجر طارح: واحدة واحدة كل 0.7 ث (حد السيرفر)، والشجرة الواحدة مرة في الطابور.
  function treeTap(id) {
    if (!(id > 0) || tw.queue.indexOf(id) >= 0 || tw.queue.length >= 30) return;
    tw.queue.push(id);
    treePump();
  }
  function treePump() {
    if (tw.busy || tw.wait || tw.queue.length === 0 || !st) return;
    var gen = st.gen, wait = Math.max(700 - (now() - tw.at), readyIn('farmtree') > 0 ? readyIn('farmtree') + 40 : 0);
    if (wait > 0) {
      tw.wait = true;
      setTimeout(function () { tw.wait = false; if (st && st.gen === gen) treePump(); }, wait);
      return;
    }
    var id = tw.queue.shift();
    tw.at = now();
    tw.busy = true;
    tw.last = id;
    clearTimeout(tw.timer);
    tw.timer = setTimeout(function () { tw.busy = false; if (st && st.gen === gen) treePump(); }, 6000);
    if (!send('farmtree', { id: id })) { tw.busy = false; clearTimeout(tw.timer); }
  }
  handlers.farmtree = function (o) {
    if (!st || !o) return;
    tw.busy = false;
    clearTimeout(tw.timer);
    var id = Number(o.id) || tw.last;
    var name = o.name ? String(o.name) : o.tree ? cropName(String(o.tree)) : 'الشجرة';
    if (o.ok === true && o.act === 'harvest' && o.barn && o.barn.clip) {
      cropIcon(String(o.barn.clip));
      flies.push({ clip: String(o.barn.clip), add: Math.max(1, o.barn.add | 0), t0: now(), from: null, fromId: id });
      floatTips(id, o.xp | 0, 0, '');
      if (pan && pan.kind === 'barn') barnChanged();
    } else if (o.ok === true && o.act === 'water') {
      gameTip('سقيت ' + name + ' لصاحبك، هتطرح بدري' + (Number(o.gold) > 0 ? ' وخدت ' + (o.gold | 0) + ' دهب' : '')
        + ' (' + (o.helps | 0) + ' من ' + (o.limit | 0) + ' النهارده)');
      floatTips(id, o.xp | 0, 0, '');
    } else {
      var code = failCode(o), left = Number(o.expire) - srvNow(), who = o.hwName ? String(o.hwName) : '';
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') {
        if (tw.last) tw.queue.unshift(tw.last);
        tw.last = 0;
        treePump();
        return;
      }
      if (code === 'GROWING') gameTip(name + ' هتطرح بعد ' + clock(left) + (who ? ' - سقاها صاحبك ' + who : ''));
      else if (code === 'READY') gameTip(name + ' طارحة، صاحب المزرعة هيلمها.');
      else if (code === 'WATERED') gameTip((who ? who + ' سقى ' : 'حد سقى ') + name + ' دي خلاص، هتطرح بعد ' + clock(left) + '.');
      else if (code === 'HELP_LIMIT') gameTip('سقيت ' + (o.limit | 0) + ' شجرة النهارده، كمّل بكره.');
      else if (code === 'NOT_FRIEND') gameTip('اسقي شجر أصحابك بس: ضيف صاحب المزرعة صاحب الأول.');
      else if (code === 'TREES_OFF') gameTip('الشجر جاي قريباً.');
      else gameTip('مقدرناش نوصل للشجرة، جرب تاني.');
    }
    treePump();
  };

  // ---- أداة الفرخة (Family Farm AddAnimalTool، زي الفلاش): كارت «فرخة» في السوق بيقفل السوق ويشغّلها: الفرخة ماشية مع
  // الماوس وشريط فيه ✗ (و Esc)؛ دوسة على عشتي بتضيف فرخة (farmchicken، بتتدفع كل مرة) لحد ما تتملي أو الأداة تتقفل.
  var ck = null;
  function ckStart(price) {
    if (!st || !own() || moveWaiting() || plowWaiting()) return;
    plowStop();
    moveStop();
    fertStop();
    ck = { price: price > 0 ? price : 250, note: null, noteAt: 0, busy: false, at: -1e9, timer: 0 };
    cropIcon('farmchicken');
  }
  function ckStop() {
    if (!ck) return;
    clearTimeout(ck.timer);
    ck = null;
  }
  function ckSay(t) {
    gameTip(t);
    if (ck) { ck.note = t; ck.noteAt = now(); }
  }
  function ckBarText() {
    if (!ck) return '';
    if (ck.note && now() - ck.noteAt < 2500) return ck.note;
    return 'دوس على عشة الفراخ عشان تحط فيها فرخة (' + ck.price + ' دهب)';
  }
  function ckTap(id, coop) {
    if (!ck) return;
    if (!coop) { ckSay('دوس على عشة الفراخ عشان تحط فيها الفرخة.'); return; }
    if (ck.busy || now() - ck.at < 700 || readyIn('farmchicken') > 0) return;
    var c = ck, gen = st.gen;
    c.busy = true;
    c.at = now();
    c.timer = setTimeout(function () { if (st && st.gen === gen) c.busy = false; }, 6000);
    if (!send('farmchicken', { id: id })) { c.busy = false; clearTimeout(c.timer); }
  }
  handlers.farmchicken = function (o) {
    if (!st || !o) return;
    if (ck) { ck.busy = false; clearTimeout(ck.timer); }
    if (o.ok === true) {
      floatTips(Number(o.id), o.xp | 0, Number(o.cost) || 0, String(o.cur || ''));
      if ((o.n | 0) >= (o.max | 0)) ckSay('حطيت فرخة في العشة، كده فيها ' + (o.n | 0) + ' فراخ (الآخر) والبيض بقى أسرع.');
      else ckSay('حطيت فرخة في العشة (' + (o.n | 0) + ' من ' + (o.max | 0) + ')، والبيض بقى أسرع. دوس تاني لفرخة كمان.');
      return;
    }
    var code = failCode(o) || '';
    if (code === 'COOP_FULL') ckSay('العشة دي فيها ' + (o.max | 0) + ' فراخ خلاص، اشتري عشة تانية من السوق.');
    else if (code === 'NO_BALANCE') { ckStop(); gameTip('دهبك مش كفاية، الفرخة بـ ' + (o.price != null ? o.price | 0 : ck ? ck.price : 250) + ' دهب.'); }
    else if (code === 'LOCKED') { ckStop(); gameTip('الفراخ بتتفتح في المستوى ' + (o.need | 0) + '، وإنت في المستوى ' + (o.level | 0) + '.'); }
    else if (code === 'COOPS_OFF') { ckStop(); gameTip('عشة الفراخ جاية قريباً.'); }
    else if (code === 'ANIMALS_OFF') { ckStop(); gameTip('الحيوانات جاية قريباً.'); }
    else if (code === 'NOT_COOP') ckSay('دوس على عشة الفراخ عشان تحط فيها الفرخة.');
    else if (code === 'FLOOD' || code === 'EXTENSION_IDLE') ckSay('استنى ثانية ودوس تاني.');
    else ckSay('مقدرناش نحط الفرخة، جرب تاني.');
  };

  // ======================= خلية النحل (migration 104، docs/farm/README.md §6l) =======================
  // زي Family Farm (PollinizerManager / FlyAnimal) وزي الفلاش (farm_animals.as): عميل صاحب المزرعة بس وهو جواها. كل 1.5 ث:
  // خلية واقفة (مفيش رحلة وأقل من 3 عسل) وفيه برسيم مستوي متلقّحش → farmbees؛ السيرفر بيختار البرسيمة ويدّي الخلية رحلة،
  // والنحل بيطير لها (لونها بيتغير لما يوصل: item.pol) ويفضل فوقها لحد ما العسل يخلص (next) ويرجع بيه. خلية رحلتها شغالة من
  // غير نحل هنا (بعد الدخول) بتسأل مرة: BUSY بيرجّع النحل فوق برسيمته. البرسيمة لو اتحصدت أو اتشالت والنحل فوقها: السيرفر
  // بيلغي الرحلة، والنحل بيرجع على طول (الشيك كل 0.3 ث). المكان بيتحسب كل frame من مكان القطع (farmplots) والمشهد.
  var BEE_FLOWER = 'ff_clover', BEE_SWARM = 'ff_bees', BEE_DOOR = [-23, -43], BEE_SPEED = 95, BEE_HOVER = 1500;
  var bz = { list: [], done: {}, rest: {}, marked: {}, ask: 0, off: false, at: 0, seen: 0, lost: 0 };
  function beeReset() {
    clearTimeout(bz.lost);
    bz = { list: [], done: {}, rest: {}, marked: {}, ask: 0, off: false, at: 0, seen: 0, lost: 0 };
  }
  function beeRipe(it) {
    var t = srvNow();
    return !!it && it.clip === BEE_FLOWER && !it.pol && !bz.marked[it.id + ':' + it.exp] && t >= it.exp && t < it.exp + it.prod / 4;
  }
  function beeHives() {
    var out = [];
    for (var i = 0; i < fp.list.length; i++) {
      var p = fp.list[i], k = p.a ? animalOf(p.piece) || animalOf(p.clip) : null;
      if (k && ANIMALS[k].hive) out.push(p);
    }
    return out;
  }
  // الخلية: [رحلات، عسل، ثواني لحد العسل الجاي]
  function beeHiveNow(id) {
    var reg = cr.reg[id];
    return reg && reg.clip ? cowNow(reg.clip, reg.exp, reg.prod) : [0, 0, -1];
  }
  function beeClock() {
    if (!st || !own() || bz.off) return;
    var t = now(), i;
    if (t - bz.seen >= 300) {
      bz.seen = t;
      for (i = 0; i < bz.list.length; i++) {
        var f = bz.list[i], reg = cr.reg[f.plot];
        if (f.phase !== 2 && (!reg || reg.clip !== BEE_FLOWER || !plotById(f.plot))) {
          f.from = f.pos ? [f.pos[0], f.pos[1]] : null;
          f.phase = 2;
          f.t0 = t;
          f.dur = 0;
          gameTip('البرسيمة اتشالت، فالنحل رجع للخلية من غير عسل.');
        }
      }
    }
    if (bz.ask || t - bz.at < 1500) return;
    bz.at = t;
    if (!cr.data[BEE_SWARM]) cropLoad(BEE_SWARM);
    var flower = false;
    for (var k in cr.reg) {
      if (Object.prototype.hasOwnProperty.call(cr.reg, k) && beeRipe(cr.reg[k]) && !bz.done[k + ':' + cr.reg[k].exp]) { flower = true; break; }
    }
    var hives = beeHives();
    for (i = 0; i < hives.length; i++) {
      var id = hives[i].id, busy = (bz.rest[id] || 0) > t;
      for (var j = 0; !busy && j < bz.list.length; j++) busy = bz.list[j].hive === id;
      if (busy) continue;
      var c = beeHiveNow(id), away = c[0] > 0 && c[2] > 3;
      if (!(away || flower && c[0] === 0 && c[1] < COW_SLOTS) || readyIn('farmbees') > 0) continue;
      bz.ask = id;
      bz.rest[id] = t + 4000;
      clearTimeout(bz.lost);
      var gen = st.gen;
      bz.lost = setTimeout(function () { if (st && st.gen === gen) bz.ask = 0; }, 6000);
      if (!send('farmbees', { id: id })) bz.ask = 0;
      return;
    }
  }
  handlers.farmbees = function (o) {
    if (!st || !o) return;
    var id = Number(o.id) || bz.ask, reg;
    bz.ask = 0;
    clearTimeout(bz.lost);
    if (o.ok === true) {
      reg = cr.reg[o.plot | 0];
      if (reg) bz.done[(o.plot | 0) + ':' + reg.exp] = true;
      if (!beeFly(id, o.plot | 0, Number(o.next), true)) beeMark(o.plot | 0);
      return;
    }
    var code = failCode(o), t = now();
    if (code === 'BUSY') {
      bz.rest[id] = t + 20000;
      if ((o.plot | 0) > 0 && Number(o.next) > srvNow() + 3) beeFly(id, o.plot | 0, Number(o.next), false);
    } else if (code === 'NO_FLOWER') {
      (o.done || []).forEach(function (pid) { var r = cr.reg[pid | 0]; if (r) bz.done[(pid | 0) + ':' + r.exp] = true; });
      bz.rest[id] = t + 3000;
    } else if (code === 'FULL') bz.rest[id] = t + 8000;
    else if (code === 'FLOOD' || code === 'EXTENSION_IDLE') bz.rest[id] = t + 2000;
    else if (code === 'BEES_OFF' || code === 'ANIMALS_OFF' || code === 'FarmNA') bz.off = true;
    else bz.rest[id] = t + 15000;
  };
  // لون البرسيمة الملقّحة عند صاحب المزرعة (السيرفر قال للباقيين على طول).
  function beeMark(plot) {
    var reg = cr.reg[plot];
    if (!reg) return;
    bz.marked[plot + ':' + reg.exp] = true;
    reg.shown = false;
    cropApply(reg);
  }
  // param4: النحل لسه طالع (بيلوّن البرسيمة لما يوصل)، وإلا هو فوقها خلاص. false = مفيش نحل يترسم هنا.
  function beeFly(hive, plot, next, fresh) {
    if (!cr.data[BEE_SWARM] || !plotById(hive) || !plotById(plot)) return false;
    var stay = (next - srvNow()) * 1000;
    bz.list.push({ hive: hive, plot: plot, mark: fresh, phase: fresh ? 0 : 1, t0: now(), next: next, stay: stay,
      side: Math.random() < 0.5 ? -1 : 1, dur: 0, pos: null, from: null, x: 0, flip: 1 });
    return true;
  }
  // النقطتين بوحدة المشهد: باب الخلية (نقطة القطعة = نص الخانة اللي قدام + الباب) وفوق البرسيمة.
  function beeEnds(V, f) {
    var h = plotById(f.hive), p = plotById(f.plot);
    if (!h || !p) return null;
    var a = V.g2((h.x + 0.5) * CELL, (h.z + 0.5) * CELL), b = V.g2((p.x + p.w / 2) * CELL, (p.z + p.d / 2) * CELL);
    return [[a[0] + BEE_DOOR[0], a[1] + BEE_DOOR[1]], [b[0], b[1] - 16]];
  }
  function beeCurve(a, c, b, u) {
    var v = 1 - u;
    return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
  }
  function beeDraw(g, k) {
    var S = sceneNums(), d = cr.data[BEE_SWARM];
    if (!S || !d || bz.list.length === 0) return;
    var V = view(S, k), t = now(), lw = V.lw;
    for (var i = bz.list.length - 1; i >= 0; i--) {
      var f = bz.list[i], e = beeEnds(V, f);
      if (!e) { bz.list.splice(i, 1); continue; }
      var a = e[0], b = e[1], dx = b[0] - a[0], dy = b[1] - a[1];
      var way = Math.max(1100, Math.sqrt(dx * dx + dy * dy) / BEE_SPEED * 1000), el = t - f.t0, pos, al = 1, u, w;
      if (f.phase === 0) {
        f.dur = way;
        u = Math.min(1, el / way);
        u = u * u * (3 - 2 * u);
        pos = beeCurve(a, [(a[0] + b[0]) / 2 - dy * 0.25 * f.side, (a[1] + b[1]) / 2 + dx * 0.25 * f.side - 30], b, u);
        pos[1] += Math.sin(u * Math.PI * 6) * 3 * Math.sin(u * Math.PI);
        al = Math.min(1, el / 250);
        if (el >= way) {
          f.phase = 1;
          f.t0 = t;
          f.stay = (f.next - srvNow()) * 1000 - way;
          if (f.mark) beeMark(f.plot);
        }
      } else if (f.phase === 1) {
        pos = [b[0] + Math.sin(el / 260) * 7, b[1] + Math.sin(el / 170) * 3 - 2];
        al = Math.min(1, el / 300);
        if (el >= Math.max(BEE_HOVER, f.stay - (f.mark ? 0 : way))) { f.phase = 2; f.t0 = t; f.dur = 0; f.from = null; }
      } else {
        var from = f.from || b, fx = a[0] - from[0], fy = a[1] - from[1];
        if (!f.dur) f.dur = Math.max(900, Math.sqrt(fx * fx + fy * fy) / BEE_SPEED * 1000);
        u = Math.min(1, el / f.dur);
        u = u * u * (3 - 2 * u);
        pos = beeCurve(from, [(a[0] + from[0]) / 2 + fy * 0.2 * f.side, (a[1] + from[1]) / 2 - fx * 0.2 * f.side - 24], a, u);
        al = Math.max(0, Math.min(1, (f.dur - el) / 300));
        if (el >= f.dur) { bz.list.splice(i, 1); continue; }
      }
      if (f.pos) {
        if (pos[0] > f.pos[0] + 0.5) f.flip = -1;
        else if (pos[0] < f.pos[0] - 0.5) f.flip = 1;
      }
      f.pos = pos;
      var q = d.f[Math.floor(t / 42) % d.f.length], sp = V.sp(pos[0], pos[1]);
      g.save();
      g.globalAlpha = al;
      g.translate(sp[0], sp[1]);
      g.scale(f.flip * lw, lw);
      g.drawImage(d.img, q[0], q[1], q[2], q[3], q[4], q[5], q[2], q[3]);
      g.restore();
    }
  }

  function gameCanvas() {
    var host = document.getElementById('openfl-content');
    var c = host ? host.querySelector('canvas') : document.querySelector('canvas');
    return c;
  }

  function enter() {
    st = {
      gen: (st ? st.gen : 0) + 1, list: [], shown: [], mine: 0, cur: 0, page: 0, perPage: 1, state: 0, tries: 0,
      search: '', lv: 0, levelTries: 0, owner: str(2), ownerName: clean(str(3)), me: str(4), roomId: str(10)
    };
    build();
    loadArt();
    sound.enter();
    dirty = true;
    requestFriends();
    requestLevel();
    bagsRequest();
    if (own()) plotsRequest();
    questReset();
    if (own()) questRequest();
    dailyReset();
    if (own()) dailyRequest();
    tradeReset();
    if (own()) { tradeArt(); tradeRequest(); }
    truckReset();
    truckArt();
    if (own()) truckRequest(0);
    else if (st.owner) truckRequest(st.owner);
  }

  function leave() {
    if (!st) return;
    plowStop();
    fertStop();
    ckStop();
    moveStop();
    panelClose();
    dropLayers();
    igDrop();
    tapOn = false;
    act(11);
    if (ownOn) { ownOn = false; act(13); }
    bg.list = [];
    fp.list = [];
    hv.bars = {}; hv.queue = []; hv.sent = {}; hv.from = {};
    fq.queue = []; fq.pending = {}; fq.seqId = {};
    tw.queue = []; tw.busy = false; tw.wait = false; clearTimeout(tw.timer);
    flies = []; floats = []; fx = [];
    beeReset();
    cbox.clip = ''; cbox.rect = null;
    rn.queue = []; rn.now = null;
    questReset();
    dailyReset();
    tradeReset();
    truckReset();
    st = null;
    closeBubble();
    sound.leave();
    levelSet(0, '', 0, 0, '');
    hudSet(false, 0, 0, 0);
    hudKey = '';
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = cv = ctx = search = null;
    hideTip();
  }

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:20;pointer-events:none;';
    cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;';
    root.appendChild(cv);
    ctx = cv.getContext('2d');
    search = document.createElement('input');
    search.type = 'text';
    search.maxLength = 20;
    search.dir = 'rtl';
    search.autocomplete = 'off';
    search.style.cssText = 'position:absolute;border:0;outline:0;background:transparent;color:#fff;font-weight:bold;text-align:right;' +
      'padding:0;margin:0;pointer-events:auto;font-family:' + FONT + ';';
    search.addEventListener('input', function () { if (st) { st.search = search.value; st.page = 0; dirty = true; } });
    ['keydown', 'keyup', 'keypress'].forEach(function (n) { search.addEventListener(n, function (e) { e.stopPropagation(); }); });
    search.addEventListener('focus', function () { dirty = true; });
    search.addEventListener('blur', function () { dirty = true; });
    root.appendChild(search);
    document.body.appendChild(root);
  }

  function computeGeo() {
    var c = gameCanvas();
    if (!c) return null;
    var r = c.getBoundingClientRect();
    var sw = num(4), sh = num(5), cw = num(1), ch = num(2), ui = num(3) || 1;
    if (!(sw > 0) || !(cw > 0) || !(r.width > 0)) return null;
    var k = r.width / sw;
    var s = ui * Math.max(0.7, Math.min(1, cw / ui / DESIGN_W));
    var bottom = ch + num(12);
    var wd = Math.max(760, Math.ceil(cw / s));
    var lp = wd - RIGHT_W - 6;
    var panelY = Math.round(bottom - (collapsed ? 3 : BAR_H) * s);
    return { r: r, k: k, s: s, ui: ui, cw: cw, ch: ch, sw: sw, sh: sh, hx: num(6), hy: num(7), wd: wd, lp: lp, panelY: panelY };
  }

  function placeHud(g) {
    var cx = num(8), cy = num(9), cw = num(10), chh = num(11);
    var gapLeft = TABS_END + 10, gapRight = g.lp - 56 - 4 - 168 - 10;
    var hx, hy, tipTop = g.panelY - TOP * g.s;
    if (!collapsed && (gapRight - gapLeft) * g.s >= cw + 8) {
      hx = Math.round((gapLeft + gapRight) / 2 * g.s - (cx + cw / 2));
      hy = Math.round(g.panelY - 19 * g.s - (cy + chh / 2));
    } else {
      hx = Math.round(g.cw / 2);
      hy = Math.round(g.panelY - (cy + chh) - (TOP + 4) * g.s);
      tipTop = Math.min(tipTop, hy + cy);
    }
    var ty = Math.round(tipTop - 10 - 27 * g.ui);
    var key = hx + ',' + hy + ',' + ty;
    if (key !== hudKey || now() - hudSentAt > 1000) {
      hudKey = key;
      hudSentAt = now();
      hudSet(true, hx, hy, ty);
    }
  }

  function piece(name, x, y, w, h, alpha, flip) {
    var p = P[name];
    if (!p || !atlasReady) return;
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    if (flip) {
      ctx.translate(x + w, y);
      ctx.scale(-1, 1);
      ctx.drawImage(atlas, p[0], p[1], p[2], p[3], 0, 0, w, h);
    } else {
      ctx.drawImage(atlas, p[0], p[1], p[2], p[3], x, y, w, h);
    }
    ctx.restore();
  }
  function rect(sx, sy, sw, sh, x, y, w, h, alpha) {
    if (!atlasReady) return;
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.drawImage(atlas, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }
  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fit(text, max, size) {
    ctx.font = 'bold ' + size + 'px ' + FONT;
    if (ctx.measureText(text).width <= max - 4) return text;
    var cut = text.length;
    while (cut > 1 && ctx.measureText(text.substr(0, cut) + '..').width > max - 4) cut--;
    return text.substr(0, cut) + '..';
  }
  function label(text, x, y, w, h, size, color, glow) {
    ctx.save();
    ctx.font = 'bold ' + size + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    var t = fit(text, w, size);
    var cxp = x + w / 2, cyp = y + h / 2 + 1;
    if (glow !== false) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = glow || 'rgba(46,16,0,0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(t, cxp, cyp);
    }
    ctx.fillStyle = color;
    ctx.fillText(t, cxp, cyp);
    ctx.restore();
  }

  function hit(x, y, w, h, kind, arg, tip) { hits.push({ x: x, y: y, w: w, h: h, kind: kind, arg: arg, tip: tip }); }

  function draw(g) {
    var s = g.s, k = g.k, dpr = window.devicePixelRatio || 1;
    var left = -8, top = -TOP - 70, right = g.wd + 4, bot = (collapsed ? 3 : BAR_H) + 4;
    var cssW = (right - left) * s * k, cssH = (bot - top) * s * k;
    var ox = g.r.left + (g.hx + 0) * k + left * s * k, oy = g.r.top + (g.hy + g.panelY) * k + top * s * k;
    root.style.left = Math.round(ox) + 'px';
    root.style.top = Math.round(oy) + 'px';
    root.style.width = Math.ceil(cssW) + 'px';
    root.style.height = Math.ceil(cssH) + 'px';
    var igBar = null;
    if (igOn()) {
      igInit();
      var BL = igCanvas(2, (right - left) * s, (bot - top) * s);
      cv.style.display = 'none';
      ctx = BL.g;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, BL.w, BL.h);
      ctx.setTransform(s, 0, 0, s, -left * s, -top * s);
      igBar = { x: left * s, y: g.panelY + top * s };
    } else {
      cv.style.display = '';
      ctx = cv.getContext('2d');
      var W = Math.ceil(cssW * dpr), H = Math.ceil(cssH * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      cv.style.width = Math.ceil(cssW) + 'px';
      cv.style.height = Math.ceil(cssH) + 'px';
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var u = s * k * dpr;
      ctx.setTransform(u, 0, 0, u, -left * u, -top * u);
    }
    hits = [];
    g.origin = { ox: ox, oy: oy, left: left, top: top, u: s * k };
    var lp = g.lp;

    piece('PLANK', 36, -36, 210, 48);
    label('مزرعة ' + st.ownerName, 68, -30, 168, 24, 15, '#fff');
    hit(36, -36, 210, 48, 'none');
    for (var i = 0; i < 4; i++) {
      var tw = i === 0 ? 56 : 53, th = i === 0 ? 37 : 34, ty = i === 0 ? -37 : -34;
      piece(TABS[i], 258 + i * 56, ty, tw, th, hover && hover.kind === 'tab' && hover.arg === i ? 0.85 : 1);
      hit(258 + i * 56, ty, tw, th, 'tab', i, TAB_TIPS[i]);
    }
    var sx = lp - 56 - 4 - 168;
    if (sx > TABS_END) {
      piece('SEARCH', sx, -37, 168, 36);
      hit(sx, -37, 168, 36, 'search');
      var focused = document.activeElement === search;
      if (!focused && !st.search) label('دوّر على صاحبك', sx + 10, -31, 124, 24, 14, '#E8D2A4', false);
      search.style.display = '';
      search.style.left = Math.round((sx + 10 - left) * s * k) + 'px';
      search.style.top = Math.round((-31 - top) * s * k) + 'px';
      search.style.width = Math.round(124 * s * k) + 'px';
      search.style.height = Math.round(24 * s * k) + 'px';
      search.style.fontSize = Math.max(9, Math.round(14 * s * k)) + 'px';
    } else {
      search.style.display = 'none';
    }
    piece(collapsed ? 'CHEV_UP' : 'CHEV_DOWN', lp - 56, -36, 52, 35);
    hit(lp - 56, -36, 52, 35, 'chev', 0, 'صغّر / كبّر');

    ctx.save();
    rrect(lp + 6, -36, RIGHT_W, 34, 7);
    ctx.fillStyle = '#4E2E10';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#2E1708';
    ctx.stroke();
    ctx.restore();
    for (i = 0; i < ICONS.length; i++) {
      var ip = P[ICONS[i]], iw = ip[2] * 1.35, ih = ip[3] * 1.35;
      var ix = lp + 6 + Math.round(18 + i * ((RIGHT_W - 36) / 6) - iw / 2), iy = -36 + Math.round(17 - ih / 2);
      piece(ICONS[i], ix, iy, iw, ih, hover && hover.kind === 'icon' && hover.arg === i ? 0.75 : 1);
      hit(ix - 4, -36, iw + 8, 34, 'icon', i, ICON_TIPS[i]);
      if (i === 0) g.soundIcon = { x: ix + iw / 2 };
    }

    if (!collapsed) {
      body(lp);
      piece('RPANEL', lp + 6, 0, RIGHT_W, BAR_H);
      hit(0, 0, lp, BAR_H, 'none');
      hit(lp + 6, 0, RIGHT_W, BAR_H, 'none');
      var pulse = now() - pulseAt < 240 ? 1 + 0.2 * Math.sin(Math.PI * (now() - pulseAt) / 240) : 1;
      if (pulse > 1) dirty = true;
      for (i = 0; i < TOOLS.length; i++) {
        var tx = lp + 6 + 10 + (i % 4) * 54, tyy = 6 + Math.floor(i / 4) * 54;
        var ps = i === 4 ? pulse : 1;
        piece(TOOLS[i], tx - 23.5 * (ps - 1), tyy - 25 * (ps - 1), 47 * ps, 50 * ps, hover && hover.kind === 'tool' && hover.arg === i ? 0.8 : 1);
        hit(tx, tyy, 47, 50, 'tool', i, TOOL_TIPS[i]);
      }
      slots(g);
    }
    piece('HOUSE', -4, -46, 62, 57);
    hit(-4, -46, 62, 57, 'home', 0, 'مزرعتي');
    if (igBar) igShow(2, igBar.x, igBar.y, true);
  }

  function body(lp) {
    if (!atlasReady) return;
    var left = 40, right = 39, mid = 576 - left - right, sy = BAR_H / 89;
    rect(0, 0, left, 89, 0, 0, left, BAR_H);
    var x = left;
    while (x < lp - right) {
      var w = Math.min(mid, lp - right - x);
      rect(left, 0, w, 89, x, 0, w + 0.6, BAR_H);
      x += w;
    }
    rect(576 - right, 0, right, 89, lp - right, 0, right, BAR_H);
  }

  function slots(g) {
    var lp = g.lp;
    st.perPage = Math.max(1, Math.floor((lp - SLOT_X - 46) / SLOT_STEP));
    var needle = (st.search || '').toLowerCase();
    st.shown = st.list.filter(function (it) { return !needle || it.nm.toLowerCase().indexOf(needle) >= 0; });
    var pages = Math.max(1, Math.ceil(st.shown.length / st.perPage));
    if (st.page >= pages) st.page = pages - 1;
    if (st.page < 0) st.page = 0;
    var info = st.state === 0 ? 'بيحمّل المزارع...' : st.state === 2 ? 'مش قادر يجيب المزارع دلوقتي.' :
      (st.shown.length === 0 && needle ? 'مفيش اسم كده.' : '');
    if (info) label(info, SLOT_X, 46, lp - SLOT_X - 46, 24, 15, '#fff');
    var x0 = SLOT_X + Math.floor((lp - SLOT_X - 46 - st.perPage * SLOT_STEP + (SLOT_STEP - 80)) / 2);
    var n = 0;
    for (var i = st.page * st.perPage; st.state === 1 && i < st.shown.length && i < (st.page + 1) * st.perPage; i++) {
      slot(st.shown[i], x0 + n * SLOT_STEP);
      n++;
    }
    if (st.state === 1 && !needle && st.page === pages - 1) {
      for (; n < st.perPage; n++) piece('FRAME', x0 + n * SLOT_STEP, 21, 80, 92, 0.38);
    }
    nav(0, 8, 66, st.page > 0, 212, 236, false);
    nav(1, 8, 24, st.page > 0, 165, 189, false);
    nav(2, lp - 8 - 30, 24, st.page < pages - 1, 165, 189, true);
    nav(3, lp - 8 - 30, 66, st.page < pages - 1, 212, 236, true);
  }

  function nav(i, x, y, on, a, b, flip) {
    if (!atlasReady) return;
    ctx.save();
    ctx.globalAlpha = on ? 1 : 0.7;
    if (flip) {
      ctx.translate(x + 30, y);
      ctx.scale(-1, 1);
      ctx.drawImage(atlas, on ? a : b, 171, on ? 22 : 21, 22, 0, 0, 30, 30);
    } else {
      ctx.drawImage(atlas, on ? a : b, 171, on ? 22 : 21, 22, x, y, 30, 30);
    }
    ctx.restore();
    if (on) hit(x, y, 30, 30, 'nav', i);
  }

  function slot(it, x) {
    label(it.nm, x - 4, 1, 88, 19, 13, '#fff');
    piece(it.fl === st.cur ? 'FRAME_ON' : 'FRAME', x, 21, 80, 92);
    ctx.save();
    rrect(x + 7, 28, 66, 78, 7);
    ctx.clip();
    var img = face(it);
    if (img && img.complete && img.naturalWidth > 0) {
      var sc = Math.min(1.7, 62 / Math.max(img.naturalWidth, 30));
      ctx.drawImage(img, x + 7 + Math.round((66 - img.naturalWidth * sc) / 2), 28 + 3, img.naturalWidth * sc, img.naturalHeight * sc);
    } else {
      piece('FACE', x + 7, 38, 66, 66);
    }
    ctx.restore();
    star(x + 78, 36, it.lv);
    hit(x, 0, 80, 113, 'slot', it);
  }

  function star(cx, cy, lv) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (var i = 0; i <= 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 === 0 ? 15 : 7.6;
      if (i === 0) ctx.moveTo(r * Math.cos(a), r * Math.sin(a)); else ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    var gr = ctx.createLinearGradient(0, -15, 0, 15);
    gr.addColorStop(0, '#FFEE7A');
    gr.addColorStop(1, '#F5A623');
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowOffsetY = 1;
    ctx.shadowBlur = 2;
    ctx.fillStyle = gr;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#B4690A';
    ctx.stroke();
    ctx.font = 'bold ' + (lv >= 100 ? 8 : lv >= 10 ? 10 : 11) + 'px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#8B4A10';
    ctx.strokeText(String(lv), 0, 1);
    ctx.fillStyle = '#fff';
    ctx.fillText(String(lv), 0, 1);
    ctx.restore();
  }

  function face(it) {
    var key = it.id + '_' + it.ip;
    var img = faces[key];
    if (img) return img;
    if (faceCount >= 150) { faces = {}; faceCount = 0; }
    img = new Image();
    img.onload = function () { dirty = true; };
    img.onerror = function () { img.failed = true; };
    var host = (str(8) || '').replace(/^[a-z]+:\/\//i, '').split('/')[0];
    img.src = (host ? 'https://' + host : '') + '/cp/av/v2/' + encodeURIComponent(it.id) + '?instance=' + encodeURIComponent(str(5)) +
      '&ip=' + encodeURIComponent(it.ip) + '&g=' + it.g;
    faces[key] = img;
    faceCount++;
    return img;
  }

  function requestFriends() {
    if (!st) return;
    var gen = st.gen, wait = GAP_MS - (now() - lastFriendsAt);
    if (wait > 0) { setTimeout(function () { if (st && st.gen === gen) requestFriends(); }, wait + 20); return; }
    lastFriendsAt = now();
    if (!send('farmfriends', {})) setTimeout(function () { if (st && st.gen === gen) requestFriends(); }, 1200);
  }

  handlers.farmfriends = function (o) {
    if (!st) return;
    if (o.errorCode != null || o.fail != null || !o.list) {
      st.tries++;
      if (o.errorCode === 'NOT_FARM' || st.tries > 4) { st.state = 2; dirty = true; return; }
      var gen = st.gen;
      setTimeout(function () { if (st && st.gen === gen) requestFriends(); }, 2000);
      return;
    }
    if (o.cur != null && st.roomId && String(o.cur) !== st.roomId) { requestFriends(); return; }
    st.list = [];
    for (var i = 0; i < o.list.length && i < 200; i++) {
      var it = o.list[i];
      if (it && it.id != null && (it.fl | 0) > 0) {
        st.list.push({ id: String(it.id), nm: clean(it.nm), fl: it.fl | 0, lv: Math.max(1, it.lv | 0), g: it.g === 'f' ? 'f' : 'm',
          ip: String(it.ip == null ? '0' : it.ip) });
      }
    }
    st.mine = o.mine | 0;
    st.cur = o.cur | 0;
    st.state = 1;
    st.tries = 0;
    dirty = true;
  };

  function requestLevel() {
    if (!st) return;
    var gen = st.gen, wait = GAP_MS - (now() - lastLevelAt);
    if (wait > 0) { setTimeout(function () { if (st && st.gen === gen) requestLevel(); }, wait + 20); return; }
    lastLevelAt = now();
    if (!send('farmlevel', {})) setTimeout(function () { if (st && st.gen === gen) requestLevel(); }, 1200);
  }

  handlers.farmlevel = function (o) {
    if (!st) return;
    if (o.errorCode != null || o.lv == null) {
      st.levelTries++;
      var gen = st.gen;
      if (st.lv === 0 && st.levelTries <= 4) setTimeout(function () { if (st && st.gen === gen) requestLevel(); }, 2000);
      return;
    }
    var lv = o.lv | 0, cur = Number(o.cur) || 0, need = Number(o.need) || 0, max = o.max === true, up = o.up === true;
    st.lv = lv;
    var text = max ? 'MAX' : cur + '/' + need;
    var tip = max ? 'لفل المزرعة ' + lv + ' (آخر لفل)' : 'لفل المزرعة ' + lv + ' - ' + cur + ' / ' + need + ' XP';
    levelSet(lv, text, max ? 1 : (need > 0 ? Math.max(0, Math.min(1, cur / need)) : 0), 1 | (up ? 2 : 0), tip);
    if (up) gameTip('مبروك! مزرعتك وصلت لفل ' + lv);
  };

  function go(fl, id) {
    if (now() - clickAt < 1500) return;
    clickAt = now();
    send('usehousedoor', { flatID: String(fl), avatarID: String(id), password: '' });
  }

  function click(h) {
    if (!st || !h) return;
    if (h.kind === 'slot') {
      if (h.arg.fl === st.cur) { gameTip('إنت في المزرعة دي دلوقتي.'); return; }
      go(h.arg.fl, h.arg.id);
    } else if (h.kind === 'home') {
      if (st.state === 0) gameTip('استنى ثانية...');
      else if (st.mine <= 0) gameTip('معندكش المزرعة دي. تقدر تشتريها من محل العقارات.');
      else if (st.mine === st.cur) gameTip('إنت في مزرعتك.');
      else go(st.mine, st.me);
    } else if (h.kind === 'tab') {
      if (h.arg > 0) gameTip('قريباً');
    } else if (h.kind === 'chev') {
      collapsed = !collapsed;
      closeBubble();
      hudKey = '';
      dirty = true;
    } else if (h.kind === 'nav') {
      var pages = Math.max(1, Math.ceil(st.shown.length / st.perPage));
      if (h.arg === 0) st.page = 0;
      else if (h.arg === 1) st.page = Math.max(0, st.page - 1);
      else if (h.arg === 2) st.page = Math.min(pages - 1, st.page + 1);
      else st.page = pages - 1;
      dirty = true;
    } else if (h.kind === 'icon') {
      if (h.arg === 0) toggleBubble();
      else if (h.arg === 2) act(5);
      else if (h.arg === 3) act(6);
      else if (h.arg === 4) screenshot();
      else if (h.arg === 5) act(3);
      else if (h.arg === 6) act(4);
      else gameTip('قريباً');
    } else if (h.kind === 'pok') {
      plowOk();
    } else if (h.kind === 'pcancel') {
      if (!plowWaiting()) plowStop();
    } else if (h.kind === 'fcancel') {
      fertStop();
    } else if (h.kind === 'ccancel') {
      ckStop();
    } else if (h.kind === 'mcancel') {
      if (!moveWaiting()) moveStop();
    } else if (h.kind === 'count') {
      barnOpen();
    } else if (h.kind === 'quest') {
      questOpen();
    } else if (h.kind === 'daily') {
      questOpen('daily');
    } else if (h.kind === 'trade') {
      tradeOpen();
    } else if (h.kind === 'truck') {
      truckOpen();
    } else if (h.kind === 'bag') {
      bagTap(h.arg);
    } else if (h.kind === 'pan') {
      panelClick(h.arg, !!h.shift);
    } else if (h.kind === 'tool') {
      if (h.arg === 0) { modesOff(); return; }
      if (h.arg === 1) plowStart(1);
      else if (h.arg === 2) moveStart();
      else if (h.arg === 3) plowStart(2);
      else if (h.arg === 4) barnOpen();
      else if (h.arg === 5) shopOpen('aids', 0);
      else if (h.arg === 6) act(1);
      else if (h.arg === 7) achOpen();
      else gameTip('قريباً');
    } else if (h.kind === 'search') {
      search.focus();
    } else if (h.kind === 'music') {
      sound.setMusic(!sound.music);
      drawBubble();
    } else if (h.kind === 'sfx') {
      sound.setSfx(!sound.sfx);
      drawBubble();
    }
  }

  function screenshot() {
    var c = gameCanvas();
    if (!c) return;
    requestAnimationFrame(function () {
      try {
        c.toBlob(function (b) {
          if (!b) { gameTip('مش قادر ياخد صورة دلوقتي.'); return; }
          var a = document.createElement('a');
          a.href = URL.createObjectURL(b);
          a.download = 'marhab-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.png';
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
        }, 'image/png');
      } catch (x) { gameTip('مش قادر ياخد صورة دلوقتي.'); }
    });
  }

  var sound = {
    music: true, sfx: true, wrapped: false,
    load: function () {
      try { this.music = localStorage.getItem('marhabSound.music') !== '0'; this.sfx = localStorage.getItem('marhabSound.sfx') !== '0'; } catch (x) {}
    },
    wrap: function () {
      var W = window.__limeWA;
      if (!W || this.wrapped || typeof W.start !== 'function') return;
      var orig = W.start, self = this;
      W.start = function (id, loops, off) {
        var r = orig.apply(this, arguments);
        try { self.applyClip(W.clips[id]); } catch (x) {}
        return r;
      };
      this.wrapped = true;
    },
    isMusic: function (c) { return c && (c.loops | 0) >= 1000; },
    want: function (c) {
      if (!st) return null;
      return this.isMusic(c) ? (this.music ? null : 0) : (this.sfx ? null : 0);
    },
    applyClip: function (c) {
      if (!c || !c.g) return;
      var w = this.want(c);
      if (w === 0) { if (c.__farmGain == null) c.__farmGain = c.gain; c.g.gain.value = 0; }
      else if (c.__farmGain != null) { c.g.gain.value = c.gain; c.__farmGain = null; }
    },
    applyAll: function () {
      var W = window.__limeWA;
      if (!W || !W.clips) return;
      for (var id in W.clips) { if (Object.prototype.hasOwnProperty.call(W.clips, id)) this.applyClip(W.clips[id]); }
    },
    enter: function () { this.load(); this.wrap(); this.applyAll(); },
    leave: function () { this.applyAll(); },
    setMusic: function (v) { this.music = v; try { localStorage.setItem('marhabSound.music', v ? '1' : '0'); } catch (x) {} this.applyAll(); },
    setSfx: function (v) { this.sfx = v; try { localStorage.setItem('marhabSound.sfx', v ? '1' : '0'); } catch (x) {} this.applyAll(); }
  };

  function toggleBubble() {
    if (bubble) { closeBubble(); return; }
    bubble = document.createElement('canvas');
    bubble.style.cssText = 'position:absolute;pointer-events:none;';
    root.appendChild(bubble);
    drawBubble();
  }
  function closeBubble() {
    if (bubble && bubble.parentNode) bubble.parentNode.removeChild(bubble);
    bubble = null;
  }
  function drawBubble() {
    if (!bubble || !geo || !geo.soundIcon) return;
    var g = geo, u = g.origin.u, dpr = window.devicePixelRatio || 1;
    var bx = g.soundIcon.x - 50, by = -36 - 64;
    bubble.style.left = Math.round((bx - 2 - g.origin.left) * u) + 'px';
    bubble.style.top = Math.round((by - 2 - g.origin.top) * u) + 'px';
    bubble.style.width = Math.round(104 * u) + 'px';
    bubble.style.height = Math.round(64 * u) + 'px';
    bubble.width = Math.ceil(104 * u * dpr);
    bubble.height = Math.ceil(64 * u * dpr);
    var c = bubble.getContext('2d');
    var save = ctx;
    ctx = c;
    c.setTransform(u * dpr, 0, 0, u * dpr, 2 * u * dpr, 2 * u * dpr);
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.4)';
    c.shadowOffsetY = 2;
    c.shadowBlur = 4;
    rrect(0, 0, 100, 50, 8);
    c.fillStyle = 'rgba(78,46,16,0.97)';
    c.fill();
    c.restore();
    c.lineWidth = 2;
    c.strokeStyle = '#F1D9A0';
    rrect(0, 0, 100, 50, 8);
    c.stroke();
    c.beginPath();
    c.moveTo(41, 49); c.lineTo(50, 59); c.lineTo(59, 49); c.closePath();
    c.fillStyle = 'rgba(78,46,16,0.97)';
    c.fill();
    c.beginPath();
    c.moveTo(41, 50); c.lineTo(50, 59); c.lineTo(59, 50);
    c.stroke();
    var m = P[sound.music ? 'S_MUSIC_ON' : 'S_MUSIC_OFF'], f = P[sound.sfx ? 'S_SFX_ON' : 'S_SFX_OFF'];
    piece(sound.music ? 'S_MUSIC_ON' : 'S_MUSIC_OFF', 8 + (38 - m[2] * 1.45) / 2, 6 + (38 - m[3] * 1.45) / 2, m[2] * 1.45, m[3] * 1.45);
    piece(sound.sfx ? 'S_SFX_ON' : 'S_SFX_OFF', 54 + (38 - f[2] * 1.45) / 2, 6 + (38 - f[3] * 1.45) / 2, f[2] * 1.45, f[3] * 1.45);
    ctx = save;
    g.bubble = { x: bx, y: by };
  }

  function showTip(text, px, py) {
    if (!tipEl) {
      tipEl = document.createElement('div');
      tipEl.style.cssText = 'position:fixed;z-index:30;pointer-events:none;background:rgba(30,20,10,0.92);color:#fff;' +
        'border:1px solid #F1D9A0;border-radius:6px;padding:3px 9px;font:bold 13px ' + FONT + ';white-space:nowrap;direction:rtl;';
      document.body.appendChild(tipEl);
    }
    tipEl.textContent = text;
    tipEl.style.display = '';
    tipEl.style.left = Math.round(px + 12) + 'px';
    tipEl.style.top = Math.round(py - 30) + 'px';
  }
  function hideTip() { if (tipEl) tipEl.style.display = 'none'; }

  function find(px, py) {
    if (!st) return null;
    if (wasmPanelAt(px, py)) return null;
    var h = panelFind(px, py) || hudFind(px, py) || barFind(px, py);
    if (h) return h;
    if (rainOn() && inGame(px, py)) return { kind: 'none' };
    return bagFind(px, py);
  }

  function barFind(px, py) {
    if (!st || !geo || !geo.origin) return null;
    var o = geo.origin, u = o.u;
    var bx = (px - o.ox) / u + o.left, by = (py - o.oy) / u + o.top;
    if (bubble && geo.bubble) {
      var lx = bx - geo.bubble.x, ly = by - geo.bubble.y;
      if (lx >= 8 && lx < 46 && ly >= 6 && ly < 44) return { kind: 'music', tip: 'مزيكا المزرعة' };
      if (lx >= 54 && lx < 92 && ly >= 6 && ly < 44) return { kind: 'sfx', tip: 'أصوات اللعبة' };
      if (lx >= 0 && lx < 100 && ly >= 0 && ly < 59) return { kind: 'none' };
    }
    for (var i = hits.length - 1; i >= 0; i--) {
      var h = hits[i];
      if (bx >= h.x && bx < h.x + h.w && by >= h.y && by < h.y + h.h) return h;
    }
    return null;
  }

  var downHit = null, panDrag = null;
  function onDown(e) {
    var t = e.touches ? e.touches[0] : e;
    if (!t) return;
    lastPtr.x = t.clientX;
    lastPtr.y = t.clientY;
    lastPtr.mouse = e.pointerType === 'mouse';
    var h = find(t.clientX, t.clientY);
    if (!h) { downHit = null; return; }
    if (e.target === search) return;
    downHit = h;
    if (h.kind === 'pdrag' && pan) panDrag = { x: t.clientX, y: t.clientY, ox: pan.ox, oy: pan.oy };
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
  }
  function onUp(e) {
    var t = e.changedTouches ? e.changedTouches[0] : e;
    panDrag = null;
    if (!t) return;
    var h = find(t.clientX, t.clientY);
    if (!h) { downHit = null; return; }
    if (e.target === search) return;
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
    panDrag = null;
    if (downHit && h.kind === downHit.kind && h.arg === downHit.arg) {
      h.shift = e.shiftKey;
      if (h.kind !== 'search' && document.activeElement === search) search.blur();
      click(h);
    }
    downHit = null;
  }
  function onMove(e) {
    lastPtr.x = e.clientX;
    lastPtr.y = e.clientY;
    lastPtr.mouse = e.pointerType === 'mouse';
    if (panDrag && pan) {
      pan.ox = panDrag.ox + e.clientX - panDrag.x;
      pan.oy = panDrag.oy + e.clientY - panDrag.y;
      pan.dirty = true;
      e.stopImmediatePropagation();
      return;
    }
    var h = find(e.clientX, e.clientY);
    if (pan) {
      var pid = h && h.kind === 'pan' ? h.arg : null;
      if (pid !== pan.hover) { pan.hover = pid; pan.dirty = true; }
    }
    var key = h ? h.kind + ':' + (h.arg && h.arg.id ? h.arg.id : h.arg) : '';
    var prev = hover ? hover.kind + ':' + (hover.arg && hover.arg.id ? hover.arg.id : hover.arg) : '';
    if (key !== prev) { hover = h; dirty = true; }
    if (h && h.tip) showTip(h.tip, e.clientX, e.clientY); else hideTip();
    if (h && h.kind !== 'none') { document.body.style.cursor = 'pointer'; } else if (document.body.style.cursor === 'pointer') document.body.style.cursor = '';
    if (h) e.stopImmediatePropagation();
    var tile = !h && lastPtr.mouse && (pl || fe || mv) ? plowTileAt(e.clientX, e.clientY) : null;
    if (pl) pl.hover = tile;
    if (fe) fe.hover = tile;
    if (mv) mv.hover = tile;
  }
  window.addEventListener('keydown', function (e) {
    if (!(e.key === 'Escape' || e.keyCode === 27)) return;
    if (pl && !plowWaiting()) plowStop();
    else if (fe) fertStop();
    else if (ck) ckStop();
    else if (mv && !moveWaiting()) { if (mv.held) movePutBack(); else moveStop(); }
  }, true);
  function onWheel(e) {
    if (!pan || pan.kind !== 'shop' || !panelFind(e.clientX, e.clientY)) return;
    var p = pan, items = shopItems(p);
    var pgs = Math.max(1, Math.ceil(items.length / 8)), to = Math.max(0, Math.min(pgs - 1, p.pg + (e.deltaY > 0 ? 1 : -1)));
    if (to !== p.pg) { p.pg = to; p.dirty = true; }
  }
  window.addEventListener('wheel', onWheel, { capture: true, passive: true });
  function swallow(e) {
    var t = e.touches ? e.touches[0] : (e.changedTouches ? e.changedTouches[0] : e);
    if (t && find(t.clientX, t.clientY) && e.target !== search) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
  }
  window.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointerup', onUp, true);
  window.addEventListener('pointermove', onMove, true);
  ['mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'wheel'].forEach(function (n) {
    window.addEventListener(n, swallow, { capture: true, passive: false });
  });

  function plowStart(mode) {
    var again = !!pl && pl.mode === mode;
    if (plowWaiting()) return;
    if (pl) plowStop();
    if (again || !st) return;
    if (!st.owner || st.owner !== st.me) {
      gameTip(mode === 2 ? 'شيل الحاجات في مزرعتك بس.' : 'الحرث في مزرعتك بس.');
      return;
    }
    if (fertWaiting() || moveWaiting()) return;
    fertStop();
    moveStop();
    closeBubble();
    plSes++;
    pl = { mode: mode, list: [], price: 10, count: 0, max: -1, credit: 0, busy: false, sentAt: 0, note: null,
      fit: null, fw: 0, fh: 0, plots: [], pieces: [], ids: null, busyIds: null, hover: null, bar: null };
    tapSync();
    plowSend({ info: true, grid: 1 });
  }

  function plowStop() {
    if (!pl) return;
    pl = null;
    plSes++;
    tapSync();
    hideTip();
  }

  function plowWaiting() { return !!pl && pl.busy && now() - pl.sentAt < 10000; }

  function plowSay(t) { gameTip(t); if (pl) pl.note = t; }

  function plowSend(data) {
    plSeq++;
    data.seq = plSeq;
    plowRequest(data, plSes);
  }

  function plowRequest(data, ses) {
    if (!pl || ses !== plSes) return;
    var wait = Math.max(PLOW_GAP_MS - (now() - plLastSend), readyIn('farmplow') > 0 ? readyIn('farmplow') + 40 : 0);
    if (wait > 0) { setTimeout(function () { plowRequest(data, ses); }, Math.max(300, wait)); return; }
    plLastSend = now();
    if (!send('farmplow', data)) setTimeout(function () { plowRequest(data, ses); }, 1200);
  }

  function plowNums(o) {
    if (o.price != null) { pl.price = o.price | 0; pl.count = o.count | 0; pl.max = o.max | 0; }
    if (o.free != null) pl.credit = o.free | 0;
    if (typeof o.fit === 'string' && (o.fw | 0) > 0 && (o.fh | 0) > 0 && o.fit.length === (o.fw | 0) * (o.fh | 0)) {
      pl.fit = o.fit;
      pl.fw = o.fw | 0;
      pl.fh = o.fh | 0;
    }
    if (o.plots && o.plots.length != null) {
      pl.plots = [];
      for (var i = 0; i < o.plots.length && i < 400; i++) {
        var p = o.plots[i];
        if (p && Number(p.id) > 0) {
          pl.plots.push({ id: Number(p.id), x: p.x | 0, z: p.z | 0, w: Math.max(1, p.w | 0), d: Math.max(1, p.d | 0), crop: p.crop === true });
        }
      }
    }
    // X (migration 108): كل اللي يتشال (ids)، والحيوانات والآلات الشغالة (busy)، وأماكن الحاجات اللي مش حتت أرض (pieces).
    if (o.ids && o.ids.length != null) {
      pl.ids = {};
      for (i = 0; i < o.ids.length; i++) pl.ids[String(Number(o.ids[i]))] = true;
      pl.busyIds = {};
      var bz = o.busy || [];
      for (i = 0; i < bz.length; i++) pl.busyIds[String(Number(bz[i]))] = true;
    }
    if (o.pieces && o.pieces.length != null) {
      pl.pieces = [];
      for (i = 0; i < o.pieces.length && i < 400; i++) {
        var q = o.pieces[i];
        if (q && Number(q.id) > 0) {
          pl.pieces.push({ id: Number(q.id), x: q.x | 0, z: q.z | 0, w: Math.max(1, q.w | 0), d: Math.max(1, q.d | 0), crop: false,
            kind: String(q.kind || 'item') });
        }
      }
    }
  }

  handlers.farmplow = function (o) {
    if (!o) return;
    var seq = o.seq != null ? o.seq | 0 : plSeq;
    var mine = !!pl && seq === plSeq;
    if (o.ok === true) {
      if (!mine) return;
    } else if (!mine) {
      if (pl && o.fail == null && o.errorCode == null && o.price != null) plowNums(o);
      return;
    }
    pl.busy = false;
    plowNums(o);
    if (o.ok === true) {
      if (pl.mode === 2) {
        gameTip('اتشالت ' + (o.removed | 0) + ' حاجة' + ((o.stored | 0) > 0 ? ' (' + (o.stored | 0) + ' في مخزن المزرعة، ترجّعها من الإيديت)' : '') +
          ((o.back | 0) > 0 ? ' (' + (o.back | 0) + ' رجعت المخزن)' : '') + (pl.credit > 0 ? '. عندك ' + pl.credit + ' حتة تحرثها ببلاش.' : '.'));
      } else {
        var placed = o.placed | 0, paid = o.paid | 0;
        gameTip(paid === 0 ? 'اتحرثت ' + placed + ' حتة ببلاش.' : 'اتحرثت ' + placed + ' حتة (' + (placed > paid ? placed - paid + ' ببلاش، ' : '') +
          '−' + Number(o.cost) + ' جوهرة' + ((o.xp | 0) > 0 ? '، +' + (o.xp | 0) + ' XP' : '') + ')');
      }
      plowStop();
      return;
    }
    if (o.errorCode === 'FLOOD' || o.errorCode === 'EXTENSION_IDLE') { plowSay('استنى ثانية ودوس ✓ تاني.'); return; }
    if (o.errorCode != null) { plowStop(); return; }
    if (o.fail === 'NOT_FARM') { gameTip('ده في المزرعة بس.'); plowStop(); return; }
    if (o.fail === 'NO_BALANCE') plowSay('جواهرك مش كفاية.');
    else if (o.fail === 'PLOT_LIMIT') plowSay('أقصى عدد في لفلك ' + pl.max + ' حتة، وعندك ' + pl.count + '. علّي لفلك عشان تحرث أكتر.');
    else if (o.fail === 'BAD_PLACE' && o.reason === 'design') plowSay('فيه قطعة في المزرعة مكانها مش مظبوط. اخرج وادخل المزرعة تاني وجرّب.');
    else if (o.fail === 'CANT_REMOVE' && o.reason === 'redraw') {
      plowSay('المزرعة اتحدثت، جرّب تاني.');
      pl.list = [];
      plowSend({ info: true, grid: 1 });
    } else if (o.fail === 'BAD_PLACE' || o.fail === 'CANT_REMOVE') {
      var bad = o.bad || [];
      for (var i = 0; i < bad.length; i++) {
        var b = bad[i] | 0;
        if (b >= 0 && b < pl.list.length) pl.list[b].bad = true;
      }
      if (o.fail === 'CANT_REMOVE' && o.busy && o.busy.length > 0) plowSay('فيه حاجات شغالة (الأحمر): استنى لما تخلص وخد إنتاجها الأول.');
      else if (o.fail === 'CANT_REMOVE') plowSay('فيه حاجات متتشالش (الأحمر). دوس عليها تشيل العلامة.');
      else if (o.reason === 'limit') plowSay('المزرعة اتملت (200 قطعة بالكتير مع العفش). الأحمر مش هيتحرث.');
      else plowSay('فيه أماكن مينفعش تتحرث (الأحمر). دوس عليها تشيلها.');
    }
  };

  function plowOk() {
    if (!pl || pl.busy || pl.list.length === 0 || pl.max < 0) return;
    for (var i = 0; i < pl.list.length; i++) if (pl.list[i].bad) return;
    var list = [];
    for (i = 0; i < pl.list.length; i++) {
      if (pl.mode === 2) list.push(pl.list[i].id);
      else { list.push(pl.list[i].x); list.push(pl.list[i].z); }
    }
    pl.busy = true;
    pl.sentAt = now();
    pl.note = null;
    plowSend(pl.mode === 2 ? { remove: list } : { plots: list });
  }

  function plowAt(x, z) {
    for (var i = 0; i < pl.list.length; i++) {
      var it = pl.list[i];
      if (x >= it.x && x < it.x + it.w && z >= it.z && z < it.z + it.d) return i;
    }
    return -1;
  }

  // X: اللي يتشال في الخانة دي، أو اللي صورته طالعة فوقها: الصورة بتطلع لفوق على الشاشة، يعني لخانات x و z أكبر، فالشجرة اللي
  // خانتها واحدة بتتمسك من ورقها كمان (لحد 7 خانات لقطع الخريطة، 4 للحيوانات، 2 للعفش). الأقرب لخانتها هو اللي بيكسب.
  function xTarget(x, z) {
    var best = null, bestT = 99;
    var test = function (p, up) {
      for (var t = 0; t <= up && t < bestT; t++) {
        var cx = x - t, cz = z - t;
        if (cx >= p.x && cx < p.x + p.w && cz >= p.z && cz < p.z + p.d) { best = p; bestT = t; return; }
      }
    };
    for (var i = 0; i < pl.plots.length; i++) test(pl.plots[i], 0);
    for (i = 0; i < pl.pieces.length; i++) {
      var p = pl.pieces[i];
      test(p, p.kind === 'map' ? 7 : p.kind === 'animal' ? 4 : 2);
    }
    if (best && pl.ids && !pl.ids[String(best.id)]) return null;
    return best;
  }

  function xMarked(id) {
    for (var i = 0; i < pl.list.length; i++) if (pl.list[i].id === id) return i;
    return -1;
  }

  function plowFree(x, z, skip) {
    if (!pl.fit || x < 0 || z < 0 || x >= pl.fw || z >= pl.fh || pl.fit.charCodeAt(z * pl.fw + x) !== 49) return false;
    for (var i = 0; i < pl.list.length; i++) {
      if (i !== skip && Math.abs(pl.list[i].x - x) < 2 && Math.abs(pl.list[i].z - z) < 2) return false;
    }
    return true;
  }

  function plowTap(x, z) {
    if (!pl || pl.busy || isNaN(x) || isNaN(z)) return;
    pl.note = null;
    var e = pl.mode === 2 ? xTarget(x, z) : null;
    var hit = e ? xMarked(e.id) : plowAt(x, z);
    if (hit >= 0) { pl.list.splice(hit, 1); return; }
    if (pl.max < 0 || pl.mode === 2 && !pl.ids) { plowSay('استنى ثانية...'); return; }
    if (pl.mode === 2) {
      if (!e) plowSay('دوس على حاجة في مزرعتك عشان تشيلها.');
      else if (pl.busyIds && pl.busyIds[String(e.id)]) plowSay('دي شغالة: استنى لما تخلص وخد إنتاجها الأول.');
      else if (pl.list.length >= REMOVE_BATCH) plowSay('أكد الحاجات دي الأول.');
      else pl.list.push({ id: e.id, x: e.x, z: e.z, w: e.w, d: e.d, crop: e.crop, kind: e.kind || 'plot', bad: false });
    } else if (pl.count + pl.list.length >= pl.max) {
      plowSay('أقصى عدد في لفلك ' + pl.max + ' حتة.');
    } else if (pl.list.length >= PLOW_BATCH) {
      plowSay('أكد الحتت دي الأول (' + PLOW_BATCH + ' بالكتير في المرة).');
    } else if (!plowFree(x, z, -1)) {
      plowSay('المكان ده مينفعش يتحرث.');
    } else {
      pl.list.push({ x: x, z: z, w: 2, d: 2, bad: false });
    }
  }

  function plowText() {
    var n = pl.list.length, bad = 0, crops = 0;
    for (var i = 0; i < n; i++) { if (pl.list[i].bad) bad++; if (pl.list[i].crop) crops++; }
    if (pl.busy) return pl.mode === 2 ? 'بيشيل...' : 'بيحرث...';
    if (pl.max < 0) return 'استنى ثانية...';
    if (pl.note) return pl.note;
    if (pl.mode === 2) {
      if (n === 0) return 'دوس على أي حاجة عايز تشيلها (بتروح المخزن، وحتة الأرض تحرثها تاني ببلاش)';
      return 'هتشيل ' + n + ' حاجة' + (crops > 0 ? ' - فيه ' + crops + ' حتة عليها زرع هيضيع' : '') + (bad > 0 ? ' (فيه ' + bad + ' متتشالش)' : '');
    }
    if (n === 0) {
      if (pl.count >= pl.max) return 'وصلت لأقصى عدد في لفلك (' + pl.max + ' حتة).';
      if (pl.credit > 0) return 'دوس على الأرض عشان تعلّم مكان (عندك ' + pl.credit + ' حتة ببلاش، وبعدها الحتة بـ ' + pl.price + ' جوهرة)';
      return 'دوس على الأرض عشان تعلّم مكان (الحتة بـ ' + pl.price + ' جوهرة)';
    }
    var free = Math.min(n, pl.credit), pay = n - free;
    var cost = (free > 0 ? free + ' ببلاش' : '') + (pay > 0 ? (free > 0 ? ' + ' : '') + pay + ' × ' + pl.price + ' = ' + pay * pl.price + ' جوهرة' : '');
    return n + ' حتة: ' + cost + (bad > 0 ? ' (فيه ' + bad + ' مكانها مينفعش)' : '') + ' - باقي ' + Math.max(0, pl.max - pl.count - n);
  }

  function plowCanOk() {
    if (!pl || pl.busy || pl.max < 0 || pl.list.length === 0) return false;
    for (var i = 0; i < pl.list.length; i++) if (pl.list[i].bad) return false;
    return true;
  }

  function sceneNums() {
    var e = ex();
    if (!e || !e.mf_scene) return null;
    var v = [];
    for (var i = 0; i < 7; i++) v.push(Number(e.mf_scene(i)));
    for (i = 0; i < 7; i++) if (!isFinite(v[i])) return null;
    if (!(v[4] > 0)) return null;
    return { px: v[0], py: v[1], xb: v[2], yb: v[3], cs: v[4], xo: v[5], yo: v[6] };
  }

  function plowTileAt(cx, cy) {
    var c = gameCanvas(), S = sceneNums(), sw = num(4);
    if (!c || !S || !(sw > 0)) return null;
    var r = c.getBoundingClientRect(), k = r.width / sw;
    if (!(k > 0) || cx < r.left || cy < r.top || cx > r.right || cy > r.bottom) return null;
    var mx = ((cx - r.left) / k - S.px - S.xb) / S.cs, my = ((cy - r.top) / k - S.py - S.yb) / S.cs;
    var a = S.xo - mx, b = S.yo - my;
    var gx = (-b / ISO_Y + a / ISO_X) / -2, gz = (a / ISO_X + b / ISO_Y) / 2;
    return { x: Math.floor(gx / CELL), z: Math.floor(gz / CELL) };
  }

  function plowFind(px, py) {
    if (!pl || !pl.bar) return null;
    var b = pl.bar, lx = (px - b.x) / b.u, ly = (py - b.y) / b.u;
    if (lx < 0 || ly < 0 || lx >= PLOW_W || ly >= 58) return null;
    if (lx >= PLOW_W - 104 && lx < PLOW_W - 58 && ly >= 6 && ly < 50) return plowCanOk() ? { kind: 'pok', tip: pl.mode === 2 ? 'شيل' : 'احرث' } : { kind: 'none' };
    if (lx >= PLOW_W - 48 && lx < PLOW_W - 6 && ly >= 6 && ly < 52) return { kind: 'pcancel', tip: 'إلغاء' };
    return { kind: 'none' };
  }

  function plowScene(g, V) {
    if (!pl) return;
    var pt = V.pt, lw = V.lw;
    for (var i = 0; i < pl.list.length; i++) {
      var it = pl.list[i];
      if (pl.mode === 2) {
        plowCross(g, pt, lw, it.x, it.z, it.w, it.d, it.bad ? 0.35 : 0.8);
        if (it.kind && it.kind !== 'plot') xBadge(g, pt, lw, it, it.bad ? 0.45 : 1);
      } else plowSoil(g, pt, lw, it.x, it.z, !it.bad, 0.85);
    }
    var hv = pl.hover;
    if (hv && !pl.busy && (pl.mode === 2 || plowAt(hv.x, hv.z) < 0)) {
      if (pl.mode === 2) {
        var e = xTarget(hv.x, hv.z);
        if (e && xMarked(e.id) < 0) {
          plowCross(g, pt, lw, e.x, e.z, e.w, e.d, 0.45);
          if (e.kind) xBadge(g, pt, lw, e, 0.5);
        }
      } else if (pl.fit) {
        plowSoil(g, pt, lw, hv.x, hv.z, plowFree(hv.x, hv.z, -1), 0.5);
      }
    }
  }

  // علامة X الحمرا فوق الحاجة اللي مش حتة أرض (صورتها أعلى من خانتها بكتير، فالعلامة اللي على الأرض لوحدها مش باينة).
  function xBadge(g, pt, lw, it, alpha) {
    var lift = it.kind === 'map' ? 3 : 2;
    var c = pt((it.x + it.w / 2 + lift) * CELL, (it.z + it.d / 2 + lift) * CELL);
    var r = Math.max(9, 13 * lw);
    g.save();
    g.globalAlpha = alpha;
    g.beginPath();
    g.arc(c[0], c[1], r, 0, Math.PI * 2);
    g.fillStyle = '#D70000';
    g.fill();
    g.lineWidth = Math.max(1.5, 2.5 * lw);
    g.strokeStyle = '#FFFFFF';
    g.stroke();
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(c[0] - r * 0.45, c[1] - r * 0.45);
    g.lineTo(c[0] + r * 0.45, c[1] + r * 0.45);
    g.moveTo(c[0] + r * 0.45, c[1] - r * 0.45);
    g.lineTo(c[0] - r * 0.45, c[1] + r * 0.45);
    g.stroke();
    g.restore();
  }

  function plowPoly(g, pt, x, z, w, d) {
    var a = pt(x * CELL, z * CELL), b = pt((x + w) * CELL, z * CELL), c2 = pt((x + w) * CELL, (z + d) * CELL), d2 = pt(x * CELL, (z + d) * CELL);
    g.beginPath();
    g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c2[0], c2[1]); g.lineTo(d2[0], d2[1]); g.closePath();
    return [a, b, c2, d2];
  }

  function plowSoil(g, pt, lw, x, z, ok, alpha) {
    g.save();
    plowPoly(g, pt, x, z, 2, 2);
    g.globalAlpha = alpha;
    g.fillStyle = ok ? '#7A4A1E' : '#8A301B';
    g.fill();
    g.globalAlpha = 1;
    g.lineWidth = Math.max(1, 2 * lw);
    g.strokeStyle = ok ? '#6DFF3A' : '#FF4040';
    g.stroke();
    g.globalAlpha = alpha;
    g.lineWidth = Math.max(0.5, lw);
    g.strokeStyle = ok ? '#48250F' : '#5C1C1E';
    g.beginPath();
    for (var i = 1; i < 4; i++) {
      var p = pt((x + i * 0.5) * CELL, z * CELL + 3), q = pt((x + i * 0.5) * CELL, (z + 2) * CELL - 3);
      g.moveTo(p[0], p[1]);
      g.lineTo(q[0], q[1]);
    }
    g.stroke();
    g.restore();
  }

  function plowCross(g, pt, lw, x, z, w, d, alpha) {
    g.save();
    var q = plowPoly(g, pt, x, z, w, d), a = q[0], b = q[1], c = q[2], dd = q[3];
    g.globalAlpha = alpha * 0.6;
    g.fillStyle = '#E3192A';
    g.fill();
    g.globalAlpha = 1;
    g.lineWidth = Math.max(1, 2 * lw);
    g.strokeStyle = '#FF4040';
    g.stroke();
    var line = function (width, color) {
      g.lineWidth = Math.max(1, width * lw);
      g.strokeStyle = color;
      g.beginPath();
      g.moveTo(a[0] + (c[0] - a[0]) * 0.2, a[1] + (c[1] - a[1]) * 0.2);
      g.lineTo(a[0] + (c[0] - a[0]) * 0.8, a[1] + (c[1] - a[1]) * 0.8);
      g.moveTo(b[0] + (dd[0] - b[0]) * 0.2, b[1] + (dd[1] - b[1]) * 0.2);
      g.lineTo(b[0] + (dd[0] - b[0]) * 0.8, b[1] + (dd[1] - b[1]) * 0.8);
      g.stroke();
    };
    g.globalAlpha = alpha;
    g.lineCap = 'round';
    line(7, '#FFFFFF');
    line(4, '#D70000');
    g.restore();
  }

  function plowBar(g, r, k) {
    var ui = num(3) || 1, A = area();
    var s = Math.min(ui, (A.w - 16) / PLOW_W), u = s * k;
    var bx = (A.x + (A.w - PLOW_W * s) / 2) * k, by = (A.y + Math.round(64 * ui)) * k;
    pl.bar = { x: r.left + bx, y: r.top + by, u: u };
    var save = ctx;
    ctx = g;
    try {
      plowBarDraw(g, bx, by, u);
    } finally {
      ctx = save;
    }
  }

  function plowBarDraw(g, bx, by, u) {
    g.save();
    g.translate(bx, by);
    g.scale(u, u);
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 6;
    rrect(0, 0, PLOW_W, 58, 9);
    g.fillStyle = 'rgba(78,46,16,0.95)';
    g.fill();
    g.restore();
    g.lineWidth = 2;
    g.strokeStyle = '#F1D9A0';
    rrect(0, 0, PLOW_W, 58, 9);
    g.stroke();
    piece(pl.mode === 2 ? 'T_REMOVE' : 'T_SHOVEL', 8, 6, 44, 46);
    var on = plowCanOk();
    g.globalAlpha = on ? 1 : 0.45;
    rrect(PLOW_W - 104, 6, 46, 44, 6);
    g.fillStyle = '#FFF5CA';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#997532';
    g.stroke();
    g.globalAlpha = 1;
    piece('OK_CHECK', PLOW_W - 98, 12, 34, 32, on ? 1 : 0.45);
    piece('CANCEL', PLOW_W - 48, 6, 42, 46);
    g.font = 'bold 13px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.direction = 'rtl';
    g.lineJoin = 'round';
    var lines = plowWrap(g, plowText(), PLOW_W - 170).slice(0, 2);
    var cy = 8 + 21 - (lines.length - 1) * 8;
    for (var i = 0; i < lines.length; i++) {
      g.strokeStyle = 'rgba(46,16,0,0.9)';
      g.lineWidth = 3;
      g.strokeText(lines[i], 58 + (PLOW_W - 166) / 2, cy + i * 16);
      g.fillStyle = '#fff';
      g.fillText(lines[i], 58 + (PLOW_W - 166) / 2, cy + i * 16);
    }
    g.restore();
  }

  function plowWrap(g, text, max) {
    var words = String(text).split(' '), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (cur && g.measureText(t).width > max) { lines.push(cur); cur = words[i]; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  // ======================= مشترك للمراحل 3-7 =======================

  var NAMES = { ff_milk: 'لبن', ff_cheese: 'جبنة', ff_honey: 'عسل', farmcow: 'بقرة اللبن', cheesemaster: 'آلة الجبنة', farmhive: 'خلية النحل',
    ff_egg: 'بيض', chickencoop: 'عشة الفراخ', farmchicken: 'فرخة', farmsheep: 'خروف الصوف', ff_wool: 'صوف', wheat: 'قمح', corn: 'درة', onion: 'بصل', tomatoe: 'طماطم', potato: 'بطاطس', strawberry: 'فراولة', pepper: 'فلفل',
    watermelon: 'بطيخ', melon: 'شمام', rice: 'رز', sugarcane: 'قصب' };
  var FF = { BAG_ORGANIC: [0, 0, 45, 49, 17, 12, 78, 61], BAG_SUPER: [47, 0, 46, 53, 15, 8, 78, 61], ICON_ORGANIC: [95, 0, 80, 80],
    ICON_SUPER: [0, 82, 80, 80], COIN: [0, 459, 63, 64], GEM: [65, 459, 78, 64],
    // الرشاشات (migration 126، Kettle بتاعهم)
    BAG_KETTLE: [0, 525, 52, 59, 5, 1, 78, 61], BAG_SUPERKETTLE: [54, 525, 52, 58, 5, 1, 78, 61], ICON_KETTLE: [108, 525, 80, 80],
    ICON_SUPERKETTLE: [0, 607, 80, 80] };
  var FF_ANIM = [[82, 82, 13, 16, -7, -80], [97, 82, 19, 29, -10, -92], [118, 82, 26, 43, -14, -106], [146, 82, 27, 46, -15, -107],
    [175, 82, 28, 52, -15, -108], [205, 82, 31, 56, -17, -109], [0, 164, 35, 65, -19, -110], [37, 164, 37, 69, -20, -110],
    [76, 164, 39, 73, -21, -108], [117, 164, 40, 76, -21, -107], [159, 164, 45, 84, -25, -104], [206, 164, 48, 91, -26, -98],
    [0, 257, 50, 95, -27, -94], [52, 257, 50, 96, -27, -90], [104, 257, 55, 87, -29, -82], [161, 257, 59, 75, -32, -70],
    [0, 355, 61, 72, -32, -63], [63, 355, 63, 53, -32, -44], [128, 355, 64, 45, -32, -36], [0, 429, 64, 28, -32, -19],
    [66, 429, 62, 23, -30, -14], [130, 429, 59, 23, -27, -14], [191, 429, 8, 18, -14, -9], [201, 429, 5, 5, -32, -110]];

  function loadImg(src) {
    var i = new Image();
    i.onload = function () { dirty = true; if (pan) pan.dirty = true; };
    i.src = src;
    return i;
  }
  function okImg(i) { return !!i && i.complete && i.naturalWidth > 0; }
  var A2 = null, AS = null, AB = null;
  function loadArt() {
    if (A2) return;
    A2 = loadImg('/assets/farm/farmhud2.png');
    AS = loadImg('/assets/farm/farmshop1.png');
    AB = loadImg('/assets/farm/farmbarn1.png');
    AQ = loadImg('/assets/farm/farmquest1.png');
    AQH = loadImg('/assets/farm/farmhud3.png');
    AA = loadImg('/assets/farm/farmach1.png');
  }

  function fsRoot() {
    var h = (str(8) || '').replace(/^[a-z]+:\/\//i, '').split('/')[0];
    return h ? 'https://' + h + '/global' : '';
  }
  var icons = {};
  function cropIcon(clip) {
    if (!clip) return null;
    var i = icons[clip];
    if (!i) {
      i = icons[clip] = new Image();
      i.onload = function () { if (pan) pan.dirty = true; };
      i.src = fsRoot() + '/static/items/inventory/' + encodeURIComponent(clip) + '.png';
    }
    return okImg(i) ? i : null;
  }
  function cropName(clip) {
    if (NAMES[clip]) return NAMES[clip];
    if (cr.names && cr.names[clip]) return cr.names[clip];
    if (/^ff(_|p_|m)/.test(String(clip || ''))) cropNames();
    return String(clip || '');
  }
  function n3(n) {
    var s = String(Math.max(0, Math.floor(Number(n) || 0))), out = '';
    while (s.length > 3) { out = ',' + s.substr(s.length - 3) + out; s = s.substr(0, s.length - 3); }
    return s + out;
  }
  function countWord(n, one, two, few) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return n + ' ' + few;
    return n + ' ' + one;
  }
  function timeText(sec) {
    var m = Math.max(1, Math.round(sec / 60)), h = Math.floor(m / 60), d = Math.floor(h / 24);
    if (d >= 1) return countWord(d, 'يوم', 'يومين', 'أيام');
    if (h >= 1) {
      var rest = m % 60;
      return rest === 0 ? countWord(h, 'ساعة', 'ساعتين', 'ساعات') : countWord(h, 'ساعة', 'ساعتين', 'ساعات') + ' و' + countWord(rest, 'دقيقة', 'دقيقتين', 'دقايق');
    }
    return countWord(m, 'دقيقة', 'دقيقتين', 'دقايق');
  }
  function hex(c, a) {
    var r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
    return a == null ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function rr(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function vgrad(g, y, h, c1, c2) {
    var gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, hex(c1));
    gr.addColorStop(1, hex(c2));
    return gr;
  }
  function apiece(g, img, p, x, y, w, h, alpha, flipY) {
    if (!okImg(img) || !p) return;
    g.save();
    if (alpha != null) g.globalAlpha *= alpha;
    if (flipY) {
      g.translate(x, y + h);
      g.scale(1, -1);
      g.drawImage(img, p[0], p[1], p[2], p[3], 0, 0, w, h);
    } else {
      g.drawImage(img, p[0], p[1], p[2], p[3], x, y, w, h);
    }
    g.restore();
  }
  // نص بخط اللعبة: y = أول السطر (زي TextField)، بيصغر لحد ما يدخل في w. align: center / right / left.
  function txt(g, s, x, y, w, size, color, align, glow, gw) {
    s = String(s);
    var sz = size;
    g.save();
    g.font = 'bold ' + sz + 'px ' + FONT;
    while (sz > 8 && g.measureText(s).width > w - 4) { sz--; g.font = 'bold ' + sz + 'px ' + FONT; }
    g.direction = /[؀-ۿ]/.test(s) ? 'rtl' : 'ltr';
    g.textBaseline = 'middle';
    g.textAlign = align === 'right' ? 'right' : align === 'left' ? 'left' : 'center';
    var tx = align === 'right' ? x + w - 2 : align === 'left' ? x + 2 : x + w / 2, ty = y + 2 + sz * 0.62 + (size - sz) / 2;
    if (glow != null) {
      g.lineJoin = 'round';
      g.strokeStyle = typeof glow === 'number' ? hex(glow) : glow;
      g.lineWidth = gw || 3;
      g.strokeText(s, tx, ty);
    }
    g.fillStyle = typeof color === 'number' ? hex(color) : color;
    g.fillText(s, tx, ty);
    g.restore();
    return sz;
  }
  function txtW(g, s, size) {
    g.save();
    g.font = 'bold ' + size + 'px ' + FONT;
    var w = g.measureText(String(s)).width;
    g.restore();
    return w;
  }
  function coin(g, gem, cx, cy, h) {
    var p = gem ? FF.GEM : FF.COIN;
    if (okImg(A2)) {
      var w = p[2] * h / p[3];
      apiece(g, A2, p, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h);
      return;
    }
    g.save();
    g.beginPath();
    if (gem) {
      g.moveTo(cx, cy - h / 2); g.lineTo(cx + h / 2, cy - h / 10); g.lineTo(cx, cy + h / 2); g.lineTo(cx - h / 2, cy - h / 10);
      g.closePath();
      g.fillStyle = '#5FCDFF';
    } else {
      g.arc(cx, cy, h / 2, 0, Math.PI * 2);
      g.fillStyle = '#E8A31C';
    }
    g.fill();
    g.restore();
  }
  function ease(t, kind) {
    t = Math.max(0, Math.min(1, t));
    if (kind === 'qin') return t * t;
    if (kind === 'qout') return 1 - (1 - t) * (1 - t);
    if (kind === 'back') { var s = 1.70158; t -= 1; return t * t * ((s + 1) * t + s) + 1; }
    return t;
  }

  // ---- الطبقات
  function makeLayer(z) {
    var c = document.createElement('canvas');
    c.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:' + z + ';pointer-events:none;';
    document.body.appendChild(c);
    return c;
  }
  function layers() {
    if (!pv) { pv = makeLayer(19); pctx = pv.getContext('2d'); }
    if (!ph) { ph = makeLayer(21); hctx = ph.getContext('2d'); }
  }
  function dropLayers() {
    [pv, ph, pp].forEach(function (c) { if (c && c.parentNode) c.parentNode.removeChild(c); });
    pv = ph = pp = null;
    pctx = hctx = ppx = null;
  }
  // دقة الطبقات بحد أقصى 2 (الموبايل بـ 3 كانت بتاكل ذاكرة: آيفون كان بيقفل من الذاكرة قبل كده).
  function layerDpr() { return Math.min(2, window.devicePixelRatio || 1); }
  function sizeLayer(c, g, r, dpr) {
    var W = Math.ceil(r.width * dpr), H = Math.ceil(r.height * dpr);
    var key = Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.ceil(r.width) + ',' + Math.ceil(r.height);
    if (c._key !== key) {
      c._key = key;
      c.style.left = Math.round(r.left) + 'px';
      c.style.top = Math.round(r.top) + 'px';
      c.style.width = Math.ceil(r.width) + 'px';
      c.style.height = Math.ceil(r.height) + 'px';
    }
    if (c.style.display === 'none') c.style.display = '';
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // مفيش حاجة تترسم: الطبقة بتتشال من الذاكرة (عرض 0) لحد ما يبقى فيه.
  function idleLayer(c) {
    if (c.width !== 0 || c.height !== 0) { c.width = 0; c.height = 0; }
    c.style.display = 'none';
  }
  // الأرض على الشاشة (جوه كانفس اللعبة): نفس get2dPoint، و scene → stage = padding + base + × currentScale.
  function view(S, k) {
    return {
      k: k, lw: S.cs * k,
      g2: function (a, c) { return [ISO_X * (a - c) + S.xo, -(ISO_Y * (a + c)) + S.yo]; },
      sp: function (sx, sy) { return [(S.px + S.xb + sx * S.cs) * k, (S.py + S.yb + sy * S.cs) * k]; },
      pt: function (a, c) {
        var sx = ISO_X * (a - c) + S.xo, sy = -(ISO_Y * (a + c)) + S.yo;
        return [(S.px + S.xb + sx * S.cs) * k, (S.py + S.yb + sy * S.cs) * k];
      }
    };
  }
  // شريط المزرعة على الشاشة (بوحدة الـ stage): المقياس، أول الشريط، وأول الحتة اللي فوقه.
  function barGeo() {
    if (!geo) return null;
    var s = geo.s;
    return { s: s, x: geo.hx, w: geo.wd * s, y: geo.hy + geo.panelY, top: geo.hy + geo.panelY - TOP * s, lp: geo.lp, k: geo.k, r: geo.r };
  }
  function toolCenter(i) {
    var b = barGeo();
    if (!b || collapsed) return null;
    var tx = b.lp + 6 + 10 + (i % 4) * 54 + 23.5, ty = 6 + Math.floor(i / 4) * 54 + 25;
    return [b.x + tx * b.s, b.y + ty * b.s];
  }

  var lastDraw = 0;
  // مكان اللعبة نفسها جوه كانفس الكلينت (بوحدة الـ stage): الكلينت بيحطها في النص (hudLayer x/y) والباقي خلفية،
  // فالمطر والبانلات وشريط الفأس بيترسموا جوه المكان ده زي الفلاش، مش على الشاشة كلها.
  function area() {
    var sw = num(4), sh = num(5), w = num(1), h = num(2);
    return { x: num(6), y: num(7), w: w > 0 ? w : sw, h: h > 0 ? h : sh };
  }

  function drawLayers() {
    var c = gameCanvas(), sw = num(4);
    if (!c || !(sw > 0)) return;
    harvestTick();
    var r = c.getBoundingClientRect(), k = r.width / sw;
    if (!(r.width > 0) || !(k > 0)) return;
    if (igOn()) { igLayers(r, k); return; }
    domLayers(r, k);
  }

  // كلينت قديم من غير mf_laynew: كانفسات فوق كانفس اللعبة (z 19 / 21 / 23).
  function domLayers(r, k) {
    layers();
    var dpr = layerDpr();
    var S = sceneNums(), open = num(17) === 0;
    var bars = false;
    for (var id in hv.bars) if (Object.prototype.hasOwnProperty.call(hv.bars, id)) { bars = true; break; }
    var scene = !!S && open && (bg.list.length > 0 || pl || fe || mv || bars || fx.length > 0);
    if (scene || rn.now) {
      sizeLayer(pv, pctx, r, dpr);
      if (scene) {
        var V = view(S, k);
        bagsDraw(pctx, V, r);
        harvestBarsDraw(pctx, V);
        fertSceneDraw(pctx, V);
        plowScene(pctx, V);
        moveSceneDraw(pctx, V);
      } else {
        bg.list.forEach(function (b) { b.rect = null; });
      }
      rainDraw(pctx, r, k);
    } else {
      bg.list.forEach(function (b) { b.rect = null; });
      idleLayer(pv);
    }
    if (pl || fe || mv || ck || flies.length > 0 || floats.length > 0 || bz.list.length > 0 || questShown() || dailyShown() || tradeShown() || truckShown() || truckFriendShown() || (cbox.clip && now() - cbox.at < 3900)) {
      sizeLayer(ph, hctx, r, dpr);
      hudDraw(hctx, r, k);
    } else {
      tbar = null;
      cbox.rect = null;
      idleLayer(ph);
    }
    panelDraw(r, k, dpr);
  }

  // ======================= الطبقات جوه اللعبة =======================
  // كل طبقة كانفس مش ظاهر في الصفحة، والكلينت بيعرضه صورة (Bitmap) جوه طبقة الـ HUD بتاعته (mf_laynew / mf_lay):
  // 0 الأرض، 1 المطر، 2 شريط المزرعة، 3 الشرايط والطيران، في أول الـ HUD بالترتيب ده (الشات والإشعارات وبانلات اللعبة
  // فوقهم)، و 4 السوق / الحظيرة فوق الـ HUD. الرسم نفسه هو هو (بوحدة الصفحة)، والـ transform بيحوّله لبكسلات اللعبة.
  // الكانفس بيترفع texture تاني بس لما يتغير.
  var IGL = [null, null, null, null, null], IG_IDX = [0, 1, 2, 3, -1], igReady = false;
  function igOn() { var e = ex(); return !!(e && e.mf_laynew && e.mf_lay && e.mf_laydel); }
  function igCanvas(i, w, h) {
    w = Math.max(1, Math.ceil(w));
    h = Math.max(1, Math.ceil(h));
    var L = IGL[i];
    if (!L) {
      L = IGL[i] = { c: document.createElement('canvas'), w: 0, h: 0, made: false, key: null, hidden: true };
      L.g = L.c.getContext('2d');
    }
    L.fresh = false;
    if (L.w !== w || L.h !== h || !L.made) {
      L.c.width = w;
      L.c.height = h;
      L.w = w;
      L.h = h;
      var e = ex();
      try { L.made = !!(e && e.mf_laynew(i, L.c) === 1); } catch (x) { L.made = false; }
      L.fresh = true;
      L.key = null;
      L.hidden = true;
    }
    return L;
  }
  function igShow(i, x, y, dirty) {
    var L = IGL[i], e = ex();
    if (!L || !L.made || !e) return;
    try { e.mf_lay(i, IG_IDX[i], x, y, 1, dirty || L.fresh ? 1 : 0); } catch (x2) {}
    L.hidden = false;
    L.fresh = false;
  }
  function igHide(i, shrink) {
    var L = IGL[i], e = ex();
    if (!L || !L.made || !e) return;
    if (shrink && (L.w > 1 || L.h > 1)) {
      igCanvas(i, 1, 1);
      L.hidden = false;
    }
    if (L.hidden) return;
    try { e.mf_lay(i, IG_IDX[i], 0, 0, 0, 0); } catch (x) {}
    L.hidden = true;
  }
  function igDrop() {
    var e = ex();
    for (var i = 0; i < IGL.length; i++) { if (IGL[i] && e && e.mf_laydel) { try { e.mf_laydel(i); } catch (x) {} } }
    IGL = [null, null, null, null, null];
    igReady = false;
  }
  // التحت 4 بيتحطوا مرة واحدة بالترتيب في أول الـ HUD، عشان يفضلوا ورا كل حاجة فيه.
  function igInit() {
    if (igReady) return;
    var e = ex();
    for (var i = 0; i < 4; i++) {
      var L = igCanvas(i, 1, 1);
      if (L.made && e) { try { e.mf_lay(i, i, 0, 0, 0, 0); } catch (x) {} }
    }
    igReady = true;
  }
  function igPrep(L, k, A) {
    var g = L.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, L.w, L.h);
    g.setTransform(1 / k, 0, 0, 1 / k, -A.x, -A.y);
    return g;
  }
  // بانل اللعبة فوق مكان الدوسة: الصفحة متاخدش الدوس (بانلات اللعبة فوق طبقات المزرعة).
  function wasmPanelAt(px, py) {
    if (!igOn() || num(17) <= 0) return false;
    var c = gameCanvas(), sw = num(4);
    if (!c || !(sw > 0)) return false;
    var r = c.getBoundingClientRect(), k = r.width / sw;
    var x = r.left + num(18) * k, y = r.top + num(19) * k, w = num(20) * k, h = num(21) * k;
    return w > 0 && h > 0 && px >= x && py >= y && px < x + w && py < y + h;
  }
  function groundKey(S, k, A) {
    return JSON.stringify([S.px, S.py, S.xb, S.yb, S.cs, S.xo, S.yo, k, A.x, A.y, A.w, A.h,
      bg.list.map(function (b) { return [b.kind, b.n, b.x, b.z]; }),
      pl ? [pl.mode, pl.busy, !!pl.fit, pl.hover ? pl.hover.x + ',' + pl.hover.z : '', pl.list.map(function (q) { return [q.x, q.z, q.w, q.d, q.bad]; })] : 0,
      fe ? [fe.kind, fe.hover && lastPtr.mouse ? fe.hover.x + ',' + fe.hover.z : '', fp.at] : 0,
      mv ? [mv.held ? [mv.held.nx, mv.held.nz, mv.held.bad, mv.held.sent, mv.held.x, mv.held.z] : 0,
        mv.hover && lastPtr.mouse ? mv.hover.x + ',' + mv.hover.z : '', !!mv.ids, mv.pieces.length] : 0]);
  }
  function hudLayerKey(b, k, A) {
    var cur = (fe || mv || ck) && lastPtr.mouse ? [Math.round(lastPtr.x), Math.round(lastPtr.y)] : 0;
    return JSON.stringify([k, A.x, A.y, A.w, A.h, b ? [b.x, b.y, b.s, b.w, b.top, b.lp] : 0, collapsed, num(3),
      pl ? [plowText(), plowCanOk()] : 0, fe ? fertBarText() : 0, mv ? moveBarText() : 0, ck ? [ckBarText(), !!cropIcon('farmchicken')] : 0, cur,
      cbox.clip, cbox.n, now() - cbox.at < 3900, questKey(), dailyKey(), tradeKey(), truckKey()]);
  }
  function igLayers(r, k) {
    if (pv || ph || pp) dropLayers();
    igInit();
    var A = area(), S = sceneNums(), t = now();
    var bars = false;
    for (var id in hv.bars) if (Object.prototype.hasOwnProperty.call(hv.bars, id)) { bars = true; break; }
    // 0: الأرض
    if (S && (bg.list.length > 0 || pl || fe || mv || bars || fx.length > 0)) {
      var LG0 = igCanvas(0, A.w, A.h), gk = groundKey(S, k, A), moving = bars || fx.length > 0;
      var d0 = LG0.fresh || moving || LG0.moving || LG0.key !== gk;
      LG0.moving = moving;
      if (d0) {
        LG0.key = gk;
        var g0 = igPrep(LG0, k, A), V = view(S, k);
        bagsDraw(g0, V, r);
        harvestBarsDraw(g0, V);
        fertSceneDraw(g0, V);
        plowScene(g0, V);
        moveSceneDraw(g0, V);
      }
      igShow(0, 0, 0, d0);
    } else {
      bg.list.forEach(function (b) { b.rect = null; });
      igHide(0, false);
    }
    // 1: المطر (تحت شريط المزرعة)
    if (rn.now) {
      var LR = igCanvas(1, A.w, A.h);
      rainDraw(igPrep(LR, k, A), r, k);
      igShow(1, 0, 0, true);
    } else {
      igHide(1, true);
    }
    // 3: الشرايط والطيران ومربع +N (2 = شريط المزرعة بيترسم في draw)
    var anim = flies.length > 0 || floats.length > 0 || (cbox.clip && (t - cbox.pop < 200 || (t - cbox.at > 3500 && t - cbox.at < 3900)));
    // النحل لوحده (بيفضل فوق البرسيمة دقيقة) بيترسم 12 مرة في الثانية بس: الطبقة كلها بتترفع texture كل رسمة.
    var bees = bz.list.length > 0, qb = questShown() || dailyShown() || tradeShown() || truckShown() || truckFriendShown();
    var qpulse = questShown() && qs.ready || dailyShown() && dailyAttention() || tradeShown() && tradeAttention() || truckShown() && truckAttention()
      || truckFriendShown();
    var busy3 = pl || fe || mv || ck || anim || bees || (cbox.clip && t - cbox.at < 3900);
    if (qb && !busy3) {
      // زرار المهمة لوحده: طبقة صغيرة على قده بس (مش بحجم اللعبة كلها)، عشان الموبايل والآيباد (الذاكرة والرفع 12 مرة في الثانية
      // وهو بينبض). بوحدة الـ stage من أول الـ HUD، والرسم نفسه هو هو (questBtnDraw).
      // زرار المهمات اليومية تحته (migration 127): نفس الطبقة أطول.
      var qui = num(3) || 1, qx = 6 * qui, qy = 100 * qui, qw = (Q_SIZE + 26) * qui;
      // وزرار بيت التجارة تحتهم (migration 136، farm_trade).
      // وزرار الشاحنة تحت بيت التجارة (migration 137، farm_truck)، أو «ساعد» في مزرعة صاحب.
      var qh = (truckShown() ? truckBtnY(qui) : tradeShown() ? tradeBtnY(qui) : dailyShown() ? dailyBtnY(qui) : 112 * qui) + (Q_SIZE + 24) * qui - qy;
      var LQ = igCanvas(3, qw, qh), qkey = JSON.stringify(['q', questKey(), dailyKey(), tradeKey(), truckKey(), k, A.x, A.y, qw, qh]);
      var dq = LQ.fresh || LQ.key !== qkey || qpulse && t - (LQ.beeAt || 0) >= 80;
      tbar = null;
      cbox.rect = null;
      if (dq) {
        LQ.key = qkey;
        LQ.beeAt = t;
        LQ.anim = false;
        var gq = LQ.g;
        gq.setTransform(1, 0, 0, 1, 0, 0);
        gq.clearRect(0, 0, LQ.w, LQ.h);
        gq.setTransform(1 / k, 0, 0, 1 / k, -(A.x + qx), -(A.y + qy));
        questBtnDraw(gq, k);
        dailyBtnDraw(gq, k);
        tradeBtnDraw(gq, k);
        truckBtnDraw(gq, k);
      }
      igShow(3, qx, qy, dq);
    } else if (busy3 || qb) {
      var b = barGeo(), LH = igCanvas(3, A.w, A.h), hk = hudLayerKey(b, k, A);
      var d3 = LH.fresh || anim || LH.anim || LH.key !== hk || (bees || qpulse) && t - (LH.beeAt || 0) >= 80;
      if (d3) LH.beeAt = t;
      LH.anim = anim;
      if (d3) {
        LH.key = hk;
        hudDraw(igPrep(LH, k, A), r, k);
      }
      igShow(3, 0, 0, d3);
    } else {
      tbar = null;
      cbox.rect = null;
      igHide(3, true);
    }
    // 4: السوق / الحظيرة
    igPanel(r, k, A);
  }
  function igPanel(r, k, A) {
    if (!pan) { igHide(4, true); return; }
    var q = panelRect();
    if (!q) return;
    pan.rect = q;
    var L = igCanvas(4, q.w / k, q.h / k), key = [q.x, q.y, q.w, q.h].join(',');
    var redraw = L.fresh || pan.dirty || pan.key !== key || now() - pan.drawnAt >= 500;
    if (redraw) {
      pan.key = key;
      pan.dirty = false;
      pan.drawnAt = now();
      var g = L.g;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, L.w, L.h);
      g.setTransform(q.u / k, 0, 0, q.u / k, 0, 0);
      pan.hits = [];
      try {
        if (pan.kind === 'shop') shopDraw(g); else if (pan.kind === 'quest') questDraw(g); else if (pan.kind === 'ach') achDraw(g);
        else if (pan.kind === 'machine') machDraw(g); else if (pan.kind === 'trade') tradeDraw(g);
        else if (pan.kind === 'truck') truckDraw(g); else barnDraw(g);
      } catch (x) {}
    }
    igShow(4, (q.x - r.left) / k - A.x, (q.y - r.top) / k - A.y, redraw);
  }

  // ======================= حتت المزرعة (farmplots) =======================
  var fp = { list: [], off: 0, at: -1e9, sentAt: -1e9, wait: false, seq: 0 };
  function plotsRequest() {
    if (!st || fp.wait) return;
    var gen = st.gen, wait = Math.max(GAP_MS - (now() - fp.sentAt), readyIn('farmplots'));
    if (wait > 0) {
      fp.wait = true;
      setTimeout(function () { fp.wait = false; if (st && st.gen === gen) plotsRequest(); }, wait + 20);
      return;
    }
    fp.sentAt = now();
    fp.seq++;
    send('farmplots', { seq: fp.seq });
  }
  handlers.farmplots = function (o) {
    if (!st || !o || !o.plots || o.plots.length == null) return;
    var list = [];
    for (var i = 0; i < o.plots.length && i < 400; i++) {
      var p = o.plots[i];
      if (!p || !(Number(p.id) > 0)) continue;
      list.push({ id: Number(p.id), x: p.x | 0, z: p.z | 0, w: Math.max(1, p.w | 0), d: Math.max(1, p.d | 0),
        clip: p.clip ? String(p.clip) : '', expire: Number(p.expire) || 0, prod: Number(p.prod) || 0, a: (p.a | 0) === 1,
        t: (p.t | 0) === 1, piece: p.piece ? String(p.piece) : '' });
    }
    fp.list = list;
    fp.at = now();
    if (o.now) fp.off = Number(o.now) - Date.now() / 1000;
  };
  function srvNow() { return Date.now() / 1000 + fp.off; }
  function plotById(id) {
    for (var i = 0; i < fp.list.length; i++) if (fp.list[i].id === id) return fp.list[i];
    return null;
  }
  function plotAtTile(x, z) {
    for (var i = 0; i < fp.list.length; i++) {
      var p = fp.list[i];
      if (x >= p.x && x < p.x + p.w && z >= p.z && z < p.z + p.d) return p;
    }
    return null;
  }
  // 0 = فاضية، 1 = بتكبر، 2 = جاهزة أو ناشفة
  function plotGrowing(p) {
    if (!p || !p.clip) return 0;
    return p.expire - srvNow() > 0 ? 1 : 2;
  }
  function plotTop(V, p) {
    var c = V.g2((p.x + p.w / 2) * CELL, (p.z + p.d / 2) * CELL);
    return [c[0], c[1] - 34];
  }

  function own() { return !!st && !!st.owner && st.owner === st.me; }

  // وضع الدوس (الفأس / X / السماد / التحريك): الضغطة على الأرض بتيجي هنا بدل ما الشخصية تمشي.
  function tapSync() {
    if (pl || fe || mv) {
      if (!tapOn || now() - plTapAt > 500) { plTapAt = now(); tapOn = true; act(10); }
    } else if (tapOn) {
      tapOn = false;
      act(11);
    }
  }
  function onTap(x, z) {
    if (pl) plowTap(x, z);
    else if (mv) moveTap(x, z);
    else if (fe) fertTap(x, z);
  }
  function onPlot(id, state) {
    if (!st || !own() || !(id > 0)) return;
    if (state === 'IDLE') shopOpen('seeds', id);
    else if (state === 'PRODUCT') harvestStart(id);
  }
  function modesOff() {
    if (plowWaiting() || fertWaiting() || moveWaiting()) return false;
    plowStop();
    fertStop();
    moveStop();
    return true;
  }

  // ======================= شنط السماد (farmbags) =======================
  var bg = { list: [], owner: '', sentAt: -1e9, wait: false, seq: 0 };
  function bagsRequest() {
    if (!st || bg.wait) return;
    var gen = st.gen, wait = Math.max(GAP_MS - (now() - bg.sentAt), readyIn('farmbags'));
    if (wait > 0) {
      bg.wait = true;
      setTimeout(function () { bg.wait = false; if (st && st.gen === gen) bagsRequest(); }, wait + 20);
      return;
    }
    bg.sentAt = now();
    bg.seq++;
    if (!send('farmbags', { seq: bg.seq })) {
      bg.wait = true;
      setTimeout(function () { bg.wait = false; if (st && st.gen === gen) bagsRequest(); }, 1200);
    }
  }
  handlers.farmbags = function (o) {
    if (!st || !o || !o.bags || o.bags.length == null) return;
    var list = [];
    for (var i = 0; i < o.bags.length && i < 8; i++) {
      var b = o.bags[i];
      if (!b || FERT_KINDS.indexOf(String(b.kind)) < 0) continue;
      list.push({ kind: b.kind, n: Math.max(0, Number(b.n) || 0), x: b.x | 0, z: b.z | 0, rect: null });
    }
    if (mv && mv.held && mv.held.bag && !mv.held.sent) {
      var still = list.some(function (b) { return b.kind === mv.held.kind; });
      if (!still) movePutBack();
    }
    bg.list = list;
    bg.owner = o.owner != null ? String(o.owner) : '';
    if (fe && !bagOf(fe.kind)) fertStop();
  };
  // farmmoved: شنطة اتحركت (صاحب المزرعة حرّكها) — القطع بتوصل roomDesignUpdated والعميل بيرسم الأوضة من جديد.
  handlers.farmmoved = function (o) {
    if (!st || !o || o.bag == null) return;
    var b = bagOf(String(o.bag));
    if (b) { b.x = o.x | 0; b.z = o.z | 0; }
  };
  function bagOf(kind) {
    for (var i = 0; i < bg.list.length; i++) if (bg.list[i].kind === kind) return bg.list[i];
    return null;
  }
  function bagsDraw(g, V, r) {
    for (var i = 0; i < bg.list.length; i++) {
      var b = bg.list[i];
      b.rect = null;
      if (mv && mv.held && mv.held.bag && mv.held.kind === b.kind) continue;
      var p = fertBag(b.kind);
      var c = V.g2((b.x + 1) * CELL, (b.z + 1) * CELL), baseY = c[1] + 14;
      var tl = V.sp(Math.round(c[0] - p[6] / 2 + p[4]), Math.round(baseY - p[7] + p[5])), lw = V.lw;
      apiece(g, A2, p, tl[0], tl[1], p[2] * lw, p[3] * lw);
      var t = V.sp(c[0], baseY - 30);
      txt(g, String(Math.max(0, b.n | 0)), t[0] - 40 * lw, t[1], 80 * lw, Math.max(6, 14 * lw), '#fff', 'center',
        fertGlow(b.kind), Math.max(2, 4 * lw));
      b.rect = { x: r.left + tl[0], y: r.top + tl[1], w: p[2] * lw, h: p[3] * lw };
    }
  }
  function bagFind(px, py) {
    if (!st || pl) return null;
    for (var i = bg.list.length - 1; i >= 0; i--) {
      var q = bg.list[i].rect;
      if (q && px >= q.x && px < q.x + q.w && py >= q.y && py < q.y + q.h) {
        return { kind: 'bag', arg: bg.list[i].kind, tip: fertName(bg.list[i].kind) + ' (' + n3(bg.list[i].n) + ')' };
      }
    }
    return null;
  }
  function bagTap(kind) {
    var b = bagOf(kind);
    if (!b) return;
    if (mv) { moveLiftBag(b); return; }
    if (!own()) { gameTip(fertName(kind) + ' بتاع صاحب المزرعة.'); return; }
    if (fe && fe.kind === kind) fertStop(); else fertStart(kind);
  }

  // ======================= التسميد =======================
  var fe = null;
  var fq = { queue: [], pending: {}, seqId: {}, seq: 0, at: -1e9, wait: false };
  var fx = [];
  // الرشاشات (migration 126، طلب صاحب اللعبة 11-27 «كمّل الرشاشات بنفس أسعار السماد»): شنط Kettle بتاعهم «رشاشة» (−25%)
  // و«رشاشة سوبر» (تطرح على طول) بنفس شنط ووضع السماد، للشجر بس (KettleTool)، والسماد للزرع بس. الشجرة بتتلقط بصورتها
  // (أوراقها فوق خانات تانية)، وإلا بخانتها.
  var FERT_KINDS = ['fertilizer', 'superFertilizer', 'kettle', 'superkettle'];
  function fertKettle(k) { return k === 'kettle' || k === 'superkettle'; }
  function fertSuper(k) { return k === 'superFertilizer' || k === 'superkettle'; }
  function fertBag(k) { return k === 'superkettle' ? FF.BAG_SUPERKETTLE : k === 'kettle' ? FF.BAG_KETTLE : k === 'superFertilizer' ? FF.BAG_SUPER : FF.BAG_ORGANIC; }
  function fertIcon(k) { return k === 'superkettle' ? FF.ICON_SUPERKETTLE : k === 'kettle' ? FF.ICON_KETTLE : k === 'superFertilizer' ? FF.ICON_SUPER : FF.ICON_ORGANIC; }
  // لون حواف الرقم (Fertilizer.StrokeColor بتاعهم)
  function fertGlow(k) { return k === 'superkettle' ? '#795035' : k === 'kettle' ? '#3B3A4A' : k === 'superFertilizer' ? '#422855' : '#39486A'; }
  function fertName(k) { return k === 'superkettle' ? 'رشاشة سوبر' : k === 'kettle' ? 'رشاشة' : k === 'superFertilizer' ? 'سماد سوبر' : 'سماد عضوي'; }
  // الشجرة اللي صورتها فوق الخانة دي (الأمامية لو كذا واحدة)، أو اللي الخانة جواها.
  function treeAtTile(x, z) {
    var g2 = function (a, c) { return [ISO_X * (a - c), -(ISO_Y * (a + c))]; };
    var t = g2((x + 0.5) * CELL, (z + 0.5) * CELL), best = null, bestY = -1e9;
    for (var i = 0; i < fp.list.length; i++) {
      var p = fp.list[i];
      if (!p.t) continue;
      if (x >= p.x && x < p.x + p.w && z >= p.z && z < p.z + p.d) return p;
      var reg = cr.reg[p.id], d = reg ? cr.data[reg.dk || reg.clip] : null;
      if (!d) continue;
      // نقطة القطعة = نص الخانة الأمامية = نص الـ 2×2 + 5.73 لتحت (custom-piece rule).
      var f = d.f[cropIdx(reg, d)], c = g2((p.x + p.w / 2) * CELL, (p.z + p.d / 2) * CELL), ry = c[1] + 5.73;
      if (t[0] >= c[0] + f[4] && t[0] <= c[0] + f[4] + f[2] && t[1] >= ry + f[5] && t[1] <= ry + f[5] + f[3] && ry > bestY) {
        best = p;
        bestY = ry;
      }
    }
    return best;
  }
  function fertWaiting() { return false; }
  function fertStart(kind) {
    if (!bagOf(kind) || moveWaiting() || plowWaiting()) return;
    plowStop();
    moveStop();
    fertStop();
    fe = { kind: kind, note: null, noteAt: 0, hover: null };
    plotsRequest();
    tapSync();
  }
  function fertStop() {
    ckStop();
    if (!fe) return;
    fe = null;
    tapSync();
  }
  function fertLeft(kind) {
    var b = bagOf(kind), pending = 0;
    fq.queue.forEach(function (it) { if (it.kind === kind) pending++; });
    for (var k in fq.seqId) if (Object.prototype.hasOwnProperty.call(fq.seqId, k) && fq.seqId[k].kind === kind) pending++;
    return b ? (b.n | 0) - pending : 0;
  }
  function fertSay(t) {
    gameTip(t);
    if (fe) { fe.note = t; fe.noteAt = now(); }
  }
  function fertTap(x, z) {
    if (!fe) return;
    var kettle = fertKettle(fe.kind);
    var p = kettle ? treeAtTile(x, z) || plotAtTile(x, z) : plotAtTile(x, z);
    if (!p) {
      if (now() - fp.at > 3000) plotsRequest();
      fertSay(kettle ? 'دوس على شجرة لسه بتطرح.' : 'دوس على زرعة لسه بتكبر.');
      return;
    }
    if (p.t && !kettle) { fertSay('الشجر بيتسقي بالرشاشة، مش بالسماد.'); return; }
    if (!p.t && kettle) { fertSay('الرشاشة للشجر بس، دوس على شجرة.'); return; }
    var state = plotGrowing(p);
    if (state === 0) { if (now() - fp.at > 3000) plotsRequest(); fertSay(kettle ? 'دوس على شجرة لسه بتطرح.' : 'الحتة دي مش مزروعة.'); return; }
    if (state === 2) { fertSay(kettle ? 'الشجرة دي طارحة، لمّها.' : 'الزرعة دي جاهزة، احصدها.'); return; }
    if (fq.pending[p.id]) return;
    if (fertLeft(fe.kind) <= 0) {
      fertSay(fertName(fe.kind) + ' خلص.');
      fertStop();
      shopOpen('aids', 0);
      return;
    }
    fq.pending[p.id] = true;
    fq.queue.push({ id: p.id, kind: fe.kind });
    fx.push({ x: p.x, z: p.z, w: p.w, d: p.d, t0: now() });
    fertPump();
  }
  function fertPump() {
    if (fq.wait || fq.queue.length === 0 || !st) return;
    var gen = st.gen, wait = Math.max(700 - (now() - fq.at), readyIn('farmfertilize') > 0 ? readyIn('farmfertilize') + 40 : 0);
    if (wait > 0) {
      fq.wait = true;
      setTimeout(function () { fq.wait = false; if (st && st.gen === gen) fertPump(); }, wait);
      return;
    }
    var it = fq.queue.shift();
    fq.at = now();
    fq.seq++;
    fq.seqId[fq.seq] = it;
    send('farmfertilize', { id: it.id, kind: it.kind, seq: fq.seq });
    if (fq.queue.length > 0) {
      fq.wait = true;
      setTimeout(function () { fq.wait = false; if (st && st.gen === gen) fertPump(); }, 700);
    }
  }
  handlers.farmfertilize = function (o) {
    if (!st || !o) return;
    var it = null;
    if (o.seq != null) { it = fq.seqId[o.seq | 0]; delete fq.seqId[o.seq | 0]; }
    if (it) delete fq.pending[it.id];
    if (o.ok === true) {
      var b = bagOf(String(o.kind));
      if (b) b.n = Math.max(0, o.n | 0);
      var p = plotById(Number(o.id));
      if (p && o.expire != null) p.expire = Number(o.expire);
      if ((o.n | 0) <= 0) {
        fertSay(fertName(String(o.kind)) + ' خلص.');
        if (fe && fe.kind === String(o.kind)) fertStop();
        bagsRequest();
      }
      return;
    }
    var code = o.fail != null ? String(o.fail) : o.errorCode != null ? String(o.errorCode) : '';
    var wasCan = fertKettle(it ? it.kind : fe ? fe.kind : '');
    if (code === 'NOT_GROWING') fertSay(wasCan ? 'الشجرة دي طارحة، لمّها.' : 'الزرعة دي مش بتكبر دلوقتي.');
    else if (code === 'NOT_PLANTED') fertSay('الحتة دي مش مزروعة.');
    else if (code === 'NOT_FOR_TREE') fertSay('الشجر بيتسقي بالرشاشة، مش بالسماد.');
    else if (code === 'TREES_ONLY') fertSay('الرشاشة للشجر بس، دوس على شجرة.');
    else if (code === 'NO_FERTILIZER') { fertSay(wasCan ? 'الرشاشة خلصت.' : 'السماد خلص.'); fertStop(); bagsRequest(); }
    else if (code === 'FLOOD' || code === 'EXTENSION_IDLE') {
      if (it) { fq.pending[it.id] = true; fq.queue.unshift(it); fertPump(); }
      else fertSay('استنى ثانية ودوس تاني.');
    }
    else if (code !== '') fertSay('حصلت مشكلة، جرب تاني.');
  };
  function fertSceneDraw(g, V) {
    if (fe && fe.hover && lastPtr.mouse) {
      var can = fertKettle(fe.kind), p = can ? treeAtTile(fe.hover.x, fe.hover.z) : plotAtTile(fe.hover.x, fe.hover.z);
      if (p && !!p.t === can && plotGrowing(p) === 1) {
        g.save();
        plowPoly(g, V.pt, p.x, p.z, p.w, p.d);
        g.fillStyle = can ? 'rgba(51,153,255,0.45)' : 'rgba(145,83,31,0.45)';
        g.fill();
        g.restore();
      }
    }
    var t = now();
    fx = fx.filter(function (e) { return t - e.t0 < FF_ANIM.length * 1000 / 24; });
    for (var i = 0; i < fx.length; i++) {
      var e = fx[i], f = FF_ANIM[Math.min(FF_ANIM.length - 1, Math.floor((t - e.t0) / (1000 / 24)))];
      var c = V.g2((e.x + e.w / 2) * CELL, (e.z + e.d / 2) * CELL), tl = V.sp(c[0] + f[4], c[1] + f[5]);
      apiece(g, A2, f, tl[0], tl[1], f[2] * V.lw, f[3] * V.lw);
    }
  }
  function fertBarText() {
    if (!fe) return '';
    if (fe.note && now() - fe.noteAt < 2500) return fe.note;
    return fertName(fe.kind) + (fertSuper(fe.kind) ? '' : ' (−25%)') + ': فاضل ' + Math.max(0, fertLeft(fe.kind)) + '، دوس على '
      + (fertKettle(fe.kind) ? 'الشجرة' : 'الزرعة');
  }

  // ---- شريط فوق شريط المزرعة (السماد والتحريك): كريمي 380×44، الأيقونة يمين، ✗ أحمر شمال
  function toolBar(g, b, k, icon, iconImg, text) {
    var s = b.s, u = s * k, x = (b.x + (b.w - 380 * s) / 2) * k, y = (b.top - 44 * s - 46 * s) * k;
    g.save();
    g.translate(x, y);
    g.scale(u, u);
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.35)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 5;
    rr(g, 0, 0, 380, 44, 22);
    g.fillStyle = '#FFF6DD';
    g.fill();
    g.restore();
    g.lineWidth = 2;
    g.strokeStyle = '#C99F63';
    rr(g, 0, 0, 380, 44, 22);
    g.stroke();
    if (icon == null) { if (iconImg) g.drawImage(iconImg, 336, 3, 38, 38); }
    else if (iconImg === atlas) apiece(g, atlas, P[icon], 338, 3, 36, 38);
    else apiece(g, iconImg, icon, 336, 3, 38, 38);
    txt(g, text, 48, 10, 286, 14, 0x793A10, 'center');
    g.beginPath();
    g.arc(22, 22, 15, 0, Math.PI * 2);
    g.fillStyle = '#DC143C';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#990000';
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = '#fff';
    g.beginPath();
    g.moveTo(16, 16); g.lineTo(28, 28); g.moveTo(28, 16); g.lineTo(16, 28);
    g.stroke();
    g.restore();
    return { x: x, y: y, u: u };
  }

  // ======================= الحصاد =======================
  var hv = { bars: {}, queue: [], at: -1e9, wait: false, sent: {}, from: {} };
  var flies = [], floats = [];
  var cbox = { clip: '', n: 0, at: -1e9, pop: 0, rect: null };
  var pulseAt = -1e9;
  function harvestStart(id) {
    if (!own()) return;
    if (hv.bars[id] || hv.queue.indexOf(id) >= 0 || (hv.sent[id] && now() - hv.sent[id] < 4000)) return;
    var p = plotById(id);
    if (!p) plotsRequest();
    if (p && p.clip) cropIcon(p.clip);
    hv.bars[id] = { t0: now() };
  }
  function harvestBarsDraw(g, V) {
    var t = now();
    for (var k in hv.bars) {
      if (!Object.prototype.hasOwnProperty.call(hv.bars, k)) continue;
      var bar = hv.bars[k], id = Number(k), p = plotById(id), prog = Math.min(1, (t - bar.t0) / 1000);
      if (p) {
        var top = plotTop(V, p);
        bar.pos = top;
        var sc = Math.min(1, 0.4 + (t - bar.t0) / 150 * 0.6), a = 1;
        if (bar.done) { a = Math.max(0, 1 - (t - bar.done) / 150); }
        var c = V.sp(top[0], top[1]), u = V.lw * sc;
        g.save();
        g.globalAlpha = a;
        g.translate(c[0], c[1]);
        g.scale(u, u);
        rr(g, -58, -9, 116, 18, 9);
        g.fillStyle = 'rgba(28,112,14,0.92)';
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = '#135E06';
        g.stroke();
        if (prog > 0) {
          rr(g, -56, -7, Math.max(14, 112 * prog), 14, 7);
          g.fillStyle = '#45CA33';
          g.fill();
        }
        txt(g, 'جاري الحصاد ' + Math.round(prog * 100) + '%', -60, -11, 120, 11, '#fff', 'center', '#0B3E02', 3);
        g.restore();
        var f = V.sp(top[0], top[1] + 26);
        bar.from = [f[0], f[1]];
      }
    }
  }
  // كل فريم (حتى لو الأرض مش مترسومة): الشريط اللي خلص ثانيته بيروح للطابور.
  function harvestTick() {
    var t = now();
    for (var k in hv.bars) {
      if (!Object.prototype.hasOwnProperty.call(hv.bars, k)) continue;
      var bar = hv.bars[k], id = Number(k);
      if (!bar.done && t - bar.t0 >= 1000) {
        bar.done = t;
        if (bar.from) hv.from[id] = bar.from;
        hv.queue.push(id);
        harvestPump();
      }
      if (bar.done && t - bar.done > 150) delete hv.bars[k];
    }
  }
  function harvestPump() {
    if (hv.wait || hv.queue.length === 0 || !st) return;
    var gen = st.gen, wait = Math.max(700 - (now() - hv.at), readyIn('farmharvest') > 0 ? readyIn('farmharvest') + 40 : 0);
    if (wait > 0) {
      hv.wait = true;
      setTimeout(function () { hv.wait = false; if (st && st.gen === gen) harvestPump(); }, wait);
      return;
    }
    var id = hv.queue.shift();
    hv.at = now();
    hv.sent[id] = hv.at;
    hv.last = id;
    send('farmharvest', { id: id });
    if (hv.queue.length > 0) {
      hv.wait = true;
      setTimeout(function () { hv.wait = false; if (st && st.gen === gen) harvestPump(); }, 700);
    }
  }
  var HARVEST_ERR = { farmPLANTED: 'الزرعة لسه مجهزتش.', farmSEEDLING: 'الزرعة لسه مجهزتش.', farmIDLE: 'الحتة دي فاضية.',
    farmDRY: 'الزرعة دي نشفت، نضّفها الأول.', FarmNA: 'المزرعة مقفولة دلوقتي.', GUEST_NOT_ALLOWED: 'لازم تسجل دخول الأول.',
    '10': 'دي مش مزرعتك.', '5003': 'الحتة دي مش موجودة.' };
  handlers.farmharvest = function (o) {
    if (!st || !o) return;
    var id = Number(o.id) || 0;
    if (o.barn && o.barn.clip) {
      var p = plotById(id);
      if (p) { p.clip = ''; p.expire = 0; p.prod = 0; }
      harvestFly(id, String(o.barn.clip), Math.max(1, o.barn.add | 0));
      if (pan && pan.kind === 'barn') barnChanged();
      return;
    }
    if (o.errorCode != null) {
      var code = String(o.errorCode);
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') {
        // متعملش: نفس الحتة تاني بعد شوية (من غير ما تضيع من الطابور)
        if (hv.last && hv.queue.indexOf(hv.last) < 0) { delete hv.sent[hv.last]; hv.queue.unshift(hv.last); }
        hv.last = 0;
        harvestPump();
        return;
      }
      hv.last = 0;
      gameTip(HARVEST_ERR[code] || 'حصلت مشكلة، جرب تاني.');
    }
  };
  function harvestFly(id, clip, add) {
    cropIcon(clip);
    var from = hv.from[id];
    delete hv.from[id];
    flies.push({ clip: clip, add: add, t0: now(), from: from || null });
  }
  function hudFly(g, b, k, S) {
    var t = now(), s = b ? b.s * k : k, V = S ? view(S, k) : null;
    var to = toolCenter(4);
    var toPx = to ? [to[0] * k, to[1] * k] : (b ? [(b.x + b.w - 60 * b.s) * k, (b.y + 20 * b.s) * k] : [0, 0]);
    for (var i = flies.length - 1; i >= 0; i--) {
      var f = flies[i], el = t - f.t0;
      if (!f.from && f.fromId && V) {
        var fp0 = plotById(f.fromId);
        if (fp0) { var top0 = plotTop(V, fp0); f.from = V.sp(top0[0] - 16, top0[1] + 30); }
      }
      if (!f.from) {
        var gc = gameCanvas(), rc = gc ? gc.getBoundingClientRect() : null;
        var A0 = area();
        f.from = rc ? [(A0.x + A0.w / 2) * k, (A0.y + A0.h / 2) * k] : [0, 0];
      }
      var x = f.from[0], y = f.from[1], sc;
      if (el < 280) {
        var e1 = ease(el / 280, 'back');
        sc = s * (0.2 + 0.8 * e1);
        y = f.from[1] - 50 * s * e1;
      } else if (el < 500) {
        sc = s;
        y = f.from[1] - 50 * s;
      } else if (el < 1100) {
        var e2 = ease((el - 500) / 600, 'qin');
        sc = s * (1 - 0.55 * e2);
        x = f.from[0] + (toPx[0] - f.from[0]) * e2;
        y = f.from[1] - 50 * s + (toPx[1] - (f.from[1] - 50 * s)) * e2;
      } else {
        flies.splice(i, 1);
        pulseAt = t;
        dirty = true;
        countAdd(f.clip, f.add);
        continue;
      }
      var img = cropIcon(f.clip);
      g.save();
      g.translate(x, y);
      if (img) g.drawImage(img, -26 * sc, -26 * sc, 52 * sc, 52 * sc);
      else {
        g.beginPath();
        g.arc(0, 0, 18 * sc, 0, Math.PI * 2);
        g.fillStyle = '#FFD700';
        g.fill();
      }
      var pa = el < 450 ? 1 : Math.max(0, 1 - (el - 450) / 300);
      if (pa > 0) {
        g.globalAlpha = pa;
        txt(g, '+' + f.add, -40 * sc, -58 * sc, 80 * sc, Math.max(6, 18 * sc), '#fff', 'center', 'rgba(46,16,0,0.9)', 3);
      }
      g.restore();
    }
  }
  function countAdd(clip, n) {
    tradeBarnChanged();
    truckBarnChanged();
    if (clip === cbox.clip && now() - cbox.at < 3900) cbox.n += n;
    else cbox.n = n;
    cbox.clip = clip;
    cbox.at = now();
    cbox.pop = now();
  }
  function hudCount(g, b, k) {
    cbox.rect = null;
    if (!b || !cbox.clip) return;
    var el = now() - cbox.at;
    if (el > 3900) return;
    var a = el < 3500 ? 1 : 1 - (el - 3500) / 400, s = b.s;
    var popS = Math.max(0, 1 - (now() - cbox.pop) / 180) * 0.12;
    var rx, ry;
    if (!collapsed) { rx = b.x + (b.lp + 6 + 228) * s - 150 * s; ry = b.y - 44 * s - 10 * s; }
    else { rx = b.x + b.w - 150 * s; ry = b.y - 44 * s - 10 * s; }
    var u = s * k * (1 + popS);
    g.save();
    g.globalAlpha = a;
    g.translate(rx * k, ry * k);
    g.scale(u, u);
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.35)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 5;
    rr(g, 0, 0, 150, 44, 8);
    g.fillStyle = '#FFF6DD';
    g.fill();
    g.restore();
    g.lineWidth = 2;
    g.strokeStyle = '#C99F63';
    rr(g, 0, 0, 150, 44, 8);
    g.stroke();
    rr(g, 4, 3, 142, 16, 5);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.fill();
    var img = cropIcon(cbox.clip);
    if (img) g.drawImage(img, 108, 4, 36, 36);
    txt(g, '+' + cbox.n + ' ' + cropName(cbox.clip), 6, 9, 98, 17, 0x793A10, 'center');
    g.restore();
    var gc = gameCanvas(), rc = gc ? gc.getBoundingClientRect() : { left: 0, top: 0 };
    cbox.rect = { x: rc.left + rx * k, y: rc.top + ry * k, w: 150 * s * k, h: 44 * s * k };
  }
  // XP الزرع زي Family Farm: «+1 XP» بنجمة و «−50» بعملة لو البذرة اتشرت، بيطلعوا لفوق من الحتة ويختفوا.
  function floatTips(id, xp, cost, cur) {
    if (xp <= 0 && cost <= 0) return;
    floats.push({ id: id, xp: xp, cost: cost, cur: cur, t0: now() });
  }
  function hudFloats(g, b, k, S) {
    var t = now();
    floats = floats.filter(function (f) { return t - f.t0 < 1500; });
    if (!S) return;
    var V = view(S, k), s = b ? b.s * k : k;
    for (var i = 0; i < floats.length; i++) {
      var f = floats[i], p = plotById(f.id);
      if (!p) continue;
      var top = plotTop(V, p), c = V.sp(top[0], top[1] + 14), el = t - f.t0;
      var a = el < 200 ? el / 200 : el > 1100 ? Math.max(0, 1 - (el - 1100) / 400) : 1;
      var rows = [];
      if (f.xp > 0) rows.push({ text: '+' + f.xp + ' XP', star: true });
      if (f.cost > 0) rows.push({ text: '−' + n3(f.cost), star: false });
      var y0 = c[1] - (rows.length - 1) * 26 * s - 56 * s * ease(el / 1400, 'qout');
      g.save();
      g.globalAlpha = a;
      for (var j = 0; j < rows.length; j++) {
        var rw = rows[j], y = y0 + j * 26 * s, tw = txtW(g, rw.text, 17 * s), x = c[0] - (14 * s + tw) / 2 + 10 * s;
        if (rw.star) {
          g.save();
          g.translate(x, y);
          g.beginPath();
          for (var q = 0; q <= 10; q++) {
            var an = -Math.PI / 2 + q * Math.PI / 5, rad = (q % 2 === 0 ? 11 : 5.6) * s;
            if (q === 0) g.moveTo(rad * Math.cos(an), rad * Math.sin(an)); else g.lineTo(rad * Math.cos(an), rad * Math.sin(an));
          }
          g.fillStyle = '#FFD700';
          g.fill();
          g.lineWidth = 1.5 * s;
          g.strokeStyle = '#B4690A';
          g.stroke();
          g.restore();
        } else {
          coin(g, f.cur === 'DIAMOND', x, y, 22 * s);
        }
        g.save();
        g.font = 'bold ' + (17 * s) + 'px Arial';
        g.textBaseline = 'middle';
        g.textAlign = 'left';
        g.lineJoin = 'round';
        g.lineWidth = 3;
        g.strokeStyle = rw.star ? '#663300' : '#333333';
        g.strokeText(rw.text, x + 14 * s, y);
        g.fillStyle = '#fff';
        g.fillText(rw.text, x + 14 * s, y);
        g.restore();
      }
      g.restore();
    }
  }

  // ======================= المطر والعاصفة وقوس قزح =======================
  // ملفاتهم (farmhud/rain/bake.py): b"FRN1" + uint32 (big-endian) + zlib(JSON) + الـ PNG، على سيرفر الملفات.
  var rn = { data: {}, loading: {}, queue: [], now: null };
  handlers.farmrain = function (o) {
    if (!st || !o || o.kind == null) return;
    rainPlay(String(o.kind));
  };
  function rainPlay(kind) {
    if (!st || ['rain', 'thunderstorm', 'rainbow'].indexOf(kind) < 0) return;
    if (rn.queue.length > 4) return;
    rn.queue.push({ kind: kind });
    if (!rn.now) rainNext();
  }
  function rainNext() {
    var it = rn.queue.shift();
    rn.now = it || null;
    if (!it) return;
    it.t0 = now();
    it.waitUntil = now() + 15000;
    if (rn.data[it.kind]) it.start = now();
    else rainLoad(it.kind);
  }
  function rainOn() { return !!rn.now; }
  function rainLoad(kind) {
    if (rn.data[kind] || rn.loading[kind] === true) return;
    rn.loading[kind] = true;
    if (typeof DecompressionStream === 'undefined') { rn.loading[kind] = false; return; }
    fetch(fsRoot() + '/static/farmhud/rain1/' + kind + '.dat').then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      var b = new Uint8Array(buf);
      if (b.length < 8 || String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'FRN1') throw new Error('not a rain file');
      var n = ((b[4] << 24) >>> 0) + (b[5] << 16) + (b[6] << 8) + b[7];
      var z = b.subarray(8, 8 + n), png = b.subarray(8 + n);
      var ds = new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate')));
      return ds.text().then(function (json) {
        var data = JSON.parse(json);
        return new Promise(function (ok, bad) {
          var img = new Image();
          var url = URL.createObjectURL(new Blob([png], { type: 'image/png' }));
          img.onload = function () { URL.revokeObjectURL(url); data.img = img; ok(data); };
          img.onerror = function () { URL.revokeObjectURL(url); bad(new Error('png')); };
          img.src = url;
        });
      });
    }).then(function (data) {
      rn.data[kind] = data;
      rn.loading[kind] = true;
    }).catch(function () {
      rn.loading[kind] = false;
    });
  }
  // فوق المزرعة وتحت شريط المزرعة، جوه شاشة اللعبة بس: أسود لحد 60% في ثانية، والأنيميشن على قد الشاشة وفي نصها.
  function rainDraw(g, r, k) {
    var it = rn.now;
    if (!it) return;
    var t = now(), A = area();
    var X = A.x * k, Y = A.y * k, W = A.w * k, H = A.h * k;
    var d = rn.data[it.kind];
    if (d && it.start == null) it.start = t;
    g.save();
    g.beginPath();
    g.rect(X, Y, W, H);
    g.clip();
    g.fillStyle = 'rgba(0,0,0,' + (0.6 * Math.min(1, (t - it.t0) / 1000)) + ')';
    g.fillRect(X, Y, W, H);
    if (it.start == null) {
      g.restore();
      if (t > it.waitUntil || rn.loading[it.kind] === false) rainEnd(it);
      return;
    }
    var frame = Math.floor((t - it.start) * Number(d.fps) / 1000);
    if (frame > (d.dur | 0)) {
      g.restore();
      rainEnd(it);
      return;
    }
    var fr = d.fr[Math.min(frame, d.fr.length - 1)] || [], s = Math.min(W / d.sw, H / d.sh);
    var ox = X + W / 2, oy = Y + H / 2 - Number(d.oy) * s;
    for (var i = 0; i + 5 < fr.length; i += 6) {
      var tx = d.tex[fr[i] | 0];
      if (!tx) continue;
      g.save();
      g.globalAlpha = Math.max(0, Math.min(1, Number(fr[i + 5])));
      g.translate(ox + Number(fr[i + 1]) * s, oy + Number(fr[i + 2]) * s);
      g.scale(Number(fr[i + 3]) * s, Number(fr[i + 4]) * s);
      g.drawImage(d.img, tx[0], tx[1], Math.max(1, tx[2]), Math.max(1, tx[3]), 0, 0, Math.max(1, tx[2]), Math.max(1, tx[3]));
      g.restore();
    }
    g.restore();
  }
  function rainEnd(it) {
    if (rn.now !== it) return;
    gameTip('كل الزرع ازدهر!');
    rn.now = null;
    if (own()) plotsRequest();
    rainNext();
  }
  function inGame(px, py) {
    var c = gameCanvas(), sw = num(4);
    if (!c || !(sw > 0)) return false;
    var r = c.getBoundingClientRect(), k = r.width / sw, A = area();
    var x = r.left + A.x * k, y = r.top + A.y * k;
    return px >= x && py >= y && px < x + A.w * k && py < y + A.h * k;
  }

  // ======================= أداة التحريك =======================
  // زي MoveTool بتاع Family Farm: دوسة ترفع الحاجة (حتة أرض بزرعتها، قطعة عفش، شنطة سماد)، والدوسة الجاية تحطها.
  // الصفحة مش شايفة صور القطع، فبيبان مكانها (أخضر = ينفع، أحمر = لأ) لحد ما السيرفر يرد، والأوضة بتترسم من جديد.
  var mv = null, mvSeq = 0, mvLastSend = -1e9;
  function moveWaiting() { return !!mv && !!mv.held && !!mv.held.sent && now() - mv.held.sentAt < 10000; }
  function moveStart() {
    if (mv) { if (!moveWaiting()) moveStop(); return; }
    if (!st) return;
    if (!own()) { gameTip('التحريك في مزرعتك بس.'); return; }
    if (plowWaiting()) return;
    plowStop();
    fertStop();
    closeBubble();
    mv = { ids: null, cells: null, fw: 0, fh: 0, pieces: [], held: null, note: null, noteAt: 0, hover: null };
    tapSync();
    moveSend({ info: true, grid: 1 });
  }
  function moveStop() {
    if (!mv) return;
    mv = null;
    tapSync();
    hideTip();
  }
  function moveSay(t) {
    gameTip(t);
    if (mv) { mv.note = t; mv.noteAt = now(); }
  }
  function moveSend(data) {
    mvSeq++;
    data.seq = mvSeq;
    var wait = Math.max(450 - (now() - mvLastSend), readyIn('farmmove') > 0 ? readyIn('farmmove') + 40 : 0), seq = mvSeq;
    var go = function () {
      if (!mv) return;
      mvLastSend = now();
      send('farmmove', data);
    };
    if (wait > 0) setTimeout(go, wait); else go();
    return seq;
  }
  handlers.farmmove = function (o) {
    if (!st || !o || !mv) return;
    if (o.ids && o.ids.length != null) {
      mv.ids = o.ids.map(Number);
      if (typeof o.cells === 'string' && (o.fw | 0) > 0 && o.cells.length === (o.fw | 0) * (o.fh | 0)) {
        mv.cells = o.cells;
        mv.fw = o.fw | 0;
        mv.fh = o.fh | 0;
      }
      mv.pieces = [];
      (o.pieces || []).forEach(function (p) {
        if (p && Number(p.id) > 0) mv.pieces.push({ id: Number(p.id), x: p.x | 0, z: p.z | 0, w: Math.max(1, p.w | 0), d: Math.max(1, p.d | 0),
          solid: p.solid !== false, farm: p.farm === true });
      });
      return;
    }
    var held = mv.held;
    if (o.ok === true) {
      if (!held || !held.sent || (o.seq | 0) !== held.seq) return;
      if (held.bag) {
        var b = bagOf(held.kind);
        if (b) { b.x = o.x | 0; b.z = o.z | 0; }
      } else {
        held.piece.x = o.x | 0;
        held.piece.z = o.z | 0;
        var fpp = plotById(held.piece.id);
        if (fpp) { fpp.x = o.x | 0; fpp.z = o.z | 0; }
      }
      mv.held = null;
      return;
    }
    if (!held || !held.sent || o.seq == null || (o.seq | 0) !== held.seq) return;
    held.sent = false;
    var code = o.fail != null ? String(o.fail) : o.errorCode != null ? String(o.errorCode) : '';
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') {
      held.sent = true;
      held.sentAt = now();
      setTimeout(function () {
        if (mv && mv.held === held && held.sent) held.seq = moveSend(held.bag ? { bag: held.kind, x: held.nx, z: held.nz } : { id: held.piece.id, x: held.nx, z: held.nz });
      }, 600);
      return;
    }
    if (code === 'BAD_PLACE') {
      held.bad = true;
      moveSay(moveReason(o.reason != null ? String(o.reason) : ''));
      return;
    }
    mv.held = null;
    if (code === 'NOT_FOUND') {
      moveSay('الحاجة دي مبقتش في المزرعة.');
      mv.ids = null;
      moveSend({ info: true, grid: 1 });
      bagsRequest();
    } else if (code === 'NOT_FARM' || code === '10') {
      gameTip('التحريك في مزرعتك بس.');
      moveStop();
    } else {
      moveSay('حصلت مشكلة، جرب تاني.');
    }
  };
  function moveReason(r) {
    if (r === 'overlap') return 'فيه حاجة في المكان ده.';
    if (r === 'bag') return 'فيه شنطة سماد في المكان ده.';
    if (r === 'door') return 'ده طريق الباب، سيبه فاضي.';
    if (r === 'area') return 'الحاجة دي متتحطش في المكان ده.';
    if (r === 'design') return 'فيه قطعة في المزرعة مكانها مش مظبوط. اخرج وادخل المزرعة تاني وجرّب.';
    return 'المكان ده برا الأرض.';
  }
  function movePieceAt(x, z) {
    if (!mv) return null;
    var best = null;
    for (var i = 0; i < mv.pieces.length; i++) {
      var p = mv.pieces[i];
      if (x >= p.x && x < p.x + p.w && z >= p.z && z < p.z + p.d) {
        if (!best || (p.solid && !best.solid)) best = p;
      }
    }
    return best;
  }
  function moveBusyPlot(id) {
    return !!hv.bars[id] || hv.queue.indexOf(id) >= 0 || !!fq.pending[id];
  }
  function moveLiftBag(b) {
    if (!mv || mv.held) return;
    if (mv.ids == null) { moveSay('استنى ثانية...'); return; }
    mv.note = null;
    mv.held = { bag: true, kind: b.kind, w: 2, d: 2, gx: 0, gz: 0, x: b.x, z: b.z, nx: b.x, nz: b.z, sent: false, bad: false };
  }
  function moveTap(x, z) {
    if (!mv) return;
    if (mv.held) {
      if (mv.held.sent) { moveSay('استنى ثانية لحد ما يتحرك.'); return; }
      var h = mv.held, nx = x - h.gx, nz = z - h.gz;
      h.nx = nx;
      h.nz = nz;
      if (nx === h.x && nz === h.z) { mv.held = null; return; }
      if (!moveFits(h, nx, nz)) { h.bad = true; moveSay('المكان ده مينفعش.'); return; }
      h.bad = false;
      h.sent = true;
      h.sentAt = now();
      mv.note = null;
      h.seq = moveSend(h.bag ? { bag: h.kind, x: nx, z: nz } : { id: h.piece.id, x: nx, z: nz });
      return;
    }
    if (mv.ids == null) { moveSay('استنى ثانية...'); return; }
    var p = movePieceAt(x, z);
    if (!p || mv.ids.indexOf(p.id) < 0) { moveSay('دوس على حاجة في مزرعتك عشان تحركها.'); return; }
    if (p.farm && moveBusyPlot(p.id)) { moveSay('استنى لحد ما اللي بتعمله في الحتة دي يخلص.'); return; }
    mv.note = null;
    mv.held = { bag: false, piece: p, w: p.w, d: p.d, gx: x - p.x, gz: z - p.z, x: p.x, z: p.z, nx: p.x, nz: p.z, sent: false, bad: false };
  }
  function movePutBack() {
    if (mv && mv.held && !mv.held.sent) mv.held = null;
  }
  // نفس فحص الصفحة في الفلاش: الخانات موجودة ومش حيطة، مش كلها برا، ومفيش قطعة (السجاد تحت أي حاجة) ولا شنطة.
  function moveFits(h, x, z) {
    if (!mv.cells) return true;
    var allOut = true;
    for (var dz = 0; dz < h.d; dz++) {
      for (var dx = 0; dx < h.w; dx++) {
        var cx = x + dx, cz = z + dz;
        if (cx < 0 || cz < 0 || cx >= mv.fw || cz >= mv.fh) return false;
        var c = mv.cells.charCodeAt(cz * mv.fw + cx);
        if (c === 48) return false;
        if (c !== 50) allOut = false;
      }
    }
    if (allOut) return false;
    var self = h.bag ? null : h.piece;
    for (var i = 0; i < mv.pieces.length; i++) {
      var p = mv.pieces[i];
      if (p === self) continue;
      if (!h.bag && (!p.solid || !self.solid)) continue;
      if (p.x < x + h.w && x < p.x + p.w && p.z < z + h.d && z < p.z + p.d) return false;
    }
    for (var j = 0; j < bg.list.length; j++) {
      var b = bg.list[j];
      if (h.bag && b.kind === h.kind) continue;
      if (b.x < x + h.w && x < b.x + 2 && b.z < z + h.d && z < b.z + 2) return false;
    }
    return true;
  }
  function moveSceneDraw(g, V) {
    if (!mv) return;
    var h = mv.held;
    if (h) {
      var x = h.nx, z = h.nz;
      if (!h.sent && lastPtr.mouse && mv.hover) { x = mv.hover.x - h.gx; z = mv.hover.z - h.gz; }
      var okp = !h.bad && moveFits(h, x, z);
      if (!h.sent && lastPtr.mouse) { h.bad = false; okp = moveFits(h, x, z); }
      g.save();
      g.globalAlpha = h.sent ? 0.5 : 1;
      plowPoly(g, V.pt, h.x, h.z, h.w, h.d);
      g.setLineDash([4, 4]);
      g.lineWidth = Math.max(1, 2 * V.lw);
      g.strokeStyle = 'rgba(255,255,255,0.8)';
      g.stroke();
      g.setLineDash([]);
      plowPoly(g, V.pt, x, z, h.w, h.d);
      g.fillStyle = okp ? 'rgba(124,209,98,0.45)' : 'rgba(227,26,42,0.45)';
      g.fill();
      g.lineWidth = Math.max(1, 2 * V.lw);
      g.strokeStyle = okp ? '#6DFF3A' : '#FF3E40';
      g.stroke();
      if (h.bag) {
        var p = fertBag(h.kind);
        var c = V.g2((x + 1) * CELL, (z + 1) * CELL), tl = V.sp(Math.round(c[0] - p[6] / 2 + p[4]), Math.round(c[1] + 14 - p[7] + p[5]));
        apiece(g, A2, p, tl[0], tl[1], p[2] * V.lw, p[3] * V.lw, 0.85);
      }
      g.restore();
      return;
    }
    if (mv.hover && lastPtr.mouse && mv.ids) {
      var q = movePieceAt(mv.hover.x, mv.hover.z);
      if (q && mv.ids.indexOf(q.id) >= 0) {
        g.save();
        plowPoly(g, V.pt, q.x, q.z, q.w, q.d);
        g.fillStyle = 'rgba(255,255,102,0.25)';
        g.fill();
        g.lineWidth = Math.max(1, 3 * V.lw);
        g.strokeStyle = '#FFFF66';
        g.shadowColor = '#FFFF66';
        g.shadowBlur = 6;
        g.stroke();
        g.restore();
      }
    }
  }
  function moveBarText() {
    if (!mv) return '';
    if (mv.note && now() - mv.noteAt < 2500) return mv.note;
    if (mv.ids == null) return 'استنى ثانية...';
    if (mv.held && mv.held.sent) return 'بيتحرك...';
    if (mv.held) return 'دوس على المكان الجديد (الأخضر ينفع) - Esc يرجّعها';
    return 'دوس على أي حاجة في مزرعتك عشان تحركها';
  }

  // ======================= فوق اللعبة (ph) =======================
  var tbar = null;
  function hudDraw(g, r, k) {
    var b = barGeo(), S = sceneNums();
    tbar = null;
    if (pl) plowBar(g, r, k);
    if (b && (fe || mv || ck)) {
      var q = fe ? toolBar(g, b, k, fertIcon(fe.kind), A2, fertBarText())
        : ck ? toolBar(g, b, k, null, cropIcon('farmchicken'), ckBarText())
        : toolBar(g, b, k, 'T_PUZZLE', atlas, moveBarText());
      tbar = { x: r.left + q.x, y: r.top + q.y, u: q.u, kind: fe ? 'fcancel' : ck ? 'ccancel' : 'mcancel' };
    }
    hudFloats(g, b, k, S);
    hudCount(g, b, k);
    hudFly(g, b, k, S);
    beeDraw(g, k);
    questBtnDraw(g, k);
    dailyBtnDraw(g, k);
    tradeBtnDraw(g, k);
    truckBtnDraw(g, k);
    if (lastPtr.mouse && lastPtr.x >= 0 && (fe || mv || ck) && inGame(lastPtr.x, lastPtr.y) && !find(lastPtr.x, lastPtr.y)) {
      var cx = lastPtr.x - r.left, cy = lastPtr.y - r.top, s = b ? b.s * k : k;
      if (fe) apiece(g, A2, fertIcon(fe.kind), cx + 10 * s, cy + 6 * s, 44 * s, 44 * s);
      else if (ck) { var hen = cropIcon('farmchicken'); if (hen) g.drawImage(hen, cx + 8 * s, cy + 4 * s, 52 * s, 52 * s); }
      else if (atlasReady) apiece(g, atlas, P.T_PUZZLE, cx + 12 * s, cy + 8 * s, 34 * s, 36 * s);
    }
  }
  function hudFind(px, py) {
    var ph2 = plowFind(px, py);
    if (ph2) return ph2;
    var qf = questFind(px, py);
    if (qf) return qf;
    var dfd = dailyFind(px, py);
    if (dfd) return dfd;
    var tfd = tradeFind(px, py);
    if (tfd) return tfd;
    var kfd = truckFind(px, py);
    if (kfd) return kfd;
    if (tbar) {
      var lx = (px - tbar.x) / tbar.u, ly = (py - tbar.y) / tbar.u;
      if (lx >= 0 && ly >= 0 && lx < 380 && ly < 44) {
        if ((lx - 22) * (lx - 22) + (ly - 22) * (ly - 22) <= 17 * 17) return { kind: tbar.kind, tip: 'إلغاء' };
        return { kind: 'none' };
      }
    }
    if (cbox.rect && px >= cbox.rect.x && py >= cbox.rect.y && px < cbox.rect.x + cbox.rect.w && py < cbox.rect.y + cbox.rect.h) {
      return { kind: 'count', tip: 'الحظيرة' };
    }
    return null;
  }

  // ======================= البانلات (السوق والحظيرة) =======================
  // نفس FarmShopPanel / FarmBarnPanel بتوع الفلاش (tools/core-patches/farm-shop-panel و farm-barn-panel) بنفس الصور
  // (farmshop1.png / farmbarn1.png) والمقاسات، مرسومين على كانفس فوق اللعبة.
  var SP = { SKIN: [0, 0, 754, 593], TAB_ON: [0, 595, 124, 48], TAB_OFF: [126, 595, 124, 48], PILL: [314, 595, 113, 21],
    ICON_ORGANIC: [0, 645, 80, 80], ICON_SUPER: [82, 645, 80, 80], COIN: [164, 645, 63, 64], GEM: [229, 645, 78, 64],
    ICON_RAIN: [309, 645, 75, 75], ICON_STORM: [386, 645, 75, 75], ICON_RAINBOW: [463, 645, 75, 75],
    ICON_KETTLE: [540, 645, 80, 80], ICON_SUPERKETTLE: [622, 645, 80, 80] };
  var BP = { SKIN: [0, 0, 761, 595], CARD: [0, 597, 186, 111], QTY: [188, 597, 88, 29], UP: [278, 597, 18, 14], UP_ON: [298, 597, 18, 14],
    CHECK_OFF: [318, 597, 41, 37], CHECK_ON: [361, 597, 41, 37], GOLD_BOX: [404, 597, 114, 29], COINS: [520, 597, 22, 19],
    GREEN: [544, 597, 195, 43], CLOSE: [0, 710, 52, 56] };
  var BROWN = 0x793A10, WOOD_DARK = 0x3A1A06, GREEN_TXT = 0x3C7A12;
  var pan = null, panSeq = 0, panSent = {};
  var shopCache = { list: null, aids: null, animals: null, trees: null, bags: {}, gold: -1, diamonds: -1, level: 0, at: -1e9 };
  function panLater(cmd) {
    var l = panSent[cmd], r = readyIn(cmd);
    return Math.max(l == null ? 0 : 1150 - (now() - l), r > 0 ? r + 40 : 0, 0);
  }
  function panTimer(fn, ms) {
    var p = pan;
    return setTimeout(function () { if (pan === p) fn(); }, ms);
  }
  function panSay(text, bad) {
    if (!pan) return;
    pan.note = text;
    pan.noteBad = bad;
    pan.noteAt = now();
    pan.dirty = true;
  }
  function panNote() { return pan && pan.note && now() - pan.noteAt < 5000 ? pan.note : ''; }
  function failCode(o) { return o.fail != null ? String(o.fail) : o.errorCode != null ? String(o.errorCode) : null; }
  function curName(cur) { return cur === 'DIAMOND' ? 'جوهرة' : 'ذهب'; }

  function panelClose() {
    if (!pan) return;
    pan = null;
    if (pp) pp.style.display = 'none';
    hideTip();
  }

  // ---- السوق
  // الزرع ورا بعض (طلب صاحب اللعبة 11-27، زي الفلاش FRMSHP.14): بعد أول زرعة (أو بذرة اختارها من غير أرض) البانل بيصغر
  // لشريط فوق «بتزرع: …» فيه «غيّر البذرة» و ✕، وكل دوسة على أرض فاضية بتتزرع بنفس البذرة؛ الدوسات السريعة بتستنى دورها.
  function shopArm(pid) {
    var p = pan;
    if (!p) return;
    p.arm = pid;
    p.mini = pid > 0;
    p.page = 'seeds';
    p.W = p.mini ? 430 : 754;
    p.H = p.mini ? 72 : 593;
    p.ox = 0;
    p.oy = 0;
    p.dirty = true;
  }
  function shopNext() {
    var p = pan, id = 0;
    if (!p || p.kind !== 'shop' || !p.mini || p.busy || !(p.arm > 0)) return;
    while (p.queue.length > 0 && !(id > 0)) id = p.queue.shift() | 0;
    if (!(id > 0)) return;
    p.plot = id;
    shopPlant(p.arm);
  }
  function shopOpen(page, plot) {
    if (!st) return;
    if (pan && pan.kind === 'shop' && pan.mini && pan.arm > 0 && plot > 0) {
      if (pan.queue.indexOf(plot) < 0 && !(pan.busy && pan.plot === plot)) pan.queue.push(plot);
      pan.dirty = true;
      shopNext();
      return;
    }
    if (pan && pan.kind === 'shop') {
      if (plot > 0) {
        pan.plot = plot;
        pan.page = 'seeds';
        panSay('اختار البذرة للحتة دي', false);
        if (now() - shopCache.at > 60000 && !pan.loading) shopList();
      } else if (page === 'aids' && pan.page !== 'aids') {
        pan.page = 'aids';
        pan.pg = 0;
        if (!pan.aids && !pan.aidsLoading) shopAids();
      } else if ((page === 'animals' || page === 'machines') && pan.page !== page) {
        pan.page = page;
        pan.pg = 0;
        if (!pan.animals && !pan.animalsLoading) shopAnimals();
      } else if (page === 'trees' && pan.page !== page) {
        pan.page = page;
        pan.pg = 0;
        if (!pan.trees && !pan.treesLoading) shopTrees();
      }
      pan.dirty = true;
      return;
    }
    closeBubble();
    pan = { kind: 'shop', W: 754, H: 593, plot: plot > 0 ? plot : 0,
      page: page === 'aids' || page === 'animals' || page === 'machines' || page === 'trees' ? page : 'seeds',
      tab: 0, pg: 0, animals: shopCache.animals, animalsSeq: 0, animalsLoading: false, animalsFailed: false, animalBusy: false, animalBusyId: 0,
      animalWaitSeq: 0, mine: false, machinesOn: true,
      trees: shopCache.trees, treesSeq: 0, treesLoading: false, treesFailed: false, treesOff: false, treeBusy: false, treeBusyId: 0,
      treeWaitSeq: 0, treesMine: false,
      list: shopCache.list, aids: shopCache.aids, bags: shopCache.bags, gold: shopCache.gold, diamonds: shopCache.diamonds,
      level: shopCache.level, busy: false, busyPid: 0, waitSeq: 0, listSeq: 0, loading: false, failed: false, aidsSeq: 0, aidsLoading: false,
      aidsFailed: false, aidBusy: false, aidBusyId: 0, aidWaitSeq: 0, note: '', noteBad: false, noteAt: 0,
      hits: [], hover: null, dirty: true, ox: 0, oy: 0, drawnAt: 0, arm: 0, mini: false, queue: [], planted: 0, query: '' };
    if (pan.page === 'aids') shopAids(); else if (pan.page === 'animals' || pan.page === 'machines') shopAnimals();
    else if (pan.page === 'trees') shopTrees(); else shopList();
  }
  function shopLevel(o) {
    if (o.level != null && (o.level | 0) > 0) { pan.level = o.level | 0; shopCache.level = pan.level; }
  }
  function seedLocked(item) {
    return !!item && pan.level > 0 && (item.lvl | 0) > pan.level && (item.have | 0) <= 0;
  }
  function shopWallet(o) {
    if (o.gold != null) { pan.gold = Number(o.gold); shopCache.gold = pan.gold; }
    if (o.diamonds != null) { pan.diamonds = Number(o.diamonds); shopCache.diamonds = pan.diamonds; }
  }
  function shopList() {
    var p = pan, wait = panLater('farmshop');
    p.loading = true;
    panSeq++;
    p.listSeq = panSeq;
    var s = panSeq;
    clearTimeout(p.listTimer);
    p.listTimer = panTimer(function () {
      if (!p.loading) return;
      p.loading = false;
      if (!p.list) p.failed = true;
      p.dirty = true;
    }, wait + 7000);
    panTimer(function () {
      if (s !== p.listSeq) return;
      panSent.farmshop = now();
      send('farmshop', { seq: s });
    }, wait);
  }
  handlers.farmshop = function (o) {
    var p = pan;
    if (!p || p.kind !== 'shop' || !o || (o.seq != null && (o.seq | 0) !== p.listSeq)) return;
    p.loading = false;
    clearTimeout(p.listTimer);
    var code = failCode(o);
    if (code != null) {
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { shopList(); return; }
      if (!p.list) p.failed = true;
      panSay(shopErr(code, null), true);
      return;
    }
    if (o.list && o.list.length != null) {
      p.list = o.list;
      shopCache.list = p.list;
      shopCache.at = now();
    }
    shopLevel(o);
    shopWallet(o);
    p.failed = false;
    p.dirty = true;
  };
  function shopAids() {
    var p = pan, wait = panLater('farmaids');
    p.aidsLoading = true;
    panSeq++;
    p.aidsSeq = panSeq;
    var s = panSeq;
    clearTimeout(p.aidsTimer);
    p.aidsTimer = panTimer(function () {
      if (!p.aidsLoading) return;
      p.aidsLoading = false;
      if (!p.aids) p.aidsFailed = true;
      p.dirty = true;
    }, wait + 7000);
    panTimer(function () {
      if (s !== p.aidsSeq) return;
      panSent.farmaids = now();
      send('farmaids', { seq: s });
    }, wait);
  }
  handlers.farmaids = function (o) {
    var p = pan;
    if (!p || p.kind !== 'shop' || !o || (o.seq != null && (o.seq | 0) !== p.aidsSeq)) return;
    p.aidsLoading = false;
    clearTimeout(p.aidsTimer);
    var code = failCode(o);
    if (code != null) {
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { shopAids(); return; }
      if (!p.aids) p.aidsFailed = true;
      p.dirty = true;
      return;
    }
    if (o.list && o.list.length != null) { p.aids = o.list; shopCache.aids = p.aids; }
    if (o.bags) { p.bags = o.bags; shopCache.bags = p.bags; }
    shopWallet(o);
    p.aidsFailed = false;
    p.dirty = true;
  };
  // ---- تاب «الشجر» (farmtrees / farmtreebuy، migration 125، زي الفلاش FRMSHP.17): شجرهم بلفلاتهم وأسعارهم، والشجرة
  // اللي بتتشري السيرفر بيحطها لوحده في مزرعتي (2×2 أقرب مكان لنصها) والأوضة بتترسم تاني.
  function shopTrees() {
    var p = pan, wait = panLater('farmtrees');
    p.treesLoading = true;
    panSeq++;
    p.treesSeq = panSeq;
    var s = panSeq;
    clearTimeout(p.treesTimer);
    p.treesTimer = panTimer(function () {
      if (!p.treesLoading) return;
      p.treesLoading = false;
      if (!p.trees) p.treesFailed = true;
      p.dirty = true;
    }, wait + 7000);
    panTimer(function () {
      if (s !== p.treesSeq) return;
      panSent.farmtrees = now();
      send('farmtrees', { seq: s });
    }, wait);
  }
  handlers.farmtrees = function (o) {
    var p = pan;
    if (!p || p.kind !== 'shop' || !o || (o.seq != null && (o.seq | 0) !== p.treesSeq)) return;
    p.treesLoading = false;
    clearTimeout(p.treesTimer);
    var code = failCode(o);
    if (code != null) {
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { shopTrees(); return; }
      if (code === 'TREES_OFF') { p.trees = []; p.treesOff = true; p.dirty = true; return; }
      if (!p.trees) p.treesFailed = true;
      p.dirty = true;
      return;
    }
    if (o.list && o.list.length != null) { p.trees = o.list; shopCache.trees = p.trees; }
    p.treesOff = false;
    p.treesMine = (o.mine | 0) === 1;
    shopLevel(o);
    shopWallet(o);
    p.treesFailed = false;
    p.dirty = true;
  };
  function treeFind(id) {
    var l = pan && pan.trees;
    if (!l) return null;
    for (var i = 0; i < l.length; i++) if ((l[i].id | 0) === id) return l[i];
    return null;
  }
  function shopBuyTree(id) {
    var p = pan, item = treeFind(id);
    if (!p || p.treeBusy || !item) return;
    if (animalLocked(item)) { panSay(String(item.name) + ' بتتفتح في المستوى ' + (item.lvl | 0) + '، وإنت في المستوى ' + p.level, true); return; }
    if (!p.treesMine) { panSay('الشجر بيتشري لمزرعتك وإنت جواها', true); return; }
    p.treeBusy = true;
    p.treeBusyId = id;
    panSeq++;
    p.treeWaitSeq = panSeq;
    var s = panSeq, wait = panLater('farmtreebuy');
    panTimer(function () {
      if (s !== p.treeWaitSeq) return;
      panSent.farmtreebuy = now();
      if (!send('farmtreebuy', { id: id, seq: s })) p.treeBusy = false;
    }, wait);
    p.treeTimer = panTimer(function () {
      if (!p.treeBusy) return;
      p.treeBusy = false;
      panSay('السيرفر مردش، جرب تاني', true);
      shopTrees();
    }, wait + 9000);
    panSay('', false);
  }
  handlers.farmtreebuy = function (o) {
    if (!o) return;
    if (o.ok === true && st) setTimeout(plotsRequest, 600);
    var p = pan;
    if (!p || p.kind !== 'shop' || !p.treeBusy || o.seq == null || (o.seq | 0) !== p.treeWaitSeq) return;
    clearTimeout(p.treeTimer);
    p.treeBusy = false;
    var item = treeFind(p.treeBusyId);
    if (o.ok === true) {
      if (item) item.have = o.have | 0;
      shopWallet(o);
      gameTip('اتشرت ' + (item ? String(item.name) : 'الشجرة') + ' (−' + n3(o.cost) + ' ' + curName(String(o.cur))
        + '). اتحطت في مزرعتك، وتقدر تحركها بأداة التحريك. هتطرح ' + (item && item.fname ? String(item.fname) + ' ' : '') + 'بعد '
        + timeText(Number(o.prod)));
      panelClose();
      return;
    }
    var code = failCode(o);
    if (code === 'NO_BALANCE') panSay(item && String(item.cur) === 'DIAMOND' ? 'جواهرك مش كفاية' : 'دهبك مش كفاية', true);
    else if (code === 'LIMIT') panSay('وصلت لأقصى عدد من الشجرة دي' + (o.max != null ? ' (' + n3(o.max) + ')' : ''), true);
    else if (code === 'NO_PLACE') panSay('مفيش مكان فاضي في المزرعة. فضّي مكان 2×2 وجرب تاني', true);
    else if (code === 'LOCKED') {
      shopLevel(o);
      if (item && o.need != null) item.lvl = o.need | 0;
      panSay((item ? String(item.name) : 'دي') + ' بتتفتح في المستوى ' + (o.need | 0), true);
    }
    else if (code === 'NOT_MY_FARM') panSay('الشجر بيتشري لمزرعتك وإنت جواها', true);
    else if (code === 'NOT_SOLD') { panSay('الشجرة دي مش متاحة دلوقتي', true); shopTrees(); }
    else if (code === 'TREES_OFF') { p.treesOff = true; p.trees = []; panSay('الشجر جاي قريباً', true); }
    else if (code === 'BAD_PLACE') panSay('فيه قطعة في المزرعة مكانها مش مظبوط. اخرج وادخل المزرعة تاني وجرّب', true);
    else if (code === 'FLOOD' || code === 'EXTENSION_IDLE') panSay('استنى ثانية ودوس تاني', true);
    else panSay(shopErr(code == null ? 'SYSTEM_ERROR' : code, null), true);
  };
  // كارت الشجرة (كارت سوقهم): الاسم، صورتهم، «بتطرح <الثمرة>»، كل قد إيه وسعر الثمرة، السعر (دهب أو جواهر) و«اشتري»؛ فوق لفلي:
  // «مقفولة» الحمرا و«مستوى N» زي البذور.
  function treeCard(g, item, px, py, CW, CH) {
    var p = pan, clip = String(item.clip), id = item.id | 0, price = Number(item.price), cur = String(item.cur);
    var lock = animalLocked(item), have = item.have | 0;
    var fruit = item.fname ? String(item.fname) : cropName(String(item.fruit));
    g.save();
    g.translate(px, py);
    cardBg(g, CW, CH);
    txt(g, String(item.name), 6, 4, CW - 12, 15, BROWN, 'center');
    var ic = cropIcon(clip);
    if (ic) g.drawImage(ic, (CW - 72) / 2, 24, 72, 72);
    else { g.beginPath(); g.arc(CW / 2, 60, 28, 0, Math.PI * 2); g.fillStyle = 'rgba(228,207,170,0.5)'; g.fill(); }
    if (lock) {
      rr(g, (CW - 96) / 2, 99, 96, 19, 6);
      g.fillStyle = '#E02020';
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = '#9E1010';
      g.stroke();
      txt(g, 'مقفولة', (CW - 96) / 2 + 2, 100, 92, 12, '#fff', 'center');
      txt(g, 'محتاجة مستوى ' + (item.lvl | 0), 4, 120, CW - 8, 12, 0xE02020, 'center');
    } else {
      apiece(g, AS, SP.PILL, (CW - 113) / 2, 99, 113, 21);
      txt(g, 'بتطرح ' + fruit, (CW - 113) / 2, 99, 113, 11, BROWN, 'center');
      txt(g, 'كل ' + timeText(Number(item.time)) + ((item.sell | 0) > 0 ? ' - بـ ' + n3(item.sell | 0) + ' دهب' : '')
        + (have > 0 ? ' - معاك ' + n3(have) : ''), 4, 120, CW - 8, 11, GREEN_TXT, 'center');
    }
    var poor = cur === 'DIAMOND' ? p.diamonds >= 0 && p.diamonds < price : p.gold >= 0 && p.gold < price;
    var pt = n3(price), pw = txtW(g, pt, 15) + 6, rx = Math.round((CW - (20 + pw)) / 2);
    shopCoin(g, cur === 'DIAMOND', rx + 8, 148, 18);
    txt(g, pt, rx + 18, 139, pw + 4, 15, poor ? 0xCC3333 : BROWN, 'left');
    var mine = p.treeBusy && p.treeBusyId === id, bid = 'tree_' + id;
    button(g, bid, mine ? '...' : lock ? 'مستوى ' + (item.lvl | 0) : 'اشتري', 18, 160, CW - 36, 25, !p.treeBusy && !lock, cur === 'DIAMOND', px, py);
    if (lock && !p.treeBusy) phit(px + 18, py + 160, CW - 36, 25, bid);
    g.restore();
  }
  function shopAnimals() {
    var p = pan, wait = panLater('farmanimals');
    p.animalsLoading = true;
    panSeq++;
    p.animalsSeq = panSeq;
    var s = panSeq;
    clearTimeout(p.animalsTimer);
    p.animalsTimer = panTimer(function () {
      if (!p.animalsLoading) return;
      p.animalsLoading = false;
      if (!p.animals) p.animalsFailed = true;
      p.dirty = true;
    }, wait + 7000);
    panTimer(function () {
      if (s !== p.animalsSeq) return;
      panSent.farmanimals = now();
      send('farmanimals', { seq: s });
    }, wait);
  }
  handlers.farmanimals = function (o) {
    var p = pan;
    if (!p || p.kind !== 'shop' || !o || (o.seq != null && (o.seq | 0) !== p.animalsSeq)) return;
    p.animalsLoading = false;
    clearTimeout(p.animalsTimer);
    var code = failCode(o);
    if (code != null) {
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { shopAnimals(); return; }
      if (code === 'ANIMALS_OFF') { p.animals = []; panSay('الحيوانات جاية قريباً', false); return; }
      if (!p.animals) p.animalsFailed = true;
      p.dirty = true;
      return;
    }
    if (o.list && o.list.length != null) { p.animals = o.list; shopCache.animals = p.animals; }
    p.mine = (o.mine | 0) === 1;
    p.machinesOn = o.machines == null || (o.machines | 0) === 1;
    shopLevel(o);
    shopWallet(o);
    p.animalsFailed = false;
    p.dirty = true;
  };
  function animalFind(id) {
    var l = pan && pan.animals;
    if (!l) return null;
    for (var i = 0; i < l.length; i++) if ((l[i].id | 0) === id) return l[i];
    return null;
  }
  function itemMachine(item) { return !!item && String(item.kind) === 'machine'; }
  function itemHive(item) { return !!item && String(item.kind) === 'hive'; }
  function itemCoop(item) { return !!item && String(item.kind) === 'coop'; }
  function itemSheep(item) { return !!item && String(item.kind) === 'sheep'; }
  function itemChicken(item) { return !!item && String(item.kind) === 'chicken'; }
  function animalLocked(item) { return !!item && pan && pan.level > 0 && (item.lvl | 0) > pan.level; }
  // كارت الفرخة: نفس id العشة و kind chicken (عشة الفراخ، migration 107).
  function chickenFind(id) {
    var l = pan && pan.animals;
    if (!l) return null;
    for (var i = 0; i < l.length; i++) if ((l[i].id | 0) === id && itemChicken(l[i])) return l[i];
    return null;
  }
  function shopBuyChicken(id) {
    var p = pan, item = chickenFind(id);
    if (!p || p.animalBusy || !item) return;
    if (animalLocked(item)) { panSay('الفراخ بتتفتح في المستوى ' + (item.lvl | 0) + '، وإنت في المستوى ' + p.level, true); return; }
    if (!p.mine) { panSay('الفراخ بتتحط في مزرعتك وإنت جواها', true); return; }
    if ((item.coops | 0) <= 0) { panSay('محتاج ' + cropName(String(item.coop)) + ' الأول، اشتريها من هنا', true); return; }
    if ((item.free | 0) <= 0) { panSay('كل العشش فيها ' + (item.max | 0) + ' فراخ، اشتري عشة تانية', true); return; }
    if (p.gold >= 0 && p.gold < Number(item.price)) { panSay('دهبك مش كفاية', true); return; }
    var price = Number(item.price) | 0, coopName = cropName(String(item.coop));
    panelClose();
    ckStart(price);
    gameTip('دوس على ' + coopName + ' عشان تحط فيها الفرخة (' + n3(price) + ' دهب)');
  }
  function shopBuyAnimal(id) {
    var p = pan;
    if (!p || p.animalBusy || !animalFind(id)) return;
    if (animalLocked(animalFind(id))) {
      panSay(String(animalFind(id).name) + ' بتتفتح في المستوى ' + (animalFind(id).lvl | 0) + '، وإنت في المستوى ' + p.level, true);
      return;
    }
    if (!p.mine) { panSay(itemMachine(animalFind(id)) ? 'الآلات بتتشري لمزرعتك وإنت جواها' : 'الحيوانات بتتشري لمزرعتك وإنت جواها', true); return; }
    p.animalBusy = true;
    p.animalBusyId = id;
    panSeq++;
    p.animalWaitSeq = panSeq;
    var s = panSeq, wait = panLater('farmanimalbuy');
    panTimer(function () {
      if (s !== p.animalWaitSeq) return;
      panSent.farmanimalbuy = now();
      if (!send('farmanimalbuy', { id: id, seq: s })) p.animalBusy = false;
    }, wait);
    p.animalTimer = panTimer(function () {
      if (!p.animalBusy) return;
      p.animalBusy = false;
      panSay('السيرفر مردش، جرب تاني', true);
      shopAnimals();
    }, wait + 9000);
    panSay('', false);
  }
  handlers.farmanimalbuy = function (o) {
    if (!o) return;
    if (o.ok === true && st) setTimeout(plotsRequest, 600);
    var p = pan;
    if (!p || p.kind !== 'shop' || !p.animalBusy || o.seq == null || (o.seq | 0) !== p.animalWaitSeq) return;
    clearTimeout(p.animalTimer);
    p.animalBusy = false;
    var item = animalFind(p.animalBusyId);
    if (o.ok === true) {
      if (item) item.have = o.have | 0;
      shopWallet(o);
      gameTip('اتشرت ' + (item ? String(item.name) : 'البقرة') + ' (−' + n3(o.cost) + ' ' + curName(String(o.cur)) + ')' + (itemSheep(item)
        ? '. اتحط في مزرعتك، وتقدر تحركه بأداة التحريك. دوس عليه عشان تحط قمح من المخزن' : '. اتحطت في مزرعتك، وتقدر تحركها بأداة التحريك'
        + (itemMachine(item) ? '. دوس عليها عشان تحط فيها لبن من المخزن' : itemHive(item) ? '. النحل بيروح لوحده للبرسيم اللي استوى، ودوس عليها عشان تلم العسل'
          : itemCoop(item) ? '. فيها فرخة، دوس عليها عشان تحط درة من المخزن، وزوّد فراخ من كارت الفرخة' : '')));
      panelClose();
      return;
    }
    var code = failCode(o);
    if (code === 'NO_BALANCE') panSay(item && String(item.cur) === 'DIAMOND' ? 'جواهرك مش كفاية' : 'دهبك مش كفاية', true);
    else if (code === 'LIMIT') { if (item && o.have != null) item.have = o.have | 0; panSay('وصلت لأقصى عدد في المزرعة' + (o.max != null ? ' (' + n3(o.max) + ')' : ''), true); }
    else if (code === 'NO_PLACE') panSay('مفيش مكان فاضي في المزرعة. فضّي مكان ' + (itemCoop(item) ? '4×4' : '3×3') + ' وجرب تاني', true);
    else if (code === 'LOCKED') {
      shopLevel(o);
      if (item && o.need != null) item.lvl = o.need | 0;
      panSay((item ? String(item.name) : 'دي') + ' بتتفتح في المستوى ' + (o.need | 0), true);
    }
    else if (code === 'COOPS_OFF') { panSay('عشة الفراخ جاية قريباً', true); shopAnimals(); }
    else if (code === 'SHEEP_OFF') { panSay('الخروف جاي قريباً', true); shopAnimals(); }
    else if (code === 'NOT_MY_FARM') panSay(itemMachine(item) ? 'الآلات بتتشري لمزرعتك وإنت جواها' : 'الحيوانات بتتشري لمزرعتك وإنت جواها', true);
    else if (code === 'NOT_SOLD') { panSay('ده مش متاح دلوقتي', true); shopAnimals(); }
    else if (code === 'ANIMALS_OFF') panSay('الحيوانات جاية قريباً', true);
    else if (code === 'MACHINES_OFF') { p.machinesOn = false; panSay('الآلات جاية قريباً', true); shopAnimals(); }
    else if (code === 'BEES_OFF') { panSay('خلية النحل جاية قريباً', true); shopAnimals(); }
    else if (code === 'BAD_PLACE') panSay('فيه قطعة في المزرعة مكانها مش مظبوط. اخرج وادخل المزرعة تاني وجرّب', true);
    else if (code === 'FLOOD' || code === 'EXTENSION_IDLE') panSay('استنى ثانية ودوس تاني', true);
    else panSay(shopErr(code == null ? 'SYSTEM_ERROR' : code, null), true);
  };
  function shopFind(pid) {
    var l = pan && pan.list;
    if (!l) return null;
    for (var i = 0; i < l.length; i++) if ((l[i].pid | 0) === pid) return l[i];
    return null;
  }
  function aidFind(id) {
    var l = pan && pan.aids;
    if (!l) return null;
    for (var i = 0; i < l.length; i++) if ((l[i].id | 0) === id) return l[i];
    return null;
  }
  function shopErr(code, item) {
    if (code === 'NO_BALANCE') return item && String(item.cur) === 'DIAMOND' ? 'جواهرك مش كفاية' : 'دهبك مش كفاية';
    if (code === 'FARM_MUST_BE_EMPTY') return 'الحتة دي اتزرعت خلاص';
    if (code === 'NOT_SOLD') return 'البذرة دي مش متاحة دلوقتي';
    if (code === 'LOCKED') return item && (item.lvl | 0) > 0 ? 'البذرة دي بتتفتح في المستوى ' + (item.lvl | 0) : 'البذرة دي لسه مقفولة على مستواك';
    if (code === 'BUSY') return 'فيه شرا شغال، استنى ثانية';
    if (code === '10') return 'دي مش مزرعتك';
    if (code === '5003') return 'الحتة دي مش موجودة';
    if (code === 'FarmNA') return 'المزرعة مقفولة دلوقتي';
    if (code === 'GUEST_NOT_ALLOWED') return 'لازم تسجل دخول الأول';
    return 'حصلت مشكلة، جرب تاني';
  }
  function shopPlant(pid) {
    var p = pan, item = shopFind(pid);
    if (!p || p.busy || !item) return;
    if (seedLocked(item)) { panSay('البذرة دي بتتفتح في المستوى ' + (item.lvl | 0) + '، وإنت في المستوى ' + p.level, true); return; }
    if (p.plot <= 0) { shopArm(pid); panSay('دوس على أي حتة أرض فاضية وهتتزرع ' + cropName(String(item.clip)), false); return; }
    p.busy = true;
    p.busyPid = pid;
    panSeq++;
    p.waitSeq = panSeq;
    var s = panSeq, plot = p.plot, wait = panLater('farmplant');
    panTimer(function () {
      if (s !== p.waitSeq) return;
      panSent.farmplant = now();
      if (!send('farmplant', { id: plot, pid: pid, seq: s })) p.busy = false;
    }, wait);
    p.plantTimer = panTimer(function () {
      if (!p.busy) return;
      p.busy = false;
      panSay('السيرفر مردش، جرب تاني', true);
      shopList();
      if (p.mini) { p.plot = 0; shopNext(); }
    }, wait + 9000);
    panSay('', false);
  }
  handlers.farmplant = function (o) {
    if (!o) return;
    if (o.ok === true && o.id != null && o.xp != null && own()) {
      floatTips(Number(o.id), o.xp | 0, (o.bought | 0) === 1 ? Number(o.cost) || 0 : 0, String(o.cur || ''));
      plotsRequest();
    }
    var p = pan;
    if (!p || p.kind !== 'shop' || !p.busy || o.seq == null || (o.seq | 0) !== p.waitSeq) return;
    clearTimeout(p.plantTimer);
    p.busy = false;
    var item = shopFind(p.busyPid), text;
    if (o.ok === true) {
      if (item && o.left != null) item.have = o.left | 0;
      shopWallet(o);
      text = 'اتزرع ' + cropName(item ? String(item.clip) : String(o.clip));
      text += (o.bought | 0) === 1 && Number(o.cost) > 0 ? ' (−' + n3(o.cost) + ' ' + curName(String(o.cur)) + ')' : ' من المخزن';
      if (item) text += '. يجهز بعد ' + timeText(Number(item.time));
      p.planted++;
      if (!p.mini) gameTip(text);
      shopArm(p.busyPid);
      p.plot = 0;
      panSay(p.planted > 1 ? text : 'دوس على أي حتة أرض فاضية تانية وهتتزرع نفس البذرة', false);
      shopNext();
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    if (code === 'LOCKED') {
      shopLevel(o);
      if (item && o.need != null) item.lvl = o.need | 0;
    }
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') {
      panSay('استنى ثانية ودوس تاني', true);
      if (p.mini) { if (p.plot > 0) p.queue.unshift(p.plot); p.plot = 0; panTimer(shopNext, 700); }
      return;
    }
    text = shopErr(code, item);
    if ((o.bought | 0) === 1) { text += ' (البذرة اتشرت واتحطت في المخزن)'; shopList(); }
    panSay(text, true);
    if (p.mini) {
      // الفلوس والمستوى بيوقفوا الطابور (كل اللي بعده هيفشل بنفس الطريقة).
      if (code === 'NO_BALANCE' || code === 'LOCKED' || code === 'NOT_SOLD') p.queue = [];
      p.plot = 0;
      shopNext();
      return;
    }
    if (code === 'FARM_MUST_BE_EMPTY' || code === '5003') panTimer(panelClose, 1800);
  };
  function shopBuyAid(id) {
    var p = pan;
    if (!p || p.aidBusy || !aidFind(id)) return;
    p.aidBusy = true;
    p.aidBusyId = id;
    panSeq++;
    p.aidWaitSeq = panSeq;
    var s = panSeq, wait = panLater('farmaidbuy');
    panTimer(function () {
      if (s !== p.aidWaitSeq) return;
      panSent.farmaidbuy = now();
      if (!send('farmaidbuy', { id: id, seq: s })) p.aidBusy = false;
    }, wait);
    p.aidTimer = panTimer(function () {
      if (!p.aidBusy) return;
      p.aidBusy = false;
      panSay('السيرفر مردش، جرب تاني', true);
      shopAids();
    }, wait + 9000);
    panSay('', false);
  }
  handlers.farmaidbuy = function (o) {
    if (!o) return;
    if (o.ok === true && o.rain === true && st) rainPlay(String(o.kind));
    else if (o.ok === true && st) bagsRequest();
    var p = pan;
    if (!p || p.kind !== 'shop' || !p.aidBusy || o.seq == null || (o.seq | 0) !== p.aidWaitSeq) return;
    clearTimeout(p.aidTimer);
    p.aidBusy = false;
    var item = aidFind(p.aidBusyId), text;
    if (o.ok === true && o.rain === true) {
      shopWallet(o);
      gameTip((item ? String(item.name) : 'المطر') + ' (−' + n3(o.cost) + ' ' + curName(String(o.cur)) + ')');
      panelClose();
      return;
    }
    if (o.ok === true) {
      p.bags[String(o.kind)] = Number(o.n);
      shopCache.bags = p.bags;
      shopWallet(o);
      text = (fertKettle(String(o.kind)) ? 'اتشرت ' : 'اتشرى ') + (item ? String(item.name) + ' ' + n3(item.uses) + ' مرة' : 'السماد') + ' (−' + n3(o.cost) + ' ' + curName(String(o.cur)) + ')';
      gameTip(text);
      panSay(text + (fertKettle(String(o.kind)) ? '. الرشاشة في مزرعتك جنب الباب: دوس عليها وبعدين على الشجر' : '. الشنطة في مزرعتك جنب الباب'), false);
      return;
    }
    var code = failCode(o);
    if (code === 'NO_BALANCE') panSay(item && String(item.cur) === 'SANIL' ? 'دهبك مش كفاية' : 'جواهرك مش كفاية', true);
    else if (code === 'NOT_SOLD') { panSay('ده مش متاح دلوقتي', true); shopAids(); }
    else if (code === 'NOTHING_GROWING') panSay('مفيش زرع بيكبر في المزرعة دي، ازرع الأول', true);
    else if (code === 'NOT_MY_FARM') panSay('ده بيتعمل في مزرعتك بس، ادخلها الأول', true);
    else if (code === 'FLOOD' || code === 'EXTENSION_IDLE') panSay('استنى ثانية ودوس تاني', true);
    else panSay(shopErr(code == null ? 'SYSTEM_ERROR' : code, null), true);
  };

  // ---- رسم البانلات
  function phit(x, y, w, h, id, tip) { pan.hits.push({ x: x, y: y, w: w, h: h, id: id, tip: tip }); }
  function hov(id) { return pan.hover === id ? 0.85 : 1; }
  function shopMiniDraw(g) {
    var p = pan, W = p.W, H = p.H, item = shopFind(p.arm), clip = item ? String(item.clip) : '', line;
    rr(g, 0, 0, W, H, 11);
    g.fillStyle = vgrad(g, 0, H, 0xB87333, 0x844C1C);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = hex(WOOD_DARK);
    g.stroke();
    rr(g, 4, 4, W - 8, H - 8, 9);
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.stroke();
    phit(0, 0, W, H, 'drag');
    g.beginPath();
    g.arc(W - 40, H / 2, 27, 0, Math.PI * 2);
    g.fillStyle = '#FFFAEC';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#C98E45';
    g.stroke();
    var ic = clip ? cropIcon(clip) : null;
    if (ic) g.drawImage(ic, W - 40 - 23, H / 2 - 23, 46, 46);
    txt(g, 'بتزرع: ' + (clip ? cropName(clip) : '...'), 150, 7, W - 230, 18, '#fff', 'right', WOOD_DARK, 5);
    if (p.busy) line = 'بيزرع...' + (p.queue.length > 0 ? ' (فاضل ' + p.queue.length + ')' : '');
    else if (panNote()) line = panNote();
    else if (item && (item.have | 0) > 0) line = 'دوس على أي أرض فاضية · معاك ' + (item.have | 0) + ' بذرة';
    else if (item) line = 'دوس على أي أرض فاضية · الزرعة بـ ' + n3(Number(item.price)) + ' ' + curName(String(item.cur));
    else line = 'دوس على أي حتة أرض فاضية';
    txt(g, line, 150, 39, W - 230, 13, p.noteBad && !p.busy && panNote() ? '#FFCC99' : '#FFFAC8', 'right');
    button(g, 'mchange', 'غيّر البذرة', 56, (H - 34) / 2, 88, 34, true);
    closeBtn(g, 12, (H - 36) / 2);
  }
  function shopDraw(g) {
    var p = pan, W = p.W, COLS = 4, ROWS = 2, CW = 146, CH = 188, GAP = 10, GX = 70, GY = 178;
    if (p.mini) { shopMiniDraw(g); return; }
    if (okImg(AS)) apiece(g, AS, SP.SKIN, 0, 0, W, p.H);
    else { rr(g, 0, 0, W, p.H, 15); g.fillStyle = vgrad(g, 0, p.H, 0x9B3A1C, 0x5A320A); g.fill(); }
    phit(0, 0, W, 70, 'drag');
    if (okImg(AS)) apiece(g, AS, SP.TAB_ON, 267, 13, 220, 48);
    txt(g, 'السوق', 267, 20, 220, 21, '#fff', 'center', WOOD_DARK, 6);
    moneyBox(g, p.gold, false, 22, 20, 116);
    moneyBox(g, p.diamonds, true, 146, 20, 104);
    closeBtn(g, W - 48, 12);
    var labels = MAIN_LABELS, pages = MAIN_PAGES;
    for (var i = 0; i < pages.length; i++) {
      var on = p.page === pages[i], tx = W - 58 - TAB_W - i * (TAB_W + 4);
      g.save();
      g.globalAlpha = on ? 1 : 0.92 * hov('main' + i);
      apiece(g, AS, on ? SP.TAB_ON : SP.TAB_OFF, tx, 72, TAB_W, 48);
      txt(g, labels[i], tx + 4, 82, TAB_W - 8, 16, '#fff', 'center', WOOD_DARK, 5);
      g.restore();
      if (!on) phit(tx, 72, TAB_W, 48, 'main' + i);
    }
    if (p.page === 'seeds') shopSearchDraw(g);
    if (p.page === 'seeds') {
      var have = 0;
      (p.list || []).forEach(function (it) { have += Math.max(0, it.have | 0); });
      var subs = ['الكل', 'في المخزن'];
      for (i = 0; i < 2; i++) {
        var son = i === p.tab, sx = GX + COLS * CW + (COLS - 1) * GAP - 110 - i * 118;
        g.save();
        g.globalAlpha = son ? 1 : hov('tab' + i);
        rr(g, sx, 136, 110, 30, 5);
        g.fillStyle = son ? vgrad(g, 136, 30, 0xF7B41B, 0xD9730A) : vgrad(g, 136, 30, 0x9A5421, 0x765011);
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = hex(WOOD_DARK);
        g.stroke();
        txt(g, i === 1 && have > 0 ? subs[i] + ' (' + have + ')' : subs[i], sx + 3, 141, 104, 14, son ? '#fff' : '#F5DEB3', 'center', WOOD_DARK, 5);
        g.restore();
        if (!son) phit(sx, 136, 110, 30, 'tab' + i);
      }
    }
    var note = panNote(), ncol = 0xFFE8B8, nw = COLS * CW + (COLS - 1) * GAP;
    if (!note) note = p.page === 'trees' ? 'الشجرة بتتحط لوحدها في مزرعتك وبتطرح على طول من غير ما تخلص: دوس عليها لما تطرح'
      : p.page === 'animals' ? 'الحيوان بيتحط لوحده في مزرعتك: دوس عليه عشان تأكّله من المخزن'
      : p.page === 'machines' ? 'الآلات والمصانع بتاخد حاجات من المخزن وتعملها منتجات تتباع من المخزن: دوس على المصنع واختار'
      : p.page === 'aids' ? 'السماد والرشاشة بيتحطوا جنب باب مزرعتك: السماد للزرع والرشاشة للشجر'
      : p.query ? shopItems(p).length + ' نتيجة لـ «' + p.query + '»'
      : p.plot > 0 ? 'اختار البذرة اللي هتزرعها في الحتة دي' : 'البذور بنفس أسعار محل الخضار';
    else ncol = p.noteBad ? 0xFFB9A0 : 0xD9FFB0;
    if (p.page === 'seeds') nw -= 236;
    txt(g, note, GX, 138, nw, 15, ncol, 'center', 0x2A1A06, 6);
    var items = shopItems(p);
    var pgs = Math.max(1, Math.ceil(items.length / (COLS * ROWS)));
    p.pg = Math.max(0, Math.min(p.pg, pgs - 1));
    var msg = null;
    if (p.page === 'trees') {
      if (!p.trees) msg = p.treesFailed ? 'مقدرناش نجيب الشجر. اقفل وافتح تاني.' : 'جاري تحميل الشجر...';
      else if (items.length === 0) msg = p.treesOff ? 'الشجر جاي قريباً.' : 'مفيش شجر في السوق دلوقتي.';
    } else if (p.page === 'animals') {
      if (!p.animals) msg = p.animalsFailed ? 'مقدرناش نجيب الحيوانات. اقفل وافتح تاني.' : 'جاري تحميل الحيوانات...';
      else if (items.length === 0) msg = 'مفيش حيوانات في السوق دلوقتي.';
    } else if (p.page === 'machines') {
      if (!p.animals) msg = p.animalsFailed ? 'مقدرناش نجيب الآلات. اقفل وافتح تاني.' : 'جاري تحميل الآلات...';
      else if (items.length === 0) msg = p.machinesOn ? 'مفيش آلات في السوق دلوقتي.' : 'الآلات جاية قريباً.';
    } else if (p.page === 'aids') {
      if (!p.aids) msg = p.aidsFailed ? 'مقدرناش نجيب السماد. اقفل وافتح تاني.' : 'جاري تحميل السماد...';
      else if (items.length === 0) msg = 'مفيش سماد في السوق دلوقتي.';
    } else if (!p.list) msg = p.failed ? 'مقدرناش نجيب البذور. اقفل وافتح تاني.' : 'جاري تحميل البذور...';
    else if (items.length === 0 && p.query) msg = 'مفيش بذرة بالاسم «' + p.query + '»' + (p.tab === 1 ? ' في المخزن.' : '.');
    else if (items.length === 0) msg = p.tab === 1 ? 'مفيش بذور في المخزن. اشتري من «الكل».' : 'مفيش بذور في المحل دلوقتي.';
    if (msg) txt(g, msg, GX, GY + 160, COLS * CW + (COLS - 1) * GAP, 18, 0xFFFAC8, 'center', 0x2A1A06, 5);
    else {
      for (var k = 0, j = p.pg * COLS * ROWS; j < items.length && k < COLS * ROWS; j++, k++) {
        var col = COLS - 1 - k % COLS, row = Math.floor(k / COLS), cx = GX + col * (CW + GAP), cy = GY + row * (CH + GAP);
        if (p.page === 'trees') treeCard(g, items[j], cx, cy, CW, CH);
        else if (p.page === 'animals' || p.page === 'machines') animalCard(g, items[j], cx, cy, CW, CH);
        else if (p.page === 'aids') aidCard(g, items[j], cx, cy, CW, CH); else seedCard(g, items[j], cx, cy, CW, CH);
      }
    }
    if (pgs > 1) {
      arrow(g, 'next', true, 22, GY + CH - 22, p.pg < pgs - 1);
      arrow(g, 'prev', false, W - 22 - 34, GY + CH - 22, p.pg > 0);
      if (pgs > 12) {
        txt(g, 'صفحة ' + (p.pg + 1) + ' من ' + pgs, W / 2 - 110, 568, 220, 15, 0xFFFAC8, 'center', 0x2A1A06, 5);
        return;
      }
      var dw = (pgs - 1) * 18;
      for (i = 0; i < pgs; i++) {
        g.beginPath();
        g.arc(W / 2 + dw / 2 - i * 18, 577, i === p.pg ? 6 : 5, 0, Math.PI * 2);
        g.fillStyle = i === p.pg ? '#FFE25A' : '#8A5A2A';
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = hex(WOOD_DARK);
        g.stroke();
      }
    }
  }
  function shopItems(p) {
    if (p.page === 'trees') return p.trees || [];
    if (p.page === 'animals' || p.page === 'machines') {
      var m = p.page === 'machines';
      return (p.animals || []).filter(function (it) { return itemMachine(it) === m; });
    }
    if (p.page === 'aids') return p.aids || [];
    var words = queryWords(p.query);
    return (p.list || []).filter(function (it) { return (p.tab === 0 || (it.have | 0) > 0) && seedMatches(it, words); });
  }

  // ---- البحث في البذور (طلب صاحب اللعبة 11-27، زي الفلاش FRMSHP.16): صندوق على المظلة في صفحة البذور، بيدوّر بالاسم
  // العربي أو الكود، أي جزء وأي ترتيب كلمات، من غير ما يفرق أ/إ/آ/ا، ة/ه، ى/ي أو التشكيل؛ «N نتيجة» و ✕ يمسح.
  // الكتابة في input حقيقي فوق الكانفس (الموبايل بيطلّع الكيبورد)، والرسم نفسه جوه البانل.
  var SQ = { x: 498, y: 18, w: 196, h: 34 }, shopQ = null;
  function fold(t) {
    return String(t == null ? '' : t).toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/[\u0649\u0626]/g, '\u064A')
      .replace(/\u0624/g, '\u0648').replace(/[_\-]+/g, ' ');
  }
  function queryWords(q) {
    return fold(q).split(/\s+/).filter(function (w) { return w !== ''; });
  }
  function seedMatches(it, words) {
    if (!words.length) return true;
    var clip = String(it.clip), hay = fold(cropName(clip) + ' ' + clip + ' ' + clip.replace(/^ff_/, ''));
    for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) return false;
    return true;
  }
  function shopSearchEl() {
    if (shopQ) return shopQ;
    shopQ = document.createElement('input');
    shopQ.type = 'text';
    shopQ.maxLength = 24;
    shopQ.dir = 'rtl';
    shopQ.autocomplete = 'off';
    shopQ.spellcheck = false;
    shopQ.style.cssText = 'position:fixed;display:none;z-index:31;border:0;outline:0;background:transparent;color:#793A10;' +
      'font-weight:bold;text-align:right;padding:0;margin:0;pointer-events:auto;font-family:' + FONT + ';';
    shopQ.addEventListener('input', function () {
      if (pan && pan.kind === 'shop') { pan.query = shopQ.value; pan.pg = 0; pan.dirty = true; }
    });
    ['keydown', 'keyup', 'keypress'].forEach(function (n) { shopQ.addEventListener(n, function (e) { e.stopPropagation(); }); });
    shopQ.addEventListener('focus', function () { if (pan) pan.dirty = true; });
    shopQ.addEventListener('blur', function () { if (pan) pan.dirty = true; });
    document.body.appendChild(shopQ);
    return shopQ;
  }
  // كل فريم: الـ input فوق الصندوق المرسوم بالظبط، ويستخبى برّه صفحة البذور / الشريط الصغير / لما البانل يتقفل.
  function shopSearchPlace() {
    var p = pan, q = p && p.rect;
    var on = !!(p && p.kind === 'shop' && !p.mini && p.page === 'seeds' && q && num(17) <= 0);
    if (!on) {
      if (shopQ && shopQ.style.display !== 'none') {
        if (document.activeElement === shopQ) shopQ.blur();
        shopQ.style.display = 'none';
      }
      if (shopQ && !p && shopQ.value !== '') shopQ.value = '';
      return;
    }
    var el = shopSearchEl(), u = q.u;
    var left = Math.round(q.x + (SQ.x + 30) * u), top = Math.round(q.y + (SQ.y + 5) * u);
    var w = Math.round((SQ.w - 66) * u), h = Math.round((SQ.h - 10) * u), fs = Math.max(11, Math.round(14 * u));
    var css = left + ',' + top + ',' + w + ',' + h + ',' + fs;
    if (el.dataset.k !== css) {
      el.dataset.k = css;
      el.style.left = left + 'px';
      el.style.top = top + 'px';
      el.style.width = w + 'px';
      el.style.height = h + 'px';
      el.style.fontSize = fs + 'px';
      el.style.lineHeight = h + 'px';
    }
    if (el.style.display === 'none') {
      el.style.display = '';
      el.value = p.query || '';
    }
  }
  function shopSearchDraw(g) {
    var p = pan, x = SQ.x, y = SQ.y, w = SQ.w, h = SQ.h, focused = shopQ && document.activeElement === shopQ;
    g.save();
    rr(g, x, y, w, h, h / 2);
    g.fillStyle = vgrad(g, y, h, 0xFFFFFF, 0xFFFAEC);
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = hex(WOOD_DARK);
    g.stroke();
    g.lineCap = 'round';
    g.lineWidth = 2.5;
    g.strokeStyle = hex(BROWN);
    g.beginPath();
    g.arc(x + w - 20, y + h / 2 - 2, 6.5, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(x + w - 24.5, y + h / 2 + 2.5);
    g.lineTo(x + w - 29, y + h / 2 + 7);
    g.stroke();
    if (!p.query && !focused) txt(g, 'ابحث عن بذرة...', x + 30, y + 7, w - 66, 14, 0xA6966C, 'right');
    if (p.query) {
      g.beginPath();
      g.arc(x + 18, y + h / 2, 10, 0, Math.PI * 2);
      g.fillStyle = 'rgba(121,58,16,0.85)';
      g.fill();
      g.strokeStyle = '#fff';
      g.beginPath();
      g.moveTo(x + 14, y + h / 2 - 4); g.lineTo(x + 22, y + h / 2 + 4);
      g.moveTo(x + 22, y + h / 2 - 4); g.lineTo(x + 14, y + h / 2 + 4);
      g.stroke();
      phit(x + 6, y + 5, 24, h - 10, 'sclear', 'امسح');
    }
    g.restore();
    phit(x, y, w, h, 'sbox');
  }
  function moneyBox(g, value, gem, px, py, w) {
    g.save();
    g.translate(px, py);
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.35)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 4;
    rr(g, 12, 2, w - 12, 28, 14);
    g.fillStyle = '#FFF4D9';
    g.fill();
    g.restore();
    g.lineWidth = 2;
    g.strokeStyle = '#A86C2C';
    rr(g, 12, 2, w - 12, 28, 14);
    g.stroke();
    shopCoin(g, gem, 14, 16, 30);
    txt(g, value >= 0 ? n3(value) : '...', 26, 6, w - 30, 15, 0x6B3410, 'right');
    g.restore();
  }
  function shopCoin(g, gem, cx, cy, h) {
    var pc = gem ? SP.GEM : SP.COIN;
    if (!okImg(AS)) { coin(g, gem, cx, cy, h); return; }
    var w = pc[2] * h / pc[3];
    apiece(g, AS, pc, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h);
  }
  function closeBtn(g, x, y) {
    g.save();
    g.globalAlpha = hov('close');
    g.translate(x, y);
    rr(g, 0, 0, 36, 36, 6);
    g.fillStyle = vgrad(g, 0, 36, 0xFFB547, 0xF08012);
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#A5520A';
    g.stroke();
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.strokeStyle = '#fff';
    g.beginPath();
    g.moveTo(11, 11); g.lineTo(25, 25); g.moveTo(25, 11); g.lineTo(11, 25);
    g.stroke();
    g.restore();
    phit(x, y, 36, 36, 'close', 'اقفل');
  }
  function arrow(g, id, left, x, y, on) {
    g.save();
    g.globalAlpha = on ? hov(id) : 0.35;
    g.translate(x, y);
    g.beginPath();
    if (left) { g.moveTo(32, 2); g.lineTo(32, 54); g.lineTo(2, 28); } else { g.moveTo(2, 2); g.lineTo(2, 54); g.lineTo(32, 28); }
    g.closePath();
    g.fillStyle = vgrad(g, 0, 56, 0xFFD34A, 0xF29B12);
    g.fill();
    g.lineWidth = 3;
    g.lineJoin = 'round';
    g.strokeStyle = '#B6650A';
    g.stroke();
    g.restore();
    if (on) phit(x, y, 34, 56, id);
  }
  function cardBg(g, CW, CH) {
    g.save();
    g.shadowColor = 'rgba(58,26,0,0.45)';
    g.shadowOffsetY = 3;
    g.shadowBlur = 6;
    rr(g, 0, 0, CW, CH, 11);
    g.fillStyle = vgrad(g, 0, CH, 0xFFF9EC, 0xF9E2B5);
    g.fill();
    g.restore();
    g.lineWidth = 2;
    g.strokeStyle = '#C98E45';
    rr(g, 0, 0, CW, CH, 11);
    g.stroke();
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    rr(g, 3, 3, CW - 6, CH - 6, 9);
    g.stroke();
  }
  function badge(g, text) {
    var tw = txtW(g, text, 11);
    rr(g, 6, 26, tw + 20, 20, 10);
    g.fillStyle = '#58A92B';
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = '#2F6E12';
    g.stroke();
    txt(g, text, 10, 27, tw + 12, 11, '#fff', 'center');
  }
  function button(g, id, text, x, y, w, h, on, purple, ox, oy) {
    g.save();
    g.globalAlpha = on ? hov(id) : 1;
    rr(g, x, y, w, h, 6);
    g.fillStyle = !on ? vgrad(g, y, h, 0xCCCCCC, 0x999999) : purple ? vgrad(g, y, h, 0xAE5BD6, 0x6B2D9E) : vgrad(g, y, h, 0x92F039, 0x439717);
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = !on ? '#808080' : purple ? '#4A1A73' : '#297712';
    g.stroke();
    rr(g, x + 3, y + 2, w - 6, h / 2 - 1, 4);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fill();
    txt(g, text, x + 2, y + Math.round((h - 18) / 2) - 1, w - 4, 14, '#fff', 'center', !on ? '#505050' : purple ? '#3A1957' : '#1F5E0A', 5);
    g.restore();
    if (on) phit((ox || 0) + x, (oy || 0) + y, w, h, id);
  }
  function seedCard(g, item, px, py, CW, CH) {
    var p = pan, clip = String(item.clip), pid = item.pid | 0, have = item.have | 0, price = Number(item.price), cur = String(item.cur);
    g.save();
    g.translate(px, py);
    cardBg(g, CW, CH);
    txt(g, cropName(clip), 6, 4, CW - 12, 15, BROWN, 'center');
    var ic = cropIcon(clip);
    if (ic) g.drawImage(ic, (CW - 72) / 2, 25, 72, 72);
    else { g.beginPath(); g.arc(CW / 2, 61, 26, 0, Math.PI * 2); g.fillStyle = 'rgba(228,207,170,0.5)'; g.fill(); }
    if (have > 0) badge(g, 'معاك ' + have);
    var lock = seedLocked(item);
    if (lock) {
      rr(g, (CW - 96) / 2, 99, 96, 19, 6);
      g.fillStyle = '#E02020';
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = '#9E1010';
      g.stroke();
      txt(g, 'مقفولة', (CW - 96) / 2 + 2, 100, 92, 12, '#fff', 'center');
      txt(g, 'محتاجة مستوى ' + (item.lvl | 0), 4, 120, CW - 8, 12, 0xE02020, 'center');
    } else {
      apiece(g, AS, SP.PILL, (CW - 113) / 2, 99, 113, 21);
      txt(g, 'يجهز بعد ' + timeText(Number(item.time)), (CW - 113) / 2, 99, 113, 11, BROWN, 'center');
      txt(g, 'المكسب ' + n3(item.reward) + ' ذهب', 4, 120, CW - 8, 12, GREEN_TXT, 'center');
    }
    if (have > 0) txt(g, 'ببلاش من المخزن', 4, 139, CW - 8, 12, GREEN_TXT, 'center');
    else {
      var poor = p.gold >= 0 && cur !== 'DIAMOND' && p.gold < price, pt = n3(price), pw = txtW(g, pt, 15) + 6, rowW = 20 + pw;
      var was = item.was != null && Number(item.was) > price ? n3(item.was) : null, ww = was ? txtW(g, was, 11) + 6 : 0;
      if (was) rowW += ww + 4;
      var rx = Math.round((CW - rowW) / 2);
      shopCoin(g, cur === 'DIAMOND', rx + 8, 148, 18);
      txt(g, pt, rx + 18, 139, pw + 4, 15, poor ? 0xCC3333 : BROWN, 'left');
      if (was) {
        txt(g, was, rx + 20 + pw, 142, ww + 4, 11, 0x999999, 'left');
        g.beginPath();
        g.moveTo(rx + 22 + pw, 148);
        g.lineTo(rx + 18 + pw + ww, 148);
        g.lineWidth = 1.5;
        g.strokeStyle = '#CC3333';
        g.stroke();
      }
    }
    g.restore();
    var mine = p.busy && p.busyPid === pid;
    g.save();
    g.translate(px, py);
    button(g, 'seed_' + pid, mine ? '...' : lock ? 'مستوى ' + (item.lvl | 0) : have > 0 ? 'ازرع' : 'اشتري وازرع', 18, 160, CW - 36, 25,
      !p.busy && !lock, false, px, py);
    if (lock && !p.busy) phit(px + 18, py + 160, CW - 36, 25, 'seed_' + pid);
    g.restore();
  }
  function aidCard(g, item, px, py, CW, CH) {
    var p = pan, kind = String(item.kind), id = item.id | 0, price = Number(item.price), cur = String(item.cur);
    var have = p.bags && p.bags[kind] != null ? Number(p.bags[kind]) : 0, rain = item.rain === true, pct = item.percent | 0;
    g.save();
    g.translate(px, py);
    cardBg(g, CW, CH);
    apiece(g, AS, rain ? (pct >= 100 ? SP.ICON_RAINBOW : pct >= 50 ? SP.ICON_STORM : SP.ICON_RAIN) : kind === 'superkettle' ? SP.ICON_SUPERKETTLE
      : kind === 'kettle' ? SP.ICON_KETTLE : kind === 'superFertilizer' ? SP.ICON_SUPER : SP.ICON_ORGANIC, (CW - 66) / 2, 31, 66, 66);
    txt(g, String(item.name), 6, 4, CW - 12, 15, BROWN, 'center');
    if (!rain) txt(g, n3(item.uses), 0, 62, CW, 20, '#fff', 'center', fertGlow(kind), 6);
    if (have > 0 && !rain) badge(g, 'معاك ' + n3(have));
    apiece(g, AS, SP.PILL, (CW - 113) / 2, 99, 113, 21);
    if (rain) {
      txt(g, pct >= 100 ? 'كل الزرع يجهز على طول' : 'كل الزرع يقصر ' + pct + '%', (CW - 113) / 2, 99, 113, 11, BROWN, 'center');
      txt(g, 'على المزرعة كلها مرة واحدة', 4, 120, CW - 8, 12, GREEN_TXT, 'center');
    } else {
      txt(g, fertKettle(kind) ? (kind === 'superkettle' ? 'الشجرة تطرح على طول' : 'بيقصّر وقت الشجرة ' + pct + '%')
        : kind === 'superFertilizer' ? 'الزرعة تجهز على طول' : 'بيقصّر وقت الزرعة ' + pct + '%', (CW - 113) / 2, 99, 113, 11, BROWN, 'center');
      txt(g, 'تستعمله ' + n3(item.uses) + ' مرة', 4, 120, CW - 8, 12, GREEN_TXT, 'center');
    }
    var poor = cur === 'DIAMOND' ? p.diamonds >= 0 && p.diamonds < price : p.gold >= 0 && p.gold < price;
    var pt = n3(price), pw = txtW(g, pt, 15) + 6, rx = Math.round((CW - (20 + pw)) / 2);
    shopCoin(g, cur === 'DIAMOND', rx + 8, 148, 18);
    txt(g, pt, rx + 18, 139, pw + 4, 15, poor ? 0xCC3333 : BROWN, 'left');
    var mine = p.aidBusy && p.aidBusyId === id;
    button(g, 'aid_' + id, mine ? '...' : 'اشتري', 18, 160, CW - 36, 25, !p.aidBusy, cur === 'DIAMOND', px, py);
    g.restore();
  }

  function animalCard(g, item, px, py, CW, CH) {
    var p = pan, clip = String(item.clip), id = item.id | 0, price = Number(item.price), cur = String(item.cur);
    var chicken = itemChicken(item), lock = animalLocked(item);
    var have = item.have | 0, max = item.max | 0, full = !chicken && max > 0 && have >= max;
    g.save();
    g.translate(px, py);
    cardBg(g, CW, CH);
    txt(g, String(item.name), 6, 4, CW - 12, 15, BROWN, 'center');
    var ic = cropIcon(clip);
    if (ic) g.drawImage(ic, (CW - 72) / 2, 24, 72, 72);
    else { g.beginPath(); g.arc(CW / 2, 60, 28, 0, Math.PI * 2); g.fillStyle = 'rgba(228,207,170,0.5)'; g.fill(); }
    if (lock) {
      rr(g, (CW - 96) / 2, 99, 96, 19, 6);
      g.fillStyle = '#E02020';
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = '#9E1010';
      g.stroke();
      txt(g, 'مقفولة', (CW - 96) / 2 + 2, 100, 92, 12, '#fff', 'center');
      txt(g, 'محتاجة مستوى ' + (item.lvl | 0), 4, 120, CW - 8, 12, 0xE02020, 'center');
    } else if (chicken) {
      apiece(g, AS, SP.PILL, (CW - 113) / 2, 99, 113, 21);
      txt(g, 'بتتحط في ' + cropName(String(item.coop)), (CW - 113) / 2, 99, 113, 11, BROWN, 'center');
      txt(g, (item.coops | 0) <= 0 ? 'اشتري عشة الأول' : (item.free | 0) > 0 ? 'البيض أسرع - فاضل مكان لـ ' + (item.free | 0) : 'العشش مليانة فراخ',
        4, 120, CW - 8, 11, GREEN_TXT, 'center');
    } else if ((item.factory | 0) === 1) {
      apiece(g, AS, SP.PILL, (CW - 113) / 2, 99, 113, 21);
      txt(g, (item.recipes | 0) + ' وصفة', (CW - 113) / 2, 99, 113, 11, BROWN, 'center');
      txt(g, 'حاجة كل ' + timeText(Number(item.time)) + ' - معاك ' + n3(have), 4, 120, CW - 8, 11, GREEN_TXT, 'center');
    } else {
      apiece(g, AS, SP.PILL, (CW - 113) / 2, 99, 113, 21);
      txt(g, (itemHive(item) ? 'بتلقّح ' : itemMachine(item) ? 'بتاخد ' : 'بتاكل ') + cropName(String(item.feed)), (CW - 113) / 2, 99, 113, 11, BROWN, 'center');
      txt(g, cropName(String(item.product)) + ' كل ' + timeText(Number(item.time)) + ' - معاك ' + n3(have), 4, 120, CW - 8, 11, GREEN_TXT, 'center');
    }
    var poor = cur === 'DIAMOND' ? p.diamonds >= 0 && p.diamonds < price : p.gold >= 0 && p.gold < price;
    var pt = n3(price), pw = txtW(g, pt, 15) + 6, rx = Math.round((CW - (20 + pw)) / 2);
    shopCoin(g, cur === 'DIAMOND', rx + 8, 148, 18);
    txt(g, pt, rx + 18, 139, pw + 4, 15, poor ? 0xCC3333 : BROWN, 'left');
    var mine = !chicken && p.animalBusy && p.animalBusyId === id, bid = (chicken ? 'chicken_' : 'animal_') + id;
    button(g, bid, mine ? '...' : lock ? 'مستوى ' + (item.lvl | 0) : full ? 'وصلت للحد' : 'اشتري', 18, 160, CW - 36, 25,
      !p.animalBusy && !full && !lock, cur === 'DIAMOND', px, py);
    if (lock && !p.animalBusy) phit(px + 18, py + 160, CW - 36, 25, bid);
    g.restore();
  }

  // ---- مصنع Family Farm (migration 118، docs/farm/machines-ff-plan.md): زي FarmMachinePanel (FRMMAC) في الفلاش، بقطع الحظيرة.
  // دوسة صاحب المزرعة على مصنع مفيهوش جاهز بتفتحه: الوصفات (farmmachine: المكوّن من المخزن ← المنتج، اللي معاك، سعر البيع)،
  // والطابور (3 بالكتير، منتج كل sec ثانية) والجاهز (دوسة على المصنع بتلمه). «اعمل» بيحط مكوّن في الطابور (farmmake).
  var M_COLS = 3, M_ROWS = 2, M_CW = 186, M_CH = 111, M_GX = 72, M_GY = 246, M_SLOT = 58;
  function machineOpen(id) {
    if (!st || !(id > 0)) return;
    if (pan && pan.kind === 'machine') {
      if (pan.id !== id) {
        pan.id = id;
        pan.piece = factoryOf(id) || '';
        pan.title = '';
        pan.recipes = null;
        pan.q = [];
        pan.r = [];
        pan.next = 0;
        pan.pg = 0;
        pan.busy = false;
        pan.note = '';
      }
      machList();
      pan.dirty = true;
      return;
    }
    closeBubble();
    pan = { kind: 'machine', W: 761, H: 595, id: id, piece: factoryOf(id) || '', title: '', sec: 0, slots: 3, q: [], r: [], next: 0,
      off: null, recipes: null, pg: 0, busy: false, busyPos: -1, waitSeq: 0, listSeq: 0, loading: false, failed: false, again: false,
      note: '', noteBad: false, noteAt: 0, hits: [], hover: null, dirty: true, ox: 0, oy: 0, drawnAt: 0 };
    machList();
  }
  function machList() {
    var p = pan, wait = panLater('farmmachine');
    p.loading = true;
    panSeq++;
    p.listSeq = panSeq;
    var s = panSeq, id = p.id;
    clearTimeout(p.listTimer);
    p.listTimer = panTimer(function () {
      if (!p.loading) return;
      p.loading = false;
      if (!p.recipes) p.failed = true;
      p.dirty = true;
    }, wait + 7000);
    panTimer(function () {
      if (s !== p.listSeq) return;
      panSent.farmmachine = now();
      send('farmmachine', { id: id, seq: s });
    }, wait);
  }
  function machChanged() {
    var p = pan;
    if (!p || p.kind !== 'machine') return;
    if (p.loading || p.busy) { p.again = true; return; }
    machList();
  }
  function machNow() { return pan && pan.off != null ? Date.now() / 1000 + pan.off : srvNow(); }
  // q / r / next / now من رد farmmachine أو farmmake.
  function machTake(o) {
    var p = pan;
    if (o.q && o.q.length != null) p.q = o.q.map(function (x) { return x | 0; });
    if (o.r && o.r.length != null) p.r = o.r.map(function (x) { return x | 0; });
    if (o.next != null) p.next = Number(o.next) || 0;
    if (Number(o.now) > 0) p.off = Number(o.now) - Date.now() / 1000;
    p.dirty = true;
  }
  // اللي معاك مكوّنه الأول، وكل مجموعة بترتيبهم.
  function machSorted(list) {
    var can = [], cannot = [];
    list.forEach(function (it) { (Number(it.n) >= Math.max(1, it.need | 0) ? can : cannot).push(it); });
    var byP = function (a, b) { return (a.p | 0) - (b.p | 0); };
    can.sort(byP);
    cannot.sort(byP);
    return can.concat(cannot);
  }
  function machFind(pos) {
    var l = pan && pan.recipes;
    if (!l) return null;
    for (var i = 0; i < l.length; i++) if ((l[i].p | 0) === pos) return l[i];
    return null;
  }
  function machName() {
    var p = pan;
    if (p.title) return p.title;
    if (p.piece) return FACTORY_NAMES[p.piece] || cropName(p.piece);
    return 'المصنع';
  }
  function machErr(code, food) {
    if (code === 'NO_FEED') return food ? 'معاكش ' + cropName(food) + ' كفاية في المخزن' : 'معاكش المكوّن ده في المخزن';
    if (code === 'FULL') return 'المصنع مليان (' + pan.slots + ')، استنى لما يخلص واحدة';
    if (code === 'NO_RECIPE') return 'الوصفة دي مش موجودة دلوقتي';
    if (code === 'FACTORIES_OFF' || code === 'MACHINES_OFF' || code === 'ANIMALS_OFF') return 'المصانع جاية قريباً';
    if (code === 'NOT_FACTORY') return 'ده مش مصنع';
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') return 'استنى ثانية ودوس تاني';
    if (code === '10' || code === '5003') return 'المصنع ده مش بتاعك';
    if (code === 'FarmNA') return 'المزرعة مقفولة دلوقتي';
    return 'حصلت مشكلة، جرب تاني';
  }
  handlers.farmmachine = function (o) {
    var p = pan;
    if (!p || p.kind !== 'machine' || !o || o.seq == null || (o.seq | 0) !== p.listSeq) return;
    p.loading = false;
    clearTimeout(p.listTimer);
    var code = failCode(o);
    if (code != null) {
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { machList(); return; }
      if (!p.recipes) p.failed = true;
      panSay(machErr(code, ''), true);
      return;
    }
    machTake(o);
    if (o.recipes && o.recipes.length != null) p.recipes = machSorted(o.recipes);
    if (o.name) p.title = String(o.name);
    if (o.piece) p.piece = String(o.piece);
    if (Number(o.sec) > 0) p.sec = Number(o.sec);
    if ((o.slots | 0) > 0) p.slots = o.slots | 0;
    p.failed = false;
    if (p.again) { p.again = false; machList(); }
  };
  function machMake(pos) {
    var p = pan, it = machFind(pos);
    if (!p || p.busy || !it) return;
    p.busy = true;
    p.busyPos = pos;
    panSeq++;
    p.waitSeq = panSeq;
    var s = panSeq, id = p.id, wait = Math.max(0, 700 - (now() - (panSent.farmmake || 0)), readyIn('farmmake') > 0 ? readyIn('farmmake') + 40 : 0);
    panTimer(function () {
      if (s !== p.waitSeq) return;
      panSent.farmmake = now();
      if (!send('farmmake', { id: id, pos: pos, seq: s })) p.busy = false;
    }, wait);
    p.makeTimer = panTimer(function () {
      if (!p.busy) return;
      p.busy = false;
      p.busyPos = -1;
      panSay('السيرفر مردش، جرب تاني', true);
      machList();
    }, wait + 9000);
    panSay('', false);
  }
  handlers.farmmake = function (o) {
    if (!o) return;
    if (o.ok === true && o.id != null && own()) floatTips(Number(o.id), o.xp | 0, 0, '');
    var p = pan;
    if (!p || p.kind !== 'machine' || !p.busy || o.seq == null || (o.seq | 0) !== p.waitSeq) return;
    clearTimeout(p.makeTimer);
    var it = machFind(p.busyPos);
    p.busy = false;
    p.busyPos = -1;
    if (o.ok === true) {
      machTake(o);
      if (o.food != null && o.left != null) {
        (p.recipes || []).forEach(function (r) { if (String(r['in']) === String(o.food)) r.n = Number(o.left); });
      }
      var text = 'حطيت ' + cropName(String(o.food)) + ' في ' + machName() + ' (' + p.q.length + ' من ' + p.slots + ')'
        + (p.next > 0 ? '، الجاهز الجاي بعد ' + clock(p.next - machNow()) : '');
      panSay(text, false);
      gameTip(text);
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    if (code === 'FULL') machTake(o);
    panSay(machErr(code, o.food != null ? String(o.food) : it ? String(it['in']) : ''), true);
    if (code === 'NO_FEED' || code === 'NO_RECIPE' || code === 'FULL') machList();
  };
  // كل رسمة: اللي خلص بيتنقل من الطابور للجاهز (نفس عدّ السيرفر).
  function machTick() {
    var p = pan;
    while (p.q.length > 0 && p.next > 0 && p.r.length < p.slots && machNow() >= p.next) {
      p.r.push(p.q.shift());
      p.next = p.q.length > 0 && p.r.length < p.slots && p.sec > 0 ? p.next + p.sec : 0;
    }
  }
  function machOut(pos) { var it = machFind(pos); return it ? String(it.out) : null; }
  function machSlot(g, x, y, clip, cur) {
    rr(g, x, y, M_SLOT, M_SLOT, 7);
    g.fillStyle = cur ? '#EAFFB0' : '#F7EBDD';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = cur ? '#5BC63F' : '#C98E45';
    g.stroke();
    if (!clip) return;
    var ic = cropIcon(clip);
    if (ic) g.drawImage(ic, x + 4, y + 4, M_SLOT - 8, M_SLOT - 8);
  }
  function machDraw(g) {
    var p = pan, W = p.W;
    machTick();
    if (okImg(AB)) apiece(g, AB, BP.SKIN, 0, 0, W, p.H);
    else { rr(g, 0, 0, W, p.H, 12); g.fillStyle = '#901322'; g.fill(); }
    phit(0, 0, W, 90, 'drag');
    txt(g, machName(), 180, 16, 400, 24, '#fff', 'center', 0x131553, 6);
    g.save();
    g.globalAlpha = hov('close');
    apiece(g, AB, BP.CLOSE, W - 54, 8, 52 * 0.8, 56 * 0.8);
    g.restore();
    phit(W - 54, 8, 42, 45, 'close', 'اقفل');
    var note = panNote(), ncol = BROWN;
    if (!note) note = 'اختار اللي هتعمله: المكوّن بيتاخد من المخزن' + (p.sec > 0 ? '، وكل حاجة بتاخد ' + timeText(p.sec) : '') + '، و'
      + p.slots + ' بالكتير مرة واحدة';
    else ncol = p.noteBad ? 0xC0392B : GREEN_TXT;
    txt(g, note, 40, 99, W - 80, 12, ncol, 'center');
    // الطابور (يمين: اللي بيتعمل الأول) والجاهز (شمال)
    var SW = M_COLS * M_CW + (M_COLS - 1) * 21, i;
    rr(g, M_GX, 124, SW, 110, 11);
    g.fillStyle = 'rgba(255,249,236,0.95)';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#C98E45';
    g.stroke();
    g.beginPath();
    g.moveTo(W / 2, 134);
    g.lineTo(W / 2, 224);
    g.strokeStyle = 'rgba(201,142,69,0.6)';
    g.stroke();
    txt(g, 'في الشغل', W / 2 + 10, 128, W / 2 - M_GX - 20, 14, BROWN, 'center');
    txt(g, 'جاهز - دوس على المصنع تلمّه', M_GX + 10, 128, W / 2 - M_GX - 20, 13, GREEN_TXT, 'center');
    var row = p.slots * (M_SLOT + 10) - 10, x0 = W / 2 + (W / 2 - M_GX) / 2 + row / 2 - M_SLOT;
    for (i = 0; i < p.slots; i++) machSlot(g, x0 - i * (M_SLOT + 10), 152, i < p.q.length ? machOut(p.q[i]) : null, i === 0 && p.q.length > 0);
    if (p.q.length > 0) {
      var left = p.next > 0 ? p.next - machNow() : -1;
      txt(g, left >= 0 ? clock(left) : 'استنى', x0 - 10, 152 + M_SLOT + 2, M_SLOT + 20, 13, left >= 0 ? GREEN_TXT : 0xC0392B, 'center');
    }
    x0 = M_GX + (W / 2 - M_GX) / 2 + row / 2 - M_SLOT;
    for (i = 0; i < p.slots; i++) machSlot(g, x0 - i * (M_SLOT + 10), 152, i < p.r.length ? machOut(p.r[i]) : null, false);
    var n = p.recipes ? p.recipes.length : 0, per = M_COLS * M_ROWS, pgs = Math.max(1, Math.ceil(n / per));
    p.pg = Math.max(0, Math.min(p.pg, pgs - 1));
    var msg = !p.recipes ? (p.failed ? 'مقدرناش نفتح المصنع. اقفل وافتح تاني.' : 'جاري فتح المصنع...') : n === 0 ? 'مفيش وصفات في المصنع ده دلوقتي.' : null;
    if (msg) txt(g, msg, M_GX, M_GY + 90, SW, 18, 0xFFFAC8, 'center', 0x2A1A06, 5);
    else {
      for (var k = 0, j = p.pg * per; j < n && k < per; j++, k++) {
        var col = M_COLS - 1 - k % M_COLS, rw = Math.floor(k / M_COLS);
        machCard(g, p.recipes[j], M_GX + col * (M_CW + 21), M_GY + rw * (M_CH + 13));
      }
    }
    if (pgs > 1) {
      txt(g, (p.pg + 1) + ' / ' + pgs, W / 2 - 60, 503, 120, 16, 0xFFFAC8, 'center', 0x501C12, 4);
      machArrow(g, 'mnext', true, W / 2 - 80, 512, p.pg < pgs - 1);
      machArrow(g, 'mprev', false, W / 2 + 80, 512, p.pg > 0);
    }
  }
  // الصفحة الجاية على الشمال (عربي).
  function machArrow(g, id, toLeft, cx, cy, on) {
    g.save();
    g.globalAlpha = on ? hov(id) : 0.5;
    g.beginPath();
    g.arc(cx, cy, 16, 0, Math.PI * 2);
    g.fillStyle = on ? '#FFE25A' : '#CAAA6B';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#501C12';
    g.stroke();
    g.beginPath();
    if (toLeft) { g.moveTo(cx + 5, cy - 8); g.lineTo(cx + 5, cy + 8); g.lineTo(cx - 7, cy); }
    else { g.moveTo(cx - 5, cy - 8); g.lineTo(cx - 5, cy + 8); g.lineTo(cx + 7, cy); }
    g.closePath();
    g.fillStyle = '#501C12';
    g.fill();
    g.restore();
    if (on) phit(cx - 18, cy - 18, 36, 36, id);
  }
  function machCard(g, it, px, py) {
    var p = pan, CW = M_CW, CH = M_CH, out = String(it.out), inp = String(it['in']), need = Math.max(1, it.need | 0);
    var have = Number(it.n) || 0, enough = have >= need, full = p.q.length >= p.slots, mine = p.busy && p.busyPos === (it.p | 0);
    g.save();
    g.translate(px, py);
    g.save();
    g.shadowColor = 'rgba(58,26,0,0.35)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 4;
    if (okImg(AB)) apiece(g, AB, BP.CARD, 0, 0, CW, CH);
    else { rr(g, 0, 0, CW, CH, 10); g.fillStyle = '#FFF9EC'; g.fill(); }
    g.restore();
    txt(g, cropName(out), 8, 5, CW - 16, 13, BROWN, 'center');
    var ic = cropIcon(out);
    if (ic) g.drawImage(ic, CW - 64, 25, 52, 52);
    else { g.beginPath(); g.arc(CW - 38, 51, 22, 0, Math.PI * 2); g.fillStyle = 'rgba(228,207,170,0.5)'; g.fill(); }
    g.beginPath();
    g.moveTo(CW - 90, 51); g.lineTo(CW - 76, 51);
    g.moveTo(CW - 81, 46); g.lineTo(CW - 76, 51); g.lineTo(CW - 81, 56);
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(91,198,63,0.8)';
    g.stroke();
    var ii = cropIcon(inp);
    if (ii) g.drawImage(ii, 48, 27, 34, 34);
    else { g.beginPath(); g.arc(65, 44, 15, 0, Math.PI * 2); g.fillStyle = 'rgba(228,207,170,0.5)'; g.fill(); }
    txt(g, 'x' + need, 8, 34, 40, 13, BROWN, 'left');
    txt(g, 'معاك ' + n3(have), 8, 62, 90, 11, enough ? GREEN_TXT : 0xC0392B, 'center');
    if (Number(it.sell) > 0) txt(g, 'بيتباع بـ ' + n3(it.sell) + ' ذهب', 96, 84, CW - 104, 11, GREEN_TXT, 'center');
    greenBtn(g, 'make_' + (it.p | 0), mine ? '...' : !enough ? 'معاكش' : full ? 'مليان' : 'اعمل', 10, 80, 82, 25,
      enough && !full && !p.busy, px, py);
    g.restore();
  }
  function machClick(id) {
    var p = pan;
    if (id === 'mnext') p.pg++;
    else if (id === 'mprev') p.pg--;
    else if (id.indexOf('make_') === 0) machMake(parseInt(id.substr(5), 10));
  }

  // ---- الحظيرة
  function barnOpen() {
    if (!st) return;
    if (pan && pan.kind === 'barn') return;
    closeBubble();
    pan = { kind: 'barn', W: 761, H: 595, pg: 0, list: null, gold: shopCache.gold, sellOn: true, picks: {}, busy: false, busyClip: '',
      waitSeq: 0, listSeq: 0, loading: false, failed: false, again: false, note: '', noteBad: false, noteAt: 0, hits: [], hover: null,
      dirty: true, ox: 0, oy: 0, drawnAt: 0 };
    barnList();
  }
  function barnList() {
    var p = pan, wait = panLater('farmbarn');
    p.loading = true;
    panSeq++;
    p.listSeq = panSeq;
    var s = panSeq;
    clearTimeout(p.listTimer);
    p.listTimer = panTimer(function () {
      if (!p.loading) return;
      p.loading = false;
      if (!p.list) p.failed = true;
      p.dirty = true;
    }, wait + 7000);
    panTimer(function () {
      if (s !== p.listSeq) return;
      panSent.farmbarn = now();
      send('farmbarn', { seq: s });
    }, wait);
  }
  function barnChanged() {
    var p = pan;
    if (!p || p.kind !== 'barn') return;
    if (p.loading || p.busy) { p.again = true; return; }
    barnList();
  }
  function barnTake(o) {
    tradeBarnChanged();
    truckBarnChanged();
    var p = pan;
    if (o.list && o.list.length != null) {
      p.list = o.list;
      var keep = {};
      for (var i = 0; i < p.list.length; i++) {
        var it = p.list[i], c = String(it.clip), q = p.picks[c];
        if (!q || q.q > Number(it.n) || q.q === q.n || q.q < 1) q = { q: Math.max(1, Math.min(999999, Number(it.n))), on: !!(q && q.on) };
        q.n = Number(it.n);
        keep[c] = q;
      }
      p.picks = keep;
    }
    if (o.gold != null) { p.gold = Number(o.gold); shopCache.gold = p.gold; }
    if (o.sell != null) p.sellOn = (o.sell | 0) !== 0;
    p.dirty = true;
  }
  var BARN_ERR = { NOT_ENOUGH: 'الكمية دي مش موجودة في الحظيرة، اتحدثت', SELL_OFF: 'البيع مقفول دلوقتي', GOLD_FULL: 'دهبك وصل لأقصى رقم',
    NOT_SELLABLE: 'ده مش للبيع، هيتستخدم في الآلات',
    FarmNA: 'المزرعة مقفولة دلوقتي', GUEST_NOT_ALLOWED: 'لازم تسجل دخول الأول' };
  handlers.farmbarn = function (o) {
    var p = pan;
    if (!p || p.kind !== 'barn' || !o || (o.seq != null && (o.seq | 0) !== p.listSeq)) return;
    p.loading = false;
    clearTimeout(p.listTimer);
    var code = failCode(o);
    if (code != null) {
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { barnList(); return; }
      if (!p.list) p.failed = true;
      panSay(BARN_ERR[code] || 'حصلت مشكلة، جرب تاني', true);
      return;
    }
    barnTake(o);
    p.failed = false;
    if (p.again) { p.again = false; barnList(); }
  };
  function barnSelected() {
    var out = [];
    (pan.list || []).forEach(function (it) {
      var q = pan.picks[String(it.clip)];
      if (q && q.on && Number(it.price) > 0) out.push({ clip: String(it.clip), n: q.q | 0 });
    });
    return out;
  }
  function barnSelectedGold() {
    var sum = 0;
    (pan.list || []).forEach(function (it) {
      var q = pan.picks[String(it.clip)];
      if (q && q.on) sum += Number(it.price) * (q.q | 0);
    });
    return sum;
  }
  function barnAllOn() {
    var l = (pan.list || []).filter(function (it) { return Number(it.price) > 0; });
    if (l.length === 0) return false;
    for (var i = 0; i < l.length; i++) { var q = pan.picks[String(l[i].clip)]; if (!q || !q.on) return false; }
    return true;
  }
  function barnSell(items, clip) {
    var p = pan;
    if (!p || p.busy || items.length === 0 || !p.sellOn) return;
    p.busy = true;
    p.busyClip = clip;
    panSeq++;
    p.waitSeq = panSeq;
    var s = panSeq, wait = panLater('farmsell');
    panTimer(function () {
      if (s !== p.waitSeq) return;
      panSent.farmsell = now();
      if (!send('farmsell', { items: items, seq: s })) p.busy = false;
    }, wait);
    p.sellTimer = panTimer(function () {
      if (!p.busy) return;
      p.busy = false;
      p.busyClip = '';
      panSay('السيرفر مردش، جرب تاني', true);
      barnList();
    }, wait + 9000);
    panSay('', false);
  }
  handlers.farmsell = function (o) {
    var p = pan;
    if (!p || p.kind !== 'barn' || !o || !p.busy || o.seq == null || (o.seq | 0) !== p.waitSeq) return;
    clearTimeout(p.sellTimer);
    p.busy = false;
    p.busyClip = '';
    if (o.ok === true) {
      var text = 'اتباع ' + n3(o.sold) + ' ' + (Number(o.sold) === 1 ? 'حتة' : 'حتت') + ' بـ ' + n3(o.earned) + ' ذهب';
      barnTake(o);
      panSay(text, false);
      gameTip(text);
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { panSay('استنى ثانية ودوس تاني', true); return; }
    panSay(BARN_ERR[code] || 'حصلت مشكلة، جرب تاني', true);
    if (code === 'NOT_ENOUGH' || code === 'SELL_OFF') barnList();
  };
  function barnDraw(g) {
    var p = pan, W = p.W, COLS = 3, ROWS = 3, CW = 186, CH = 111, GX = 72, GY = 134;
    if (okImg(AB)) apiece(g, AB, BP.SKIN, 0, 0, W, p.H);
    else { rr(g, 0, 0, W, p.H, 12); g.fillStyle = '#901322'; g.fill(); }
    phit(0, 0, W, 90, 'drag');
    g.save();
    g.translate(44, 18);
    apiece(g, AB, BP.GOLD_BOX, 0, 0, 114, 29);
    apiece(g, AB, BP.COINS, 6, 5, 22, 19);
    txt(g, p.gold >= 0 ? n3(p.gold) : '...', 26, 4, 82, 15, 0x6B3410, 'right');
    g.restore();
    txt(g, 'الحظيرة', 230, 16, 300, 24, '#fff', 'center', 0x131553, 6);
    g.save();
    g.globalAlpha = hov('close');
    apiece(g, AB, BP.CLOSE, W - 54, 8, 52 * 0.8, 56 * 0.8);
    g.restore();
    phit(W - 54, 8, 42, 45, 'close', 'اقفل');
    var note = panNote(), ncol = BROWN;
    if (!note) note = p.sellOn ? 'المحصول اللي بتحصده بيتحفظ هنا، وتبيعه وقت ما تحب' : 'المحصول اللي بتحصده بيتحفظ هنا (البيع مقفول دلوقتي)';
    else ncol = p.noteBad ? 0xC0392B : GREEN_TXT;
    txt(g, note, 40, 99, W - 80, 12, ncol, 'center');
    var n = p.list ? p.list.length : 0, pgs = Math.max(1, Math.ceil(n / (COLS * ROWS)));
    p.pg = Math.max(0, Math.min(p.pg, pgs - 1));
    var msg = !p.list ? (p.failed ? 'مقدرناش نفتح الحظيرة. اقفل وافتح تاني.' : 'جاري فتح الحظيرة...') : n === 0 ? 'الحظيرة فاضية. احصد زرعك وهيتحط هنا.' : null;
    if (msg) txt(g, msg, GX, GY + 150, COLS * CW + (COLS - 1) * 21, 18, 0xFFFAC8, 'center', 0x2A1A06, 5);
    else {
      for (var k = 0, j = p.pg * COLS * ROWS; j < n && k < COLS * ROWS; j++, k++) {
        var col = COLS - 1 - k % COLS, row = Math.floor(k / COLS);
        barnCard(g, p.list[j], GX + col * (CW + 21), GY + row * (CH + 13), CW, CH);
      }
    }
    if (pgs > 1) {
      var dw = (pgs - 1) * 22;
      for (var i = 0; i < pgs; i++) {
        var cx = W / 2 + dw / 2 - i * 22;
        g.beginPath();
        g.arc(cx, 528, i === p.pg ? 6 : 5, 0, Math.PI * 2);
        g.fillStyle = i === p.pg ? '#FFE25A' : '#CAAA6B';
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = '#501C12';
        g.stroke();
        if (i !== p.pg) phit(cx - 10, 518, 20, 20, 'page_' + i);
      }
    }
    if (p.sellOn && n > 0) {
      var on = barnAllOn(), picked = barnSelected(), sum = barnSelectedGold(), bx = W - 60 - 33;
      g.save();
      g.globalAlpha = hov('all');
      apiece(g, AB, on ? BP.CHECK_ON : BP.CHECK_OFF, bx, 557, 41 * 0.8, 37 * 0.8);
      if (on) tick(g, bx + 16, 557 + 15);
      txt(g, 'اختار الكل', bx - 110, 563, 104, 15, BROWN, 'right');
      g.restore();
      phit(bx - 110, 557, 143, 30, 'all');
      greenBtn(g, 'sellall', picked.length === 0 ? 'اختار اللي هتبيعه' : 'بيع المختار بـ ' + n3(sum) + ' ذهب', (W - 290) / 2, 555, 290, 34,
        picked.length > 0 && !p.busy);
    }
  }
  function tick(g, cx, cy) {
    g.save();
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = '#297712';
    g.beginPath();
    g.moveTo(cx - 7, cy); g.lineTo(cx - 2, cy + 5); g.lineTo(cx + 8, cy - 6);
    g.stroke();
    g.restore();
  }
  function greenBtn(g, id, text, x, y, w, h, on, ox, oy) {
    g.save();
    g.globalAlpha = on ? hov(id) : 0.55;
    if (okImg(AB)) apiece(g, AB, BP.GREEN, x, y, w, h);
    else { rr(g, x, y, w, h, 5); g.fillStyle = '#439717'; g.fill(); }
    txt(g, text, x + 2, y + Math.round((h - (h > 30 ? 20 : 18)) / 2) - 1, w - 4, h > 30 ? 16 : 14, '#fff', 'center', on ? '#1F5E0A' : '#505050', 5);
    g.restore();
    if (on) phit((ox || 0) + x, (oy || 0) + y, w, h, id);
  }
  function barnCard(g, item, px, py, CW, CH) {
    var p = pan, clip = String(item.clip), q = p.picks[clip], qn = q ? q.q | 0 : 1, have = Number(item.n);
    g.save();
    g.translate(px, py);
    g.save();
    g.shadowColor = 'rgba(58,26,0,0.35)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 4;
    if (okImg(AB)) apiece(g, AB, BP.CARD, 0, 0, CW, CH);
    else { rr(g, 0, 0, CW, CH, 10); g.fillStyle = '#FFF9EC'; g.fill(); }
    g.restore();
    txt(g, cropName(clip), 56, 6, CW - 66, 14, BROWN, 'right');
    var ic = cropIcon(clip);
    if (ic) g.drawImage(ic, CW - 62, 28, 50, 50);
    else { g.beginPath(); g.arc(CW - 37, 53, 22, 0, Math.PI * 2); g.fillStyle = 'rgba(228,207,170,0.5)'; g.fill(); }
    txt(g, 'معاك ' + n3(have), CW - 70, 78, 66, 10, GREEN_TXT, 'center');
    if (!(Number(item.price) > 0)) {
      txt(g, 'مش للبيع', 10, 40, 112, 13, BROWN, 'center');
      txt(g, 'هيتستخدم في الآلات', 10, 62, 112, 11, GREEN_TXT, 'center');
      g.restore();
      return;
    }
    g.restore();
    if (p.sellOn) {
      g.save();
      g.translate(px, py);
      g.save();
      g.globalAlpha = hov('pick_' + clip);
      apiece(g, AB, q && q.on ? BP.CHECK_ON : BP.CHECK_OFF, 8, 6, 41 * 0.62, 37 * 0.62);
      if (q && q.on) tick(g, 8 + 12.5, 6 + 11.5);
      g.restore();
      apiece(g, AB, BP.QTY, 34, 34, 88, 29);
      txt(g, String(qn), 34, 38, 88, 15, BROWN, 'center');
      var upOn = qn < have, dnOn = qn > 1;
      g.save();
      g.globalAlpha = upOn ? hov('up_' + clip) : 0.6;
      apiece(g, AB, upOn ? BP.UP_ON : BP.UP, 13, 33, 18, 14);
      g.restore();
      g.save();
      g.globalAlpha = dnOn ? hov('down_' + clip) : 0.6;
      apiece(g, AB, dnOn ? BP.UP_ON : BP.UP, 13, 49, 18, 14, null, true);
      g.restore();
      txt(g, n3(item.price) + ' ذهب للواحدة', 10, 65, 112, 11, GREEN_TXT, 'center');
      g.restore();
      phit(px + 8, py + 6, 26, 24, 'pick_' + clip);
      if (upOn) phit(px + 9, py + 31, 26, 18, 'up_' + clip);
      if (dnOn) phit(px + 9, py + 47, 26, 18, 'down_' + clip);
      g.save();
      g.translate(px, py);
      greenBtn(g, 'sell_' + clip, p.busy && p.busyClip === clip ? '...' : 'بيع', 30, 81, 88, 24, !p.busy, px, py);
      g.restore();
    } else {
      txt(g, n3(item.price) + ' ذهب للواحدة', px + 10, py + 48, 112, 12, GREEN_TXT, 'center');
    }
  }

  // ======================= إنجازات المزرعة (docs/farm/achievements-plan.md، migration 112) =======================
  // زي الفلاش (FarmAchPanel FRMACH): أداة الكأس بتفتح شباك الإنجازات بصور farmach1.png: 4 تابات، 3 صفوف في الصفحة (الصورة،
  // الميداليات الخمسة، شريط المستوى الجاي وجايزته)، وصفحات. السيرفر بيعدّ ويدفع لوحده: farmach {tab, page, size, seq}؛ push
  // farmachup {id, clip | name, level, reward} لكل مستوى جديد (رسالة في مزرعتي، والصفحة بتتحدث).
  var AP = { PANEL: [0, 0, 711, 562], ROW: [0, 564, 632, 128], TAB: [634, 564, 54, 46], TAB_ON: [690, 564, 56, 50],
    BAR_BG: [748, 564, 129, 22], BAR: [879, 564, 124, 17], CUP: [0, 694, 86, 90], ICON_BG: [190, 694, 69, 84], CLOSE: [261, 694, 38, 38],
    PREV: [301, 694, 58, 27], NEXT: [361, 694, 58, 27], XP: [421, 694, 33, 35], COINS: [456, 694, 35, 30], LAND: [493, 694, 38, 23],
    TROPHY: [568, 694, 31, 34], GEM: [601, 694, 78, 64], M1_OFF: [681, 694, 34, 50], M1: [717, 694, 35, 51], M2_OFF: [754, 694, 34, 50],
    M2: [790, 694, 34, 52], M3_OFF: [826, 694, 34, 51], M3: [862, 694, 34, 53], M4_OFF: [898, 694, 35, 52], M4: [935, 694, 35, 53],
    M5_OFF: [972, 694, 35, 51], M5: [0, 801, 35, 53] };
  var ACH_TABS = ['plants', 'animals', 'machines', 'other'], ACH_TAB_NAMES = ['الزرع', 'الحيوانات', 'الماكينات', 'تانية'];
  var ACH_TAB_ICONS = ['wheat', 'farmcow', 'cheesemaster', ''];
  var A_ROW_X = 40, A_ROW_Y = 112, A_ROW_W = 632, A_ROW_H = 118, A_ROW_STEP = 126, ACH_SIZE = 3, BLUE = 0x1A517A;
  var AA = null, achTabMem = 0;
  var ACH_NAMES = { ff_milk: 'لبن', ff_egg: 'بيض', ff_wool: 'صوف', ff_honey: 'عسل', ff_cheese: 'جبنة' };

  function achName(o) {
    if (o.name) return String(o.name);
    var c = o.clip != null ? String(o.clip) : '';
    return ACH_NAMES[c] || cropName(c);
  }
  function achOpen() {
    if (!st) return;
    if (pan && pan.kind === 'ach') return;
    closeBubble();
    pan = { kind: 'ach', W: 711, H: 562, tab: achTabMem, page: 1, data: null, listSeq: 0, loading: false, failed: false, again: false,
      note: '', noteBad: false, noteAt: 0, hits: [], hover: null, dirty: true, ox: 0, oy: 0, drawnAt: 0 };
    achList();
  }
  function achList() {
    var p = pan, wait = panLater('farmach');
    p.loading = true;
    panSeq++;
    p.listSeq = panSeq;
    var s = panSeq;
    clearTimeout(p.listTimer);
    p.listTimer = panTimer(function () {
      if (!p.loading) return;
      p.loading = false;
      if (!p.data) p.failed = true;
      p.dirty = true;
    }, wait + 7000);
    panTimer(function () {
      if (s !== p.listSeq) return;
      panSent.farmach = now();
      send('farmach', { tab: ACH_TABS[p.tab], page: p.page, size: ACH_SIZE, seq: s });
    }, wait);
  }
  handlers.farmach = function (o) {
    var p = pan;
    if (!p || p.kind !== 'ach' || !o || (o.seq != null && (o.seq | 0) !== p.listSeq)) return;
    var code = failCode(o);
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { achList(); return; }
    p.loading = false;
    clearTimeout(p.listTimer);
    if (code != null) {
      if (!p.data) p.failed = true;
      panSay(code === 'OFF' ? 'الإنجازات مقفولة دلوقتي' : code === 'GUEST' ? 'لازم تسجل دخول الأول' : 'حصلت مشكلة، جرب تاني', true);
      return;
    }
    p.data = o;
    p.page = Math.max(1, o.page | 0);
    p.failed = false;
    p.dirty = true;
    if (p.again) { p.again = false; achList(); }
  };
  handlers.farmachup = function (o) {
    if (!o) return;
    var r = o.reward || {}, parts = [];
    if ((r.gold | 0) > 0) parts.push((r.gold | 0) + ' دهب');
    if ((r.r | 0) > 0) parts.push((r.r | 0) + ' R');
    if ((r.diamonds | 0) > 0) parts.push((r.diamonds | 0) + ' جوهرة');
    if ((r.xp | 0) > 0) parts.push((r.xp | 0) + ' خبرة');
    if (own()) gameTip('إنجاز جديد! ' + achName(o) + ' - المستوى ' + (o.level | 0) + (parts.length ? ': ' + parts.join(' و') : ''));
    var p = pan;
    if (!p || p.kind !== 'ach') return;
    panSay('إنجاز جديد: ' + achName(o) + ' - المستوى ' + (o.level | 0), false);
    if (p.loading) p.again = true; else achList();
  };
  function achClick(id) {
    var p = pan;
    if (id.indexOf('atab_') === 0) {
      p.tab = parseInt(id.substr(5), 10) | 0;
      achTabMem = p.tab;
      p.page = 1;
      p.data = null;
      achList();
      return;
    }
    if (id === 'aprev' || id === 'anext') {
      var pages = p.data ? Math.max(1, p.data.pages | 0) : 1;
      p.page = Math.max(1, Math.min(pages, p.page + (id === 'anext' ? 1 : -1)));
      achList();
    }
  }
  function achFit(g, img, p, cx, cy, size) {
    var w = p ? p[2] : img.naturalWidth, h = p ? p[3] : img.naturalHeight, kk = size / Math.max(w, h);
    if (p) apiece(g, img, p, cx - w * kk / 2, cy - h * kk / 2, w * kk, h * kk);
    else g.drawImage(img, cx - w * kk / 2, cy - h * kk / 2, w * kk, h * kk);
  }
  function achDraw(g) {
    var p = pan, W = p.W, H = p.H, d = p.data, i;
    if (okImg(AA)) apiece(g, AA, AP.PANEL, 0, 0, W, H);
    else { rr(g, 0, 0, W, H, 14); g.fillStyle = '#3399CC'; g.fill(); }
    phit(0, 0, W, 50, 'drag');
    txt(g, 'إنجازات المزرعة', (W - 360) / 2, 12, 360, 22, '#fff', 'center', BLUE, 5);
    if (okImg(AA)) apiece(g, AA, AP.CUP, 22, 8, 86 * 0.42, 90 * 0.42);
    if (d) txt(g, 'ميدالياتك: ' + (d.medals | 0) + ' من ' + (d.max | 0), 60, 16, 170, 14, '#fff', 'right', BLUE, 4);
    for (i = 0; i < ACH_TABS.length; i++) {
      var on = i === p.tab, tx = W - 26 - (i + 1) * 150 - i * 8, ty = on ? 54 : 58, th = on ? 48 : 44;
      g.save();
      if (!on) g.globalAlpha = hov('atab_' + i);
      if (okImg(AA)) apiece(g, AA, on ? AP.TAB_ON : AP.TAB, tx, ty, 150, th);
      else { rr(g, tx, ty, 150, th, 10); g.fillStyle = on ? '#FFF8EC' : '#E6D7AD'; g.fill(); }
      if (ACH_TAB_ICONS[i]) { var ti = cropIcon(ACH_TAB_ICONS[i]); if (ti) achFit(g, ti, null, tx + 150 - 24, ty + 22, 34); }
      else if (okImg(AA)) achFit(g, AA, AP.TROPHY, tx + 150 - 24, ty + 22, 30);
      var lab = ACH_TAB_NAMES[i], tc = d && d.tabs && d.tabs[ACH_TABS[i]];
      if (tc && tc.length) lab += ' ' + (tc[0] | 0);
      txt(g, lab, tx + 6, ty + 12, 100, 15, on ? BROWN : 0x7A4E40, 'right');
      g.restore();
      if (!on) phit(tx, ty, 150, th, 'atab_' + i, ACH_TAB_NAMES[i]);
    }
    var rows = d && d.rows ? d.rows : null, msg = null;
    if (!rows) msg = p.failed ? 'مقدرناش نفتح الإنجازات. اقفل وافتح تاني.' : 'جاري فتح الإنجازات...';
    else if (rows.length === 0) msg = 'مفيش إنجازات هنا لسه.';
    if (msg) txt(g, msg, 60, 280, W - 120, 18, '#fff', 'center', BLUE, 5);
    else {
      for (i = 0; i < rows.length && i < ACH_SIZE; i++) achRow(g, rows[i], A_ROW_X, A_ROW_Y + i * A_ROW_STEP, ACH_TABS[p.tab]);
      var pages = Math.max(1, d.pages | 0);
      txt(g, 'صفحة ' + p.page + ' من ' + pages, (W - 200) / 2, 498, 200, 14, '#fff', 'center', BLUE, 4);
      if (p.page > 1) {
        g.save(); g.globalAlpha = hov('aprev');
        if (okImg(AA)) apiece(g, AA, AP.PREV, W / 2 + 110, 494, 58, 27);
        g.restore();
        phit(W / 2 + 110, 490, 58, 34, 'aprev', 'الصفحة اللي قبلها');
      }
      if (p.page < pages) {
        g.save(); g.globalAlpha = hov('anext');
        if (okImg(AA)) apiece(g, AA, AP.NEXT, W / 2 - 168, 494, 58, 27);
        g.restore();
        phit(W / 2 - 168, 490, 58, 34, 'anext', 'الصفحة اللي بعدها');
      }
    }
    var note = panNote();
    if (note) txt(g, note, 40, H - 26, W - 80, 13, '#fff', 'center', p.noteBad ? 0x8C0000 : 0x1F5E0A, 5);
    g.save();
    g.globalAlpha = hov('close');
    if (okImg(AA)) apiece(g, AA, AP.CLOSE, W - 50, 8, 38, 38);
    else { rr(g, W - 50, 8, 38, 38, 8); g.fillStyle = '#F08012'; g.fill(); }
    g.restore();
    phit(W - 50, 8, 38, 38, 'close', 'اقفل');
  }
  function achRow(g, o, px, py, tab) {
    var level = o.level | 0, count = Number(o.count) || 0, locked = o.locked === true, nx = o.next, steps = o.steps || [];
    g.save();
    g.translate(px, py);
    if (locked) g.globalAlpha = 0.6;
    g.save();
    g.shadowColor = 'rgba(17,4,80,0.35)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 4;
    if (okImg(AA)) apiece(g, AA, AP.ROW, 0, 0, A_ROW_W, A_ROW_H);
    else { rr(g, 0, 0, A_ROW_W, A_ROW_H, 12); g.fillStyle = '#FFF8EC'; g.fill(); }
    g.restore();
    if (okImg(AA)) apiece(g, AA, AP.ICON_BG, A_ROW_W - 14 - 69, 17, 69, 84);
    var cx = A_ROW_W - 14 - 34.5;
    if (o.clip) { var ic = cropIcon(String(o.clip)); if (ic) achFit(g, ic, null, cx, 59, 54); }
    else if (okImg(AA)) achFit(g, AA, (o.id | 0) === 1202 ? AP.CUP : AP.LAND, cx, 59, 48);
    txt(g, achName(o), 330, 10, 210, 17, BROWN, 'right');
    var what = tab === 'plants' ? 'اتحصد' : tab === 'other' ? ((o.id | 0) === 1202 ? 'مهمات خلصت' : 'زرع خلّص أول مستوى') : 'اتلم';
    if (locked) txt(g, 'بيتفتح من لفل ' + (o.lvl | 0), 330, 36, 210, 12, 0xC0392B, 'right');
    else txt(g, what + ' ' + n3(count), 330, 36, 210, 12, GREEN_TXT, 'right');
    for (var k = 1; k <= 5; k++) {
      var mp = AP[(level >= k ? 'M' + k : 'M' + k + '_OFF')];
      g.save();
      if (level < k) g.globalAlpha *= 0.55;
      if (okImg(AA)) apiece(g, AA, mp, 540 - k * 33, 58, mp[2] * 0.82, mp[3] * 0.82);
      g.restore();
    }
    if (nx) {
      var need = Number(nx.need) || 1, prev = level > 0 && steps.length >= level ? Number(steps[level - 1]) : 0;
      var ratio = need > prev ? Math.max(0, Math.min(1, (count - prev) / (need - prev))) : 0;
      txt(g, 'المستوى الجاي: ' + (nx.level | 0), 18, 8, 300, 13, BROWN, 'right');
      if (okImg(AA)) {
        apiece(g, AA, AP.BAR_BG, 18, 32, 300, 22);
        if (ratio > 0) apiece(g, AA, AP.BAR, 20, 34, Math.max(10, 296 * ratio), 17);
      }
      txt(g, n3(Math.min(count, need)) + ' من ' + n3(need), 18, 33, 300, 12, BROWN, 'center');
      var x = 318;
      x = achCell(g, 'coins', nx.gold | 0, x, 64);
      x = achCell(g, 'xp', nx.xp | 0, x, 64);
      x = achCell(g, 'r', nx.r | 0, x, 64);
      achCell(g, 'gem', nx.diamonds | 0, x, 64);
    } else {
      if (okImg(AA)) achFit(g, AA, AP.CUP, 168, 44, 54);
      txt(g, 'خلصت كل المستويات!', 18, 76, 300, 15, GREEN_TXT, 'center');
    }
    g.restore();
  }
  function achCell(g, k, n, x, y) {
    if (n <= 0) return x;
    var s = n3(n), w = txtW(g, s, 13) + 6, tx = Math.round(x - w);
    txt(g, s, tx, y + 6, w + 2, 13, BROWN, 'left');
    var cx = tx - 16, cy = y + 15;
    if (k === 'r') {
      g.save();
      g.beginPath();
      g.arc(cx, cy, 12, 0, Math.PI * 2);
      g.fillStyle = vgrad(g, cy - 12, 24, 0xB587FF, 0x6B43F0);
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = '#4C1A61';
      g.stroke();
      g.restore();
      txt(g, 'R', cx - 13, cy - 10, 26, 13, '#fff', 'center', '#4C1A61', 3);
    } else if (okImg(AA)) achFit(g, AA, k === 'coins' ? AP.COINS : k === 'xp' ? AP.XP : AP.GEM, cx, cy, 26);
    return tx - 36;
  }

  // ======================= مهمات المزرعة (docs/farm/quests-plan.md، migration 111) =======================
  // زي الفلاش (farmhud/farm_quest.as + FarmQuestPanel FRMQST): في مزرعتي زرار مدوّر تحت صورة اللاعب على الشمال بوش الفلاح
  // اللي مدي المهمة و«1 من 3»، بينبض وعليه صح لما الخطوات تخلص؛ الدوسة بتفتح شباك المهمة بنفس صور farmquest1.png.
  // السيرفر هو اللي بيعدّ: farmquests {} → {quest, done, total, end}؛ push farmquest {quest, step} بعد أي تقدم؛
  // farmquestclaim {id, seq}؛ farmquestskip {id, step, seq}.
  var QP = { BG: [0, 0, 700, 537], BUBBLE: [0, 539, 496, 127], ROW: [0, 668, 597, 96], RIBBON: [0, 766, 527, 76],
    NPC5: [529, 766, 200, 240], NPC2: [731, 766, 200, 240], WIN5: [0, 1008, 200, 200], WIN2: [202, 1008, 200, 200],
    RAYS: [404, 1008, 206, 187], XP: [612, 1008, 90, 90], COINS: [704, 1008, 88, 73], GIFT: [794, 1008, 55, 74],
    MARK: [851, 1008, 83, 61], ICONBG: [936, 1008, 63, 55], DONE: [0, 1210, 33, 32], PILL: [35, 1210, 92, 28],
    STAR: [129, 1210, 45, 41], PLOTS: [176, 1210, 65, 65], GREEN: [243, 1210, 195, 43], CLOSE: [440, 1210, 52, 56],
    GEM: [494, 1210, 78, 64], ORGANIC: [574, 1210, 80, 80], SUPER: [656, 1210, 80, 80] };
  var QH = { FACE5: [0, 0, 96, 96], FACE2: [98, 0, 96, 96], TICK: [196, 0, 33, 32] };
  var Q_SIZE = 70, Q_ROW_X = 192, Q_ROW_Y = 200, Q_ROW_W = 496, Q_ROW_H = 72, Q_ROW_STEP = 78;
  var qs = { quest: null, info: null, ready: false, tries: 0, at: -1e9, rect: null, off: false };
  var AQ = null, AQH = null;
  var Q_ERR = { OFF: 'المهمات مقفولة دلوقتي', FarmNA: 'المهمات مقفولة دلوقتي', GUEST: 'لازم تسجل دخول الأول',
    GUEST_NOT_ALLOWED: 'لازم تسجل دخول الأول', NOT_ACTIVE: 'المهمة اتغيرت، اتحدثت', NOT_READY: 'لسه فيه خطوات مخلصتش',
    NO_SKIP: 'الخطوة دي متتخطاش', DONE: 'الخطوة دي خلصت خلاص', NO_BALANCE: 'جواهرك مش كفاية', GOLD_FULL: 'رصيدك وصل لأقصى رقم',
    FLOOD: 'استنى ثانية ودوس تاني', EXTENSION_IDLE: 'استنى ثانية ودوس تاني' };

  function questReset() {
    qs.quest = null; qs.info = null; qs.ready = false; qs.tries = 0; qs.rect = null; qs.off = false;
  }
  function questRequest() {
    if (!st || !own()) return;
    var gen = st.gen, rdy = readyIn('farmquests'), wait = Math.max(GAP_MS - (now() - qs.at), rdy > 0 ? rdy + 40 : 0);
    if (wait > 0) { setTimeout(function () { if (st && st.gen === gen) questRequest(); }, wait + 20); return; }
    qs.at = now();
    if (!send('farmquests', {})) setTimeout(function () { if (st && st.gen === gen) questRequest(); }, 1200);
  }
  function questShown() { return !!st && own() && !!qs.quest; }
  function questStepsDone(q) {
    var d = 0, steps = q && q.steps || [];
    for (var i = 0; i < steps.length; i++) if (steps[i].done === true) d++;
    return d;
  }
  // q = المهمة دلوقتي (null = مفيش: خلّص الموجود أو المهمات مقفولة)؛ step > 0 = الخطوة دي اتحركت (رسالة).
  function questTake(q, step) {
    var was = qs.ready;
    qs.quest = q || null;
    qs.ready = !!(q && q.ready === true);
    if (q && step > 0 && q.steps) {
      q.steps.forEach(function (s) {
        if ((s.n | 0) !== step) return;
        gameTip(s.done === true ? 'خلصت: ' + clean(s.text) : clean(s.text) + ' (' + (s.have | 0) + ' من ' + (s.need | 0) + ')');
      });
    }
    if (q && qs.ready && !was && step >= 0) gameTip('خلصت مهمة «' + clean(q.title) + '»! دوس على الفلاح اللي على الشمال واستلم الجايزة');
    if (pan && pan.kind === 'quest') pan.dirty = true;
  }

  // ---- الزرار (طبقة 3، بوحدة الـ stage زي مربع +N)
  function questBtnDraw(g, k) {
    qs.rect = null;
    if (!questShown()) return;
    var q = qs.quest, A = area(), ui = num(3) || 1, x = A.x + 12 * ui, y = A.y + 112 * ui, u = ui * k;
    var pulse = qs.ready ? 1 + 0.08 * (0.5 + 0.5 * Math.sin(now() / 140)) : 1;
    g.save();
    g.translate(x * k, y * k);
    g.scale(u, u);
    g.save();
    g.translate(Q_SIZE / 2, Q_SIZE / 2);
    g.scale(pulse, pulse);
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 5;
    if (okImg(AQH)) apiece(g, AQH, String(q.npc) === 'lady' ? QH.FACE2 : QH.FACE5, -Q_SIZE / 2, -Q_SIZE / 2, Q_SIZE, Q_SIZE);
    else { g.beginPath(); g.arc(0, 0, Q_SIZE / 2 - 3, 0, Math.PI * 2); g.fillStyle = '#99E5FF'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#F2B200'; g.stroke(); }
    g.restore();
    var all = (q.steps || []).length, done = questStepsDone(q);
    rr(g, (Q_SIZE - 46) / 2, Q_SIZE - 10, 46, 18, 9);
    g.fillStyle = qs.ready ? '#439717' : '#FFF4D9';
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = '#793A10';
    g.stroke();
    txt(g, qs.ready ? 'خلصت' : done + ' من ' + all, (Q_SIZE - 46) / 2, Q_SIZE - 11, 46, 12, qs.ready ? '#fff' : 0x6B3410, 'center');
    if (qs.ready && okImg(AQH)) apiece(g, AQH, QH.TICK, Q_SIZE - 26, -2, 33, 32);
    g.restore();
    var gc = gameCanvas(), rc = gc ? gc.getBoundingClientRect() : { left: 0, top: 0 };
    qs.rect = { x: rc.left + x * k, y: rc.top + y * k, w: Q_SIZE * u, h: (Q_SIZE + 8) * u };
  }
  function questKey() {
    var q = qs.quest;
    return q && own() ? [q.id, qs.ready, questStepsDone(q), q.npc, okImg(AQH), num(3)] : 0;
  }
  function questFind(px, py) {
    var r = qs.rect;
    if (!r || !questShown() || px < r.x || py < r.y || px >= r.x + r.w || py >= r.y + r.h) return null;
    return { kind: 'quest', tip: qs.ready ? 'خلصت! استلم الجايزة' : 'المهمة: ' + clean(qs.quest.title) };
  }

  // ---- الشباك
  function questOpen(tab) {
    if (!st || !own()) return;
    if (pan && pan.kind === 'quest') {
      if (tab === 'daily' && pan.tab !== 'daily') { pan.tab = 'daily'; pan.dirty = true; }
      return;
    }
    closeBubble();
    pan = { kind: 'quest', W: 700, H: 537, mode: qs.quest ? 'quest' : 'load', quest: qs.quest, info: qs.info, won: null, wonReward: null,
      next: null, busy: false, busyStep: 0, waitSeq: 0, listSeq: 0, loading: false, confirm: 0, note: '', noteBad: false, noteAt: 0,
      hits: [], hover: null, dirty: true, ox: 0, oy: 0, drawnAt: 0,
      tab: tab === 'daily' ? 'daily' : 'chain', dSeq: 0, dLoading: false, dFailed: false, dOff: false, dBusy: false, dBusySlot: 0,
      dWaitSeq: 0, dWon: null };
    if (!qs.quest || !qs.info) questList();
    if (!dq.daily) dailyList();
  }
  function questList() {
    var p = pan, wait = Math.max(panLater('farmquests'), 1200 - (now() - qs.at));
    p.loading = true;
    panSeq++;
    p.listSeq = panSeq;
    var s = panSeq;
    clearTimeout(p.listTimer);
    p.listTimer = panTimer(function () {
      if (!p.loading) return;
      p.loading = false;
      if (!p.quest) p.mode = 'fail';
      p.dirty = true;
    }, wait + 7000);
    panTimer(function () {
      if (s !== p.listSeq) return;
      panSent.farmquests = now();
      qs.at = now();
      send('farmquests', { seq: s });
    }, Math.max(0, wait));
  }
  function questSend(cmd, data, step) {
    var p = pan;
    if (!p || p.busy || !p.quest) return;
    p.busy = true;
    p.busyStep = step;
    panSeq++;
    p.waitSeq = panSeq;
    data.seq = panSeq;
    var s = panSeq, wait = panLater(cmd);
    panTimer(function () {
      if (s !== p.waitSeq) return;
      panSent[cmd] = now();
      if (!send(cmd, data)) p.busy = false;
    }, wait);
    p.waitTimer = panTimer(function () {
      if (!p.busy) return;
      p.busy = false;
      p.busyStep = 0;
      panSay('السيرفر مردش، جرب تاني', true);
      questList();
    }, wait + 9000);
    panSay('', false);
  }
  function questMine(o) {
    var p = pan;
    if (!p || p.kind !== 'quest' || !o || !p.busy || o.seq == null || (o.seq | 0) !== p.waitSeq) return null;
    clearTimeout(p.waitTimer);
    p.busy = false;
    p.busyStep = 0;
    p.dirty = true;
    return p;
  }

  handlers.farmquests = function (o) {
    if (!o) return;
    var code = failCode(o), p = pan;
    if (code == null) {
      qs.info = { done: o.done | 0, total: o.total | 0 };
      qs.off = false;
      qs.tries = 0;
      questTake(o.quest || null, 0);
    } else if (code === 'OFF' || code === 'GUEST' || code === 'GUEST_NOT_ALLOWED' || code === 'FarmNA') {
      qs.off = true;
      questTake(null, 0);
    } else if (o.seq == null && st && qs.tries++ < 4) {
      var gen = st.gen;
      setTimeout(function () { if (st && st.gen === gen) questRequest(); }, 2000);
    }
    if (!p || p.kind !== 'quest' || p.mode === 'win' || (o.seq != null && (o.seq | 0) !== p.listSeq)) return;
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { questList(); return; }
    p.loading = false;
    clearTimeout(p.listTimer);
    if (code != null) {
      if (!p.quest) p.mode = 'fail';
      panSay(Q_ERR[code] || 'حصلت مشكلة، جرب تاني', true);
      return;
    }
    p.info = qs.info;
    p.quest = o.quest || null;
    p.mode = p.quest ? 'quest' : 'end';
    p.dirty = true;
  };
  handlers.farmquest = function (o) {
    if (!o || !o.quest || !own()) return;
    questTake(o.quest, o.step | 0);
    var p = pan;
    if (!p || p.kind !== 'quest') return;
    if (p.mode === 'win') { if (p.next && (o.quest.id | 0) === (p.next.id | 0)) p.next = o.quest; return; }
    if (!p.quest || (o.quest.id | 0) === (p.quest.id | 0)) { p.quest = o.quest; p.mode = 'quest'; p.dirty = true; }
  };
  handlers.farmquestclaim = function (o) {
    if (!o) return;
    if (o.ok === true) {
      qs.info = { done: o.done | 0, total: o.total | 0 };
      qs.ready = false;
      questTake(o.quest || null, -1);
      if ((o.bags | 0) === 1) bagsRequest();
    }
    var p = questMine(o);
    if (!p) return;
    if (o.ok === true) {
      p.won = p.quest;
      p.wonReward = o.reward || (p.quest && p.quest.reward);
      p.next = o.quest || null;
      p.info = qs.info;
      p.mode = 'win';
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    panSay(Q_ERR[code] || 'حصلت مشكلة، جرب تاني', true);
    if (code === 'NOT_ACTIVE' || code === 'NOT_READY') questList();
  };
  handlers.farmquestskip = function (o) {
    if (!o) return;
    if (o.ok === true && o.quest) questTake(o.quest, -1);
    var p = questMine(o);
    if (!p) return;
    p.confirm = 0;
    if (o.ok === true) {
      if (o.quest) p.quest = o.quest;
      panSay('اتخطت الخطوة بـ ' + (o.cost | 0) + ' جوهرة', false);
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    panSay(code === 'NO_BALANCE' ? 'جواهرك مش كفاية (محتاج ' + (o.price | 0) + ')' : Q_ERR[code] || 'حصلت مشكلة، جرب تاني', true);
    if (code === 'NOT_ACTIVE' || code === 'DONE') questList();
  };

  function questClick(id) {
    var p = pan;
    if (id === 'close2') { panelClose(); return; }
    if (id === 'tab_chain' || id === 'tab_daily') {
      p.tab = id.substr(4);
      p.confirm = 0;
      panSay('', false);
      if (p.tab === 'daily' && !dq.daily && !p.dLoading) dailyList();
      return;
    }
    if (id.indexOf('dclaim_') === 0) { dailySend('farmdailyclaim', { slot: parseInt(id.substr(7), 10) | 0 }, parseInt(id.substr(7), 10) | 0); return; }
    if (id === 'dchest') { dailySend('farmdailychest', {}, 0); return; }
    if (id === 'dwinok') { p.dWon = null; return; }
    if (id === 'claim') { p.confirm = 0; questSend('farmquestclaim', { id: p.quest.id | 0 }, 0); return; }
    if (id === 'next') {
      p.quest = p.next;
      p.next = null;
      p.won = null;
      p.mode = p.quest ? 'quest' : 'end';
      return;
    }
    if (id.indexOf('skip_') === 0) {
      var step = parseInt(id.substr(5), 10) | 0;
      if (p.confirm !== step || now() - (p.confirmAt || 0) > 4000) {
        p.confirm = step;
        p.confirmAt = now();
        panSay('دوس تاني عشان تتخطى الخطوة دي بالجواهر', false);
        panTimer(function () { if (p.confirm === step && now() - p.confirmAt >= 3900) { p.confirm = 0; p.dirty = true; } }, 4000);
        return;
      }
      p.confirm = 0;
      questSend('farmquestskip', { id: p.quest.id | 0, step: step }, step);
    }
  }

  function qBtn(g, id, text, x, y, w, h, on, gem) {
    g.save();
    g.globalAlpha = on ? hov(id) : 0.55;
    if (okImg(AQ)) apiece(g, AQ, QP.GREEN, x, y, w, h);
    else { rr(g, x, y, w, h, 6); g.fillStyle = '#439717'; g.fill(); }
    if (gem && okImg(AQ)) apiece(g, AQ, QP.GEM, x + 4, y + 7, 78 * 0.3, 64 * 0.3);
    var size = h > 36 ? 16 : 13;
    txt(g, text, x + (gem ? 22 : 2), y + Math.round((h - size * 1.3) / 2) - 1, w - (gem ? 24 : 4), size, '#fff', 'center',
      on ? '#1F5E0A' : '#505050', 4);
    g.restore();
    if (on) phit(x, y, w, h, id);
  }
  function qWrap(g, s, w, size) {
    g.save();
    g.font = 'bold ' + size + 'px ' + FONT;
    var lines = plowWrap(g, String(s), w - 4);
    g.restore();
    return lines;
  }
  function qPara(g, s, x, y, w, size, color, align, glow) {
    var lines = qWrap(g, s, w, size), lh = Math.round(size * 1.45);
    for (var i = 0; i < lines.length; i++) txt(g, lines[i], x, y + i * lh, w, size, color, align || 'right', glow, glow != null ? 4 : null);
    return lines.length * lh;
  }
  function qIcon(g, s, cx, cy) {
    var type = String(s.type), clip = s.clip != null ? String(s.clip) : '';
    var fitIn = function (img, p, size) {
      var w = p ? p[2] : img.naturalWidth, h = p ? p[3] : img.naturalHeight, kk = size / Math.max(w, h);
      if (p) apiece(g, img, p, cx - w * kk / 2, cy - h * kk / 2, w * kk, h * kk);
      else g.drawImage(img, cx - w * kk / 2, cy - h * kk / 2, w * kk, h * kk);
    };
    if (type === 'fertilize') { if (okImg(AQ)) fitIn(AQ, QP.ORGANIC, 40); return; }
    if (type === 'level') { if (okImg(AQ)) fitIn(AQ, QP.STAR, 38); return; }
    if (type === 'plots') { if (okImg(AQ)) fitIn(AQ, QP.PLOTS, 44); return; }
    var img = cropIcon(type === 'chickens' ? 'farmchicken' : clip);
    if (img) fitIn(img, null, 42);
  }
  function qRewardItems(r) {
    var out = [];
    if (!r) return out;
    if ((r.gold | 0) > 0) out.push({ k: 'gold', n: r.gold | 0 });
    if ((r.xp | 0) > 0) out.push({ k: 'xp', n: r.xp | 0 });
    if ((r.diamonds | 0) > 0) out.push({ k: 'diamonds', n: r.diamonds | 0 });
    if ((r.r | 0) > 0) out.push({ k: 'r', n: r.r | 0 });
    if (r.fert != null && (r.uses | 0) > 0) out.push({ k: String(r.fert) === 'superFertilizer' ? 'super' : 'organic', n: r.uses | 0 });
    if ((r.plots | 0) > 0) out.push({ k: 'plots', n: r.plots | 0 });
    return out;
  }
  function qCellW(g, it, size, font) { return size + 2 + txtW(g, String(it.n), font) + 6; }
  function qCell(g, it, x, y, size, font) {
    var p = { gold: QP.COINS, xp: QP.XP, diamonds: QP.GEM, organic: QP.ORGANIC, super: QP.SUPER, plots: QP.PLOTS }[it.k];
    if (p && okImg(AQ)) {
      var kk = size / Math.max(p[2], p[3]);
      apiece(g, AQ, p, x + (size - p[2] * kk) / 2, y + (size - p[3] * kk) / 2, p[2] * kk, p[3] * kk);
    } else {
      g.save();
      g.beginPath();
      g.arc(x + size / 2, y + size / 2, size / 2 - 1, 0, Math.PI * 2);
      g.fillStyle = vgrad(g, y, size, 0xB587FF, 0x6B43F0);
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#4C1A61';
      g.stroke();
      g.restore();
      txt(g, it.k === 'r' ? 'R' : '?', x, y + size * 0.18, size, Math.round(size * 0.5), '#fff', 'center', '#4C1A61', 3);
    }
    txt(g, String(it.n), x + size + 2, y + (size - font * 1.3) / 2, txtW(g, String(it.n), font) + 8, font, '#fff', 'left', 0x501C12, 4);
  }
  function questDraw(g) {
    var p = pan, W = p.W, H = p.H;
    if (okImg(AQ)) apiece(g, AQ, QP.BG, 0, 0, W, H);
    else { rr(g, 0, 0, W, H, 14); g.fillStyle = '#8BE6F8'; g.fill(); }
    phit(0, 0, W, 58, 'drag');
    var title = p.tab === 'daily' ? (p.dWon ? 'صندوق النهارده' : 'مهمات النهارده')
      : p.mode === 'quest' && p.quest ? String(p.quest.title) : p.mode === 'win' ? 'مبروك!' : 'مهمات المزرعة';
    if (okImg(AQ)) apiece(g, AQ, QP.RIBBON, (W - 527 * 0.9) / 2, 6, 527 * 0.9, 76 * 0.9);
    txt(g, title, (W - 380) / 2, 17, 380, 22, '#fff', 'center', 0xA43200, 5);
    if (p.tab === 'daily') dailyBody(g, p);
    else if (p.mode === 'quest' && p.quest) questBody(g, p);
    else if (p.mode === 'win' && p.won) questWin(g, p);
    else if (p.mode === 'end') {
      if (okImg(AQ)) { apiece(g, AQ, QP.NPC5, 2, 62, 200 * 0.92, 240 * 0.92); apiece(g, AQ, QP.BUBBLE, Q_ROW_X, 62, 496, 127); }
      qPara(g, 'خلصت كل مهمات المزرعة اللي موجودة دلوقتي! برافو عليك. مهمات جديدة جاية قريب، ابقى بص هنا.', Q_ROW_X + 24, 80, 450, 15, BROWN);
      qBtn(g, 'close2', 'تمام', (W - 160) / 2, 440, 160, 40, true);
    } else {
      txt(g, p.mode === 'fail' ? 'مقدرناش نفتح المهمات. اقفل وافتح تاني.' : 'جاري فتح المهمات...', 60, 250, W - 120, 18, '#fff', 'center', 0x501C12, 4);
    }
    questTabs(g, p);
    var note = panNote();
    if (note) txt(g, note, 40, H - 26, W - 80, 13, '#fff', 'center', p.noteBad ? 0x8C0000 : 0x1F5E0A, 5);
    g.save();
    g.globalAlpha = hov('close');
    if (okImg(AQ)) apiece(g, AQ, QP.CLOSE, W - 52, 8, 52 * 0.8, 56 * 0.8);
    else { rr(g, W - 50, 10, 38, 38, 8); g.fillStyle = '#F08012'; g.fill(); }
    g.restore();
    phit(W - 52, 8, 42, 45, 'close', 'اقفل');
  }
  function questBody(g, p) {
    var q = p.quest, steps = q.steps || [], i;
    if (p.info && (p.info.total | 0) > 0) txt(g, 'المهمة ' + ((p.info.done | 0) + 1) + ' من ' + (p.info.total | 0), 12, 396, 170, 12, '#fff', 'center', 0x501C12, 4);
    txt(g, 'الفصل ' + (q.chapter | 0) + ' - ' + (q.pos | 0) + ' من 5', 12, 416, 170, 11, '#fff', 'center', 0x501C12, 4);
    if (okImg(AQ)) {
      apiece(g, AQ, String(q.npc) === 'lady' ? QP.NPC2 : QP.NPC5, 2, 62, 200 * 0.92, 240 * 0.92);
      apiece(g, AQ, QP.BUBBLE, Q_ROW_X, 62, 496, 127);
    }
    var ih = qPara(g, String(q.intro || ''), Q_ROW_X + 24, 72, 450, 14, BROWN);
    if (q.hint) qPara(g, String(q.hint), Q_ROW_X + 24, Math.min(160, 76 + ih), 450, 12, GREEN_TXT);
    for (i = 0; i < steps.length && i < 3; i++) questRow(g, p, steps[i], Q_ROW_X, Q_ROW_Y + i * Q_ROW_STEP);
    var y = Math.max(Q_ROW_Y + Math.min(3, steps.length) * Q_ROW_STEP + 4, 436);
    questReward(g, q.reward, q.chest === true, y);
    if (q.ready === true) qBtn(g, 'claim', p.busy && p.busyStep === 0 ? '...' : 'استلم الجايزة', 14, 446, 170, 40, !p.busy);
    else qPara(g, 'كمّل الخطوات وارجع استلم الجايزة', 14, 446, 170, 13, '#fff', 'center', 0x501C12);
  }
  function questRow(g, p, s, px, py) {
    var done = s.done === true, have = s.have | 0, need = Math.max(1, s.need | 0), n = s.n | 0, skip = s.skip | 0;
    g.save();
    g.translate(px, py);
    g.save();
    g.shadowColor = 'rgba(58,26,0,0.3)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 4;
    if (okImg(AQ)) apiece(g, AQ, QP.ROW, 0, 0, Q_ROW_W, Q_ROW_H);
    else { rr(g, 0, 0, Q_ROW_W, Q_ROW_H, 10); g.fillStyle = '#FFFBEA'; g.fill(); }
    g.restore();
    if (okImg(AQ)) apiece(g, AQ, QP.ICONBG, Q_ROW_W - 72, 9, 63, 55);
    qIcon(g, s, Q_ROW_W - 72 + 31.5, 9 + 27.5);
    txt(g, String(s.text), 120, 10, Q_ROW_W - 200, 15, BROWN, 'right');
    var bx = Q_ROW_W - 82 - 190, w = Math.round(190 * Math.min(1, have / need));
    rr(g, bx, 44, 190, 12, 6);
    g.fillStyle = '#EBE4B2';
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = '#C98F45';
    g.stroke();
    if (w > 0) { rr(g, bx, 44, Math.max(w, 12), 12, 6); g.fillStyle = done ? vgrad(g, 44, 12, 0x8CE335, 0x439717) : vgrad(g, 44, 12, 0xFFD84A, 0xF5A60F); g.fill(); }
    var lab = have + ' من ' + need, lw = txtW(g, lab, 13) + 6;
    txt(g, lab, bx - lw - 6, 40, lw, 13, done ? GREEN_TXT : BROWN, 'center');
    g.restore();
    if (done) { if (okImg(AQ)) apiece(g, AQ, QP.MARK, px + 18, py + 7, 83 * 0.85, 61 * 0.85); }
    else if (skip > 0) {
      var mine = p.busy && p.busyStep === n, confirm = p.confirm === n;
      qBtn(g, 'skip_' + n, mine ? '...' : (confirm ? 'متأكد؟ ' : 'تخطي ') + skip, px + 8, py + 18, 106, 34, !p.busy, !mine);
      if (confirm) {
        g.save();
        g.lineWidth = 3;
        g.strokeStyle = 'rgba(255,214,0,0.9)';
        rr(g, px + 7, py + 17, 108, 36, 7);
        g.stroke();
        g.restore();
      }
    }
  }
  function questReward(g, r, chest, py) {
    var W = pan.W, right = W - 18, items = qRewardItems(r);
    txt(g, chest ? 'جايزة الفصل' : 'الجايزة', right - 110, py + 6, 110, 15, '#fff', 'right', 0x501C12, 5);
    if (chest && okImg(AQ)) apiece(g, AQ, QP.GIFT, right - 140, py - 2, 55 * 0.52, 74 * 0.52);
    right -= chest ? 146 : 118;
    var size = 34, font = 14, total;
    while (true) {
      total = 0;
      for (var i = 0; i < items.length; i++) total += qCellW(g, items[i], size, font) + (i > 0 ? 10 : 0);
      if (total <= right - 196 || size <= 22) break;
      size -= 4;
      font = Math.max(10, font - 1);
    }
    var x = right;
    for (var j = 0; j < items.length; j++) {
      var cw = qCellW(g, items[j], size, font);
      qCell(g, items[j], x - cw, py + (36 - size) / 2, size, font);
      x = x - cw - 10;
    }
  }
  function questWin(g, p) {
    var W = p.W, q = p.won, items = qRewardItems(p.wonReward);
    if (okImg(AQ)) {
      apiece(g, AQ, QP.RAYS, (W - 206 * 1.5) / 2, 52, 206 * 1.5, 187 * 1.5);
      apiece(g, AQ, String(q.npc) === 'lady' ? QP.WIN2 : QP.WIN5, (W - 180) / 2, 70, 180, 180);
    }
    txt(g, 'خلصت مهمة «' + String(q.title) + '»', 40, 262, W - 80, 18, '#fff', 'center', 0x501C12, 5);
    if (q.doneText) qPara(g, String(q.doneText), 90, 292, W - 180, 15, '#fff', 'center', 0x501C12);
    var total = 0, i;
    for (i = 0; i < items.length; i++) total += qCellW(g, items[i], 46, 18) + (i > 0 ? 18 : 0);
    var x = (W - total) / 2;
    for (i = 0; i < items.length; i++) { qCell(g, items[i], x, 360, 46, 18); x += qCellW(g, items[i], 46, 18) + 18; }
    if (p.next) qBtn(g, 'next', 'المهمة اللي بعدها', (W - 220) / 2, 440, 220, 42, true);
    else {
      qPara(g, 'خلصت كل المهمات اللي موجودة دلوقتي! مهمات جديدة جاية قريب.', 90, 410, W - 180, 14, '#fff', 'center', 0x501C12);
      qBtn(g, 'close2', 'تمام', (W - 160) / 2, 450, 160, 40, true);
    }
  }

  // ======================= المهمات اليومية (migration 127، docs/farm/daily-quests.md، زي الفلاش farm_daily.as + FRMQST.3) =======================
  // في مزرعتي زرار مدوّر تحت الفلاح (أو مكانه لو السلسلة خلصت) بصندوق الهدية و«2 من 5» / «خد» / «الصندوق» / «تمام»، بينبض لما
  // فيه حاجة تتاخد؛ الدوسة بتفتح شباك المهمات على تاب «اليومية». السيرفر: farmdaily {} → {daily}؛ push farmdaily {daily}؛
  // farmdailyclaim {slot, seq}؛ farmdailychest {seq}؛ كلهم فيهم daily. الكلام من النوع والحاجة والعدد (السيرفر مبيبعتش كلام).
  QH.GIFT = [0, 98, 55, 74];
  var dq = { daily: null, at: 0, tries: 0, rect: null, off: false, timer: 0, sentAt: -1e9 };
  function dailyReset() {
    clearTimeout(dq.timer);
    dq.daily = null; dq.at = 0; dq.tries = 0; dq.rect = null; dq.off = false; dq.timer = 0;
  }
  function dailyRequest() {
    if (!st || !own()) return;
    var gen = st.gen, rdy = readyIn('farmdaily'), wait = Math.max(GAP_MS - (now() - Math.max(dq.sentAt, qs.at)), rdy > 0 ? rdy + 40 : 0);
    if (wait > 0) { setTimeout(function () { if (st && st.gen === gen) dailyRequest(); }, wait + 40); return; }
    dq.sentAt = now();
    if (!send('farmdaily', {})) setTimeout(function () { if (st && st.gen === gen) dailyRequest(); }, 1200);
  }
  function dailyShown() { return !!st && own() && !!dq.daily && (dq.daily.list || []).length > 0; }
  function dailyCounts(d) {
    var c = { claimed: 0, ready: false, all: 0 }, l = d && d.list || [];
    c.all = l.length;
    for (var i = 0; i < l.length; i++) {
      if (l[i].claimed === true) c.claimed++;
      else if (l[i].ready === true) c.ready = true;
    }
    c.chestReady = !!(d && d.chest && d.chest.ready === true);
    c.chestDone = !!(d && d.chest && d.chest.claimed === true);
    return c;
  }
  function dailyAttention() { var c = dailyCounts(dq.daily); return c.ready || c.chestReady; }
  function dailyLeft() { return dq.daily ? Math.max(0, Number(dq.daily.resetIn) - (now() - dq.at) / 1000) : 0; }
  // كلمات، مش «5:12:30» (الأرقام بالنقطتين بتتقلب جوه الكلام العربي).
  function dailyClock(sec) {
    var s = Math.max(0, Math.ceil(sec)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    return h > 0 ? h + (h > 2 && h < 11 ? ' ساعات' : ' ساعة') + ' و ' + m + ' دقيقة' : m + ' دقيقة و ' + ss + ' ثانية';
  }
  function dailyText(q) {
    var n = q.need | 0, clip = q.clip != null ? String(q.clip) : '', name = clip ? cropName(clip) : '';
    switch (String(q.type)) {
      case 'plant': return clip ? 'ازرع ' + n + ' ' + name : 'ازرع ' + n + ' زرعة (أي نوع)';
      case 'harvest': return clip ? 'احصد ' + n + ' ' + name : 'احصد ' + n + ' زرعة (أي نوع)';
      case 'sell': return 'بيع ' + n + ' حاجة من المخزن';
      case 'feed': return 'أكّل حيواناتك ' + n + ' مرة';
      case 'fruit': return 'لمّ ' + n + ' ثمرة من الشجر';
      case 'product': return 'لمّ ' + n + ' ' + name;
      case 'make': return 'اعمل ' + n + ' منتج في الآلات والمصانع';
      case 'fertilize': return 'سمّد ' + n + ' زرعة';
      case 'water': return 'اسقي الشجر بالرشاشة ' + n + ' مرة';
      case 'help': return 'اسقي شجر أصحابك ' + n + ' مرات';
      case 'deliver': return 'طلب: سلّم ' + n + ' ' + name + ' من المخزن';
      default: return 'مهمة';
    }
  }
  function dailyKind(q) {
    if (String(q.type) === 'deliver') return ['طلب', '#814AB7'];
    return String(q.kind) === 'hard' ? ['صعبة', '#CC3333'] : String(q.kind) === 'medium' ? ['متوسطة', '#D67000'] : ['سهلة', '#3C7A12'];
  }
  // daily اللي جاي (من الطلب أو الـ push أو الاستلام): رسالة للمهمة اللي لسه خالصة، وطلب تاني بعد نص الليل.
  function dailyTake(d) {
    var was = dq.daily;
    if (was && was.list && String(was.day) === String(d.day)) {
      (d.list || []).forEach(function (q) {
        was.list.forEach(function (o) {
          if ((o.slot | 0) === (q.slot | 0) && q.ready === true && o.ready !== true && q.claimed !== true) {
            gameTip('خلصت مهمة النهارده: ' + dailyText(q) + '! استلمها من زرار مهمات النهارده');
          }
        });
      });
    }
    dq.daily = d;
    dq.at = now();
    dq.off = false;
    clearTimeout(dq.timer);
    if (st) {
      var gen = st.gen;
      dq.timer = setTimeout(function () { if (st && st.gen === gen) dailyRequest(); },
        Math.min(86400, Math.max(30, Number(d.resetIn) + 5)) * 1000);
    }
    if (pan && pan.kind === 'quest') pan.dirty = true;
  }
  handlers.farmdaily = function (o) {
    if (!o) return;
    var p = pan, code = failCode(o);
    if (o.daily) dailyTake(o.daily);
    else if (code === 'OFF' || code === 'GUEST' || code === 'GUEST_NOT_ALLOWED' || code === 'FarmNA') { dq.off = true; dq.daily = null; }
    else if (o.seq == null && st && !dq.daily && dq.tries++ < 4) {
      var gen = st.gen;
      setTimeout(function () { if (st && st.gen === gen) dailyRequest(); }, 2000);
    }
    if (!p || p.kind !== 'quest' || o.seq == null || (o.seq | 0) !== p.dSeq) return;
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { dailyList(); return; }
    p.dLoading = false;
    clearTimeout(p.dTimer);
    if (code != null) {
      p.dFailed = !dq.daily;
      if (code === 'OFF') p.dOff = true;
      if (p.tab === 'daily') panSay(code === 'OFF' ? 'المهمات اليومية جاية قريباً' : Q_ERR[code] || 'حصلت مشكلة، جرب تاني', code !== 'OFF');
    }
    p.dirty = true;
  };
  function dailyMine(o) {
    var p = pan;
    if (!p || p.kind !== 'quest' || !o || !p.dBusy || o.seq == null || (o.seq | 0) !== p.dWaitSeq) return null;
    clearTimeout(p.dWaitTimer);
    p.dBusy = false;
    p.dBusySlot = 0;
    p.dirty = true;
    return p;
  }
  handlers.farmdailyclaim = function (o) {
    if (!o) return;
    if (o.daily) dailyTake(o.daily);
    var p = dailyMine(o);
    if (!p) return;
    if (o.ok === true) {
      var t = 'خدت ' + n3(o.gold) + ' دهب و ' + n3(o.xp) + ' خبرة';
      if ((o.took | 0) > 0) t = 'سلّمت ' + (o.took | 0) + ' ' + cropName(String(o.clip)) + ' و' + t;
      panSay(t, false);
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    panSay(code === 'NO_ITEMS' ? 'محتاج ' + (o.need | 0) + ' في المخزن، معاك ' + (o.have | 0) + ' بس'
      : code === 'NOT_READY' ? 'لسه المهمة دي مخلصتش' : code === 'CLAIMED' ? 'خدت جايزة المهمة دي خلاص' : Q_ERR[code] || 'حصلت مشكلة، جرب تاني', true);
    dailyList();
  };
  handlers.farmdailychest = function (o) {
    if (!o) return;
    if (o.daily) dailyTake(o.daily);
    var p = dailyMine(o);
    if (!p) return;
    if (o.ok === true) { p.dWon = { diamonds: Number(o.diamonds), r: Number(o.r), streak: o.streak | 0 }; return; }
    var code = failCode(o) || 'SYSTEM_ERROR';
    panSay(code === 'NOT_ALL' ? 'خلّص الخمس مهمات الأول' : code === 'CHEST_TAKEN' ? 'فتحت صندوق النهارده خلاص، تعالى بكره'
      : Q_ERR[code] || 'حصلت مشكلة، جرب تاني', true);
    dailyList();
  };
  function dailyList() {
    var p = pan;
    if (!p || p.kind !== 'quest') return;
    var wait = Math.max(panLater('farmdaily'), panLater('farmquests'));
    p.dLoading = true;
    panSeq++;
    p.dSeq = panSeq;
    var s = panSeq;
    clearTimeout(p.dTimer);
    p.dTimer = panTimer(function () {
      if (!p.dLoading) return;
      p.dLoading = false;
      if (!dq.daily) p.dFailed = true;
      p.dirty = true;
    }, wait + 7000);
    panTimer(function () {
      if (s !== p.dSeq) return;
      panSent.farmdaily = now();
      dq.sentAt = now();
      send('farmdaily', { seq: s });
    }, wait);
  }
  function dailySend(cmd, data, slot) {
    var p = pan;
    if (!p || p.dBusy || !dq.daily) return;
    p.dBusy = true;
    p.dBusySlot = slot;
    panSeq++;
    p.dWaitSeq = panSeq;
    data.seq = panSeq;
    var s = panSeq, wait = panLater(cmd);
    panTimer(function () {
      if (s !== p.dWaitSeq) return;
      panSent[cmd] = now();
      if (!send(cmd, data)) p.dBusy = false;
    }, wait);
    p.dWaitTimer = panTimer(function () {
      if (!p.dBusy) return;
      p.dBusy = false;
      panSay('السيرفر مردش، جرب تاني', true);
      dailyList();
    }, wait + 9000);
    panSay('', false);
  }

  // ---- الزرار: تحت الفلاح (أو مكانه)، بنفس شكله
  function dailyBtnY(ui) { return 112 * ui + (questShown() ? (Q_SIZE + 20) * ui : 0); }
  function dailyBtnDraw(g, k) {
    dq.rect = null;
    if (!dailyShown()) return;
    var c = dailyCounts(dq.daily), A = area(), ui = num(3) || 1, x = A.x + 12 * ui, y = A.y + dailyBtnY(ui), u = ui * k;
    var hot = c.ready || c.chestReady, pulse = hot ? 1 + 0.08 * (0.5 + 0.5 * Math.sin(now() / 140)) : 1;
    g.save();
    g.translate(x * k, y * k);
    g.scale(u, u);
    g.save();
    g.translate(Q_SIZE / 2, Q_SIZE / 2);
    g.scale(pulse, pulse);
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 5;
    g.beginPath();
    g.arc(0, 0, Q_SIZE / 2 - 3, 0, Math.PI * 2);
    g.fillStyle = c.chestDone ? '#D0F0FF' : '#FFF4D9';
    g.fill();
    g.shadowColor = 'transparent';
    g.lineWidth = 4;
    g.strokeStyle = '#F2B200';
    g.stroke();
    if (okImg(AQH)) { var gh = Q_SIZE * 0.62, gw = gh * 55 / 74; apiece(g, AQH, QH.GIFT, -gw / 2, -gh / 2 - 2, gw, gh); }
    g.restore();
    var text = c.chestDone ? 'تمام' : c.chestReady ? 'الصندوق' : c.ready ? 'خد' : c.claimed + ' من ' + c.all;
    rr(g, (Q_SIZE - 52) / 2, Q_SIZE - 10, 52, 18, 9);
    g.fillStyle = hot ? '#439717' : '#FFF4D9';
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = '#793A10';
    g.stroke();
    txt(g, text, (Q_SIZE - 52) / 2, Q_SIZE - 11, 52, 12, hot ? '#fff' : 0x6B3410, 'center');
    if (hot && okImg(AQH)) apiece(g, AQH, QH.TICK, Q_SIZE - 26, -2, 33, 32);
    g.restore();
    var gc = gameCanvas(), rc = gc ? gc.getBoundingClientRect() : { left: 0, top: 0 };
    dq.rect = { x: rc.left + x * k, y: rc.top + y * k, w: Q_SIZE * u, h: (Q_SIZE + 8) * u };
  }
  function dailyKey() {
    if (!dailyShown()) return 0;
    var c = dailyCounts(dq.daily);
    return [c.claimed, c.ready, c.chestReady, c.chestDone, c.all, questShown(), okImg(AQH)];
  }
  function dailyFind(px, py) {
    var r = dq.rect;
    if (!r || !dailyShown() || px < r.x || py < r.y || px >= r.x + r.w || py >= r.y + r.h) return null;
    var c = dailyCounts(dq.daily);
    return { kind: 'daily', tip: c.chestReady ? 'خلصت مهمات النهارده! افتح الصندوق' : c.ready ? 'مهمة خلصت! استلم الجايزة'
      : 'مهمات النهارده (' + c.claimed + ' من ' + c.all + ')' };
  }

  // ---- التابين وتاب «اليومية» في الشباك
  function questTabs(g, p) {
    var tabs = [['المهمات', 'chain'], ['اليومية', 'daily']];
    for (var i = 0; i < 2; i++) {
      var on = p.tab === tabs[i][1], y = 8 + i * 30, id = 'tab_' + tabs[i][1];
      g.save();
      g.globalAlpha = on ? 1 : hov(id);
      rr(g, 10, y, 96, 26, 6);
      g.fillStyle = on ? vgrad(g, y, 26, 0xF7B41B, 0xD9730A) : vgrad(g, y, 26, 0x9A5421, 0x765011);
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = '#501C12';
      g.stroke();
      txt(g, tabs[i][0], 12, y + 5, 92, 13, on ? '#fff' : '#F5DEB3', 'center', 0x501C12, 4);
      if (!on && tabs[i][1] === 'daily' && dailyAttention()) {
        g.beginPath();
        g.arc(102, y + 3, 6, 0, Math.PI * 2);
        g.fillStyle = '#E02020';
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = '#fff';
        g.stroke();
      }
      g.restore();
      if (!on) phit(10, y, 96, 26, id);
    }
  }
  function dailyIcon(g, q, cx, cy) {
    var type = String(q.type), clip = q.clip != null ? String(q.clip) : '';
    var fitIn = function (img, p, size) {
      var w = p ? p[2] : img.naturalWidth, h = p ? p[3] : img.naturalHeight, kk = size / Math.max(w, h);
      if (p) apiece(g, img, p, cx - w * kk / 2, cy - h * kk / 2, w * kk, h * kk);
      else g.drawImage(img, cx - w * kk / 2, cy - h * kk / 2, w * kk, h * kk);
    };
    if (!clip) {
      if (type === 'plant') { if (okImg(AQ)) fitIn(AQ, QP.PLOTS, 44); return; }
      if (type === 'sell') { if (okImg(AQ)) fitIn(AQ, QP.COINS, 42); return; }
      if (type === 'fertilize') { if (okImg(AQ)) fitIn(AQ, QP.ORGANIC, 40); return; }
      clip = type === 'harvest' ? 'wheat' : type === 'feed' ? 'farmcow' : type === 'make' ? 'cheesemaster' : type === 'water' ? 'kettle' : 'farmtree';
    }
    var img = cropIcon(clip);
    if (img) fitIn(img, null, 42);
  }
  function dailyRow(g, p, q, px, py) {
    var done = q.claimed === true, ready = q.ready === true && !done, have = q.have | 0, need = Math.max(1, q.need | 0), slot = q.slot | 0;
    g.save();
    g.translate(px, py);
    if (done) g.globalAlpha = 0.8;
    g.save();
    g.shadowColor = 'rgba(58,26,0,0.3)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 4;
    if (okImg(AQ)) apiece(g, AQ, QP.ROW, 0, 0, Q_ROW_W, Q_ROW_H);
    else { rr(g, 0, 0, Q_ROW_W, Q_ROW_H, 10); g.fillStyle = '#FFFBEA'; g.fill(); }
    g.restore();
    if (okImg(AQ)) apiece(g, AQ, QP.ICONBG, Q_ROW_W - 72, 9, 63, 55);
    dailyIcon(g, q, Q_ROW_W - 72 + 31.5, 9 + 27.5);
    txt(g, dailyText(q), 120, 10, Q_ROW_W - 200, 15, BROWN, 'right');
    var kd = dailyKind(q);
    txt(g, kd[0], 8, 2, 104, 11, '#fff', 'center', kd[1], 4);
    var bx = Q_ROW_W - 82 - 190, w = Math.round(190 * Math.min(1, have / need));
    rr(g, bx, 44, 190, 12, 6);
    g.fillStyle = '#EBE4B2';
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = '#C98F45';
    g.stroke();
    if (w > 0) { rr(g, bx, 44, Math.max(w, 12), 12, 6); g.fillStyle = done || ready ? vgrad(g, 44, 12, 0x8CE335, 0x439717) : vgrad(g, 44, 12, 0xFFD84A, 0xF5A60F); g.fill(); }
    var lab = have + ' من ' + need, lw = txtW(g, lab, 13) + 6;
    txt(g, lab, bx - lw - 6, 40, lw, 13, done || ready ? GREEN_TXT : BROWN, 'center');
    if (done) { if (okImg(AQ)) apiece(g, AQ, QP.MARK, 26, 22, 83 * 0.66, 61 * 0.66); }
    else if (!ready) {
      qCell(g, { k: 'gold', n: q.gold | 0 }, 10, 20, 20, 12);
      qCell(g, { k: 'xp', n: q.xp | 0 }, 10, 44, 20, 12);
    }
    g.restore();
    if (ready) qBtn(g, 'dclaim_' + slot, p.dBusy && p.dBusySlot === slot ? '...' : String(q.type) === 'deliver' ? 'سلّم' : 'خد الجايزة',
      px + 8, py + 20, 106, 36, !p.dBusy);
  }
  function dailyChest(g, p, ch, px, py) {
    var n = ch ? ch.streak | 0 : 1, max = ch ? Math.max(1, ch.max | 0) : 7, ready = !!(ch && ch.ready === true), taken = !!(ch && ch.claimed === true);
    g.save();
    g.translate(px, py);
    rr(g, 0, 0, 176, 192, 9);
    g.fillStyle = '#FFFAC8';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#C98F45';
    g.stroke();
    if (okImg(AQ)) apiece(g, AQ, QP.GIFT, (176 - 55 * 0.7) / 2, 6, 55 * 0.7, 74 * 0.7);
    txt(g, 'صندوق النهارده', 4, 60, 168, 14, BROWN, 'center');
    txt(g, 'اليوم ' + Math.min(n, max) + ' من ' + max + ' ورا بعض', 4, 80, 168, 11, GREEN_TXT, 'center');
    for (var i = 0; i < max; i++) {
      g.beginPath();
      g.arc(88 - (max - 1) * 8 + i * 16, 104, 6, 0, Math.PI * 2);
      g.fillStyle = i < n ? '#F5A60F' : '#EBE4B2';
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = '#C98F45';
      g.stroke();
    }
    if (ch) {
      qCell(g, { k: 'diamonds', n: Number(ch.diamonds) }, 18, 116, 26, 14);
      qCell(g, { k: 'r', n: Number(ch.r) }, 100, 116, 26, 14);
    }
    if (taken) qPara(g, 'اتفتح! تعالى بكره عشان اليوم ' + Math.min(n + 1, max), 6, 152, 164, 12, GREEN_TXT, 'center');
    else if (!ready) qPara(g, 'خلّص الخمس مهمات وافتحه', 6, 152, 164, 12, BROWN, 'center');
    g.restore();
    if (ready && !taken) qBtn(g, 'dchest', p.dBusy && p.dBusySlot === 0 ? '...' : 'افتح الصندوق', px + 14, py + 150, 148, 34, !p.dBusy);
  }
  function dailyBody(g, p) {
    var W = p.W, d = dq.daily;
    if (p.dWon) {
      if (okImg(AQ)) {
        apiece(g, AQ, QP.RAYS, (W - 206 * 1.5) / 2, 52, 206 * 1.5, 187 * 1.5);
        apiece(g, AQ, QP.GIFT, (W - 55 * 2.2) / 2, 96, 55 * 2.2, 74 * 2.2);
      }
      txt(g, 'فتحت صندوق النهارده!', 40, 262, W - 80, 20, '#fff', 'center', 0x501C12, 5);
      qPara(g, 'اليوم ' + p.dWon.streak + ' ورا بعض. خلّص مهمات بكره كمان عشان الصندوق يكبر.', 90, 294, W - 180, 15, '#fff', 'center', 0x501C12);
      var items = [{ k: 'diamonds', n: p.dWon.diamonds }, { k: 'r', n: p.dWon.r }], total = 0, i;
      for (i = 0; i < items.length; i++) total += qCellW(g, items[i], 46, 18) + (i > 0 ? 18 : 0);
      var x = (W - total) / 2;
      for (i = 0; i < items.length; i++) { qCell(g, items[i], x, 360, 46, 18); x += qCellW(g, items[i], 46, 18) + 18; }
      qBtn(g, 'dwinok', 'تمام', (W - 160) / 2, 440, 160, 40, true);
      return;
    }
    if (!d) {
      txt(g, p.dOff || dq.off ? 'المهمات اليومية جاية قريباً.' : p.dFailed ? 'مقدرناش نفتح المهمات اليومية. اقفل وافتح تاني.' : 'جاري فتح مهمات النهارده...',
        60, 250, W - 120, 18, '#fff', 'center', 0x501C12, 4);
      if (!p.dLoading && !p.dFailed && !p.dOff && !dq.off) dailyList();
      return;
    }
    if (okImg(AQ)) apiece(g, AQ, QP.NPC2, 10, 62, 200 * 0.72, 240 * 0.72);
    var list = d.list || [];
    for (var j = 0; j < list.length && j < 5; j++) dailyRow(g, p, list[j], Q_ROW_X, 62 + j * 78);
    var left = dailyLeft();
    if (left <= 0 && !p.dLoading) dailyList();
    txt(g, 'مهمات جديدة بعد', 6, 236, 180, 11, '#fff', 'center', 0x501C12, 4);
    txt(g, dailyClock(left), 6, 252, 180, 13, '#fff', 'center', 0x501C12, 4);
    dailyChest(g, p, d.chest, 8, 272);
  }

  // ======================= بيت التجارة (migration 136، FarmTrade؛ زي الفلاش farm_trade.as + FarmTradePanel / FRMTRD.1) =======================
  // صاحب اللعبة 2026-12-07 «زي لعبتهم وانقل كل حاجة … برسومات بتاعتهم»: في مزرعتي أيقونة مركز الطلبات بتاعتهم (OrderCenterIcon1) تحت
  // زرار مهمات النهارده، مكتوب تحتها «الطلبات» أو «N جاهز» (أخضر وبتنبض لما فيه طلب يتسلّم من المخزن). الدوسة بتفتح البانل برسوماتهم
  // (TradeOrderViewSkin 727×607، الكروت من اليمين). السيرفر: farmtrade {} → {trade}؛ farmtradedo {act, slot, key, seq} → {ok…, trade}.
  var TP = {"BOARD":[0,0,685,536],"GREEN":[687,0,345,448],"PAPER":[0,538,306,384],"LINES":[308,538,253,169],"CARD":[563,538,174,160],"CARD_OK":[739,538,174,160],"CARD_SEL":[0,924,174,160],"CARD_SEL_OK":[176,924,174,160],"CARD_LOCK":[352,924,174,160],"TITLE":[528,924,396,80],"COIN":[926,924,63,64],"GEM":[0,1086,78,64],"TICK":[80,1086,85,62],"BUFF":[167,1086,56,56],"LOCK":[225,1086,45,53],"TRASH":[272,1086,45,43],"TRASH_DN":[319,1086,45,43],"BTN_GREEN":[366,1086,195,43],"BTN_GRAY":[563,1086,195,43],"BTN_PURPLE":[760,1086,195,43],"CLOCK":[957,1086,37,37],"CLOSE":[996,1086,37,37],"HELP":[0,1152,34,34],"EXP":[36,1152,31,31],"BAR_BG":[69,1152,244,24],"REFRESH":[315,1152,23,24],"BAR_FILL":[340,1152,238,18],"INFO":[580,1152,19,18]};
  var TPP = {"NPC1":[0,0,203,250],"NPC2":[205,0,203,250],"NPC3":[410,0,203,250],"NPC4":[615,0,203,250],"NPC5":[820,0,203,250],"NPC6":[0,252,203,250],"NPC7":[205,252,203,250],"NPC8":[410,252,203,250],"NPC9":[615,252,203,250],"FACE1":[820,252,120,120],"FACE2":[0,504,120,120],"FACE3":[122,504,120,120],"FACE4":[244,504,120,120],"FACE5":[366,504,120,120],"FACE6":[488,504,120,120],"FACE7":[610,504,120,120],"FACE8":[732,504,120,120],"FACE9":[854,504,120,120]};
  var T_NPC = ['داريل', 'فيليشيا', 'تاشا', 'ماما', 'بابا', 'تيتة', 'جدو', 'توبي', 'ويليام'];
  var T_LINES = [['ماما عايزة تعمل أكلة حلوة، ممكن تجيبلي الحاجات دي؟', 'أنا وصحابي عاملين حفلة في الجنينة، محتاجين دول!', 'لو جبتلي دول هديك مكافأة حلوة!'],
    ['بجهز سلة هدايا لجيراني، ساعدني بالحاجات دي', 'الفطار النهارده عليا، محتاجة دول ضروري', 'عندي طلب صغير، هتفرحني لو جبته'],
    ['بعمل تجربة في المدرسة ومحتاجة الحاجات دي!', 'هات دول وهعملك أحلى كيكة', 'يا ريت تساعدني، المدرسة طالبة دول'],
    ['البيت محتاج تموين، هات الحاجات دي يا حبيبي', 'هعمل عزومة كبيرة للعيلة، جيب دول', 'ربنا يخليك، محتاجة دول للطبخ'],
    ['السوق في المدينة طالب الحاجات دي بسعر حلو', 'عندي زبون مستعجل، جهّز الطلب ده', 'شغل حلو يا بطل! كمّل وهات دول'],
    ['هعمل مربى زي زمان، محتاجة دول يا ضنايا', 'تعالى خد مني حاجة حلوة لما تجيب دول', 'الجيران مستنيين فطيرة تيتة، هات دول'],
    ['في أيامي كنا بنزرع ده كله بإيدينا، هاته!', 'محتاج دول عشان أصلّح الحظيرة القديمة', 'لو جبت دول هحكيلك حكاية حلوة'],
    ['عايز أكسب مسابقة الأكل في المدرسة، ساعدني!', 'جعان جداً! ممكن دول؟', 'صحابي جايين يلعبوا عندي، محتاجين دول'],
    ['بشتري بضاعة للمحل بتاعي في البلد', 'زبايني بيحبوا منتجات مزرعتك، هات دول', 'صفقة كويسة ليك وليا، موافق؟']];
  var T_HELP = '• كل كارت طلب من شخصية من أهل البلد، عايز حاجات من مخزن مزرعتك.\n• دوس على الطلب تشوف الحاجات، ولما يبقى معاك كفاية دوس «سلّم» وخد الدهب والخبرة، والطلب الجديد بيوصل على طول.\n• مش عاجبك الطلب؟ ارميه في السلة، والطلب الجديد بيوصل بعد شوية (وكل ما لفلك يعلى بياخد وقت أكتر)، وتقدر تستعجله بجوهرة.\n• مش معاك الحاجات؟ خلّص الطلب بالجواهر.\n• كل 20 طلب بتاخد بونص يزوّد جوايز الطلبات اللي في اللوحة.\n• من لفل 20 تقدر تبدّل الطلب 3 مرات في اليوم.\n• خانات أكتر بتتفتح في لفل 19 و 26 و 31.';
  var AT = null, AT2 = null, AOC = null;
  var tr = { trade: null, at: 0, tries: 0, rect: null, off: false, timer: 0, sentAt: -1e9, barnTimer: 0 };
  function tradeArt() {
    if (AT) return;
    AT = loadImg('/assets/farm/farmtrade1.png');
    AT2 = loadImg('/assets/farm/farmtrade2.png');
    AOC = loadImg('/assets/farm/ordercenter.png');
  }
  function tradeReset() {
    clearTimeout(tr.timer);
    clearTimeout(tr.barnTimer);
    tr.trade = null; tr.at = 0; tr.tries = 0; tr.rect = null; tr.off = false; tr.timer = 0; tr.barnTimer = 0;
  }
  function tradeRequest() {
    if (!st || !own()) return;
    var gen = st.gen, rdy = readyIn('farmtrade'), wait = Math.max(GAP_MS - (now() - Math.max(tr.sentAt, dq.sentAt, qs.at)), rdy > 0 ? rdy + 40 : 0);
    if (wait > 0) { setTimeout(function () { if (st && st.gen === gen) tradeRequest(); }, wait + 40); return; }
    tr.sentAt = now();
    if (!send('farmtrade', {})) setTimeout(function () { if (st && st.gen === gen) tradeRequest(); }, 1200);
  }
  function tradeShown() { return !!st && own() && !!tr.trade && !tr.off; }
  function tradeSlots(t) { return t && t.slots && t.slots.length ? t.slots : []; }
  function tradeReady(t) {
    if (!t) return -1;
    var n = 0, s = tradeSlots(t);
    for (var i = 0; i < s.length; i++) if (s[i].state === 'order' && s[i].ready === true) n++;
    return n;
  }
  function tradeAttention() { return tradeReady(tr.trade) > 0; }
  // الطلب اللي جاي (من طلبي أو البانل): رسالة لو طلب بقى جاهز، وطلب تاني لما خانة مستنية توصل.
  function tradeTake(t) {
    var was = tradeReady(tr.trade), nw = tradeReady(t);
    tr.trade = t;
    tr.at = now();
    tr.off = false;
    clearTimeout(tr.timer);
    if (Number(t.next) > 0 && st) {
      var gen = st.gen;
      tr.timer = setTimeout(function () { if (st && st.gen === gen) { if (pan && pan.kind === 'trade') tradeList(); else tradeRequest(); } },
        Math.min(3600, Number(t.next) + 2) * 1000);
    }
    if (nw > was && was >= 0) gameTip(nw === 1 ? 'طلب في بيت التجارة جاهز تسلّمه!' : nw + ' طلبات في بيت التجارة جاهزين تسلّمهم!');
    dirty = true;
    if (pan && pan.kind === 'trade') { tradeSelect(pan); pan.dirty = true; }
  }
  // حاجة دخلت المخزن أو خرجت منه: نسأل تاني (بعد ثانيتين ونص، الدوسات الكتير طلب واحد).
  function tradeBarnChanged() {
    if (!tradeShown()) return;
    clearTimeout(tr.barnTimer);
    var gen = st.gen;
    tr.barnTimer = setTimeout(function () {
      if (!st || st.gen !== gen) return;
      if (pan && pan.kind === 'trade') { if (pan.loading || pan.busy) pan.again = true; else tradeList(); } else tradeRequest();
    }, 2500);
  }
  function tradeErr(code, o) {
    if (code === 'NO_ITEMS') return o && o.clip != null ? 'معاكش ' + cropName(String(o.clip)) + ' كفاية في المخزن (' + (o.have | 0) + ' من ' + (o.need | 0) + ')' : 'معاكش الحاجات دي كفاية في المخزن';
    if (code === 'NO_BALANCE') return o && o.need != null ? 'جواهرك مش كفاية (محتاج ' + (o.need | 0) + ' جوهرة)' : 'جواهرك مش كفاية';
    if (code === 'LOCKED') return 'بيت التجارة بيتفتح في لفل ' + (o && o.unlock != null ? o.unlock | 0 : 6);
    if (code === 'CANT_REFRESH') return 'تبديل الطلبات بيتفتح من لفل 20 وبعد 14 طلب';
    if (code === 'NO_REFRESH') return 'خلصت تبديلات النهارده';
    if (code === 'HAS_REFRESH') return 'لسه معاك تبديلات';
    if (code === 'NOT_WAITING') return 'مفيش طلب مستني';
    if (code === 'NO_BONUS') return 'البونص بييجي كل 20 طلب';
    if (code === 'NO_ORDERS') return 'مفيش طلبات في اللوحة دلوقتي تاخد البونص';
    if (code === 'GOLD_FULL') return 'دهبك وصل للحد';
    if (code === 'CHANGED' || code === 'NOT_ACTIVE') return 'الطلب اتغير، بنحدّث اللوحة';
    if (code === 'OFF' || code === 'FarmNA') return 'بيت التجارة مقفول دلوقتي';
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') return 'استنى ثانية ودوس تاني';
    return 'حصلت مشكلة، جرب تاني';
  }
  handlers.farmtrade = function (o) {
    if (!o) return;
    var code = failCode(o);
    if (o.trade) tradeTake(o.trade);
    else if (code === 'LOCKED' || code === 'OFF' || code === 'GUEST' || code === 'GUEST_NOT_ALLOWED' || code === 'FarmNA') {
      if (o.seq == null) { tr.off = true; tr.trade = null; dirty = true; }
    } else if (o.seq == null && st && !tr.trade && tr.tries++ < 4) {
      var gen = st.gen;
      setTimeout(function () { if (st && st.gen === gen) tradeRequest(); }, 2500);
    }
    var p = pan;
    if (!p || p.kind !== 'trade' || o.seq == null || (o.seq | 0) !== p.listSeq) return;
    p.loading = false;
    clearTimeout(p.listTimer);
    if (!o.trade) {
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { tradeList(); return; }
      if (!tr.trade) { p.failed = true; p.failText = tradeErr(code || 'SYSTEM_ERROR', o); } else panSay(tradeErr(code || 'SYSTEM_ERROR', o), true);
      p.dirty = true;
      return;
    }
    p.failed = false;
    if (p.again) { p.again = false; tradeList(); }
    p.dirty = true;
  };
  handlers.farmtradedo = function (o) {
    if (!o) return;
    if (o.trade) tradeTake(o.trade);
    var p = pan;
    if (!p || p.kind !== 'trade' || !p.busy || o.seq == null || (o.seq | 0) !== p.waitSeq) return;
    clearTimeout(p.waitTimer);
    var a = p.busyAct, s = tradeSlot(o.slot | 0) || p.busySlotObj;
    p.busy = false;
    p.busyAct = '';
    p.dirty = true;
    if (o.ok === true) {
      if (a === 'deliver' || a === 'skip') p.ov = { kind: 'reward', npc: s ? s.npc | 0 : 1, gold: Number(o.gold), xp: Number(o.xp), skip: a === 'skip' };
      else if (a === 'delete') panSay('رميت الطلب، الطلب الجديد جاي في الطريق', false);
      else if (a === 'refresh') panSay('اتبدّل الطلب بطلب جديد', false);
      else if (a === 'speed') panSay('وصل الطلب الجديد!', false);
      else if (a === 'buyrefresh') panSay('رجعتلك 3 تبديلات', false);
      else if (a === 'bonus') { panSay('البونص اتحط على الطلبات اللي في اللوحة!', false); gameTip('البونص اتحط على طلبات بيت التجارة!'); }
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    panSay(tradeErr(code, o), true);
    if (code === 'CHANGED' || code === 'NOT_ACTIVE' || code === 'NO_ITEMS' || code === 'NOT_WAITING') tradeList();
  };

  // ---- الزرار: تحت زرار مهمات النهارده (أو مكانه)
  function tradeBtnY(ui) { return dailyBtnY(ui) + (dailyShown() ? (Q_SIZE + 20) * ui : 0); }
  function tradeBtnDraw(g, k) {
    tr.rect = null;
    if (!tradeShown()) return;
    var ready = Math.max(0, tradeReady(tr.trade)), A = area(), ui = num(3) || 1, x = A.x + 12 * ui, y = A.y + tradeBtnY(ui), u = ui * k;
    var hot = ready > 0, pulse = hot ? 1 + 0.08 * (0.5 + 0.5 * Math.sin(now() / 140)) : 1;
    g.save();
    g.translate(x * k, y * k);
    g.scale(u, u);
    g.save();
    g.translate(Q_SIZE / 2, Q_SIZE / 2);
    g.scale(pulse, pulse);
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 5;
    if (okImg(AOC)) g.drawImage(AOC, -Q_SIZE / 2, -Q_SIZE / 2, Q_SIZE, Q_SIZE);
    else {
      g.beginPath();
      g.arc(0, 0, Q_SIZE / 2 - 3, 0, Math.PI * 2);
      g.fillStyle = '#FFF4D9';
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = '#F2B200';
      g.stroke();
    }
    g.restore();
    rr(g, (Q_SIZE - 58) / 2, Q_SIZE - 8, 58, 18, 9);
    g.fillStyle = hot ? '#439717' : '#FFF4D9';
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = '#793A10';
    g.stroke();
    txt(g, hot ? ready + ' جاهز' : 'الطلبات', (Q_SIZE - 58) / 2, Q_SIZE - 9, 58, 12, hot ? '#fff' : 0x6B3410, 'center');
    if (hot && okImg(AQH)) apiece(g, AQH, QH.TICK, Q_SIZE - 26, -2, 33, 32);
    g.restore();
    var gc = gameCanvas(), rc = gc ? gc.getBoundingClientRect() : { left: 0, top: 0 };
    tr.rect = { x: rc.left + x * k, y: rc.top + y * k, w: Q_SIZE * u, h: (Q_SIZE + 10) * u };
  }
  function tradeKey() {
    if (!tradeShown()) return 0;
    return [tradeReady(tr.trade), dailyShown(), okImg(AOC), okImg(AQH)];
  }
  function tradeFind(px, py) {
    var r = tr.rect;
    if (!r || !tradeShown() || px < r.x || py < r.y || px >= r.x + r.w || py >= r.y + r.h) return null;
    return { kind: 'trade', tip: tradeAttention() ? 'بيت التجارة: فيه طلبات جاهزة تسلّمها!' : 'بيت التجارة' };
  }

  // ---- البانل
  function tradeOpen() {
    if (!st) return;
    tradeArt();
    if (pan && pan.kind === 'trade') return;
    closeBubble();
    pan = { kind: 'trade', W: 727, H: 607, sel: 0, busy: false, busyAct: '', busySlotObj: null, waitSeq: 0, listSeq: 0, loading: false,
      failed: false, failText: '', again: false, ov: null, note: '', noteBad: false, noteAt: 0, hits: [], hover: null, dirty: true, ox: 0, oy: 0,
      drawnAt: 0 };
    tradeSelect(pan);
    tradeList();
  }
  function tradeList() {
    var p = pan;
    if (!p || p.kind !== 'trade') return;
    var wait = panLater('farmtrade');
    p.loading = true;
    panSeq++;
    p.listSeq = panSeq;
    var s = panSeq;
    clearTimeout(p.listTimer);
    p.listTimer = panTimer(function () {
      if (!p.loading) return;
      p.loading = false;
      if (!tr.trade) p.failed = true;
      p.dirty = true;
    }, wait + 7000);
    panTimer(function () {
      if (s !== p.listSeq) return;
      panSent.farmtrade = now();
      tr.sentAt = now();
      send('farmtrade', { seq: s });
    }, wait);
  }
  function tradeSlot(n) {
    var s = tradeSlots(tr.trade);
    for (var i = 0; i < s.length; i++) if ((s[i].slot | 0) === n) return s[i];
    return null;
  }
  function tradeFirst() {
    var s = tradeSlots(tr.trade);
    for (var i = 0; i < s.length; i++) if (s[i].state === 'order') return s[i].slot | 0;
    return 0;
  }
  function tradeSelect(p) {
    var s = tradeSlot(p.sel);
    if (!s || s.state !== 'order') p.sel = tradeFirst();
  }
  function tradeNext() {
    var s = tradeSlots(tr.trade), best = 0, left = 1e18;
    for (var i = 0; i < s.length; i++) if (s[i].state === 'wait' && Number(s[i].wait) < left) { left = Number(s[i].wait); best = s[i].slot | 0; }
    return best;
  }
  function tradeLeft(s) { return Math.max(0, Number(s.wait) - (now() - tr.at) / 1000); }
  function tradeAct(a, slot) {
    var p = pan;
    if (!p || p.busy) return;
    var s = slot > 0 ? tradeSlot(slot) : null, data = { act: a };
    if (slot > 0) data.slot = slot;
    if (s && s.key != null) data.key = s.key | 0;
    p.busy = true;
    p.busyAct = a;
    p.busySlotObj = s;
    panSeq++;
    p.waitSeq = panSeq;
    data.seq = panSeq;
    var q = panSeq, wait = panLater('farmtradedo');
    panTimer(function () {
      if (q !== p.waitSeq) return;
      panSent.farmtradedo = now();
      if (!send('farmtradedo', data)) { p.busy = false; p.dirty = true; }
    }, wait);
    p.waitTimer = panTimer(function () {
      if (!p.busy) return;
      p.busy = false;
      panSay('السيرفر مردش، جرب تاني', true);
      tradeList();
    }, wait + 9000);
    panSay('', false);
  }
  function tp(g, key, x, y, w, h, alpha) {
    var p = TP[key];
    if (!p) return;
    apiece(g, AT, p, x, y, w == null ? p[2] : w, h == null ? p[3] : h, alpha);
  }
  function tPara(g, s, x, y, w, size, color, align) {
    g.save();
    g.font = 'bold ' + size + 'px ' + FONT;
    var parts = String(s).split('\n'), lines = [];
    for (var i = 0; i < parts.length; i++) {
      var words = parts[i].split(' '), cur = '';
      for (var j = 0; j < words.length; j++) {
        var t = cur ? cur + ' ' + words[j] : words[j];
        if (cur && g.measureText(t).width > w - 8) { lines.push(cur); cur = words[j]; } else cur = t;
      }
      lines.push(cur);
    }
    g.restore();
    for (var k = 0; k < lines.length; k++) txt(g, lines[k], x, y + k * (size + 6), w, size, color, align || 'center');
    return lines.length * (size + 6);
  }
  function tBtn(g, id, text, x, y, w, h, skin, on, gem) {
    g.save();
    g.globalAlpha = on ? hov(id) : 0.6;
    if (okImg(AT)) tp(g, on ? skin : 'BTN_GRAY', x, y, w, h);
    else { rr(g, x, y, w, h, 8); g.fillStyle = skin === 'BTN_PURPLE' ? '#AE5BC6' : skin === 'BTN_GRAY' ? '#969696' : '#439717'; g.fill(); }
    var gw = gem ? h * 0.55 : 0, sz = h > 30 ? 16 : 14, glow = skin === 'BTN_PURPLE' ? '#511050' : skin === 'BTN_GRAY' ? '#4B4B4B' : '#055905';
    if (gem) {
      var tw = Math.min(w - gw - 10, txtW(g, text, sz) + 4), gx = x + (w - tw - gw - 4) / 2;
      var P = TP.GEM, gh = gw, gww = P ? gh * P[2] / P[3] : gh;
      if (okImg(AT) && P) apiece(g, AT, P, gx, y + (h - gh) / 2, gww, gh);
      txt(g, text, gx + gww + 2, y + Math.round((h - (sz + 4)) / 2) - 1, tw + 4, sz, '#fff', 'center', glow, 4);
    } else txt(g, text, x + 2, y + Math.round((h - (sz + 4)) / 2) - 1, w - 4, sz, '#fff', 'center', glow, 4);
    g.restore();
    if (on) phit(x, y, w, h, id);
  }
  function tradeDraw(g) {
    var p = pan, t = tr.trade, i;
    tradeArt();
    if (okImg(AT)) { tp(g, 'BOARD', 0, 47.05); tp(g, 'GREEN', 16.95, 117); tp(g, 'PAPER', 358.9, 73.55); }
    else {
      rr(g, 0, 47, 685, 536, 15); g.fillStyle = '#F5DC62'; g.fill();
      rr(g, 17, 117, 345, 448, 12); g.fillStyle = '#337B6F'; g.fill();
      g.fillStyle = '#FFFFEE'; g.fillRect(359, 74, 306, 384);
    }
    phit(80, 0, 540, 80, 'drag');
    if (okImg(AT)) tp(g, 'TITLE', 92.9, 0, 501, 82);
    txt(g, 'بيت التجارة', 84.5, 17.7, 527.45, 29, 0xFEF698, 'center', 0x2B590D, 6);
    g.save(); g.globalAlpha = hov('thelp'); tp(g, 'HELP', 20.3, 53.4, 26, 26); g.restore();
    phit(16, 50, 34, 34, 'thelp', 'شرح');
    g.save(); g.globalAlpha = hov('close'); tp(g, 'CLOSE', 647.4, 45.5, 33.6, 33.6); g.restore();
    phit(645, 43, 38, 38, 'close', 'اقفل');
    if (!t) {
      tPara(g, p.failed ? (p.failText || 'مقدرناش نفتح بيت التجارة. اقفل وافتح تاني.') : 'جاري فتح بيت التجارة...', 40, 300, 300, 16, 0xFFFAC8);
      tradeNote(g);
      if (p.ov) tradeOverlay(g);
      return;
    }
    // شريط الـ 20 طلب والبونص
    var max = Math.max(1, t.barMax | 0), bar = Math.max(0, Math.min(max, t.bar | 0)), bready = t.bonusReady === true;
    tp(g, 'BAR_BG', 51.4, 83.9);
    if (bar > 0) tp(g, 'BAR_FILL', 54.4, 86.9, Math.max(6, 238 * bar / max), 18);
    txt(g, bar + '/' + max, 51.4, 85, 244, 14, '#fff', 'center', 0x524642, 4);
    var bob = bready ? -Math.abs(Math.sin(now() / 260)) * 16 : 0;
    g.save();
    if (bready) { g.shadowColor = '#fff'; g.shadowBlur = 10; g.globalAlpha = hov('tbonus'); }
    tp(g, 'BUFF', 289, 72.05 + bob, 48, 48);
    g.restore();
    if (bready) phit(289, 56, 48, 64, 'tbonus', 'خد البونص');
    // الكروت
    var list = tradeSlots(t), nxt = tradeNext();
    for (i = 0; i < list.length && i < 6; i++) tradeCard(g, list[i], i, nxt);
    tradeDetail(g);
    tradeNote(g);
    if (p.ov) tradeOverlay(g);
  }
  function tradeCard(g, s, i, nxt) {
    var p = pan, col = 1 - i % 2, row = Math.floor(i / 2), cx = 32 + col * 161, cy = 123 + row * 147, slot = s.slot | 0;
    g.save();
    g.translate(cx, cy);
    if (s.state === 'locked') {
      tp(g, 'CARD_LOCK', -11, -8);
      tp(g, 'LOCK', 53.7, 45.15);
      txt(g, 'بيتفتح في لفل ' + (s.unlock | 0), 4, 104, 144, 13, BROWN, 'center');
      g.restore();
      phit(cx, cy, 150, 140, 'tlock_' + slot, 'بيتفتح في لفل ' + (s.unlock | 0));
      return;
    }
    var sel = slot === p.sel, ready = s.ready === true;
    tp(g, s.state === 'order' ? (sel ? (ready ? 'CARD_SEL_OK' : 'CARD_SEL') : (ready ? 'CARD_OK' : 'CARD')) : 'CARD', -11, -8);
    if (s.state === 'wait') {
      if (slot === nxt) {
        txt(g, 'الطلب الجاي بعد:', 7.2, 15.9, 143, 14, BROWN, 'center');
        tp(g, 'CLOCK', 61.25, 37.65);
        txt(g, clock(tradeLeft(s)), 5.6, 78.95, 145, 18, 0xD01C09, 'center');
        g.restore();
        tBtn(g, 'tspeed', 'استعجل ' + (tr.trade.speed | 0), cx + 6.25, cy + 104.25, 143.5, 32.5, 'BTN_PURPLE', !p.busy, true);
        return;
      }
      tp(g, 'CLOCK', 54, 40);
      txt(g, 'مستني طلب جديد...', 6, 88, 140, 13, BROWN, 'center');
      g.restore();
      return;
    }
    var icon = function (key, text, x, y) {
      var P = TP[key];
      if (P && okImg(AT)) { var h = 26, w = h * P[2] / P[3]; apiece(g, AT, P, x, y, w, h); }
      txt(g, text, x + 34, y + 1, 90, 17, BROWN, 'left');
    };
    icon('COIN', n3(s.gold), 29.5, 24);
    icon('EXP', n3(s.xp), 29.5, 56);
    if ((s.bonus | 0) > 0) txt(g, '+' + (s.bonus | 0) + '%', 92, 3, 58, 14, 0xFEDC23, 'center', 0xB43A26, 4);
    txt(g, tNpc(s.npc | 0), 6, 96, 140, 12, BROWN, 'center');
    if (ready) txt(g, 'جاهز تسلّمه!', 6, 114, 140, 13, GREEN_TXT, 'center');
    g.restore();
    phit(cx, cy, 150, 140, 'tcard_' + slot);
  }
  function tNpc(n) { return T_NPC[Math.max(1, Math.min(9, n | 0)) - 1]; }
  function tLine(n, m) { var l = T_LINES[Math.max(1, Math.min(9, n | 0)) - 1]; return l[Math.max(1, Math.min(l.length, m | 0)) - 1]; }
  function tradeDetail(g) {
    var p = pan, s = tradeSlot(p.sel), i;
    tp(g, 'LINES', 388.3, 183.55);
    if (!s || s.state !== 'order') {
      tPara(g, tradeFirst() > 0 ? 'دوس على طلب من اللوحة عشان تشوف هو عايز إيه' : 'مفيش طلبات دلوقتي، الطلبات الجديدة جاية في الطريق', 386.7, 250, 262, 15, 0x612403);
      return;
    }
    var npc = Math.max(1, Math.min(9, s.npc | 0));
    tPara(g, tNpc(npc) + ': ' + tLine(npc, s.msg), 386.7, 112.45, 262.2, 13, 0x612403);
    var items = s.items || [];
    for (i = 0; i < items.length && i < 3; i++) {
      var it = items[i], y0 = 187.7 + i * 74, enough = Number(it.have) >= Number(it.num), ic = cropIcon(String(it.clip));
      if (ic) g.drawImage(ic, 396.6 + 7, y0 + 6, 60, 60);
      txt(g, cropName(String(it.clip)), 396.6 + 76, y0 + 6, 160, 13, BROWN, 'center');
      txt(g, n3(it.have) + '/' + n3(it.num), 396.6 + 76, y0 + 30, 160, 18, enough ? GREEN_TXT : 0x55321E, 'center', '#FFFFF0', 3);
      if (enough) tp(g, 'TICK', 396.6 + 40.3, y0 + 40, 47, 34.2);
    }
    var P = TPP['NPC' + npc];
    if (P && okImg(AT2)) apiece(g, AT2, P, 524, 357, P[2], P[3]);
    if (s.ready === true) tBtn(g, 'tdeliver', p.busy && p.busyAct === 'deliver' ? '...' : 'سلّم', 383.95, 466.25, 166.85, 42.65, 'BTN_GREEN', !p.busy, false);
    else tBtn(g, 'tskip', p.busy && p.busyAct === 'skip' ? '...' : 'خلّص بـ ' + n3(s.skip), 383.95, 466.9, 166.85, 42.6, 'BTN_PURPLE', !p.busy, true);
    g.save();
    g.globalAlpha = p.busy ? 0.6 : hov('ttrash');
    tp(g, 'TRASH', 396.15, 519.6, 42.5, 40.8);
    g.restore();
    if (!p.busy) phit(396.15, 519.6, 42.5, 40.8, 'ttrash', 'ارمي الطلب');
    var r = tr.trade.refresh;
    if (r && r.can === true) {
      var left = r.left | 0;
      tBtn(g, left > 0 ? 'trefresh' : 'tbuy', '    ' + left + '/' + (r.max | 0), 441.7, 520.3, 102, 35.95, 'BTN_GREEN', !p.busy, false);
      tp(g, 'REFRESH', 446.7, 527.3);
    }
  }
  function tradeNote(g) {
    var n = panNote();
    if (n) tPara(g, n, 366, 416, 156, 12, pan.noteBad ? 0xD01C09 : GREEN_TXT);
  }
  function tradeAsk(kind, text, cost, slot) { pan.ov = { kind: kind, text: text, cost: cost, slot: slot }; pan.dirty = true; }
  function tradeOverlay(g) {
    var o = pan.ov, kind = o.kind, bw = kind === 'help' ? 520 : 400, bh = kind === 'help' ? 400 : kind === 'reward' ? 300 : 200;
    var bx = Math.round((685 - bw) / 2), by = Math.round(47 + (536 - bh) / 2);
    rr(g, 0, 47, 685, 536, 15);
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fill();
    phit(0, 47, 685, 536, 'tdim');
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowOffsetY = 4;
    g.shadowBlur = 10;
    rr(g, bx, by, bw, bh, 14);
    g.fillStyle = '#FFFAE5';
    g.fill();
    g.restore();
    rr(g, bx, by, bw, bh, 14);
    g.lineWidth = 4;
    g.strokeStyle = '#8B4A18';
    g.stroke();
    if (kind === 'reward') {
      txt(g, o.skip ? 'الطلب خلص!' : 'الطلب اتسلّم!', bx, by + 14, bw, 22, 0xFEF698, 'center', 0x2B590D, 6);
      var F = TPP['FACE' + Math.max(1, Math.min(9, o.npc | 0))];
      if (F && okImg(AT2)) apiece(g, AT2, F, bx + (bw - 120) / 2, by + 50, 120, 120);
      txt(g, 'شكراً! ' + tNpc(o.npc) + ' مبسوط بطلبك', bx + 10, by + 174, bw - 20, 14, 0x612403, 'center');
      var line = function (key, text, x, y) {
        var P = TP[key];
        if (P && okImg(AT)) { var h = 34, w = h * P[2] / P[3]; apiece(g, AT, P, x, y, w, h); }
        txt(g, text, x + 42, y + 2, 110, 22, GREEN_TXT, 'left');
      };
      line('COIN', '+' + n3(o.gold), bx + bw / 2 + 20, by + 202);
      line('EXP', '+' + n3(o.xp), bx + bw / 2 - 130, by + 202);
      tBtn(g, 'tok', 'تمام', bx + (bw - 150) / 2, by + bh - 56, 150, 40, 'BTN_GREEN', true, false);
      return;
    }
    if (kind === 'help') {
      txt(g, 'بيت التجارة', bx, by + 12, bw, 22, 0xFEF698, 'center', 0x2B590D, 6);
      tPara(g, T_HELP, bx + 22, by + 52, bw - 44, 13, 0x612403, 'right');
      tBtn(g, 'tok', 'فهمت', bx + (bw - 150) / 2, by + bh - 56, 150, 40, 'BTN_GREEN', true, false);
      return;
    }
    tPara(g, o.text, bx + 20, by + 30, bw - 40, 15, 0x612403);
    tBtn(g, 'tyes', o.cost > 0 ? 'أيوة ' + o.cost : 'أيوة', bx + bw / 2 + 15, by + bh - 60, 150, 42, o.cost > 0 ? 'BTN_PURPLE' : 'BTN_GREEN', true, o.cost > 0);
    tBtn(g, 'tno', 'لأ', bx + bw / 2 - 165, by + bh - 60, 150, 42, 'BTN_GRAY', true, false);
  }
  function tradeClick(id) {
    var p = pan, s;
    if (p.ov) {
      if (id === 'tok' || id === 'tno') { p.ov = null; return; }
      if (id === 'tyes') { var o = p.ov; p.ov = null; tradeAct(o.kind, o.slot | 0); }
      return;
    }
    if (id === 'thelp') { p.ov = { kind: 'help' }; return; }
    if (id === 'tbonus') { tradeAct('bonus', 0); return; }
    if (id.indexOf('tcard_') === 0) { p.sel = parseInt(id.substr(6), 10) | 0; return; }
    if (id.indexOf('tlock_') === 0) { s = tradeSlot(parseInt(id.substr(6), 10) | 0); gameTip('الخانة دي بتتفتح في لفل ' + (s ? s.unlock | 0 : 0)); return; }
    if (p.busy) return;
    s = tradeSlot(p.sel);
    if (id === 'tdeliver' && s) { tradeAct('deliver', p.sel); return; }
    if (id === 'tskip' && s) { tradeAsk('skip', 'تخلّص الطلب ده من غير الحاجات بـ ' + (s.skip | 0) + ' جوهرة؟', s.skip | 0, p.sel); return; }
    if (id === 'ttrash' && s) { tradeAsk('delete', 'ترمي الطلب ده؟ الطلب الجديد هيوصل بعد شوية.', 0, p.sel); return; }
    if (id === 'trefresh' && s) { tradeAct('refresh', p.sel); return; }
    if (id === 'tbuy') { tradeAsk('buyrefresh', 'خلصت تبديلات النهارده. تاخد 3 تبديلات كمان بـ ' + (tr.trade.refresh.buy | 0) + ' جوهرة؟', tr.trade.refresh.buy | 0, 0); return; }
    if (id === 'tspeed') { tradeAsk('speed', 'تستعجل الطلب الجاي بـ ' + (tr.trade.speed | 0) + ' جوهرة؟', tr.trade.speed | 0, 0); return; }
  }

  // ======================= شاحنة طلبات السوق (migration 137، FarmTruck؛ زي الفلاش farm_truck.as + FarmTruckPanel / FRMTRK) =======================
  // Market Order بتاع المزرعة السعيدة (كودهم ShipOrder*) برسوماتهم (ShipOrderMainPanelSkin، البيت 803×617، الرف 4×3 صناديق، الورقة،
  // صندوق الجايزة، «خلّص»). في مزرعتي زرار البيت تحت زرار بيت التجارة؛ في مزرعة صاحب ليا طالب مساعدة زرار «ساعد».
  // السيرفر: farmtruck {owner?} → {truck}؛ farmtruckdo {act, idx, mat, n, truck, owner, seq} → {ok…, truck}؛ push farmtruck {truck, helped}.
  var TKP = {"HOUSE":[0,0,803,617],"SHELF":[805,0,469,465],"PAPER":[0,619,228,269],"TIMER_BG":[230,619,304,144],"BOX2":[536,619,95,95],"BOX1":[633,619,95,92],"ALL_BG":[730,619,224,91],"BOX6":[956,619,92,88],"BOX3":[1050,619,86,86],"BOX7":[1138,619,87,86],"BOX4":[0,890,86,85],"BOX5":[88,890,86,85],"MAT_TILE":[176,890,75,75],"MAT_CRATE":[253,890,75,75],"MAT_TIRE":[330,890,75,75],"HOUSE_ICON":[407,890,75,75],"COIN":[484,890,63,64],"GEM":[549,890,78,64],"SPEED_BTN":[629,890,291,59],"HEAD":[922,890,48,57],"ACCEPT":[972,890,49,55],"ALBUM":[1023,890,44,52],"TRASH":[1069,890,52,50],"OP":[1123,890,49,48],"SHOP":[1174,890,48,48],"FINISH":[1224,890,74,44],"BTN_GREEN":[0,977,195,43],"BTN_GRAY":[197,977,195,43],"BTN_PURPLE":[394,977,195,43],"NEWCASH1":[591,977,31,39],"NEWCASH2":[624,977,31,39],"NEWCASH3":[657,977,31,39],"CLOSE":[690,977,37,37],"SUB_OP":[729,977,33,32],"HELP":[764,977,30,30],"PILL":[796,977,86,29],"SUB_EXP":[884,977,30,29],"ENERGY_ON":[916,977,25,29],"ENERGY_OFF":[943,977,25,29],"PILL2":[970,977,79,22],"SEL":[1051,977,25,15]};
  var TK_MATS = ['tile', 'crate', 'tire'], TK_MAT_NAMES = ['قرميد أحمر', 'صندوق خشب', 'كاوتش'];
  var TK_HELP = '• الشاحنة بتيجي مزرعتك كل يوم بصناديق، كل صندوق عايز حاجة من مخزنك.\n• املا الصندوق من المخزن وخد دهب وخبرة ونقطة طلبات، وأحياناً كوبون أخضر.\n• مش معاك الحاجة؟ املاه بالجواهر، أو اطلب مساعدة صحابك (لحد 4 صناديق) وهما يملوه من مخازنهم.\n• لما كل الصناديق تتملي دوس «خلّص» وخد الكوبونات ونقط الطلبات، والشاحنة تمشي وترجع بعد 6 ساعات.\n• قدامك 18 ساعة تملاها، وتقدر تمدّها 6 ساعات كمان مرة واحدة.\n• لو صاحبك طالب مساعدة، ادخل مزرعته ودوس «ساعد».';
  var ATK = null;
  var tk = { truck: null, at: 0, tries: 0, rect: null, off: false, timer: 0, sentAt: -1e9, friend: null, fat: 0 };
  function truckArt() { if (!ATK) ATK = loadImg('/assets/farm/farmtruck1.png'); }
  function truckReset() {
    clearTimeout(tk.timer);
    tk.truck = null; tk.at = 0; tk.tries = 0; tk.rect = null; tk.off = false; tk.timer = 0; tk.friend = null; tk.fat = 0;
  }
  function truckRequest(owner) {
    if (!st) return;
    var gen = st.gen, rdy = readyIn('farmtruck'), wait = Math.max(GAP_MS - (now() - Math.max(tk.sentAt, tr.sentAt, dq.sentAt, qs.at)), rdy > 0 ? rdy + 40 : 0);
    if (wait > 0) { setTimeout(function () { if (st && st.gen === gen) truckRequest(owner); }, wait + 40); return; }
    tk.sentAt = now();
    var d = owner ? { owner: owner } : {};
    if (!send('farmtruck', d)) setTimeout(function () { if (st && st.gen === gen) truckRequest(owner); }, 1200);
  }
  function truckShown() { return !!st && own() && !!tk.truck && !tk.off; }
  function truckFriendShown() { return !!st && !own() && !!tk.friend && tk.friend.state === 'active' && (tk.friend.asks | 0) > 0; }
  function truckCrates(t) { return t && t.crates && t.crates.length ? t.crates : []; }
  function truckCan(c, t) { return !c.filled && Number(c.have) >= Number(c.num) && (t.mine || c.help); }
  function truckAttention() {
    var t = tk.truck;
    if (!t || t.state !== 'active') return false;
    if (t.allFilled) return true;
    var cs = truckCrates(t);
    for (var i = 0; i < cs.length; i++) if (truckCan(cs[i], t)) return true;
    return false;
  }
  function truckLeft(t, at) { return Math.max(0, Number(t.left) - (now() - at) / 1000); }
  function truckTake(t) {
    if (t.mine === false) {
      tk.friend = t;
      tk.fat = now();
      dirty = true;
      if (pan && pan.kind === 'truck' && !pan.mine) { truckSelect(pan); pan.dirty = true; }
      return;
    }
    tk.truck = t;
    tk.at = now();
    tk.off = false;
    clearTimeout(tk.timer);
    if (st && t.built && Number(t.left) > 0) {
      var gen = st.gen;
      tk.timer = setTimeout(function () { if (st && st.gen === gen) { if (pan && pan.kind === 'truck' && pan.mine) truckList(); else truckRequest(0); } },
        Math.min(3600, Number(t.left) + 2) * 1000);
    }
    dirty = true;
    if (pan && pan.kind === 'truck' && pan.mine) { truckSelect(pan); pan.dirty = true; }
  }
  function truckBarnChanged() {
    if (!truckShown()) return;
    clearTimeout(tk.barnTimer);
    var gen = st.gen;
    tk.barnTimer = setTimeout(function () {
      if (!st || st.gen !== gen) return;
      if (pan && pan.kind === 'truck') { if (!pan.loading && !pan.busy) truckList(); } else truckRequest(0);
    }, 3000);
  }
  function truckErr(code, o) {
    if (code === 'NO_ITEMS') return o && o.clip != null ? 'معاكش ' + cropName(String(o.clip)) + ' كفاية في المخزن (' + (o.have | 0) + ' من ' + (o.need | 0) + ')' : 'معاكش الحاجة دي كفاية في المخزن';
    if (code === 'NO_BALANCE') return o && o.need != null ? 'جواهرك مش كفاية (محتاج ' + (o.need | 0) + ' جوهرة)' : 'جواهرك مش كفاية';
    if (code === 'NO_GOLD') return o && o.need != null ? 'دهبك مش كفاية (محتاج ' + n3(o.need) + ' ذهب)' : 'دهبك مش كفاية';
    if (code === 'LOCKED') return 'شاحنة الطلبات بتتفتح في لفل ' + (o && o.unlock != null ? o.unlock | 0 : 23);
    if (code === 'NO_MATS') return 'محتاج 12 من كل مادة عشان تبني';
    if (code === 'NO_TRUCK') return 'الشاحنة مش موجودة دلوقتي';
    if (code === 'FILLED') return 'الصندوق ده اتملى خلاص';
    if (code === 'HELP_FULL') return 'وصلت لأقصى عدد صناديق تطلب فيها مساعدة';
    if (code === 'NOT_ALL') return 'لسه فيه صناديق فاضية ومش معاك حاجتها';
    if (code === 'CANT_DELAY') return 'التمديد مرة واحدة بس، وبعد ما يعدّي 6 ساعات';
    if (code === 'NOT_WAITING') return 'الشاحنة موجودة خلاص';
    if (code === 'HAS_FILLED') return 'مينفعش ترفض الشاحنة بعد ما ملّيت صندوق';
    if (code === 'NOT_FRIEND') return 'لازم تكونوا أصحاب عشان تساعده';
    if (code === 'NOT_HELP') return 'صاحبك مطلبش مساعدة في الصندوق ده';
    if (code === 'HELPS_DONE') return 'خلصت مساعدات النهارده (15)';
    if (code === 'GOLD_FULL') return 'دهبك وصل للحد';
    if (code === 'CHANGED') return 'الشاحنة اتغيرت، بنحدّث';
    if (code === 'OFF' || code === 'FarmNA') return 'شاحنة الطلبات مقفولة دلوقتي';
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') return 'استنى ثانية ودوس تاني';
    return 'حصلت مشكلة، جرب تاني';
  }
  handlers.farmtruck = function (o) {
    if (!o) return;
    var code = failCode(o);
    if (o.truck) {
      truckTake(o.truck);
      if (o.helped && o.helped.name != null) gameTip(clean(String(o.helped.name)) + ' ملا لك صندوق ' + cropName(String(o.helped.clip)) + ' في الشاحنة!');
    } else if (o.seq == null && (code === 'LOCKED' || code === 'OFF' || code === 'GUEST' || code === 'GUEST_NOT_ALLOWED' || code === 'FarmNA'
      || code === 'NOT_FRIEND')) {
      if (st && own()) { tk.off = true; tk.truck = null; } else tk.friend = null;
      dirty = true;
    } else if (o.seq == null && st && own() && !tk.truck && tk.tries++ < 4) {
      var gen = st.gen;
      setTimeout(function () { if (st && st.gen === gen) truckRequest(0); }, 2500);
    }
    var p = pan;
    if (!p || p.kind !== 'truck' || o.seq == null || (o.seq | 0) !== p.listSeq) return;
    p.loading = false;
    clearTimeout(p.listTimer);
    if (!o.truck) {
      if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { truckList(); return; }
      p.failed = true;
      p.failText = truckErr(code || 'SYSTEM_ERROR', o);
    } else p.failed = false;
    p.dirty = true;
  };
  handlers.farmtruckdo = function (o) {
    if (!o) return;
    if (o.truck) truckTake(o.truck);
    var p = pan;
    if (!p || p.kind !== 'truck' || !p.busy || o.seq == null || (o.seq | 0) !== p.waitSeq) return;
    clearTimeout(p.waitTimer);
    var a = p.busyAct;
    p.busy = false;
    p.busyAct = '';
    p.dirty = true;
    if (o.ok === true) {
      var extra = (Number(o.gold) > 0 ? ' +' + n3(o.gold) + ' دهب' : '') + (Number(o.xp) > 0 ? ' +' + n3(o.xp) + ' خبرة' : '')
        + ((o.green | 0) > 0 ? ' +كوبون أخضر' : '');
      if (a === 'fill' || a === 'gem') panSay('اتملى الصندوق!' + extra, false);
      else if (a === 'hfill') panSay('ساعدت صاحبك!' + extra, false);
      else if (a === 'help') panSay('طلبت مساعدة صحابك في الصندوق ده' + ((o.green | 0) > 0 ? '، وجالك كوبون أخضر!' : ''), false);
      else if (a === 'buymat') panSay('اشتريت ' + (o.filled | 0) + ' قطعة', false);
      else if (a === 'build') panSay('اتبنى بيت طلبات السوق! الشاحنة وصلت', false);
      else if (a === 'delay') panSay('مدّيت وقت الشاحنة 6 ساعات', false);
      else if (a === 'speed') panSay('الشاحنة رجعت!', false);
      else if (a === 'decline') panSay('رفضت الشاحنة، الجاية بعد 6 ساعات', false);
      else if (a === 'finish') {
        if ((o.yellow | 0) > 0 || (o.purple | 0) > 0) p.ov = { kind: 'done', yellow: o.yellow | 0, purple: o.purple | 0, op: o.op | 0, green: o.green | 0 };
        else panSay('ملّيت ' + (o.filled | 0) + ' صندوق' + extra, false);
      }
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    panSay(truckErr(code, o), true);
    if (code === 'CHANGED' || code === 'NO_TRUCK' || code === 'NO_ITEMS' || code === 'FILLED') truckList();
  };

  // ---- الزرار: تحت بيت التجارة (مزرعتي)، أو «ساعد» في مزرعة صاحب طالب مساعدة
  function truckBtnY(ui) { return tradeShown() ? tradeBtnY(ui) + (Q_SIZE + 20) * ui : tradeBtnY(ui); }
  function truckBtnDraw(g, k) {
    tk.rect = null;
    var mine = truckShown(), fr = truckFriendShown();
    if (!mine && !fr) return;
    var t = mine ? tk.truck : tk.friend, A = area(), ui = num(3) || 1, x = A.x + 12 * ui, y = A.y + (mine ? truckBtnY(ui) : 112 * ui), u = ui * k;
    var hot = mine ? truckAttention() : true, pulse = hot ? 1 + 0.08 * (0.5 + 0.5 * Math.sin(now() / 140)) : 1;
    var cs = truckCrates(t), filled = 0;
    for (var i = 0; i < cs.length; i++) if (cs[i].filled) filled++;
    var text = !mine ? 'ساعد' : !t.built ? 'ابني' : t.state !== 'active' ? 'راجعة' : filled + '/' + cs.length;
    g.save();
    g.translate(x * k, y * k);
    g.scale(u, u);
    g.save();
    g.translate(Q_SIZE / 2, Q_SIZE / 2);
    g.scale(pulse, pulse);
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 5;
    var P = TKP.HOUSE_ICON;
    if (okImg(ATK) && P) apiece(g, ATK, P, -Q_SIZE / 2, -Q_SIZE / 2, Q_SIZE, Q_SIZE);
    else { g.beginPath(); g.arc(0, 0, Q_SIZE / 2 - 3, 0, Math.PI * 2); g.fillStyle = '#FFF4D9'; g.fill(); }
    g.restore();
    rr(g, (Q_SIZE - 58) / 2, Q_SIZE - 8, 58, 18, 9);
    g.fillStyle = hot ? '#439717' : '#FFF4D9';
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = '#793A10';
    g.stroke();
    txt(g, text, (Q_SIZE - 58) / 2, Q_SIZE - 9, 58, 12, hot ? '#fff' : 0x6B3410, 'center');
    if (hot && mine && okImg(AQH)) apiece(g, AQH, QH.TICK, Q_SIZE - 26, -2, 33, 32);
    g.restore();
    var gc = gameCanvas(), rc = gc ? gc.getBoundingClientRect() : { left: 0, top: 0 };
    tk.rect = { x: rc.left + x * k, y: rc.top + y * k, w: Q_SIZE * u, h: (Q_SIZE + 10) * u, mine: mine };
  }
  function truckKey() {
    var mine = truckShown(), fr = truckFriendShown();
    if (!mine && !fr) return 0;
    var t = mine ? tk.truck : tk.friend, cs = truckCrates(t), f = 0;
    for (var i = 0; i < cs.length; i++) if (cs[i].filled) f++;
    return [mine, t.state, t.built, f, cs.length, truckAttention(), tradeShown(), dailyShown(), okImg(ATK)];
  }
  function truckFind(px, py) {
    var r = tk.rect;
    if (!r || px < r.x || py < r.y || px >= r.x + r.w || py >= r.y + r.h) return null;
    return { kind: 'truck', tip: r.mine ? 'شاحنة طلبات السوق' : 'صاحبك طالب مساعدة في شاحنة الطلبات' };
  }

  // ---- البانل
  function truckOpen() {
    if (!st) return;
    truckArt();
    if (pan && pan.kind === 'truck') return;
    closeBubble();
    var mine = own();
    pan = { kind: 'truck', mine: mine, owner: mine ? 0 : str(2), W: 803, H: 632, sel: -1, busy: false, busyAct: '', waitSeq: 0, listSeq: 0,
      loading: false, failed: false, failText: '', ov: null, note: '', noteBad: false, noteAt: 0, hits: [], hover: null, dirty: true, ox: 0, oy: 0,
      drawnAt: 0 };
    truckSelect(pan);
    truckList();
  }
  function truckNow() { var p = pan; return p && p.kind === 'truck' && !p.mine ? tk.friend : tk.truck; }
  function truckList() {
    var p = pan;
    if (!p || p.kind !== 'truck') return;
    var wait = panLater('farmtruck');
    p.loading = true;
    panSeq++;
    p.listSeq = panSeq;
    var s = panSeq;
    clearTimeout(p.listTimer);
    p.listTimer = panTimer(function () { if (!p.loading) return; p.loading = false; if (!truckNow()) p.failed = true; p.dirty = true; }, wait + 7000);
    panTimer(function () {
      if (s !== p.listSeq) return;
      panSent.farmtruck = now();
      tk.sentAt = now();
      var d = { seq: s };
      if (!p.mine) d.owner = p.owner;
      send('farmtruck', d);
    }, wait);
  }
  function truckSelect(p) {
    var cs = truckCrates(truckNow()), i;
    for (i = 0; i < cs.length; i++) if ((cs[i].idx | 0) === p.sel) return;
    p.sel = -1;
    for (i = 0; i < cs.length; i++) if (!cs[i].filled && (p.mine || cs[i].help)) { p.sel = cs[i].idx | 0; return; }
    if (cs.length) p.sel = cs[0].idx | 0;
  }
  function truckCrate(idx) {
    var cs = truckCrates(truckNow());
    for (var i = 0; i < cs.length; i++) if ((cs[i].idx | 0) === idx) return cs[i];
    return null;
  }
  function truckAct(a, idx, extra) {
    var p = pan;
    if (!p || p.busy) return;
    var t = truckNow(), data = { act: a };
    if (idx >= 0) data.idx = idx;
    if (t && t.truck) data.truck = t.truck | 0;
    if (!p.mine) data.owner = p.owner;
    if (extra) for (var k in extra) data[k] = extra[k];
    p.busy = true;
    p.busyAct = a;
    panSeq++;
    p.waitSeq = panSeq;
    data.seq = panSeq;
    var q = panSeq, wait = panLater('farmtruckdo');
    panTimer(function () {
      if (q !== p.waitSeq) return;
      panSent.farmtruckdo = now();
      if (!send('farmtruckdo', data)) { p.busy = false; p.dirty = true; }
    }, wait);
    p.waitTimer = panTimer(function () {
      if (!p.busy) return;
      p.busy = false;
      panSay('السيرفر مردش، جرب تاني', true);
      truckList();
    }, wait + 9000);
    panSay('', false);
  }
  function kp(g, key, x, y, w, h, alpha) {
    var p = TKP[key];
    if (!p) return;
    apiece(g, ATK, p, x, y, w == null ? p[2] : w, h == null ? p[3] : h, alpha);
  }
  // زرار برسوماتهم (أخضر / رمادي / بنفسجي)، ولو gem جوهرة قبل النص؛ coin = عملة دهب.
  function kBtn(g, id, text, x, y, w, h, skin, on, gem, coin) {
    g.save();
    g.globalAlpha = on ? hov(id) : 0.6;
    if (okImg(ATK)) kp(g, on ? skin : 'BTN_GRAY', x, y, w, h);
    else { rr(g, x, y, w, h, 8); g.fillStyle = skin === 'BTN_PURPLE' ? '#AE5BC6' : skin === 'BTN_GRAY' ? '#969696' : '#439717'; g.fill(); }
    var icon = gem ? 'GEM' : coin ? 'COIN' : null, gw = icon ? h * 0.55 : 0, sz = h > 30 ? 16 : 14;
    var glow = skin === 'BTN_PURPLE' ? '#511050' : skin === 'BTN_GRAY' ? '#4B4B4B' : '#055905';
    if (icon) {
      var tw = Math.min(w - gw - 10, txtW(g, text, sz) + 4), P = TKP[icon], gh = gw, gww = P ? gh * P[2] / P[3] : gh, gx = x + (w - tw - gww - 4) / 2;
      if (okImg(ATK) && P) apiece(g, ATK, P, gx, y + (h - gh) / 2, gww, gh);
      txt(g, text, gx + gww + 2, y + Math.round((h - (sz + 4)) / 2) - 1, tw + 4, sz, '#fff', 'center', glow, 4);
    } else txt(g, text, x + 2, y + Math.round((h - (sz + 4)) / 2) - 1, w - 4, sz, '#fff', 'center', glow, 4);
    g.restore();
    if (on) phit(x, y, w, h, id);
  }
  function truckDraw(g) {
    var p = pan, t = truckNow();
    if (p.shop) { vshopDraw(g); return; }
    if (p.rank) { rankDraw(g); return; }
    if (p.book) { bookDraw(g); return; }
    truckArt();
    vsArt();
    if (okImg(ATK)) kp(g, 'HOUSE', 0, 0);
    else { rr(g, 0, 20, 803, 597, 14); g.fillStyle = '#F2C66A'; g.fill(); }
    phit(230, 0, 360, 50, 'drag');
    var title = !p.mine ? 'شاحنة ' + (t && t.ownerName ? clean(String(t.ownerName)) : 'صاحبك') : t && !t.built ? 'بيت طلبات السوق' : 'طلبات السوق';
    txt(g, title, 237, 4, 343, 30, 0xFFDB7F, 'center', 0x871E00, 7);
    g.save(); g.globalAlpha = hov('close'); kp(g, 'CLOSE', 748.5, 44.5); g.restore();
    phit(746, 42, 42, 42, 'close', 'اقفل');
    g.save(); g.globalAlpha = hov('khelp'); kp(g, 'HELP', 706.5, 48.5); g.restore();
    phit(702, 45, 34, 34, 'khelp', 'شرح');
    if (!t) tPara(g, p.failed ? (p.failText || 'مقدرناش نفتح الشاحنة. اقفل وافتح تاني.') : 'جاري فتح الشاحنة...', 150, 280, 500, 18, 0x6A3414);
    else if (p.mine && !t.built) truckBuild(g, t);
    else if (t.state !== 'active') truckAway(g, t);
    else truckActive(g, t);
    var n = panNote();
    if (n && t && p.mine && t.built && t.state === 'active') {
      rr(g, 58, 546, 464, 22, 11);
      g.fillStyle = 'rgba(40,16,4,0.78)';
      g.fill();
      txt(g, n, 62, 546, 456, 13, p.noteBad ? 0xFFB3A6 : 0xC9F7A1, 'center');
    } else if (n) tPara(g, n, 60, 586, 520, 13, p.noteBad ? 0xD01C09 : 0x2F6B0C);
    if (p.ov) truckOverlay(g);
  }
  // صف الكوبونات ونقط الطلبات (ShipOrderTreasureArea)
  function truckWallet(g, t, x, y) {
    var w = t.wallet || {}, row = [['OP', w.op | 0, 0], ['NEWCASH1', w.yellow | 0, 121], ['NEWCASH2', w.purple | 0, 253],
      ['NEWCASH3', (w.green | 0) + '/' + ((w.greenMax | 0) || 800), 385]];
    for (var i = 0; i < row.length; i++) {
      var r = row[i], bx = x + r[2], op = i === 0;
      kp(g, 'PILL', bx + (op ? 32.38 : 18.38), y + 7.48);
      kp(g, r[0], bx, op ? y : y + 2);
      txt(g, String(r[1]), bx + (op ? 42 : 29), y + 11.28, 70.5, 13, 0x4B1406, 'center');
    }
  }
  function truckBuild(g, t) {
    var p = pan, mats = t.mats || {}, need = (t.matNeed | 0) || 12, price = t.matPrice | 0, all = true;
    kp(g, 'HOUSE_ICON', 341, 58, 120, 120);
    tPara(g, 'ابني بيت طلبات السوق عشان الشاحنة تيجي مزرعتك كل يوم بطلبات جديدة. محتاج ' + need + ' من كل مادة.', 110, 182, 583, 15, 0x6A3414);
    for (var i = 0; i < 3; i++) {
      var y = 232 + i * 92, have = mats[TK_MATS[i]] | 0, left = Math.max(0, need - have);
      if (left > 0) all = false;
      rr(g, 120, y, 563, 82, 12);
      g.fillStyle = 'rgba(255,250,229,0.92)';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#B9803F';
      g.stroke();
      kp(g, 'MAT_' + TK_MATS[i].toUpperCase(), 596, y + 4, 74, 74);
      txt(g, TK_MAT_NAMES[i], 400, y + 10, 185, 18, 0x6A3414, 'right');
      txt(g, have + '/' + need, 400, y + 42, 185, 20, left > 0 ? 0xC0392B : 0x2F6B0C, 'right');
      if (left > 0) kBtn(g, 'kbuy_' + i, 'اشتري ' + left + ' بـ ' + n3(left * price), 140, y + 20, 240, 42, 'BTN_GREEN', !p.busy, false, true);
      else kp(g, 'ACCEPT', 236, y + 13);
    }
    kBtn(g, 'kbuild', p.busy && p.busyAct === 'build' ? '...' : 'ابني البيت', 300, 516, 200, 46, 'BTN_GREEN', all && !p.busy, false);
  }
  function truckAway(g, t) {
    var p = pan;
    if (!p.mine) { tPara(g, 'شاحنة صاحبك مش موجودة دلوقتي. تعالى بعدين.', 150, 260, 500, 18, 0x6A3414); return; }
    truckWallet(g, t, 94.7, 65.6);
    txt(g, 'الشاحنة راجعة بعد:', 251, 125, 300, 18, '#fff', 'center', 0x21483B, 4);
    txt(g, clock(truckLeft(t, tk.at)), 251, 156, 300, 32, 0xFEE369, 'center', 0x512800, 5);
    kp(g, 'TIMER_BG', 250.5, 218.5);
    tPara(g, 'الشاحنة الجاية جاية بصناديق جديدة', 290, 252, 223, 16, 0x053D51);
    var on = !p.busy;
    g.save();
    g.globalAlpha = on ? hov('kspeed') : 0.6;
    kp(g, 'SPEED_BTN', 256, 362);
    var P = TKP.GEM;
    if (P && okImg(ATK)) apiece(g, ATK, P, 300, 378, 32, 27);
    txt(g, 'رجّعها دلوقتي بـ ' + (t.speedCost | 0), 335, 375, 200, 18, '#fff', 'center', 0x063E65, 4);
    g.restore();
    if (on) phit(256, 362, 291, 59, 'kspeed');
    txt(g, 'شاحنات خلصتها: ' + (t.trucks | 0), 251, 440, 300, 15, 0x6A3414, 'center');
    vsBtn(g, 282.5, 480);
    rkBtn(g, 590, 62);
    bkBtn(g, 303.5, 530);
  }
  function truckActive(g, t) {
    var p = pan, cs = truckCrates(t), i;
    if (p.mine) truckWallet(g, t, 76.5, 68.5);
    else {
      var hl = t.helpsLeft | 0;
      txt(g, 'باقيلك ' + hl + ' مساعدة النهارده', 420, 70, 300, 15, '#fff', 'right', 0x512800, 4);
      for (i = 0; i < 15; i++) kp(g, i < hl ? 'ENERGY_ON' : 'ENERGY_OFF', 140 + (14 - i) * 18, 66, 16, 19);
    }
    kp(g, 'SHELF', 55.5, 103.5);
    for (i = 0; i < cs.length && i < 12; i++) truckCrateDraw(g, t, cs[i], i);
    var lt = p.mine ? truckLeft(t, tk.at) : truckLeft(t, tk.fat);
    txt(g, 'الشاحنة بتمشي بعد: ' + clock(lt), 528.5, 114, 205, 15, 0xFEE369, 'center', 0x512800, 4);
    if (p.mine && t.canDelay) kBtn(g, 'kdelay', 'مدّ 6 ساعات بـ ' + (t.delayCost | 0), 527.5, 138, 205, 33.5, 'BTN_GREEN', !p.busy, true);
    truckDetail(g, t);
    if (!p.mine) return;
    vsBtn(g, 345.8, 579.7);
    rkBtn(g, 590, 62);
    bkBtn(g, 144.5, 580.2);
    var rw = t.reward || {}, bx = 518.9, by = 445.5;
    kp(g, 'ALL_BG', bx, by);
    txt(g, 'لما تملا كل الصناديق', bx + 13.8, by + 2, 197, 14, '#fff', 'center', 0x813412, 3);
    txt(g, String(rw.op | 0), bx + 70, by + 52, 50, 22, 0x613129, 'center');
    kp(g, (rw.purple | 0) > 0 ? 'NEWCASH2' : 'NEWCASH1', bx + 141.95, by + 46.4, 30, 38);
    txt(g, String((rw.purple | 0) > 0 ? rw.purple | 0 : rw.yellow | 0), bx + 176, by + 52, 44, 22, 0x613129, 'center');
    var all = !!t.allFilled, can = all || truckAttention(), pulse = all ? 1 + 0.04 * Math.sin(now() / 180) : 1;
    g.save();
    g.translate(592.5 + 97.5, 580.2 + 22);
    g.scale(pulse, pulse);
    g.globalAlpha = can && !p.busy ? hov('kfinish') : 0.6;
    kp(g, can ? 'BTN_GREEN' : 'BTN_GRAY', -97.5, -22, 195, 44);
    kp(g, 'FINISH', -92.85, -22);
    txt(g, p.busy && p.busyAct === 'finish' ? '...' : 'خلّص', -13.6, -20, 103.67, 18, '#fff', 'center', 0x055905, 4);
    g.restore();
    if (can && !p.busy) phit(592.5, 580.2, 195, 44, 'kfinish', all ? 'كل الصناديق اتملت! خد الجايزة' : 'املا كل اللي تقدر عليه من المخزن');
    if (t.canDecline) {
      g.save(); g.globalAlpha = p.busy ? 0.6 : hov('ktrash'); kp(g, 'TRASH', 700.2, 557); g.restore();
      if (!p.busy) phit(700.2, 557, 52, 50, 'ktrash', 'ارفض الشاحنة');
    }
  }
  function truckCrateDraw(g, t, c, i) {
    var p = pan, col = 3 - i % 4, row = Math.floor(i / 4), cx = 93.5 + col * 98, cy = 123.28 + row * 133, idx = c.idx | 0;
    var box = p.mine ? (c.filled ? (c.by ? 4 : 3) : c.help ? 2 : 1) : (c.help ? (c.filled ? 4 : 2) : 5);
    var P = TKP['BOX' + box], sel = idx === p.sel;
    g.save();
    g.translate(cx, cy);
    if (P) {
      var bx = (100 - P[2]) / 2, by = 123 - P[3];
      if (sel) { g.save(); g.shadowColor = '#FFF36A'; g.shadowBlur = 14; kp(g, 'BOX' + box, bx, by); g.restore(); kp(g, 'SEL', 38, by - 15); }
      else kp(g, 'BOX' + box, bx, by);
      if (!c.filled && (box === 1 || box === 2)) {
        var ic = cropIcon(String(c.clip));
        if (ic) g.drawImage(ic, 13, 65, 35, 35);
        txt(g, String(c.num | 0), 4, 86, 52, 18, '#fff', 'right', 0x29431E, 4);
      }
      if (truckCan(c, t)) kp(g, 'ACCEPT', 25.6, 2.9);
    }
    g.restore();
    phit(cx + 4, cy + 4, 92, 119, 'kcrate_' + idx);
  }
  function truckDetail(g, t) {
    var p = pan, c = truckCrate(p.sel), x = 516.67, y = 177.49;
    kp(g, 'PAPER', x, y);
    if (!c) { tPara(g, 'دوس على صندوق تشوف هو عايز إيه', x + 20, y + 110, 188, 15, 0x6A3414); return; }
    kp(g, 'SUB_EXP', x + 116.5, y + 10);
    txt(g, ':' + n3(c.xp), x + 148.49, y + 12, 78, 19, 0x613129, 'left');
    kp(g, 'COIN', x + 118.32, y + 40, 28, 28);
    txt(g, ':' + n3(c.gold), x + 148.68, y + 43, 78, 19, 0x613129, 'left');
    kp(g, 'SUB_OP', x + 116.56, y + 68);
    txt(g, ':' + (c.op | 0), x + 148.82, y + 73, 78, 19, 0x613129, 'left');
    var ic = cropIcon(String(c.clip));
    if (ic) g.drawImage(ic, x + 26, y + 19.5, 75, 75);
    var enough = Number(c.have) >= Number(c.num);
    txt(g, n3(c.have) + '/' + n3(c.num), x + 24.5, y + 98, 79, 17, enough ? 0x2F6B0C : 0x9A0101, 'center');
    txt(g, cropName(String(c.clip)), x + 6, y + 120, 216, 13, 0x6A3414, 'center');
    if (c.filled) {
      txt(g, c.byName ? 'ملاه ' + clean(String(c.byName)) : 'اتملى ✓', x + 14, y + 150, 200, 16, 0x2F6B0C, 'center');
      return;
    }
    if (p.mine) {
      kBtn(g, 'kfill', p.busy && p.busyAct === 'fill' ? '...' : 'املا الصندوق', x + 29, y + 144, 171, 33, 'BTN_GREEN', enough && !p.busy, false);
      var used = t.helpUsed | 0, max = t.helpMax | 0;
      kBtn(g, 'kask', c.help ? 'طلبت مساعدة' : 'اطلب مساعدة (' + used + '/' + max + ')', x + 29, y + 181, 171, 33, 'BTN_GREEN',
        !c.help && used < max && !p.busy, false);
      kBtn(g, 'kgem', p.busy && p.busyAct === 'gem' ? '...' : 'املاه بـ ' + n3(c.gem), x + 29, y + 218, 171, 33, 'BTN_PURPLE', !p.busy, true);
    } else if (c.help) {
      kBtn(g, 'khfill', p.busy && p.busyAct === 'hfill' ? '...' : 'ساعد واملاه', x + 29, y + 160, 171, 36, 'BTN_GREEN',
        enough && !p.busy && (t.helpsLeft | 0) > 0, false);
      if (!enough) txt(g, 'محتاج ' + n3(c.num) + ' في مخزنك', x + 14, y + 205, 200, 13, 0x9A0101, 'center');
    } else txt(g, 'صاحبك مطلبش مساعدة في الصندوق ده', x + 6, y + 165, 216, 13, 0x6A3414, 'center');
  }
  function truckAsk(kind, text, cost, idx, extra, coin) { pan.ov = { kind: kind, text: text, cost: cost, idx: idx, extra: extra, coin: !!coin }; pan.dirty = true; }
  function truckOverlay(g) {
    var o = pan.ov, kind = o.kind, bw = kind === 'help' ? 560 : 420, bh = kind === 'help' ? 400 : kind === 'done' ? 280 : 200;
    var bx = Math.round((803 - bw) / 2), by = Math.round(40 + (580 - bh) / 2), sh = !!pan.shop;
    if (sh) rr(g, 8, 19, 787, 594, 14); else rr(g, 20, 40, 763, 577, 14);
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fill();
    phit(20, 40, 763, 577, 'kdim');
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowOffsetY = 4;
    g.shadowBlur = 10;
    rr(g, bx, by, bw, bh, 14);
    g.fillStyle = '#FFFAE5';
    g.fill();
    g.restore();
    rr(g, bx, by, bw, bh, 14);
    g.lineWidth = 4;
    g.strokeStyle = '#8B4A18';
    g.stroke();
    if (kind === 'done') {
      txt(g, 'خلّصت الشاحنة!', bx, by + 14, bw, 24, 0xFFDB7F, 'center', 0x871E00, 6);
      kp(g, 'FINISH', bx + (bw - 111) / 2, by + 50, 111, 66);
      var items = [];
      if (o.yellow > 0) items.push(['NEWCASH1', '+' + o.yellow]);
      if (o.purple > 0) items.push(['NEWCASH2', '+' + o.purple]);
      if (o.op > 0) items.push(['OP', '+' + o.op]);
      if (o.green > 0) items.push(['NEWCASH3', '+' + o.green]);
      var w = items.length * 110, x0 = bx + (bw - w) / 2;
      for (var i = 0; i < items.length; i++) {
        var X = x0 + (items.length - 1 - i) * 110;
        kp(g, items[i][0], X + 6, by + 136, 34, 40);
        txt(g, items[i][1], X + 42, by + 144, 66, 22, 0x2F6B0C, 'left');
      }
      txt(g, 'الشاحنة مشيت وراجعة بعد 6 ساعات', bx + 10, by + 190, bw - 20, 14, 0x6A3414, 'center');
      kBtn(g, 'kok', 'تمام', bx + (bw - 150) / 2, by + bh - 56, 150, 40, 'BTN_GREEN', true, false);
      return;
    }
    if (kind === 'bdone') {
      txt(g, 'خلّصت الصورة!', bx, by + 14, bw, 24, 0xFFDB7F, 'center', 0x871E00, 6);
      tPara(g, o.text, bx + 20, by + 62, bw - 40, 15, 0x612403);
      kBtn(g, 'kok', 'تمام', bx + (bw - 150) / 2, by + bh - 56, 150, 40, 'BTN_GREEN', true, false);
      return;
    }
    if (kind === 'help') {
      txt(g, 'شاحنة طلبات السوق', bx, by + 12, bw, 22, 0xFFDB7F, 'center', 0x871E00, 6);
      tPara(g, TK_HELP, bx + 22, by + 52, bw - 44, 13, 0x612403, 'right');
      kBtn(g, 'kok', 'فهمت', bx + (bw - 150) / 2, by + bh - 56, 150, 40, 'BTN_GREEN', true, false);
      return;
    }
    tPara(g, o.text, bx + 20, by + 30, bw - 40, 15, 0x612403);
    kBtn(g, 'kyes', o.cost > 0 ? 'أيوة ' + n3(o.cost) : 'أيوة', bx + bw / 2 + 15, by + bh - 60, 150, 42,
      o.coin ? 'BTN_GREEN' : o.cost > 0 ? 'BTN_PURPLE' : 'BTN_GREEN', true, o.cost > 0 && !o.coin, o.cost > 0 && o.coin);
    kBtn(g, 'kno', 'لأ', bx + bw / 2 - 165, by + bh - 60, 150, 42, 'BTN_GRAY', true, false);
  }
  function truckClick(id) {
    var p = pan, t = truckNow(), c;
    if (p.shop) { vshopClick(id); return; }
    if (p.rank) { rankClick(id); return; }
    if (p.book) { bookClick(id); return; }
    if (p.ov) {
      if (id === 'kok' || id === 'kno') { p.ov = null; return; }
      if (id === 'kyes') { var o = p.ov; p.ov = null; truckAct(o.kind, o.idx, o.extra); }
      return;
    }
    if (id === 'khelp') { p.ov = { kind: 'help' }; return; }
    if (id.indexOf('kcrate_') === 0) {
      var idx = parseInt(id.substr(7), 10) | 0;
      c = truckCrate(idx);
      // دوسة تانية على الصندوق المختار وهو يتملي = زرار ✓ بتاعهم
      if (c && t && idx === p.sel && truckCan(c, t) && !p.busy) { truckAct(p.mine ? 'fill' : 'hfill', idx); return; }
      p.sel = idx;
      return;
    }
    if (p.busy || !t) return;
    if (id === 'kshop' && p.mine) { vshopOpen(); return; }
    if (id === 'krank' && p.mine) { rankOpen(); return; }
    if (id === 'kbook' && p.mine) { bookOpen(); return; }
    if (id.indexOf('kbuy_') === 0) {
      var m = parseInt(id.substr(5), 10) | 0, left = Math.max(0, (t.matNeed | 0) - ((t.mats || {})[TK_MATS[m]] | 0));
      truckAsk('buymat', 'تشتري ' + left + ' ' + TK_MAT_NAMES[m] + ' بـ ' + n3(left * (t.matPrice | 0)) + ' ذهب؟', left * (t.matPrice | 0), -1,
        { mat: TK_MATS[m], n: left }, true);
      return;
    }
    if (id === 'kbuild') { truckAct('build', -1); return; }
    if (id === 'kspeed') { truckAsk('speed', 'ترجّع الشاحنة دلوقتي بـ ' + (t.speedCost | 0) + ' جوهرة؟', t.speedCost | 0, -1); return; }
    if (id === 'kdelay') { truckAsk('delay', 'تمدّ وقت الشاحنة 6 ساعات بـ ' + (t.delayCost | 0) + ' جوهرة؟ (مرة واحدة بس)', t.delayCost | 0, -1); return; }
    if (id === 'ktrash') { truckAsk('decline', 'ترفض الشاحنة دي؟ الجاية هتيجي بعد 6 ساعات.', 0, -1); return; }
    if (id === 'kfinish') {
      if (t.allFilled) truckAct('finish', -1);
      else truckAsk('finish', 'هنملا كل الصناديق اللي حاجتها في مخزنك، ولو كلهم اتملوا تاخد الجايزة.', 0, -1);
      return;
    }
    c = truckCrate(p.sel);
    if (!c) return;
    if (id === 'kfill') { truckAct('fill', p.sel); return; }
    if (id === 'kask') { truckAct('help', p.sel); return; }
    if (id === 'kgem') { truckAsk('gem', 'تملا صندوق ' + cropName(String(c.clip)) + ' بـ ' + n3(c.gem) + ' جوهرة؟', c.gem | 0, p.sel); return; }
    if (id === 'khfill') { truckAct('hfill', p.sel); return; }
  }

  // ---- متجر الكوبونات (migration 138، FarmTruckShop؛ زي الفلاش FarmTruckPanel وضع المتجر): ShipOrderShopPanelSkin بتاعهم (المظلة،
  // 5 تابات، الرف 3×2، الصفحات والبحث) جوه بانل الشاحنة، وشاشة شرا الكوبونات بالجواهر (ShipOrderBuyNewCashView). العربي من اليمين.
  // السيرفر: farmvshop {} → {shop}؛ farmvshopdo {act: buy, id, special} / {act: voucher, yellow, purple} → {ok, wallet, …}. الشجرة /
  // الحيوان / الآلة بتتحط في المزرعة زي السوق (الرد farmtreebuy / farmanimalbuy بيوصل معاه وبيحدّث المزرعة).
  var VSP = {"SHOP_BG":[0,0,787,594],"LB_BG":[0,596,666,416],"BUYV_BG":[668,596,584,363],"SHOP_CARD":[0,1014,202,193],"BUYV_ITEM":[204,1014,165,186],"AID_ORGANIC":[371,1014,80,80],"AID_SUPER":[453,1014,80,80],"AID_KETTLE":[535,1014,80,80],"AID_SUPERKETTLE":[617,1014,80,80],"V_YELLOW":[699,1014,75,75],"V_PURPLE":[776,1014,75,75],"PREV":[853,1014,31,68],"LB_ARROW":[886,1014,47,63],"LB_ROW1":[0,1209,602,53],"LB_ROW1_ME":[604,1209,602,53],"LB_ROW2":[0,1264,602,53],"LB_ROW2_ME":[604,1264,602,53],"LB_TAB_ON":[1208,1264,127,51],"LB_TAB_OP":[1337,1264,49,48],"LB_TAB":[0,1319,127,46],"LB_TAB_HL":[129,1319,127,46],"LB_STAR":[258,1319,36,38],"TAG":[296,1319,95,37],"TAG_HL":[393,1319,95,37],"TAG2":[490,1319,34,37],"LB_FRIENDS":[526,1319,31,37],"LB_WORLD":[559,1319,38,37],"PLUS":[599,1319,36,36],"MINUS":[637,1319,36,36],"TAG3":[675,1319,42,36],"TAG4":[719,1319,39,36],"TAG0":[760,1319,34,34],"TAG1":[796,1319,34,34],"LB_CH_BG":[832,1319,39,33],"BUYV_FIELD":[873,1319,76,31],"SEARCH":[951,1319,20,20],"LB_SAME":[973,1319,21,18],"LB_UP":[996,1319,19,18],"LB_DOWN":[1017,1319,19,18],"CASH_BG":[1038,1319,65,16]};
  var AVS = null, vQ = null;
  var VS_TABS = ['عرض النهارده', 'المساعدات', 'الشجر', 'الحيوانات', 'الآلات'];
  var VS_AID = { superFertilizer: 'AID_SUPER', fertilizer: 'AID_ORGANIC', kettle: 'AID_KETTLE', superkettle: 'AID_SUPERKETTLE' };
  var VQ = { x: 572, y: 28, w: 165, h: 32 }, BVX = 109.5, BVY = 134.5;
  function vsArt() { if (!AVS) AVS = loadImg('/assets/farm/farmtruck2.png?2'); }
  function vp(g, key, x, y, w, h, alpha) {
    var P = VSP[key];
    if (P) apiece(g, AVS, P, x, y, w == null ? P[2] : w, h == null ? P[3] : h, alpha);
  }
  // زرار المتجر بتاعهم (groupVoucherShop: BtnOperSkin 234 + gotoShopBtn)
  function vsBtn(g, x, y) {
    var on = !pan.busy;
    g.save();
    g.globalAlpha = on ? hov('kshop') : 0.6;
    kp(g, 'BTN_GREEN', x + 2.98, y + 2, 234, 40);
    kp(g, 'SHOP', x, y - 2, 48, 48);
    txt(g, 'متجر الكوبونات', x + 50.62, y + 7, 183.67, 16, '#fff', 'center', 0x055905, 4);
    g.restore();
    if (on) phit(x, y, 237, 44, 'kshop', 'اشتري شجر وحيوانات وآلات ومساعدات بالكوبونات');
  }
  function vshopOpen() {
    var p = pan;
    if (!p || p.kind !== 'truck' || !p.mine) return;
    vsArt();
    p.ov = null;
    p.shop = { data: null, tab: 0, pg: 0, q: '', loading: false, failed: '', seq: 0, busy: false, busyId: '', waitSeq: 0, bv: null };
    vshopList();
  }
  function vshopList() {
    var p = pan, s = p && p.shop;
    if (!s) return;
    var wait = panLater('farmvshop');
    s.loading = true;
    panSeq++;
    s.seq = panSeq;
    var q = panSeq;
    panTimer(function () {
      if (pan.shop !== s || q !== s.seq) return;
      panSent.farmvshop = now();
      if (!send('farmvshop', { seq: q })) { s.loading = false; s.failed = 'مقدرناش نفتح المتجر، جرب تاني'; p.dirty = true; }
    }, wait);
    panTimer(function () {
      if (pan.shop !== s || q !== s.seq || !s.loading) return;
      s.loading = false;
      if (!s.data) s.failed = 'السيرفر مردش، اقفل المتجر وافتحه تاني';
      p.dirty = true;
    }, wait + 8000);
  }
  function vsItem(id) {
    var a = pan && pan.shop && pan.shop.data ? pan.shop.data.items || [] : [];
    for (var i = 0; i < a.length; i++) if ((a[i].id | 0) === id) return a[i];
    return null;
  }
  function vsSpecial(id) {
    var a = pan && pan.shop && pan.shop.data ? pan.shop.data.special || [] : [];
    for (var i = 0; i < a.length; i++) if ((a[i].id | 0) === id) return a[i];
    return null;
  }
  function vsWallet(w) {
    if (!w) return;
    var s = pan && pan.kind === 'truck' ? pan.shop : null;
    if (s && s.data) s.data.wallet = w;
    if (tk.truck) { tk.truck.wallet = w; dirty = true; }
  }
  function vsErr(code, o) {
    if (code === 'NO_VOUCHER') return 'كوبوناتك مش كفاية';
    if (code === 'POINTS') return 'محتاج ' + n3(o.need) + ' نقطة طلبات (معاك ' + n3(o.op) + ')';
    if (code === 'SOLD_OUT') return 'خلصت الكمية دي';
    if (code === 'NOT_SPECIAL') return 'العرض ده خلص، بنحدّث المتجر';
    if (code === 'NOT_SOLD') return 'الحاجة دي مش متاحة دلوقتي';
    if (code === 'LOCKED') return o && o.need != null ? 'دي بتتفتح في المستوى ' + (o.need | 0) : truckErr(code, o);
    if (code === 'NOT_MY_FARM' || code === 'NOT_FARM') return 'لازم تكون جوه مزرعتك عشان تتحط فيها';
    if (code === 'LIMIT') return 'وصلت لأقصى عدد في المزرعة' + (o && o.max != null ? ' (' + n3(o.max) + ')' : '');
    if (code === 'NO_PLACE') return 'مفيش مكان فاضي في المزرعة. فضّي مكان وجرب تاني';
    if (/_OFF$/.test(code)) return 'دي لسه مقفولة';
    return truckErr(code, o);
  }
  handlers.farmvshop = function (o) {
    var p = pan, s = p && p.kind === 'truck' ? p.shop : null;
    if (!o || !s || o.seq == null || (o.seq | 0) !== s.seq) return;
    s.loading = false;
    p.dirty = true;
    if (o.shop) {
      s.data = o.shop;
      s.failed = '';
      vsWallet(o.shop.wallet);
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { vshopList(); return; }
    s.failed = vsErr(code, o);
  };
  handlers.farmvshopdo = function (o) {
    if (!o) return;
    if (o.wallet) vsWallet(o.wallet);
    var p = pan, s = p && p.kind === 'truck' ? p.shop : null;
    if (!s || !s.busy || o.seq == null || (o.seq | 0) !== s.waitSeq) return;
    clearTimeout(s.waitTimer);
    s.busy = false;
    s.busyId = '';
    p.dirty = true;
    if (o.ok === true) {
      if (o.act === 'voucher') {
        s.bv = null;
        panSay('اشتريت الكوبونات! (−' + n3(o.cost) + ' جوهرة)', false);
        return;
      }
      var it = vsItem(o.id | 0), name = it ? String(it.name) : String(o.name || '');
      if (it && (o.left | 0) >= 0 && o.left != null) {
        it.left = o.left | 0;
        if (it.left === 0) s.data.items = s.data.items.filter(function (x) { return x !== it; });
      }
      var sp = o.special ? vsSpecial(o.id | 0) : null;
      if (sp) sp.done = true;
      if (o.kind === 'aid') panSay('اتضاف ' + n3(o.uses) + ' مرة لـ ' + name + '!', false);
      else panSay('اشتريت ' + name + '! اتحطت في مزرعتك، وتقدر تحركها بأداة التحريك' + ((o.xp | 0) > 0 ? ' (+' + n3(o.xp) + ' خبرة)' : ''), false);
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    panSay(vsErr(code, o), true);
    if (code === 'NOT_SPECIAL' || code === 'NOT_SOLD' || code === 'SOLD_OUT' || code === 'NO_VOUCHER' || code === 'POINTS') vshopList();
  };
  function vsAct(data) {
    var p = pan, s = p && p.shop;
    if (!s || s.busy) return;
    s.busy = true;
    panSeq++;
    s.waitSeq = panSeq;
    data.seq = panSeq;
    var q = panSeq, wait = panLater('farmvshopdo');
    panTimer(function () {
      if (pan.shop !== s || q !== s.waitSeq) return;
      panSent.farmvshopdo = now();
      if (!send('farmvshopdo', data)) { s.busy = false; s.busyId = ''; p.dirty = true; }
    }, wait);
    s.waitTimer = panTimer(function () {
      if (pan.shop !== s || !s.busy || q !== s.waitSeq) return;
      s.busy = false;
      s.busyId = '';
      panSay('السيرفر مردش، جرب تاني', true);
      vshopList();
    }, wait + 9000);
    panSay('', false);
  }
  function vsMatch(it, words) {
    var hay = fold(String(it.name) + ' ' + String(it.clip) + ' ' + String(it.clip).replace(/^ff[tm]?_/, ''));
    for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) return false;
    return true;
  }
  // اللي باين: عرض النهارده، أو التاب، أو نتيجة البحث (في كل التابات).
  function vsItems(s) {
    var d = s.data, out = [], i, it;
    if (!d) return out;
    var words = queryWords(s.q);
    if (s.tab === 0 && !words.length) {
      var sp = d.special || [];
      for (i = 0; i < sp.length; i++) { it = vsItem(sp[i].id | 0); if (it) out.push({ it: it, sp: sp[i] }); }
      return out;
    }
    var all = d.items || [];
    for (i = 0; i < all.length; i++) {
      it = all[i];
      if (words.length ? vsMatch(it, words) : (it.tab | 0) === s.tab) out.push({ it: it, sp: null });
    }
    return out;
  }
  function vsPrice(y, p, g) {
    var a = [];
    if (y) a.push(y + ' أصفر');
    if (p) a.push(p + ' بنفسجي');
    if (g) a.push(g + ' أخضر');
    return a.join(' + ');
  }
  function vshopDraw(g) {
    var p = pan, s = p.shop, d = s.data, w = d ? d.wallet || {} : (tk.truck && tk.truck.wallet) || {}, i;
    vsArt();
    if (okImg(AVS)) vp(g, 'SHOP_BG', 8, 19);
    else { rr(g, 8, 79, 787, 534, 14); g.fillStyle = '#7A3A12'; g.fill(); }
    phit(200, 0, 360, 24, 'drag');
    truckWallet(g, { wallet: w }, 30, 24);
    kBtn(g, 'vbv', '+', 524, 30, 40, 32, 'BTN_GREEN', !s.busy && !!d, false);
    if (!s.busy && d) phit(524, 30, 40, 32, 'vbv', 'اشتري كوبونات بالجواهر');
    vsSearchDraw(g);
    g.save(); g.globalAlpha = hov('vclose'); kp(g, 'CLOSE', 746, 21.4); g.restore();
    phit(744, 19, 42, 42, 'vclose', 'ارجع للشاحنة');
    for (i = 0; i < 5; i++) {
      var tx = 158.5 + (4 - i) * 98, on = !s.q && s.tab === i, P = VSP['TAG' + i];
      vp(g, on ? 'TAG_HL' : 'TAG', tx, 94.2);
      if (P) vp(g, 'TAG' + i, tx + (95 - P[2]) / 2, 97.2);
      phit(tx, 91, 95, 40, 'vtab_' + i, VS_TABS[i]);
    }
    if (!d) {
      tPara(g, s.failed || 'جاري فتح المتجر...', 150, 320, 500, 18, 0xFFF4D9);
      return;
    }
    var list = vsItems(s), pages = Math.max(1, Math.ceil(list.length / 6));
    if (s.pg >= pages) s.pg = pages - 1;
    if (!list.length) tPara(g, s.q ? 'مفيش حاجة بالاسم ده' : s.tab === 0 ? 'مفيش عروض النهارده' : 'مفيش حاجة هنا دلوقتي', 150, 330, 500, 18, 0xFFF4D9);
    for (var k = 0; k < 6; k++) {
      var e = list[s.pg * 6 + k];
      if (!e) break;
      vsCard(g, e.it, e.sp, w, 96.5 + (2 - k % 3) * 212, 167.2 + Math.floor(k / 3) * 203);
    }
    if (pages > 1) {
      var nOn = s.pg < pages - 1, pOn = s.pg > 0;
      g.save(); g.globalAlpha = nOn ? hov('vnext') : 0.35; vp(g, 'PREV', 51.7, 319); g.restore();
      if (nOn) phit(44, 312, 46, 82, 'vnext', 'الصفحة الجاية');
      g.save(); g.globalAlpha = pOn ? hov('vprev') : 0.35; g.translate(769, 319); g.scale(-1, 1); vp(g, 'PREV', 0, 0); g.restore();
      if (pOn) phit(731, 312, 46, 82, 'vprev', 'الصفحة اللي فاتت');
    }
    txt(g, 'صفحة ' + (s.pg + 1) + '/' + pages, 302, 588, 200, 17, '#fff', 'center', 0x592612, 4);
    var n = panNote();
    if (n) {
      rr(g, 100, 564, 603, 22, 11);
      g.fillStyle = 'rgba(40,16,4,0.78)';
      g.fill();
      txt(g, n, 104, 564, 595, 13, p.noteBad ? 0xFFB3A6 : 0xC9F7A1, 'center');
    }
    if (p.ov) truckOverlay(g);
    if (s.bv) vsBuyDraw(g);
  }
  function vsCard(g, it, sp, w, cx, cy) {
    var s = pan.shop, d = s.data, id = it.id | 0, lvl = it.lvl | 0, pl = it.pl | 0;
    var y = sp ? 0 : it.y | 0, pu = sp ? 0 : it.p | 0, gr = sp ? sp.g | 0 : it.g | 0;
    var lock = lvl > (d.level | 0), pts = pl > 0 && (w.op | 0) < pl, done = !!(sp && sp.done);
    vp(g, 'SHOP_CARD', cx, cy);
    txt(g, String(it.name), cx + 10, cy + 8, 182, 14, 0x653232, 'center');
    if (it.kind === 'aid') {
      vp(g, VS_AID[String(it.clip)] || 'AID_ORGANIC', cx + 16, cy + 47.5, 75, 75);
      txt(g, '×' + n3(it.uses), cx + 16, cy + 102, 75, 15, '#fff', 'center', 0x29431E, 4);
    } else {
      var ic = cropIcon(String(it.clip));
      if (ic) g.drawImage(ic, cx + 16, cy + 47.5, 75, 75);
      else { g.beginPath(); g.arc(cx + 53.5, cy + 85, 30, 0, Math.PI * 2); g.fillStyle = 'rgba(228,207,170,0.5)'; g.fill(); }
    }
    var rows = [['NEWCASH1', y, w.yellow | 0], ['NEWCASH2', pu, w.purple | 0], ['NEWCASH3', gr, w.green | 0]], r = 0;
    for (var i = 0; i < 3; i++) {
      if (!rows[i][1]) continue;
      var ry = cy + 33.5 + r * 30;
      vp(g, 'CASH_BG', cx + 122, ry + 6);
      kp(g, rows[i][0], cx + 111, ry, 21.7, 27.3);
      txt(g, n3(rows[i][1]), cx + 128.5, ry + 5, 54, 13, rows[i][2] < rows[i][1] ? 0xD50000 : 0x653232, 'right');
      r++;
    }
    var line = lock ? 'بتتفتح في المستوى ' + lvl : pts ? 'محتاجة ' + n3(pl) + ' نقطة طلبات' : done ? 'اشتريتها النهارده' : sp ? 'عرض النهارده بالأخضر بس'
      : (it.left | 0) > 0 ? 'فاضل ' + n3(it.left) + ' بس' : '';
    if (line) txt(g, line, cx + 11.5, cy + 128, 179, 11, lock || pts ? 0xD50000 : 0x2F6B0C, 'center');
    var bid = (sp ? 'vsp_' : 'vbuy_') + id;
    kBtn(g, bid, s.busy && s.busyId === bid ? '...' : done ? 'خلاص' : 'اشتري', cx + 58, cy + 154, 86, 30, 'BTN_GREEN', !s.busy && !lock && !pts && !done, false);
  }
  // شاشة شرا الكوبونات بالجواهر (ShipOrderBuyNewCashView): الأصفر على اليمين.
  function vsBuyDraw(g) {
    var s = pan.shop, b = s.bv, d = s.data, rc = d && d.rc || { yellow: 1, purple: 5 }, w = d ? d.wallet || {} : {}, x = BVX, y = BVY, i;
    rr(g, 8, 19, 787, 594, 14);
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fill();
    phit(0, 0, 803, 632, 'vbvdim');
    vp(g, 'BUYV_BG', x, y);
    g.save(); g.globalAlpha = hov('vbvclose'); kp(g, 'CLOSE', x + 552.3, y - 2.2); g.restore();
    phit(x + 548, y - 6, 45, 45, 'vbvclose', 'اقفل');
    var cash = [['NEWCASH1', w.yellow | 0, 12], ['NEWCASH2', w.purple | 0, 124]];
    for (i = 0; i < 2; i++) {
      var cx = x + cash[i][2], cy = y + 8.5;
      kp(g, 'PILL', cx + 18.38, cy + 7.48);
      kp(g, cash[i][0], cx, cy + 2);
      txt(g, n3(cash[i][1]), cx + 29, cy + 11.28, 70.5, 13, 0x4B1406, 'center');
    }
    txt(g, 'اشتري كوبونات بالجواهر', x + 54, y + 58, 476, 19, '#fff', 'center', 0x1A437D, 4);
    var items = [['y', 'V_YELLOW', rc.yellow | 0, 'الأصفر'], ['p', 'V_PURPLE', rc.purple | 0, 'البنفسجي']], total = 0;
    for (i = 0; i < 2; i++) {
      var ix = x + (i === 0 ? 334.5 : 84.5), iy = y + 107, k = items[i][0], q = b[k] | 0;
      total += q * items[i][2];
      vp(g, 'BUYV_ITEM', ix, iy);
      vp(g, items[i][1], ix + 45, iy + 13);
      txt(g, items[i][3] + ' بـ ' + items[i][2] + ' جوهرة', ix + 5, iy + 98, 155, 12, 0x431A12, 'center');
      vp(g, 'BUYV_FIELD', ix + 44.5, iy + 128);
      txt(g, String(q), ix + 47, iy + 131, 70, 15, 0x824A1E, 'center');
      g.save(); g.globalAlpha = q > 0 ? hov('vbvm_' + k) : 0.45; vp(g, 'MINUS', ix + 7, iy + 127); g.restore();
      if (q > 0) phit(ix + 3, iy + 123, 44, 44, 'vbvm_' + k);
      g.save(); g.globalAlpha = q < 999 ? hov('vbvp_' + k) : 0.45; vp(g, 'PLUS', ix + 124, iy + 125); g.restore();
      if (q < 999) phit(ix + 120, iy + 121, 44, 44, 'vbvp_' + k);
    }
    kBtn(g, 'vbvbuy', s.busy ? '...' : total > 0 ? 'اشتري بـ ' + n3(total) : 'اختار العدد', x + 194.5, y + 304.5, 195, 43, 'BTN_GREEN',
      total > 0 && !s.busy, total > 0);
  }
  function vsStep(q, up) {
    var step = up ? (q < 10 ? 1 : q < 50 ? 5 : 10) : (q <= 10 ? 1 : q <= 50 ? 5 : 10);
    return Math.max(0, Math.min(999, up ? q + step : q - step));
  }
  function vshopClick(id) {
    var p = pan, s = p.shop, i;
    if (p.ov) {
      if (id === 'kok' || id === 'kno') { p.ov = null; return; }
      if (id === 'kyes') {
        var o = p.ov;
        p.ov = null;
        if (o.kind === 'vbuy') { s.busyId = o.extra.bid; vsAct({ act: 'buy', id: o.idx, special: o.extra.special ? 1 : 0 }); }
      }
      return;
    }
    if (s.bv) {
      var b = s.bv, k;
      if (id === 'vbvclose') { s.bv = null; return; }
      if (id.indexOf('vbvm_') === 0) { k = id.substr(5); b[k] = vsStep(b[k] | 0, false); return; }
      if (id.indexOf('vbvp_') === 0) { k = id.substr(5); b[k] = vsStep(b[k] | 0, true); return; }
      if (id === 'vbvbuy' && !s.busy && (b.y | 0) + (b.p | 0) > 0) vsAct({ act: 'voucher', yellow: b.y | 0, purple: b.p | 0 });
      return;
    }
    if (id === 'vclose') { p.shop = null; vsSearchHide(); truckList(); return; }
    if (id === 'vbv') { s.bv = { y: 0, p: 0 }; return; }
    if (id === 'vsbox') { var qe = vsSearchEl(); vsSearchPlace(); qe.focus(); return; }
    if (id === 'vsclear') { s.q = ''; s.pg = 0; if (vQ) vQ.value = ''; return; }
    if (id.indexOf('vtab_') === 0) { s.tab = parseInt(id.substr(5), 10) | 0; s.pg = 0; s.q = ''; if (vQ) vQ.value = ''; return; }
    if (id === 'vnext') { s.pg++; return; }
    if (id === 'vprev') { s.pg = Math.max(0, s.pg - 1); return; }
    if (s.busy || !s.data) return;
    var sp = id.indexOf('vsp_') === 0;
    if (!sp && id.indexOf('vbuy_') !== 0) return;
    var iid = parseInt(id.substr(sp ? 4 : 5), 10) | 0, it = vsItem(iid), w = s.data.wallet || {}, spo = sp ? vsSpecial(iid) : null;
    if (!it || sp && !spo) return;
    var y = sp ? 0 : it.y | 0, pu = sp ? 0 : it.p | 0, gr = sp ? spo.g | 0 : it.g | 0;
    var my = Math.max(0, y - (w.yellow | 0)), mp = Math.max(0, pu - (w.purple | 0));
    if (gr > (w.green | 0)) {
      panSay('محتاج ' + gr + ' كوبون أخضر (معاك ' + (w.green | 0) + '). الأخضر بييجي من ملي صناديق الشاحنة', true);
      return;
    }
    if (my > 0 || mp > 0) {
      s.bv = { y: my, p: mp };
      panSay('كوبوناتك مش كفاية، اشتري الناقص بالجواهر', true);
      return;
    }
    truckAsk('vbuy', 'تشتري ' + it.name + ' بـ ' + vsPrice(y, pu, gr) + '؟' + (it.kind === 'aid' ? ' (' + n3(it.uses) + ' مرة)'
      : ' هتتحط في مزرعتك على طول.'), 0, iid, { special: sp, bid: id });
  }
  // البحث: input حقيقي فوق الصندوق المرسوم (زي بحث البذور).
  function vsSearchEl() {
    if (vQ) return vQ;
    vQ = document.createElement('input');
    vQ.type = 'text';
    vQ.maxLength = 24;
    vQ.dir = 'rtl';
    vQ.autocomplete = 'off';
    vQ.spellcheck = false;
    vQ.style.cssText = 'position:fixed;display:none;z-index:31;border:0;outline:0;background:transparent;color:#793A10;' +
      'font-weight:bold;text-align:right;padding:0;margin:0;pointer-events:auto;font-family:' + FONT + ';';
    vQ.addEventListener('input', function () {
      var s = pan && pan.kind === 'truck' ? pan.shop : null;
      if (s) { s.q = vQ.value; s.pg = 0; pan.dirty = true; }
    });
    ['keydown', 'keyup', 'keypress'].forEach(function (n) { vQ.addEventListener(n, function (e) { e.stopPropagation(); }); });
    vQ.addEventListener('focus', function () { if (pan) pan.dirty = true; });
    vQ.addEventListener('blur', function () { if (pan) pan.dirty = true; });
    document.body.appendChild(vQ);
    return vQ;
  }
  function vsSearchHide() {
    if (vQ && vQ.style.display !== 'none') {
      if (document.activeElement === vQ) vQ.blur();
      vQ.style.display = 'none';
    }
  }
  function vsSearchPlace() {
    var p = pan, s = p && p.kind === 'truck' ? p.shop : null, q = p && p.rect;
    if (!s || !q || s.bv || p.ov || num(17) > 0) {
      vsSearchHide();
      if (vQ && !s && vQ.value !== '') vQ.value = '';
      return;
    }
    var el = vsSearchEl(), u = q.u;
    var left = Math.round(q.x + (VQ.x + 30) * u), top = Math.round(q.y + (VQ.y + 5) * u);
    var w = Math.round((VQ.w - 62) * u), h = Math.round((VQ.h - 10) * u), fs = Math.max(11, Math.round(14 * u));
    var css = left + ',' + top + ',' + w + ',' + h + ',' + fs;
    if (el.dataset.k !== css) {
      el.dataset.k = css;
      el.style.left = left + 'px';
      el.style.top = top + 'px';
      el.style.width = w + 'px';
      el.style.height = h + 'px';
      el.style.fontSize = fs + 'px';
      el.style.lineHeight = h + 'px';
    }
    if (el.style.display === 'none') {
      el.style.display = '';
      el.value = s.q || '';
    }
  }
  function vsSearchDraw(g) {
    var s = pan.shop, x = VQ.x, y = VQ.y, w = VQ.w, h = VQ.h, focused = vQ && document.activeElement === vQ;
    g.save();
    rr(g, x, y, w, h, h / 2);
    g.fillStyle = vgrad(g, y, h, 0xFFFFFF, 0xFFFAEC);
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = hex(WOOD_DARK);
    g.stroke();
    g.lineCap = 'round';
    g.lineWidth = 2.5;
    g.strokeStyle = hex(BROWN);
    g.beginPath();
    g.arc(x + w - 20, y + h / 2 - 2, 6.5, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(x + w - 24.5, y + h / 2 + 2.5);
    g.lineTo(x + w - 29, y + h / 2 + 7);
    g.stroke();
    if (!s.q && !focused) txt(g, 'ابحث...', x + 30, y + 6, w - 62, 14, 0xA6966C, 'right');
    if (s.q) {
      g.beginPath();
      g.arc(x + 18, y + h / 2, 10, 0, Math.PI * 2);
      g.fillStyle = 'rgba(121,58,16,0.85)';
      g.fill();
      g.strokeStyle = '#fff';
      g.beginPath();
      g.moveTo(x + 14, y + h / 2 - 4); g.lineTo(x + 22, y + h / 2 + 4);
      g.moveTo(x + 22, y + h / 2 - 4); g.lineTo(x + 14, y + h / 2 + 4);
      g.stroke();
      phit(x + 6, y + 5, 24, h - 10, 'vsclear', 'امسح');
    }
    g.restore();
    phit(x, y, w, h, 'vsbox');
  }

  // ---- المتصدرين (migration 139، FarmTruckRank؛ زي الفلاش FarmTruckPanel وضع المتصدرين): ShipOrderLeaderboardsView بتاعهم جوه بيت
  // الشاحنة: تاب صحابي (المستوى وزرار «زيارة» = farmvisit زي البروفايل) وتاب الدنيا (أعلى 100، والسهم = التغيير من أول النهارده)،
  // 6 في الصفحة وصفّي أنا تحت. الصفوف معكوسة للعربي (الخلفية مقلوبة). السيرفر: farmtrank {} → {rank: {friends, world, me, top}}.
  // نتيجة farmvisit بيمسكها profpage.js (رسالة الغلط)، فالبانل بيتقفل على طول.
  var RK_ROW_X = 100.5, RK_ROW_Y = 184.2;
  function rkBtn(g, x, y) {
    var on = !pan.busy;
    g.save();
    g.globalAlpha = on ? hov('krank') : 0.6;
    kp(g, 'BTN_PURPLE', x, y, 112, 36);
    vp(g, 'LB_TAB_OP', x + 2, y + 1, 34, 34);
    txt(g, 'المتصدرين', x + 34, y + 7, 76, 15, '#fff', 'center', 0x511050, 4);
    g.restore();
    if (on) phit(x, y, 112, 36, 'krank', 'ترتيب صحابك والدنيا بنقط الطلبات');
  }
  function rankOpen() {
    var p = pan;
    if (!p || p.kind !== 'truck' || !p.mine) return;
    vsArt();
    p.ov = null;
    p.rank = { data: null, tab: 0, pg: 0, loading: false, failed: '', seq: 0 };
    rankList();
  }
  function rankList() {
    var p = pan, r = p && p.rank;
    if (!r) return;
    var wait = panLater('farmtrank');
    r.loading = true;
    panSeq++;
    r.seq = panSeq;
    var q = panSeq;
    panTimer(function () {
      if (pan.rank !== r || q !== r.seq) return;
      panSent.farmtrank = now();
      if (!send('farmtrank', { seq: q })) { r.loading = false; r.failed = 'مقدرناش نفتح المتصدرين، جرب تاني'; p.dirty = true; }
    }, wait);
    panTimer(function () {
      if (pan.rank !== r || q !== r.seq || !r.loading) return;
      r.loading = false;
      if (!r.data) r.failed = 'السيرفر مردش، اقفل وافتح تاني';
      p.dirty = true;
    }, wait + 8000);
  }
  handlers.farmtrank = function (o) {
    var p = pan, r = p && p.kind === 'truck' ? p.rank : null;
    if (!o || !r || o.seq == null || (o.seq | 0) !== r.seq) return;
    r.loading = false;
    p.dirty = true;
    if (o.rank) { r.data = o.rank; r.failed = ''; return; }
    var code = failCode(o) || 'SYSTEM_ERROR';
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { rankList(); return; }
    r.failed = truckErr(code, o);
  };
  function rankRows(r) {
    var d = r.data;
    if (!d) return [];
    return (r.tab === 0 ? d.friends : d.world) || [];
  }
  function rankDraw(g) {
    var p = pan, r = p.rank, d = r.data, i;
    vsArt();
    if (okImg(ATK)) kp(g, 'HOUSE', 0, 0);
    else { rr(g, 0, 20, 803, 597, 14); g.fillStyle = '#F2C66A'; g.fill(); }
    phit(230, 0, 360, 50, 'drag');
    txt(g, 'المتصدرين', 237, 4, 343, 30, 0xFAF357, 'center', 0x65280D, 7);
    g.save(); g.globalAlpha = hov('rclose'); kp(g, 'CLOSE', 748.5, 44.5); g.restore();
    phit(746, 42, 42, 42, 'rclose', 'ارجع للشاحنة');
    vp(g, 'LB_BG', 68.5, 123.5);
    // التابات: صحابي على اليمين، الدنيا على الشمال (العربي من اليمين)
    var tabs = [[0, 204.8, 'LB_FRIENDS', 'صحابي'], [1, 71.8, 'LB_WORLD', 'كل اللاعبين']];
    for (i = 0; i < 2; i++) {
      var t = tabs[i], tx = t[1], on = r.tab === t[0], P = VSP[t[2]];
      g.save();
      g.globalAlpha = on ? 1 : hov('rtab_' + t[0]);
      if (on) vp(g, 'LB_TAB_ON', tx + 8, 72.7);
      else vp(g, 'LB_TAB', tx + 8, 77.7);
      vp(g, 'LB_TAB_OP', tx, 72.7, 46, 46);
      if (P) vp(g, t[2], tx + (135 - P[2]) / 2 + 6, 83.7);
      g.restore();
      phit(tx, 72.7, 135, 51, 'rtab_' + t[0], t[3]);
    }
    txt(g, r.tab === 0 ? 'ترتيب صحابك بنقط الطلبات' : 'أعلى ' + ((d && d.top) || 100) + ' لاعب في نقط الطلبات', 101.5, 130, 600, 18, '#fff', 'center',
      0x3C0D04, 3);
    if (r.tab === 1) txt(g, 'السهم = طلعت ولا نزلت من أول النهارده', 101.5, 157, 600, 15, 0x481B07, 'center');
    if (!d) {
      tPara(g, r.failed || 'جاري تحميل الترتيب...', 150, 300, 500, 18, 0x6A3414);
      return;
    }
    var rows = rankRows(r), pages = Math.max(1, Math.ceil(rows.length / 6));
    if (r.pg >= pages) r.pg = pages - 1;
    if (!rows.length) tPara(g, r.tab === 0 ? 'مفيش صحاب عندهم مزرعة لسه' : 'لسه محدش جاب نقط طلبات', 150, 320, 500, 17, 0x6A3414);
    for (i = 0; i < 6; i++) {
      var row = rows[r.pg * 6 + i];
      if (!row) break;
      rankRow(g, row, RK_ROW_X, RK_ROW_Y + i * 54, !!row.me || (r.tab === 1 && d.me && Number(row.id) === Number(d.me.id)));
    }
    // الصفحات: سهم لفوق (اللي فاتت) وسهم لتحت (الجاية) زيهم
    var upOn = r.pg > 0, dnOn = r.pg < pages - 1;
    g.save(); g.globalAlpha = upOn ? hov('rprev') : 0.35; g.translate(249.4, 539.1); g.rotate(-Math.PI / 2); vp(g, 'LB_ARROW', 0, 0, 32.9, 44.1); g.restore();
    if (upOn) phit(245, 502, 52, 41, 'rprev', 'الصفحة اللي فاتت');
    g.save(); g.globalAlpha = dnOn ? hov('rnext') : 0.35; g.translate(544.7, 506.2); g.rotate(Math.PI / 2); vp(g, 'LB_ARROW', 0, 0, 32.9, 44.1); g.restore();
    if (dnOn) phit(496, 502, 52, 41, 'rnext', 'الصفحة الجاية');
    txt(g, 'صفحة ' + (r.pg + 1) + '/' + pages, 301.5, 512, 200, 14, 0x793A1F, 'center');
    // صفّي أنا تحت
    var me = d.me || {};
    if (r.tab === 0) rankRow(g, { id: me.id, name: me.name, lv: me.lv, op: me.op, rank: me.friendRank, me: true }, 100.5, 552.9, true);
    else rankRow(g, { id: me.id, name: me.name, op: me.op, rank: me.rank, ch: me.ch, isNew: me.isNew, me: true }, 99.5, 553.4, true);
    var n = panNote();
    if (n) tPara(g, n, 100, 610, 603, 12, p.noteBad ? 0xD01C09 : 0x2F6B0C);
  }
  // صف (602×53) معكوس: الترتيب يمين، وبعده المستوى / السهم، الاسم، النقط، و«زيارة» على الشمال.
  function rankRow(g, row, x, y, mine) {
    var r = pan.rank, world = r.tab === 1, key = world ? (mine ? 'LB_ROW2_ME' : 'LB_ROW2') : (mine ? 'LB_ROW1_ME' : 'LB_ROW1');
    g.save();
    g.translate(x + 602, y);
    g.scale(-1, 1);
    vp(g, key, 0, 0);
    g.restore();
    txt(g, (row.rank | 0) > 0 ? String(row.rank | 0) : '-', x + 524, y + 12, 67, 21, 0x703A18, 'center', '#fff', 3);
    if (world) {
      vp(g, 'LB_CH_BG', x + 482, y + 10);
      var ch = row.ch | 0;
      if (row.isNew) vp(g, 'LB_UP', x + 494, y + 1);
      else if (ch === 0) vp(g, 'LB_SAME', x + 491, y + 17.5);
      else {
        vp(g, ch > 0 ? 'LB_UP' : 'LB_DOWN', x + 494, ch > 0 ? y + 1 : y + 35);
        txt(g, String(Math.abs(ch)), x + 484, y + 17, 38, 14, 0x6F2119, 'center', '#fff', 3);
      }
      txt(g, clean(String(row.name || '')), x + 211, y + 12, 255, 17, 0x6F2119, 'right');
      vp(g, 'LB_TAB_OP', x + 167, y + 12, 27, 27);
      txt(g, n3(row.op), x + 46, y + 14, 123, 17, 0x471510, 'center');
      return;
    }
    vp(g, 'LB_STAR', x + 485, y + 6);
    txt(g, String(row.lv | 0), x + 487, y + 16, 38, 14, 0x704203, 'center', '#fff', 3);
    txt(g, clean(String(row.name || '')), x + 274, y + 12, 199, 17, 0x6F2119, 'right');
    vp(g, 'LB_TAB_OP', x + 233, y + 10, 27, 27);
    txt(g, n3(row.op), x + 114, y + 11, 121, 17, 0x471510, 'center');
    if (!mine) kBtn(g, 'rvisit_' + row.id, 'زيارة', x + 12, y + 11, 85, 30, 'BTN_GREEN', true, false);
  }
  function rankClick(id) {
    var p = pan, r = p.rank;
    if (id === 'rclose') { p.rank = null; truckList(); return; }
    if (id.indexOf('rtab_') === 0) { r.tab = parseInt(id.substr(5), 10) | 0; r.pg = 0; return; }
    if (id === 'rprev') { r.pg = Math.max(0, r.pg - 1); return; }
    if (id === 'rnext') { r.pg++; return; }
    if (id.indexOf('rvisit_') === 0) {
      var who = id.substr(7);
      if (!/^[1-9]\d{0,18}$/.test(who)) return;
      if (send('farmvisit', { avatarID: who })) panelClose();
      else panSay('مقدرناش نروح المزرعة، جرب تاني', true);
    }
  }

  // ---- كتاب الصور (migration 140، FarmTruckBook؛ زي الفلاش FarmTruckPanel وضع الكتاب): «ذكرياتي» بتاعهم (ShipOrderViewTab2) جوه
  // بيت الشاحنة: الصورة اللي شغال فيها، الحتت اللي لسه رمادي ودوسة عليها = تفتحها بالدهب + الكوبون، «خد الجايزة» لما تكمل؛ والألبوم
  // (ShipOrderPicBookView: 4 صور في الصفحة، اللي خلصت ملونة وتتكبر بدوسة) والشرح. الصور ورسومات الكتاب من fs:
  // /static/farmhud/book/ (<no>/<k>.png و <k>g.png، a<no>.png / a<no>s.png / a<no>sg.png، ui1.png).
  // السيرفر: farmtbook {} → {book}؛ farmtbookdo {act: buy, no, area} / {act: claim, no} → {ok, …, book}.
  var BKP = {"BINDER":[0,0,749,491],"HELP":[751,0,709,441],"FRAME":[0,493,663,418],"SOON":[665,493,623,355],"TAPE":[0,913,295,199],"TAG":[297,913,80,81],"BOOK":[379,913,67,78],"TAPE2":[448,913,708,55],"GIFT":[1158,913,53,53],"CLOSE":[1213,913,46,46]};
  var BK_AIDS = { superFertilizer: 'سماد خارق', superkettle: 'رشاشة خارقة', fertilizer: 'سماد عضوي', kettle: 'رشاشة' };
  var BK_HELP = ['املا صناديق الشاحنة وخد كوبونات', 'افتح حتت الصورة بالدهب والكوبونات', 'كمّل الصورة وخد جايزتها، وتتحفظ في ألبومك'];
  var BKX = 92.7, BKY = 139.8, bkImgs = {};
  function bkImg(path) {
    var i = bkImgs[path];
    if (!i) i = bkImgs[path] = loadImg(fsRoot() + '/static/farmhud/book/' + path);
    return okImg(i) ? i : null;
  }
  function bp(g, key, x, y, w, h) {
    var P = BKP[key], im = bkImg('ui1.png');
    if (P && im) apiece(g, im, P, x, y, w == null ? P[2] : w, h == null ? P[3] : h);
  }
  // زرار الكتاب (gpBook بتاعهم: زرار 195 + أيقونة الألبوم)
  function bkBtn(g, x, y) {
    var on = !pan.busy;
    g.save();
    g.globalAlpha = on ? hov('kbook') : 0.6;
    kp(g, 'BTN_GREEN', x, y, 195, 44);
    kp(g, 'ALBUM', x + 4, y - 6);
    txt(g, 'ألبوم الذكريات', x + 50, y + 9, 140, 16, '#fff', 'center', 0x055905, 4);
    g.restore();
    if (on) phit(x, y, 195, 44, 'kbook', 'كمّل الصور بالكوبونات وخد جوايز');
  }
  function bookOpen() {
    var p = pan;
    if (!p || p.kind !== 'truck' || !p.mine) return;
    p.ov = null;
    p.book = { data: null, mode: 'pic', pg: -1, zoom: 0, help: false, loading: false, failed: '', seq: 0, busy: false, waitSeq: 0, busyArea: 0 };
    bkImg('ui1.png');
    bookList();
  }
  function bookList() {
    var p = pan, b = p && p.book;
    if (!b) return;
    var wait = panLater('farmtbook');
    b.loading = true;
    panSeq++;
    b.seq = panSeq;
    var q = panSeq;
    panTimer(function () {
      if (pan.book !== b || q !== b.seq) return;
      panSent.farmtbook = now();
      if (!send('farmtbook', { seq: q })) { b.loading = false; b.failed = 'مقدرناش نفتح الكتاب، جرب تاني'; p.dirty = true; }
    }, wait);
    panTimer(function () {
      if (pan.book !== b || q !== b.seq || !b.loading) return;
      b.loading = false;
      if (!b.data) b.failed = 'السيرفر مردش، اقفل وافتح تاني';
      p.dirty = true;
    }, wait + 8000);
  }
  function bookTake(d) {
    var p = pan, b = p && p.book;
    if (!b || !d) return;
    b.data = d;
    b.failed = '';
    if (d.wallet && tk.truck) { tk.truck.wallet = d.wallet; dirty = true; }
  }
  handlers.farmtbook = function (o) {
    var p = pan, b = p && p.kind === 'truck' ? p.book : null;
    if (!o || !b || o.seq == null || (o.seq | 0) !== b.seq) return;
    b.loading = false;
    p.dirty = true;
    if (o.book) { bookTake(o.book); return; }
    var code = failCode(o) || 'SYSTEM_ERROR';
    if (code === 'FLOOD' || code === 'EXTENSION_IDLE') { bookList(); return; }
    b.failed = truckErr(code, o);
  };
  function bookErr(code, o) {
    if (code === 'NO_GOLD') return 'دهبك مش كفاية' + (o && o.need != null ? ' (محتاج ' + n3(o.need) + ')' : '');
    if (code === 'NO_VOUCHER') return 'كوبوناتك مش كفاية' + (o ? ' (محتاج ' + vsPrice(o.yellow | 0, o.purple | 0, o.green | 0) + ')' : '');
    if (code === 'BOUGHT') return 'الحتة دي مفتوحة خلاص';
    if (code === 'NOT_DONE') return 'لسه فيه حتت مقفولة في الصورة';
    if (code === 'CHANGED') return 'الكتاب اتغير، بنحدّث';
    if (code === 'DONE') return 'خلصت كل الصور! صور جديدة جاية قريب';
    return truckErr(code, o);
  }
  handlers.farmtbookdo = function (o) {
    if (!o) return;
    var p = pan, b = p && p.kind === 'truck' ? p.book : null;
    if (!b || !b.busy || o.seq == null || (o.seq | 0) !== b.waitSeq) return;
    clearTimeout(b.waitTimer);
    b.busy = false;
    b.busyArea = 0;
    p.dirty = true;
    if (o.ok === true) {
      if (o.book) bookTake(o.book);
      if (o.act === 'claim') {
        var r = o.reward || {}, parts = [];
        if ((r.diamonds | 0) > 0) parts.push(n3(r.diamonds) + ' جوهرة');
        for (var k in BK_AIDS) if ((r[k] | 0) > 0) parts.push(n3(r[k]) + ' ' + BK_AIDS[k]);
        p.ov = { kind: 'bdone', text: 'الصورة اتحفظت في ألبومك! خدت ' + (parts.join(' + ') || 'الجايزة') };
      } else panSay('فتحت حتة جديدة من الصورة!', false);
      return;
    }
    var code = failCode(o) || 'SYSTEM_ERROR';
    panSay(bookErr(code, o), true);
    if (code === 'CHANGED' || code === 'BOUGHT' || code === 'DONE') bookList();
  };
  function bookAct(data, area) {
    var p = pan, b = p && p.book;
    if (!b || b.busy) return;
    b.busy = true;
    b.busyArea = area || 0;
    panSeq++;
    b.waitSeq = panSeq;
    data.seq = panSeq;
    var q = panSeq, wait = panLater('farmtbookdo');
    panTimer(function () {
      if (pan.book !== b || q !== b.waitSeq) return;
      panSent.farmtbookdo = now();
      if (!send('farmtbookdo', data)) { b.busy = false; p.dirty = true; }
    }, wait);
    b.waitTimer = panTimer(function () {
      if (pan.book !== b || !b.busy || q !== b.waitSeq) return;
      b.busy = false;
      panSay('السيرفر مردش، جرب تاني', true);
      bookList();
    }, wait + 9000);
    panSay('', false);
  }
  function bookReward(r) {
    var parts = [];
    r = r || {};
    if ((r.diamonds | 0) > 0) parts.push(n3(r.diamonds) + ' جوهرة');
    for (var k in BK_AIDS) if ((r[k] | 0) > 0) parts.push(n3(r[k]) + ' ' + BK_AIDS[k]);
    return parts.join(' + ');
  }
  function bookPrice(a) {
    var parts = [];
    if ((a.gold | 0) > 0) parts.push(n3(a.gold) + ' دهب');
    var v = vsPrice(a.yellow | 0, a.purple | 0, a.green | 0);
    if (v) parts.push(v);
    return parts.join(' + ');
  }
  function bookDraw(g) {
    var p = pan, b = p.book, d = b.data, i;
    if (okImg(ATK)) kp(g, 'HOUSE', 0, 0);
    else { rr(g, 0, 20, 803, 597, 14); g.fillStyle = '#F2C66A'; g.fill(); }
    phit(230, 0, 360, 50, 'drag');
    if (b.mode === 'album') { bookAlbum(g); return; }
    txt(g, 'ألبوم الذكريات', 237, 4, 343, 30, 0xFFDB7F, 'center', 0x871E00, 7);
    g.save(); g.globalAlpha = hov('bclose'); kp(g, 'CLOSE', 748.5, 44.5); g.restore();
    phit(746, 42, 42, 42, 'bclose', 'ارجع للشاحنة');
    g.save(); g.globalAlpha = hov('bhelp'); kp(g, 'HELP', 706.5, 48.5); g.restore();
    phit(702, 45, 34, 34, 'bhelp', 'شرح');
    if (d && d.wallet) truckWallet(g, { wallet: d.wallet }, 76.5, 68.5);
    bp(g, 'FRAME', 72.5, 123.6);
    if (!d) {
      tPara(g, b.failed || 'جاري فتح الكتاب...', 150, 300, 500, 18, 0x6A3414);
      bp(g, 'TAPE2', 52, 102.6);
      return;
    }
    var pic = d.pic;
    if (!pic) {
      bp(g, 'SOON', 93.3, 138.8);
      tPara(g, 'خلصت كل الصور! صور جديدة جاية قريب', 357.8, 225, 254, 22, 0xAB4901);
    } else {
      var areas = pic.areas || [], gold = Number(d.gold), w = d.wallet || {};
      for (i = 0; i < areas.length; i++) {
        var a = areas[i], im = bkImg(pic.no + '/' + a.id + (a.have ? '' : 'g') + '.png');
        if (im) g.drawImage(im, BKX + a.x, BKY + a.y, a.w, a.h);
      }
      // الدوسة على الحتة: خانات الشبكة (32×18) اللي بتاعة حتة لسه مقفولة.
      var grid = String(pic.grid || ''), cw = 623 / 32, ch = 355 / 18;
      for (i = 0; i < grid.length && i < 576; i++) {
        var id = parseInt(grid.charAt(i), 36) | 0;
        if (!id) continue;
        var ar = null;
        for (var k = 0; k < areas.length; k++) if ((areas[k].id | 0) === id) ar = areas[k];
        if (!ar || ar.have) continue;
        phit(BKX + (i % 32) * cw, BKY + Math.floor(i / 32) * ch, cw + 0.5, ch + 0.5, 'barea_' + id, 'افتح الحتة دي: ' + bookPrice(ar));
      }
      var have = 0;
      for (i = 0; i < areas.length; i++) if (areas[i].have) have++;
      txt(g, 'صورة ' + pic.no + ' من ' + ((d.nos || []).length || pic.no) + ' • فتحت ' + have + ' من ' + areas.length, 118, 566, 170, 13,
        0x6A3414, 'center');
      tPara(g, 'الجايزة: ' + bookReward(pic.reward), 518, 559, 230, 13, 0x2F6B0C);
      bp(g, 'GIFT', 290.9, 549.3);
      kBtn(g, 'bclaim', b.busy && !b.busyArea ? '...' : pic.complete ? 'خد الجايزة' : 'كمّل الصورة', 309.2, 555.7, 205, 48, 'BTN_GREEN',
        !!pic.complete && !b.busy, false);
      if (pic.complete) phit(309.2, 555.7, 205, 48, 'bclaim', 'الجايزة: ' + bookReward(pic.reward));
    }
    bp(g, 'TAPE2', 52, 102.6);
    g.save(); g.globalAlpha = hov('balbum'); bp(g, 'BOOK', 46, 535.4); g.restore();
    phit(46, 535.4, 67, 78, 'balbum', 'الألبوم: الصور اللي خلصتها');
    var n = panNote();
    if (n) {
      rr(g, 100, 98, 603, 22, 11);
      g.fillStyle = 'rgba(40,16,4,0.78)';
      g.fill();
      txt(g, n, 104, 98, 595, 13, p.noteBad ? 0xFFB3A6 : 0xC9F7A1, 'center');
    }
    if (b.help) bookHelp(g);
    else if (p.ov) truckOverlay(g);
  }
  function bookHelp(g) {
    rr(g, 0, 20, 803, 597, 14);
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fill();
    phit(0, 0, 803, 632, 'bdim');
    bp(g, 'HELP', 47, 88);
    txt(g, 'ألبوم الذكريات', 216, 93, 371, 34, 0xF0E161, 'center', 0x642C2B, 6);
    // صورتهم من الشمال لليمين: الشاحنة، الكوبونات والصورة، الألبوم.
    var xs = [89.9, 306.4, 526], ys = [404.3, 385.4, 386.2];
    for (var i = 0; i < 3; i++) tPara(g, BK_HELP[i], xs[i], ys[i], 188, 15, 0x532200);
    g.save(); g.globalAlpha = hov('bhclose'); kp(g, 'CLOSE', 720.6, 86.3); g.restore();
    phit(716, 82, 46, 46, 'bhclose', 'اقفل');
    kBtn(g, 'bhok', 'فهمت', 299, 472.5, 205, 48, 'BTN_GREEN', true, false);
  }
  // الألبوم (ShipOrderPicBookView): الكتاب المفتوح، 4 صور في الصفحة (العمود اليمين الأول)، اللي خلصت ملونة وتتكبر بدوسة.
  function bookAlbum(g) {
    var b = pan.book, d = b.data || {}, nos = d.nos || [], cur = d.cur | 0, i;
    rr(g, 0, 20, 803, 597, 14);
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fill();
    bp(g, 'BINDER', 27, 63);
    txt(g, 'ألبومي', 223.5, 48, 343, 30, 0xFFBA39, 'center', 0x342626, 6);
    g.save(); g.globalAlpha = hov('bback'); bp(g, 'CLOSE', 725.6, 61.3); g.restore();
    phit(722, 58, 52, 52, 'bback', 'ارجع للصورة');
    var pages = Math.max(1, Math.ceil(nos.length / 4));
    if (b.pg < 0) {
      var at = 0;
      for (i = 0; i < nos.length; i++) if ((nos[i] | 0) === cur) at = i;
      b.pg = cur === 0 ? pages - 1 : Math.floor(at / 4);
    }
    if (b.pg >= pages) b.pg = pages - 1;
    for (var k = 0; k < 4; k++) {
      var no = nos[b.pg * 4 + k];
      if (no == null) break;
      no = no | 0;
      var c = Math.floor(k / 2), r = k % 2, x = 69.5 + (1 - c) * 373.9, y = 107.8 + r * 208.7;
      var done = cur === 0 || no < cur, im = bkImg('a' + no + (done ? 's' : 'sg') + '.png');
      if (im) g.drawImage(im, x + 15.52, y + 13.19, 272, 177);
      else { rr(g, x + 15.52, y + 13.19, 272, 177, 6); g.fillStyle = 'rgba(120,90,60,0.35)'; g.fill(); }
      bp(g, 'TAPE', x, y);
      if (no === cur) {
        rr(g, x + 96, y + 160, 112, 24, 12);
        g.fillStyle = 'rgba(67,151,23,0.92)';
        g.fill();
        txt(g, 'بتجمعها دلوقتي', x + 96, y + 161, 112, 13, '#fff', 'center');
      }
      if (done) phit(x + 15, y + 13, 273, 178, 'bzoom_' + no, 'كبّر الصورة');
    }
    var nOn = b.pg < pages - 1, pOn = b.pg > 0;
    g.save(); g.globalAlpha = nOn ? hov('bnext') : 0.35; vp(g, 'PREV', 23, 258.5); g.restore();
    if (nOn) phit(18, 252, 42, 80, 'bnext', 'الصفحة الجاية');
    g.save(); g.globalAlpha = pOn ? hov('bprev') : 0.35; g.translate(780.5, 258.5); g.scale(-1, 1); vp(g, 'PREV', 0, 0); g.restore();
    if (pOn) phit(745, 252, 42, 80, 'bprev', 'الصفحة اللي فاتت');
    bp(g, 'TAG', 361.5, 460.5);
    txt(g, (b.pg + 1) + '/' + pages, 367.3, 513, 69, 14, 0x5D2F00, 'center', 0xEFE4CC, 3);
    if (b.zoom) {
      rr(g, 0, 20, 803, 597, 14);
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fill();
      phit(0, 0, 803, 632, 'bunzoom');
      var big = bkImg('a' + b.zoom + '.png');
      if (big) g.drawImage(big, 70, 100, 663, 431);
      else tPara(g, 'جاري تحميل الصورة...', 150, 300, 500, 18, '#fff');
      g.save(); g.globalAlpha = hov('bunzoom2'); bp(g, 'CLOSE', 700, 94); g.restore();
      phit(696, 90, 54, 54, 'bunzoom2', 'اقفل');
    }
  }
  function bookClick(id) {
    var p = pan, b = p.book, d = b.data;
    if (b.mode === 'album') {
      if (b.zoom) { if (id === 'bunzoom' || id === 'bunzoom2') b.zoom = 0; return; }
      if (id === 'bback') { b.mode = 'pic'; return; }
      if (id === 'bnext') { b.pg++; return; }
      if (id === 'bprev') { b.pg = Math.max(0, b.pg - 1); return; }
      if (id.indexOf('bzoom_') === 0) { b.zoom = parseInt(id.substr(6), 10) | 0; return; }
      return;
    }
    if (b.help) { if (id === 'bhclose' || id === 'bhok') b.help = false; return; }
    if (p.ov) {
      if (id === 'kok' || id === 'kno') { p.ov = null; return; }
      if (id === 'kyes') {
        var o = p.ov;
        p.ov = null;
        if (o.kind === 'bbuy' && d && d.pic) bookAct({ act: 'buy', no: d.pic.no | 0, area: o.idx | 0 }, o.idx | 0);
      }
      return;
    }
    if (id === 'bclose') { p.book = null; truckList(); return; }
    if (id === 'bhelp') { b.help = true; return; }
    if (id === 'balbum') { b.mode = 'album'; b.pg = -1; b.zoom = 0; return; }
    if (!d || b.busy) return;
    if (id === 'bclaim' && d.pic && d.pic.complete) { bookAct({ act: 'claim', no: d.pic.no | 0 }, 0); return; }
    if (id.indexOf('barea_') === 0 && d.pic) {
      var aid = parseInt(id.substr(6), 10) | 0, a = null, areas = d.pic.areas || [], w = d.wallet || {};
      for (var i = 0; i < areas.length; i++) if ((areas[i].id | 0) === aid) a = areas[i];
      if (!a || a.have) return;
      if (Number(d.gold) < (a.gold | 0)) { panSay('دهبك مش كفاية (محتاج ' + n3(a.gold) + ')', true); return; }
      if ((w.yellow | 0) < (a.yellow | 0) || (w.purple | 0) < (a.purple | 0) || (w.green | 0) < (a.green | 0)) {
        panSay('كوبوناتك مش كفاية (محتاج ' + vsPrice(a.yellow | 0, a.purple | 0, a.green | 0) + ')، اشتري من متجر الكوبونات', true);
        return;
      }
      truckAsk('bbuy', 'تفتح الحتة دي بـ ' + bookPrice(a) + '؟', 0, aid);
    }
  }

  // ---- مكان البانل والرسم والدوس
  function panelRect() {
    var c = gameCanvas(), sw = num(4), ui = num(3) || 1, A = area();
    if (!pan || !c || !(sw > 0) || !(A.w > 0) || !(A.h > 0)) return null;
    var r = c.getBoundingClientRect(), k = r.width / sw;
    var kk = Math.min(1, A.w * 0.97 / (pan.W * ui), A.h * 0.95 / (pan.H * ui)), u = ui * kk * k;
    var w = pan.W * u, h = pan.H * u;
    var x = r.left + (A.x + A.w / 2) * k - w / 2 + pan.ox, y = r.top + (A.y + A.h / 2) * k - h / 2 + pan.oy;
    if (pan.mini) y = r.top + (A.y + Math.max(8, A.h * 0.07)) * k + pan.oy;
    return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), u: u };
  }
  function panelDraw(r, k, dpr) {
    if (igOn()) return;
    if (!pan) { if (pp) pp.style.display = 'none'; return; }
    if (!pp) { pp = makeLayer(23); ppx = pp.getContext('2d'); }
    var q = panelRect();
    if (!q) return;
    pp.style.display = '';
    var key = [q.x, q.y, q.w, q.h, dpr].join(',');
    if (!pan.dirty && pan.key === key && now() - pan.drawnAt < 500) return;
    pan.key = key;
    pan.dirty = false;
    pan.drawnAt = now();
    pan.rect = q;
    var W = Math.ceil(q.w * dpr), H = Math.ceil(q.h * dpr);
    pp.style.left = q.x + 'px';
    pp.style.top = q.y + 'px';
    pp.style.width = q.w + 'px';
    pp.style.height = q.h + 'px';
    if (pp.width !== W || pp.height !== H) { pp.width = W; pp.height = H; }
    var g = ppx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.setTransform(q.u * dpr, 0, 0, q.u * dpr, 0, 0);
    pan.hits = [];
    try {
      if (pan.kind === 'shop') shopDraw(g); else if (pan.kind === 'quest') questDraw(g); else if (pan.kind === 'ach') achDraw(g);
      else if (pan.kind === 'machine') machDraw(g); else if (pan.kind === 'trade') tradeDraw(g);
        else if (pan.kind === 'truck') truckDraw(g); else barnDraw(g);
    } catch (x) {}
  }
  function panelFind(px, py) {
    if (!pan || !pan.rect) return null;
    var q = pan.rect;
    if (px < q.x || py < q.y || px >= q.x + q.w || py >= q.y + q.h) return null;
    var lx = (px - q.x) / q.u, ly = (py - q.y) / q.u;
    for (var i = pan.hits.length - 1; i >= 0; i--) {
      var h = pan.hits[i];
      if (h && h.id && lx >= h.x && lx < h.x + h.w && ly >= h.y && ly < h.y + h.h) {
        return h.id === 'drag' ? { kind: 'pdrag' } : { kind: 'pan', arg: h.id, tip: h.tip };
      }
    }
    return { kind: 'none' };
  }
  function panelClick(id, shift) {
    if (!pan || !id) return;
    var p = pan;
    if (id === 'close') { panelClose(); return; }
    p.dirty = true;
    if (p.kind === 'quest') { questClick(id); return; }
    if (p.kind === 'ach') { achClick(id); return; }
    if (p.kind === 'machine') { machClick(id); return; }
    if (p.kind === 'trade') { tradeClick(id); return; }
    if (p.kind === 'truck') { truckClick(id); return; }
    if (p.kind === 'shop') {
      if (id === 'sbox') { var qe = shopSearchEl(); shopSearchPlace(); qe.focus(); return; }
      if (id === 'sclear') {
        p.query = '';
        p.pg = 0;
        if (shopQ) shopQ.value = '';
        return;
      }
      if (id === 'mchange') {
        shopArm(0);
        p.queue = [];
        p.plot = 0;
        p.pg = 0;
        panSay('اختار البذرة، وبعدها دوس على الأرض', false);
        if (!p.list && !p.loading) shopList();
        return;
      }
      if (id.indexOf('main') === 0 && MAIN_PAGES[parseInt(id.substr(4), 10)]) {
        p.page = MAIN_PAGES[parseInt(id.substr(4), 10)];
        p.pg = 0;
        panSay('', false);
        if (p.page === 'trees' && (!p.trees || (!p.treesLoading && now() - (panSent.farmtrees || 0) > 20000))) shopTrees();
        if ((p.page === 'animals' || p.page === 'machines') && (!p.animals || (!p.animalsLoading && now() - (panSent.farmanimals || 0) > 20000))) shopAnimals();
        if (p.page === 'aids' && (!p.aids || (!p.aidsLoading && now() - (panSent.farmaids || 0) > 60000))) shopAids();
        if (p.page === 'seeds' && !p.list && !p.loading) shopList();
      } else if (id === 'tab0' || id === 'tab1') { p.tab = id === 'tab0' ? 0 : 1; p.pg = 0; }
      else if (id === 'next') p.pg++;
      else if (id === 'prev') p.pg--;
      else if (id.indexOf('seed_') === 0) shopPlant(parseInt(id.substr(5), 10));
      else if (id.indexOf('aid_') === 0) shopBuyAid(parseInt(id.substr(4), 10));
      else if (id.indexOf('animal_') === 0) shopBuyAnimal(parseInt(id.substr(7), 10));
      else if (id.indexOf('tree_') === 0) shopBuyTree(parseInt(id.substr(5), 10));
      else if (id.indexOf('chicken_') === 0) shopBuyChicken(parseInt(id.substr(8), 10));
      return;
    }
    if (id === 'all') { var on = !barnAllOn(); (p.list || []).forEach(function (it) { var q = p.picks[String(it.clip)]; if (q) q.on = on && Number(it.price) > 0; }); return; }
    if (id === 'sellall') { barnSell(barnSelected(), ''); return; }
    if (id.indexOf('page_') === 0) { p.pg = parseInt(id.substr(5), 10) || 0; return; }
    var us = id.indexOf('_'), what = id.substr(0, us), clip = id.substr(us + 1), q2 = p.picks[clip], item = null;
    (p.list || []).forEach(function (it) { if (String(it.clip) === clip) item = it; });
    if (!q2 || !item || !(Number(item.price) > 0)) return;
    if (what === 'pick') q2.on = !q2.on;
    else if (what === 'up') q2.q = Math.min(Number(item.n), (q2.q | 0) + (shift ? 10 : 1));
    else if (what === 'down') q2.q = Math.max(1, (q2.q | 0) - (shift ? 10 : 1));
    else if (what === 'sell') barnSell([{ clip: clip, n: q2.q | 0 }], clip);
  }

  function watchRoom() {
    var key = str(1);
    var farm = FARM_KEYS.indexOf(key) >= 0;
    var id = farm ? key + '#' + str(10) + '#' + str(2) : '';
    if (id !== lastRoom) {
      lastRoom = id;
      if (st) leave();
      if (farm) enter();
    }
  }

  function frame() {
    try {
      if (st && root) {
        var g = computeGeo();
        if (g) {
          var sig = [g.r.left, g.r.top, g.r.width, g.r.height, g.cw, g.ch, g.ui, g.hx, g.hy, collapsed].join(',');
          if (dirty || !geo || sig !== geo.sig) {
            g.sig = sig;
            draw(g);
            geo = g;
            if (bubble) drawBubble();
            dirty = false;
          }
          placeHud(geo);
        }
      }
      if (st) {
        var mine = own();
        if (mine && now() - ownAt > 500) { ownAt = now(); ownOn = true; act(12); }
        else if (!mine && ownOn) { ownOn = false; act(13); }
        tapSync();
        beeClock();
        drawLayers();
      }
      shopSearchPlace();
      vsSearchPlace();
    } catch (x) {
      window.__marhabFarm.err = String(x && x.stack || x);
    }
    requestAnimationFrame(frame);
  }

  setInterval(function () { try { if (ex()) watchRoom(); } catch (x) {} }, 300);
  requestAnimationFrame(frame);
  // الصاحب المفضل (docs/bestfriend/README.md): ملف لوحده جنب المزرعة، بنفس الجسر (mf_alert / mf_prof / farmbf).
  try {
    var bfs = document.createElement('script');
    bfs.setAttribute('src', '/assets/farm/bf.js');
    (document.head || document.documentElement).appendChild(bfs);
  } catch (x) {}
  // السينما (docs/cinema/README.md): الدقيقة اللي الفيلم واقف عندها للي داخل متأخر، وروابط الأفلام الكاملة.
  try {
    var cns = document.createElement('script');
    cns.setAttribute('src', '/assets/farm/cinema.js');
    (document.head || document.documentElement).appendChild(cns);
  } catch (x) {}
  // الخزنة (docs/vault/README.md): زرار على الشاشة طول ما الجولة مفتوحة، وتطبيق الخزنة نفسه زي الفلاش.
  try {
    var vts = document.createElement('script');
    vts.setAttribute('src', '/assets/farm/vault.js');
    (document.head || document.documentElement).appendChild(vts);
  } catch (x) {}
  // «ماذا حدث أثناء غيابك؟» (tools/core-patches/whatsnew-panel): نفس بانل الفلاش، من push farmnews ومن ميكروفون الموبايل.
  try {
    var wns = document.createElement('script');
    wns.setAttribute('src', '/assets/farm/whatsnew.js');
    (document.head || document.documentElement).appendChild(wns);
  } catch (x) {}
  // ستيكرات الشات (tools/core-patches/stickers/README.md): زرار جنب الإيموجي، البيكر، والستيكر فوق الراس.
  try {
    var sks = document.createElement('script');
    sks.setAttribute('src', '/assets/farm/stk.js');
    (document.head || document.documentElement).appendChild(sks);
  } catch (x) {}
  // ستاند المتصدرين (tools/core-patches/top-stand): الشخصيات واللقب فوق صورة البوت topStand.
  try {
    var sts = document.createElement('script');
    sts.setAttribute('src', '/assets/farm/stand.js');
    (document.head || document.documentElement).appendChild(sts);
  } catch (x) {}
  // «أقرب صحابك» رأس السنة (tools/core-patches/newyear-panel): بانل بابا نويل من push farmny في أول غرفة.
  try {
    var nys = document.createElement('script');
    nys.setAttribute('src', '/assets/farm/newyear.js');
    (document.head || document.documentElement).appendChild(nys);
  } catch (x) {}
})();
