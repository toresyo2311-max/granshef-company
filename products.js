/* 주식회사 그랑쉐프 — 취급 상품 카탈로그
   전체 2,443품목(assets/catalog.js)을 같은 시리즈의 사이즈·규격·형태(편수·양수·전골·곰솥 · 프라이팬·웍·궁중팬)만 다른 품목끼리
   한 세트로 묶어 1,398개 카드로 보여 준다.
   검색·분류·브랜드·규격 필터, 60개씩 점진 렌더링(더 보기), 품목 상세(규격 선택),
   실제 제품 사진 1,045컷 모아보기, 취급문의(공장 재고 확인 후 발주 가능) 표시, 견적 바구니(브라우저 저장) → 문의 폼 전달까지 이 스크립트가 맡는다. */
(function () {
  'use strict';

  var DATA = window.GC_CATALOG;
  if (!DATA || !DATA.products) return;

  var CATS = DATA.categories;
  var PRODUCTS = DATA.products;
  var CAT_LABEL = {};
  var CAT_ORDER = {};
  CATS.forEach(function (c, i) { CAT_LABEL[c.k] = c.label; CAT_ORDER[c.k] = i; });

  /* 분류 소개 문구 — 2026-11-23 개편안 문구를 그대로 쓴다 */
  var CAT_DESC = {
    pot: '식당용 전골·국솥부터 가정용 양수·편수, 압력솥과 뚝배기까지.',
    pan: '업소용 중국팬·전판·튀김팬과 가정용 IH 프라이팬·궁중팬.',
    kettle: '업소용 대용량 주전자와 가정용 휘슬·IH 주전자, 보온병.',
    mug: '머그·텀블러·유리컵·와인잔 등 음료 잔류.',
    plate: '공기·대접·면기·찬기·접시, 멜라민·스텐 식기.',
    cutlery: '영업용 수저·젓가락과 선물용 수저세트.',
    tool: '도마·국자·집게·채칼·식도 등 조리도구와 칼.',
    storage: '소스통·양념통·케찹병 등 업소 보관용기와 밀폐용기.',
    living: '석쇠·아이스몰드·보온도시락 등 주방 생활용품.',
    pro: '밧드·계량컵·쟁반·식판·샤쿠시·건지기 등 업소 기물.',
    appliance: '가스렌지·가스점화기·전기주전자 등 주방 소형가전.'
  };
  var CAT_IMG = {
    pot: 'cat-01-pot', pan: 'cat-02-pan', kettle: 'cat-03-kettle', mug: 'cat-04-mug',
    plate: 'cat-05-plate', cutlery: 'cat-10-cutlery', tool: 'cat-06-tool',
    storage: 'cat-07-storage', living: 'cat-08-living', appliance: 'cat-09-appliance'
  };

  /* ── 이미지 ─────────────────────────────────────────────────────
     우선순위: p.img(제조사·유통 카탈로그 실제 제품 사진) → p.i(품목 예시) → 분류 대표 이미지 */
  var ITEM_DIR = 'assets/img/items/';
  function exampleImage(p) {
    if (p.i) return ITEM_DIR + p.i + '.jpg';
    if (p.c === 'pro') {
      if (/뚝배기/.test(p.n)) return 'assets/products/pro-04-ttukbaegi.jpg';
      if (/볶음솥|전판/.test(p.n)) return 'assets/products/pro-01-wok-griddle.jpg';
      if (/밧드|바트|튀김|바스켓/.test(p.n)) return 'assets/products/pro-03-bat-fryer.jpg';
      return 'assets/products/pro-02-coated-pan.jpg';
    }
    return 'assets/products/' + (CAT_IMG[p.c] || 'cat-01-pot') + '.jpg';
  }
  /* 사진 파일은 경로를 그대로 두고 내용만 교체하므로, 브라우저 캐시를 비키도록 판올림 값을 붙인다 */
  var IMG_V = '?v=20261128a';
  /* 카드·갤러리에는 미리 만들어 둔 400px·320px WebP(tools/optimize_images.py)를 먼저 쓰고,
     원본 800px JPEG는 상세 모달·대체본으로 남긴다. WebP를 못 읽으면 JPEG로, JPEG도 깨지면 예시 이미지로. */
  var SIZES_ATTR = { 400: '(max-width: 560px) 45vw, 240px', 320: '(max-width: 560px) 45vw, 170px' };
  function webpFor(jpg, width) {
    return /\.jpe?g$/i.test(jpg) ? jpg.replace(/\.jpe?g$/i, '-' + width + '.webp') : '';
  }
  function imageFor(p) { return p.img ? p.img + IMG_V : exampleImage(p); }
  function setPhoto(imgEl, p, width) {
    var jpg = imageFor(p);
    var webp = p.img ? webpFor(p.img, width) : '';
    var stage = 0;
    imgEl.addEventListener('error', function () {
      if (stage === 0 && webp) { stage = 1; imgEl.removeAttribute('srcset'); imgEl.src = jpg; return; }
      if (stage < 2) { stage = 2; imgEl.removeAttribute('srcset'); imgEl.src = exampleImage(p); }
    });
    if (webp) {
      imgEl.setAttribute('srcset', webp + IMG_V + ' ' + width + 'w, ' + jpg + ' 800w');
      imgEl.setAttribute('sizes', SIZES_ATTR[width] || SIZES_ATTR[400]);
      imgEl.src = webp + IMG_V;
    } else {
      imgEl.removeAttribute('srcset');
      imgEl.removeAttribute('sizes');
      imgEl.src = jpg;
    }
  }

  /* ── 규격 표기 ─────────────────────────────────────────────────
     카탈로그 s 배열이 비어 있는 품목(2026-11-27 기준 1,445행)은 품명에서 규격을 읽어 낸다.
       '경질 라면냄비-14양수' → 14cm · '경질북경팬33cm' → 33cm · '국내 다리 도마 - 1호' → 1호
       '밧드카바 2인치 1/2 (270×330)' → 2인치 + 270×330 · '양수(18)' → 18cm */
  var NAME_UNIT = /(\d+(?:\.\d+)?)\s*(cm|CM|mm|MM|mL|ML|ml|L|리터|kg|KG|g|G|P|p|호|인치|개입|매)/g;
  var NAME_FORM = /(\d+(?:\.\d+)?)\s*(곰솥|곰국|냄비|편수|양수|양손|전골|들통|프라이팬|후라이팬|궁중팬|웍|팬|솥|주전자|뚝배기|국자|바구니|채반|볼|접시|공기|머그|컵|통)(?![가-힣])/g;
  var NAME_FORM_AFTER = /(곰솥|곰국|냄비|편수|양수|양손|전골|들통|프라이팬|후라이팬|궁중팬|웍|솥|주전자|뚝배기|국자|바구니|채반)[\s\-–]*(\d{1,2}(?:\.\d+)?)(?![0-9가-힣])/g;
  var NAME_DIM = /(\d+(?:\.\d+)?)\s*[*xX×]\s*(\d+(?:\.\d+)?)(?:\s*[*xX×]\s*(\d+(?:\.\d+)?))?/g;
  var NAME_PAREN_NUM = /\(\s*(\d+(?:\.\d+)?)\s*(cm|mm)?\s*\)/g;

  function normUnit(u) {
    var x = String(u);
    if (x === 'cm' || x === 'CM') return 'cm';
    if (x === 'mm' || x === 'MM') return 'mm';
    if (/^(ml|mL|ML)$/.test(x)) return 'mL';
    if (x === 'kg' || x === 'KG') return 'kg';
    if (x === 'g' || x === 'G') return 'g';
    if (x === 'p') return 'P';
    return x;
  }
  function unitText(s) {
    if (s.t) return s.t;
    return s.v + String(s.u).replace('리터', 'L');
  }
  var DERIVED = {};
  function parseSpecs(name) {
    var s = String(name), out = [], seen = {}, m;
    function push(v, u, text) {
      var key = String(text);
      if (!isFinite(v) || seen[key]) return;
      seen[key] = 1;
      out.push({ v: v, u: u, t: text });
    }
    NAME_DIM.lastIndex = 0;
    while ((m = NAME_DIM.exec(s))) {
      var dims = m[0].replace(/\s*[*xX×]\s*/g, '×').replace(/\s+/g, '');
      var big = Math.max(parseFloat(m[1]), parseFloat(m[2]), m[3] ? parseFloat(m[3]) : 0) > 100;
      push(parseFloat(m[1]), big ? 'mm' : 'cm', dims + (/cm|mm/i.test(m[0]) ? '' : (big ? '' : 'cm')));
    }
    NAME_UNIT.lastIndex = 0;
    while ((m = NAME_UNIT.exec(s))) push(parseFloat(m[1]), normUnit(m[2]), m[1] + String(normUnit(m[2])).replace('리터', 'L'));
    NAME_FORM.lastIndex = 0;
    while ((m = NAME_FORM.exec(s))) push(parseFloat(m[1]), 'cm', m[1] + 'cm');
    NAME_FORM_AFTER.lastIndex = 0;
    while ((m = NAME_FORM_AFTER.exec(s))) {
      var v2 = parseFloat(m[2]);
      /* 형태어 뒤에 붙은 숫자(곰솥-28·전골 24)는 조리기물 크기 범위일 때만 규격으로 본다(모델번호 오인 방지) */
      if (v2 >= 6 && v2 <= 80) push(v2, 'cm', m[2] + 'cm');
    }
    NAME_PAREN_NUM.lastIndex = 0;
    while ((m = NAME_PAREN_NUM.exec(s))) {
      var u = m[2] ? normUnit(m[2]) : 'cm';
      push(parseFloat(m[1]), u, m[1] + u);
    }
    return out;
  }
  function specsOf(p) {
    if (p.s && p.s.length) return p.s;
    if (!(p.n in DERIVED)) {
      /* 규격 칩 표기(vl)가 있으면 그것을 먼저 읽고(6.3L·2-1 · 270×330), 없으면 품명에서 읽는다 */
      var parsed = p.vl ? parseSpecs(p.vl) : [];
      DERIVED[p.n] = parsed.length ? parsed : parseSpecs(p.n);
    }
    return DERIVED[p.n];
  }
  function specText(p) {
    var s = specsOf(p);
    if (!s.length) return '';
    return s.map(unitText).join(' · ');
  }

  function sizeGroups(p) {
    var g = {};
    var spec = specsOf(p);
    if (!spec.length) { g.none = true; return g; }
    spec.forEach(function (s) {
      if (s.u === 'cm') {
        if (s.v <= 20) g.s1 = true;
        else if (s.v <= 24) g.s2 = true;
        else if (s.v <= 28) g.s3 = true;
        else g.s4 = true;
      } else if (s.u === 'mm') {
        var cm = s.v / 10;
        if (cm <= 20) g.s1 = true; else if (cm <= 24) g.s2 = true; else if (cm <= 28) g.s3 = true; else g.s4 = true;
      } else if (s.u === 'L' || s.u === 'ml' || s.u === '리터' || s.u === 'kg' || s.u === 'g') {
        g.vol = true;
      } else {
        g.set = true;
      }
    });
    return g;
  }
  PRODUCTS.forEach(function (p) { p.g = sizeGroups(p); });

  /* ── 사이즈·규격만 다른 품목 묶기 ───────────────────────────────
     같은 브랜드에서 품명의 규격 표기(30cm·1.2L·2호·30P·26*20·-1/3 등)만
     다른 품목은 대표 카드 하나로 묶고, 카드에서 규격을 골라 담는다. */
  var SIZE_UNIT = '(?:cm|CM|mm|MM|ml|mL|ML|리터|kg|KG|Kg|g|G|L|P|p|호|인치|인용|개입|매)';

  function splitName(name) {
    var s = String(name);
    var tags = [];
    function cut(re) {
      s = s.replace(re, function (m) { tags.push(m); return ' '; });
    }
    cut(/\(?\d+(?:\.\d+)?\s*[*xX×]\s*\d+(?:\.\d+)?(?:\s*[*xX×]\s*\d+(?:\.\d+)?)?\)?/g);
    cut(/-?\d+\s*\/\s*\d+/g);
    cut(new RegExp('[-_ ]?\\d+(?:\\.\\d+)?\\s*' + SIZE_UNIT, 'g'));
    cut(/\(\s*\d+(?:\.\d+)?\s*\)/g);
    cut(/[-_ ]\d+(?:\.\d+)?(?=\s*(?:$|[\-)\s]|A|B|중|대|소|양수|편수|전골))/g);
    var base = s.replace(/[\s_\-]+/g, ' ')
      .replace(/^[\s\-_]+/, '')
      .replace(/\(\s*\)/g, ' ')
      .replace(/[\s\-_]+$/, '')
      .replace(/\s*\($/, '')
      .replace(/[\s\-_]+$/, '')
      .replace(/[.,]+$/, '')
      .trim();
    return { base: base, tags: tags };
  }

  function cleanTag(t) {
    return String(t)
      .replace(/^[\s\-_()]+/, '').replace(/[\s\-_()]+$/, '')
      .replace(/\s*[*xX×]\s*/g, '×')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function unitGroup(p) {
    var s = specsOf(p)[0];
    if (!s) return 'none';
    if (s.u === 'cm' || s.u === 'mm') return 'len';
    if (s.u === 'L' || s.u === 'ml' || s.u === '리터') return 'vol';
    if (s.u === 'kg' || s.u === 'g') return 'mass';
    return 'count';
  }

  var META = {};   /* 품목별 기본명·규격표기 — 원본 데이터는 건드리지 않는다 */
  function metaOf(p) { return META[p.id] || { base: p.n, tags: [], forms: [], vlabel: specText(p) || '규격 미표기' }; }

  /* ── 시리즈 세트 묶기 ─────────────────────────────────────────
     같은 시리즈명 뒤에 붙는 형태(냄비류: 편수·양수·전골·곰솥·곰국·들통·냄비 /
     팬류: 후라이팬·프라이팬·궁중팬·웍·계란말이팬·구이팬)는 규격처럼 보고
     대표 카드 하나로 묶는다(모달에서 형태·사이즈를 고른다).
     브랜드명만 남거나 재질어만 남으면 묶지 않고, 분류(c)가 다르면 묶지 않는다. */
  var FORM_TAIL = /[\s\-]?(계란말이팬|구이팬|후라이팬|프라이팬|궁중팬|편수|양손|양수|전골|곰솥|곰국|들통|냄비|웍)$/;
  /* 크기어(소소·중·대·특대 …)는 규격 표기다. 괄호로 묶인 (대)·(특소)도 같이 본다 */
  var SIZE_TAIL = /[\s\-]?(소소|특중|특대|특소|왕대|대|중|소)$/;
  /* 끝에 붙은 괄호 표기 — 내용이 크기·형태 표기면 괄호째로 라벨로 쓴다: (대) (특소) (미니소) */
  var PAREN_TAIL = /\(\s*([가-힣]{1,8})\s*\)$/;
  var PAREN_SIZE = /(소소|특중|특대|특소|왕대|대|중|소|편수|양수|전골|곰솥|냄비|국자|바구니|건지기|샥구|꼬지|자루)$/;
  /* 한글·괄호에 바로 붙은 숫자(펀칭볼바구니20·후라이팬28·밧드카바2)도 규격 표기로 본다 */
  var ATTACHED_NUM = /([가-힣)\]\d])(\d+(?:\.\d+)?)[\s\-]*$/;
  /* 재질 이름만 남는 경우(양은·스텐 등)는 시리즈명이 아니므로 형태어를 떼지 않는다 */
  var MATERIAL_HEAD = /^(양은|경질|스텐|스테인리스|알루미늄|법랑|무쇠|주물|놋|도자기|세라믹|유리|멜라민|실리콘)$/;
  /* 품명 끝의 크기 글자가 제품 이름의 일부인 경우(받침대 등) — 크기어로 보지 않는다 */
  var NOUN_TAIL = /(받침|받침대|좌대|궁)$/;
  function trimCut(t) {
    return t.replace(/[\s\-,.]+$/, '').replace(/\($/, '').replace(/[\s\-,.]+$/, '');
  }
  function splitForm(base, brand) {
    var forms = [], head = base, guard = 0;
    function take(cut, token) {
      if (!cut || cut.length < 2 || cut === brand || MATERIAL_HEAD.test(cut)) return false;
      forms.unshift(token);
      head = cut;
      return true;
    }
    while (guard < 6) {
      var pz = PAREN_TAIL.exec(head);
      if (pz && PAREN_SIZE.test(pz[1]) && take(trimCut(head.slice(0, pz.index)), pz[1])) { guard += 1; continue; }
      var m = FORM_TAIL.exec(head);
      if (m && take(trimCut(head.slice(0, m.index)), cleanTag(m[1]))) { guard += 1; continue; }
      var z = SIZE_TAIL.exec(head);
      /* '통3중'처럼 숫자 뒤에 붙은 '중'은 크기어가 아니고, '뚝배기받침대'의 '대'처럼
         품명 일부인 말은 떼지 않는다. */
      if (z && !/\d$/.test(head.slice(0, z.index))) {
        var zc = trimCut(head.slice(0, z.index));
        if (!NOUN_TAIL.test(zc) && take(zc, cleanTag(z[1]))) { guard += 1; continue; }
      }
      var d = ATTACHED_NUM.exec(head);
      if (d && take(trimCut(head.slice(0, d.index + d[1].length)), d[2])) { guard += 1; continue; }
      break;
    }
    return { base: head, forms: forms };
  }

  /* 규격 라벨 — 규격 표기(치수·용량) + 이름에서 뗀 크기·형태 표기.
     drop 에 넣은 표기는 그 카드의 모든 규격에 똑같이 붙으므로 라벨에서 뺀다. */
  function labelWith(p, drop) {
    var m = META[p.id] || {};
    var f = (m.forms || []).filter(function (t) { return !drop || drop.indexOf(t) < 0; });
    var lab = [m.core || '', f.join(' ')].filter(Boolean).join(' ').trim();
    return lab || '규격 미표기';
  }

  /* 이름에는 있는데 규격 표기에 빠진 수량·분수 — PC밧드 '2인치-1/3'의 1/3, 젓가락 '50P'의 50P.
     이걸 빼면 같은 라벨로 보여 한 카드에 한 규격만 남는 일이 생긴다(예전에 1/3·1/4·1/6·1/9가 사라졌다). */
  function nameExtras(p, sp) {
    var n = String(p.n), out = [], m;
    var frac = /[-–(\s](\d+)\s*\/\s*(\d+)(?=$|[\s)])/g;
    while ((m = frac.exec(n))) {
      var f = m[1] + '/' + m[2];
      if (sp.indexOf(f) < 0 && out.indexOf(f) < 0) out.push(f);
    }
    var cnt = /(\d+(?:\.\d+)?)\s*(P|p|개입|매)(?![가-힣A-Za-z])/g;
    while ((m = cnt.exec(n))) {
      var c = m[1] + 'P';
      if (sp.indexOf(m[1] + 'P') < 0 && sp.indexOf(m[1] + m[2]) < 0 && out.indexOf(c) < 0) out.push(c);
    }
    return out;
  }

  function variantLabel(p) {
    var m = metaOf(p);
    var sp = specText(p);
    var extra = nameExtras(p, sp).join(' ');
    m.core = [sp, extra].filter(Boolean).join(' ') || (m.tags || []).map(cleanTag).filter(Boolean).join(' ');
    return labelWith(p);
  }

  var SIZE_WORD = { '소소': 1, '소': 2, '중': 3, '특중': 4, '대': 5, '특대': 6, '왕대': 7 };
  function sizeWordRank(label) {
    var w = String(label).split(/[\s(]/)[0];
    return SIZE_WORD[w] || 0;
  }

  var GROUPS = [];
  (function buildGroups() {
    var byKey = {};
    PRODUCTS.forEach(function (p, i) {
      p.id = (p.bn || '') + '-' + i;
      var sp = splitName(p.n);
      var m = META[p.id] = { base: sp.base || p.n, tags: sp.tags, forms: [], vlabel: '' };
      /* ser(시리즈 이름)가 있으면 그것을, 없으면 품명 끝의 형태어를 떼어 시리즈명으로 쓴다 */
      var base = m.base;
      if (!p.ser) {
        var sf = splitForm(m.base, p.b);
        base = sf.base;
        m.forms = sf.forms;
      }
      base = p.ser || base;
      var key = p.b + '|' + base + '|' + p.c;
      var g = byKey[key];
      if (!g) {
        g = { b: p.b, base: base, c: p.c, ser: p.ser || '', variants: [], labels: {}, gk: null };
        byKey[key] = g;
        GROUPS.push(g);
      }
      var lab = p.vl || variantLabel(p);
      if (g.labels[lab]) {
        /* 같은 규격이 중복 기재된 행(바코드만 다른 같은 제품)은 카드에 한 번만 싣되,
           품명·바코드로는 찾을 수 있게 검색어에 남긴다 */
        g.extra = g.extra || [];
        g.extra.push(p.n, p.code || '');
        return;
      }
      g.labels[lab] = 1;
      m.vlabel = lab;
      g.variants.push(p);
    });
    /* 규격을 못 읽은 규격이 여러 규격 카드에 섞여 있으면 '규격 미표기' 대신 '규격 상담'으로 —
       '규격 2종 · 5P · 규격 미표기'처럼 읽히지 않게 한다 */
    GROUPS.forEach(function (g) {
      if (g.variants.length < 2) return;
      g.variants.forEach(function (p) {
        if (META[p.id].vlabel === '규격 미표기') META[p.id].vlabel = '규격 상담';
      });
    });
    GROUPS.forEach(function (g) {
      if (g.variants.length < 2) return;
      /* 규격이 모두 같은 형태뿐이면 카드 이름에 그 형태를 그대로 남긴다 (다용도곰솥·매운탕냄비) */
      var sig = {};
      g.variants.forEach(function (p) {
        var f = (META[p.id].forms || []).join(' ');
        sig[f] = (sig[f] || 0) + 1;
      });
      var keys = Object.keys(sig);
      if (keys.length === 1 && keys[0]) {
        g.base = META[g.variants[0].id].base;
        return;
      }
      /* 여러 형태가 섞이면 시리즈 이름만 쓰되, 모든 규격이 냄비류면 '냄비'를 붙인다 */
      var allPot = g.variants.every(function (p) {
        return (META[p.id].forms || []).indexOf('냄비') >= 0;
      });
      if (allPot && !/냄비$/.test(g.base)) g.base += '냄비';
    });
    /* 모든 규격에 똑같이 붙는 표기(예: 품명 끝의 '2')는 규격을 구분하지 않으므로 라벨에서 뺐다.
       빼고 나서도 라벨이 서로 겹치지 않을 때만 적용한다. */
    GROUPS.forEach(function (g) {
      if (g.variants.length < 2) return;
      var shared = null;
      g.variants.forEach(function (p) {
        if (p.vl) { shared = []; return; }
        var f = (META[p.id].forms || []).slice();
        shared = shared === null ? f : shared.filter(function (t) { return f.indexOf(t) >= 0; });
      });
      if (!shared || !shared.length) return;
      /* 크기·형태어(편수·양수·대)는 이름에 없더라도 카드 이름에 남는 경우가 많아 그대로 두고,
         숫자만 된 표기(품명 끝의 '2' 등)만 뺀다. */
      shared = shared.filter(function (t) { return /^\d+$/.test(t); });
      /* 카드 이름에 이미 들어 있는 표기(통…냄비 카드의 '냄비')도 라벨에서 뺀다 */
      g.variants.forEach(function (p) {
        (META[p.id].forms || []).forEach(function (t) {
          if (t.length > 1 && shared.indexOf(t) < 0 && g.base.indexOf(t) >= 0) shared.push(t);
        });
      });
      if (!shared.length) return;
      var seen = {}, ok = true;
      g.variants.forEach(function (p) {
        var l = p.vl || labelWith(p, shared);
        if (seen[l]) ok = false;
        seen[l] = 1;
      });
      if (!ok) return;
      g.variants.forEach(function (p) { if (!p.vl) META[p.id].vlabel = labelWith(p, shared); });
    });
    GROUPS.forEach(function (g) {
      if (g.variants.length < 2) return;
      /* 규격 표기가 모두 소·중·대처럼 크기어로 시작하면 그 순서대로(치수·용량이 없어도 소 → 중 → 대).
         크기어가 섞여 있으면(주니어·드럼 등) 예전처럼 치수·품명 순서를 지킨다. */
      var allRank = g.variants.every(function (p) { return sizeWordRank(metaOf(p).vlabel); });
      g.variants.sort(function (a, b) {
        if (allRank) {
          var ra = sizeWordRank(metaOf(a).vlabel), rb = sizeWordRank(metaOf(b).vlabel);
          if (ra !== rb) return ra - rb;
        }
        var x = sizeValue(a), y = sizeValue(b);
        if (x !== null && y !== null && x !== y) return x - y;
        return String(metaOf(a).vlabel).localeCompare(String(metaOf(b).vlabel), 'ko');
      });
    });
  })();

  function sizeValue(p) {
    var s = specsOf(p)[0];
    if (!s) return null;
    var v = parseFloat(s.v);
    if (isNaN(v)) return null;
    return s.u === 'mm' ? v / 10 : v;
  }

  /* ── 검색어 정규화 — B2B 현장에서 같이 쓰는 말을 하나로 모은다 ──────
     바트↔밧드 · 중화팬·중국팬→웍 · 곰국→곰솥 · 후라이팬→프라이팬 · 스텐→스테인리스
     검색어와 카드 색인 양쪽에 같은 규칙을 적용해야 어느 쪽으로 처도 같은 결과가 나온다 */
  var SYN_PAIRS = [
    [/후라이팬/g, '프라이팬'],
    [/중화팬|중국팬/g, '웍'],
    [/바트/g, '밧드'],
    [/곰국/g, '곰솥'],
    [/스텐(?!인리스)/g, '스테인리스']
  ];
  function normalizeQuery(t) {
    var s = String(t).toLowerCase();
    SYN_PAIRS.forEach(function (pair) { s = s.replace(pair[0], pair[1]); });
    return s.replace(/\s+/g, ' ').trim();
  }
  /* 띄어쓰기 무시 비교용 — 검색어와 색인 양쪽에서 공백을 모두 지운 형태를 함께 둔다.
     '사각다용도'로 쳐도 '사각 다용도', '진공걸이'로 쳐도 '진공 걸이'가 걸리게. */
  function squeezeQuery(t) {
    return String(t).replace(/\s+/g, '');
  }

  function groupText(g) {
    if (g.gk === null) {
      var parts = [g.base, g.b, CAT_LABEL[g.c]];
      g.variants.forEach(function (p) {
        parts.push(p.n, p.code || '', specText(p), metaOf(p).vlabel);
      });
      if (g.extra) parts.push(g.extra.join(' '));
      g.gk = normalizeQuery(parts.join(' '));
      g.gkn = squeezeQuery(g.gk);
    }
    return g.gk;
  }
  function groupNoSpace(g) {
    groupText(g);
    if (g.gkn === undefined) g.gkn = squeezeQuery(g.gk);
    return g.gkn;
  }

  /* 붙여 쓴 검색어를 두 글자씩 끊어(마지막이 한 글자로 남지 않게) 그 조각이 색인에 차례대로 있는지 본다.
     '진공걸이' → 진공·걸이 → '… 진공 흡착 걸이 …' 에 차례대로 있으므로 맞음.
     낱말 사이에 수식어가 낀 이름('진공 흡착 걸이')을 붙여 쳐도 찾기 위한 마지막 단계다. */
  function chunkedMatch(text, compact) {
    var pieces = [], i = 0;
    while (i < compact.length) {
      var size = (compact.length - i === 3) ? 3 : 2;
      pieces.push(compact.substr(i, size));
      i += size;
    }
    if (pieces.length < 2) return false;
    var at = 0;
    for (i = 0; i < pieces.length; i += 1) {
      at = text.indexOf(pieces[i], at);
      if (at < 0) return false;
      at += pieces[i].length;
    }
    return true;
  }

  /* 카드 하나가 검색어와 얼마나 맞는지 — 0 띄어쓰기까지 같은 글자열, 1 띄어쓰기만 다름,
     2 낱말 사이에 다른 말이 낌. 맞으면 0~2, 아니면 -1. 앞 단계가 뒤 단계보다 앞에 보이게 한다. */
  function matchRank(g, q, compact) {
    if (groupText(g).indexOf(q) >= 0) return 0;
    if (compact && groupNoSpace(g).indexOf(compact) >= 0) return 1;
    if (compact.length >= 4 && chunkedMatch(groupNoSpace(g), compact)) return 2;
    return -1;
  }

  /* 카드 대표 이미지 — 대표로 지정된 사진(rep) → 묶인 규격 가운데 실제 제품 사진 → 첫 규격 */
  function cardPhoto(vs) {
    var i;
    for (i = 0; i < vs.length; i += 1) if (vs[i].rep && vs[i].img) return vs[i];
    for (i = 0; i < vs.length; i += 1) if (vs[i].img) return vs[i];
    return vs[0];
  }

  /* 카드 정렬 순위(실사진 우선) — 사진이 있으면 사진을 앞에서 바로 보실 수 있게 두되,
     실제로 취급하는 품목이 먼저 오도록 취급문의를 그 다음으로 내린다.
       0 실사진 + 일반 취급(일부 규격만 취급문의인 '일부 취급문의' 포함 — 취급 규격이 있음)
       1 실사진 + 카드 전체가 취급문의
       2 예시 이미지 + 일반 취급
       3 예시 이미지 + 카드 전체가 취급문의 */
  function cardRank(vs) {
    var shot = !!cardPhoto(vs).img;
    var allInq = vs.every(function (p) { return p.inq; });
    if (shot) return allInq ? 1 : 0;
    return allInq ? 3 : 2;
  }

  /* 사진 컷 수 — 같은 시리즈 규격(예: 6·8·10인용)에 같은 사진을 함께 쓰므로 파일 기준으로 센다 */
  var SHOT_IMG = {};
  PRODUCTS.forEach(function (p) { if (p.img) SHOT_IMG[p.img] = 1; });
  var SHOT_COUNT = Object.keys(SHOT_IMG).length;

  var state = { q: '', qn: '', qraw: '', cat: 'all', brand: '', size: '', sort: 'photo' }; /* 기본: 실사진 우선 */
  /* 검색어 한 곳에서만 넣는다 — 띄어쓰기 그대로(q)·무시(qn)·주소에 실을 원문(qraw)을 함께 맞춘다 */
  function setQuery(raw) {
    state.qraw = String(raw == null ? '' : raw).trim();
    state.q = normalizeQuery(state.qraw);
    state.qn = squeezeQuery(state.q);
  }

  /* 한 번에 그리는 카드 수 — 1,398개를 한꺼번에 만들지 않고 60개씩 붙인다 */
  var PAGE_SIZE = 60;
  var shown = PAGE_SIZE;
  var lastList = null;

  var $ = function (id) { return document.getElementById(id); };
  var grid = $('grid'), countEl = $('count'), emptyEl = $('empty');
  var moreWrap = $('catMore'), moreBtn = $('moreBtn');

  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ── 분류 칩 ────────────────────────────────────────────────── */
  var chipWrap = $('catChips');
  function cardCountOf(k) {
    var n = 0;
    GROUPS.forEach(function (g) { if (k === 'all' || g.c === k) n += 1; });
    return n;
  }
  if (chipWrap) {
    var allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'chip is-on';
    allBtn.setAttribute('data-cat', 'all');
    allBtn.setAttribute('aria-pressed', 'true');
    allBtn.innerHTML = '전체 <b>' + num(GROUPS.length) + '</b>';
    chipWrap.appendChild(allBtn);
    CATS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('data-cat', c.k);
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = c.label + ' <b>' + num(cardCountOf(c.k)) + '</b>';
      chipWrap.appendChild(b);
    });
    chipWrap.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-cat]');
      if (!btn) return;
      setCat(btn.getAttribute('data-cat'));
    });
  }

  function setCat(key) {
    state.cat = key;
    if (chipWrap) {
      Array.prototype.forEach.call(chipWrap.children, function (c) {
        var on = c.getAttribute('data-cat') === key;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    paintCatHead();
    render();
  }

  /* 선택한 분류의 머리글(이미지·소개·개수) — 2026-11-23 개편안의 분류 머리 디자인 */
  var catHead = $('catHead');
  function paintCatHead() {
    if (!catHead) return;
    if (state.cat === 'all' || !CAT_LABEL[state.cat]) { catHead.hidden = true; return; }
    var k = state.cat;
    var items = PRODUCTS.filter(function (p) { return p.c === k; }).length;
    var img = $('chHeadImg'), name = $('chHeadName'), desc = $('chHeadDesc'), cnt = $('chHeadCount');
    if (img) { img.src = 'assets/products/' + (CAT_IMG[k] || 'cat-01-pot') + '.jpg'; img.alt = CAT_LABEL[k] + ' 예시'; }
    if (name) name.textContent = CAT_LABEL[k];
    if (desc) desc.textContent = CAT_DESC[k] || '';
    if (cnt) cnt.textContent = num(cardCountOf(k)) + '개 카드 · ' + num(items) + '개 품목';
    catHead.hidden = false;
  }

  /* ── 브랜드·규격·정렬 ───────────────────────────────────────── */
  var brandSel = $('brandSel');
  if (brandSel) {
    var brands = [];
    var brandCards = {};
    GROUPS.forEach(function (g) {
      if (brands.indexOf(g.b) < 0) brands.push(g.b);
      brandCards[g.b] = (brandCards[g.b] || 0) + 1;
    });
    brands.sort(function (a, b) { return a.localeCompare(b, 'ko'); });
    brands.forEach(function (b) {
      var o = document.createElement('option');
      o.value = b;
      o.textContent = b + ' (' + num(brandCards[b]) + ')';
      brandSel.appendChild(o);
    });
    brandSel.addEventListener('change', function () { state.brand = brandSel.value; render(); });
  }

  var sizeSel = $('sizeSel');
  if (sizeSel) sizeSel.addEventListener('change', function () { state.size = sizeSel.value; render(); });
  var sortSel = $('sortSel');
  if (sortSel) sortSel.addEventListener('change', function () { state.sort = sortSel.value; render(); });

  /* ── 검색 ───────────────────────────────────────────────────── */
  var q = $('q'), qClear = $('qClear');
  if (q) {
    q.addEventListener('input', function () {
      setQuery(q.value);
      if (qClear) qClear.hidden = !q.value;
      /* 검색은 전체 분류에서 찾는다 — 분류 칩이 눌려 있으면 함께 풀어 준다 */
      if (state.q && state.cat !== 'all') { setCat('all'); return; }
      render();
    });
  }
  if (qClear) {
    qClear.addEventListener('click', function () {
      q.value = ''; setQuery(''); qClear.hidden = true; q.focus(); render();
    });
  }

  /* ── 필터 결과 (대표 카드 목록) ──────────────────────────────── */
  function cardTitle(v) {
    if (v.variants.length > 1) return v.base;
    /* 규격이 한 줄로 합쳐진 시리즈 카드는, 품명이 시리즈 이름을 담고 있지 않을 때만 시리즈 이름을 쓴다
       (예: 남양한방주전자-6.3L → 한방주전자 / 다용도집게대 → 그대로) */
    var n = v.variants[0].n;
    return (v.ser && n.indexOf(v.ser) !== 0) ? v.base : n;
  }

  function filtered() {
    var list = [];
    GROUPS.forEach(function (g) {
      if (state.cat !== 'all' && g.c !== state.cat) return;
      if (state.brand && g.b !== state.brand) return;
      var mk = 0;
      if (state.q) {
        mk = matchRank(g, state.q, state.qn);
        if (mk < 0) return;
      }
      var vs = g.variants;
      if (state.size === 'none') {
        /* '규격 미표기' 는 규격을 하나도 못 읽은 카드만 — 일부만 비어 있는 카드가
           '5종 규격' 카드로 섞이지 않게 한다 */
        if (!vs.every(function (p) { return p.g.none; })) return;
      } else if (state.size) {
        vs = vs.filter(function (p) { return p.g[state.size]; });
        if (!vs.length) return;
      }
      list.push({ b: g.b, base: g.base, c: g.c, ser: g.ser, variants: vs, mk: mk });
    });
    if (state.sort === 'photo') {
      /* 실제 제품 사진이 있는 카드를 먼저, 그 안에서 취급문의 카드는 뒤로 — 사진을 앞에서 바로 보시고
         실제 취급 품목을 먼저 보실 수 있게. 같은 순위 안에서는 분류순 → 품목명 순서 그대로 */
      list.sort(function (a, b) {
        return (a.mk - b.mk) || (cardRank(a.variants) - cardRank(b.variants)) || (CAT_ORDER[a.c] - CAT_ORDER[b.c]) || cardTitle(a).localeCompare(cardTitle(b), 'ko');
      });
    } else if (state.sort === 'name') {
      list.sort(function (a, b) { return (a.mk - b.mk) || cardTitle(a).localeCompare(cardTitle(b), 'ko'); });
    } else if (state.sort === 'brand') {
      list.sort(function (a, b) {
        return (a.mk - b.mk) || a.b.localeCompare(b.b, 'ko') || cardTitle(a).localeCompare(cardTitle(b), 'ko');
      });
    } else {
      list.sort(function (a, b) {
        return (a.mk - b.mk) || (CAT_ORDER[a.c] - CAT_ORDER[b.c]) || cardTitle(a).localeCompare(cardTitle(b), 'ko');
      });
    }
    return list;
  }

  /* ── 견적 바구니 (localStorage) ──────────────────────────────── */
  var KEY = 'gc_quote_v1';
  var basket = [];
  try {
    var saved = JSON.parse(window.localStorage.getItem(KEY) || '[]');
    if (Array.isArray(saved)) basket = saved.filter(function (x) { return x && x.n; });
  } catch (e) { basket = []; }

  function saveBasket() {
    try { window.localStorage.setItem(KEY, JSON.stringify(basket)); } catch (e) {}
    paintCount();
  }
  /* 취급문의 품목인지 — 담을 때 표시(q)를 저장하되, 그 전에 담아 둔 바구니도
     현재 카탈로그에서 다시 확인해 표시가 빠지지 않게 한다 */
  var INQ_LOOKUP = {};
  PRODUCTS.forEach(function (p) { if (p.inq) INQ_LOOKUP[p.b + '|' + p.n] = 1; });
  function isInqItem(it) {
    return it.q === 1 || INQ_LOOKUP[it.b + '|' + it.n] === 1;
  }
  function inBasket(p) {
    return basket.some(function (x) { return x.n === p.n && x.b === p.b; });
  }
  function addToBasket(p) {
    if (inBasket(p)) return false;
    basket.push({ n: p.n, b: p.b, c: p.c, s: specText(p), q: p.inq ? 1 : 0 });
    saveBasket();
    paintBasket();
    return true;
  }
  function removeFromBasket(i) {
    basket.splice(i, 1);
    saveBasket();
    paintBasket();
    render(true);
  }
  function paintCount() {
    [$('basketCount'), $('basketCount2')].forEach(function (el) { if (el) el.textContent = String(basket.length); });
    var b = $('basketOpen');
    if (b) b.classList.toggle('has-items', basket.length > 0);
  }

  var basketEl = $('basket'), basketList = $('basketList'), basketEmpty = $('basketEmpty'),
      basketInq = $('basketInq');
  function paintBasket() {
    if (!basketList) return;
    basketList.innerHTML = '';
    var inqCount = 0;
    basket.forEach(function (it, i) {
      var inq = isInqItem(it);
      if (inq) inqCount += 1;
      var li = document.createElement('li');
      li.className = inq ? 'is-inq' : '';
      var txt = document.createElement('span');
      txt.className = 'bl-txt';
      var nameLine = document.createElement('span');
      nameLine.className = 'bl-name';
      var strong = document.createElement('strong');
      strong.textContent = it.n;
      nameLine.appendChild(strong);
      if (inq) {
        var tag = document.createElement('span');
        tag.className = 'bl-inq';
        tag.textContent = '취급문의';
        tag.title = '공장 재고 확인 후 발주 가능한 품목입니다.';
        nameLine.appendChild(tag);
      }
      var meta = document.createElement('em');
      meta.textContent = it.b + (it.s ? ' · ' + it.s : '');
      txt.appendChild(nameLine);
      txt.appendChild(meta);
      var by = document.createElement('button');
      by.type = 'button';
      by.className = 'bl-del';
      by.setAttribute('aria-label', it.n + (inq ? ' (취급문의)' : '') + ' 삭제');
      by.textContent = '✕';
      by.addEventListener('click', function () { removeFromBasket(i); });
      li.appendChild(txt);
      li.appendChild(by);
      basketList.appendChild(li);
    });
    if (basketEmpty) basketEmpty.hidden = basket.length > 0;
    if (basketInq) {
      basketInq.hidden = inqCount === 0;
      basketInq.textContent = '취급문의 ' + inqCount + '건이 담겨 있습니다. 취급문의 품목은 공장 재고 확인 후 발주 가능하며, 규격·납기는 상담으로 확인해 드립니다.';
    }
    paintCount();
  }

  function setBasketOpen(open) {
    if (!basketEl) return;
    basketEl.hidden = !open;
    basketEl.classList.toggle('is-open', open);
    document.body.classList.toggle('basket-lock', open);
    var b = $('basketOpen');
    if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  var bo = $('basketOpen'); if (bo) bo.addEventListener('click', function () { setBasketOpen(basketEl.hidden); });
  var bc = $('basketClose'); if (bc) bc.addEventListener('click', function () { setBasketOpen(false); });
  var bclear = $('basketClear');
  if (bclear) bclear.addEventListener('click', function () {
    basket = []; saveBasket(); paintBasket(); render(true);
  });

  /* ── 견적 목록을 문의 폼으로 넘긴다 ─────────────────────────── */
  function toInquiry(items) {
    var payload = items.map(function (it) {
      return {
        n: it.n, b: it.b, c: CAT_LABEL[it.c] || it.c || '', s: it.s || '',
        q: isInqItem(it) ? 1 : 0
      };
    });
    try { window.sessionStorage.setItem('gc_quote_items', JSON.stringify(payload)); } catch (e) {}
    window.location.href = 'index.html#contact';
  }

  var quoteGo = $('quoteGo');
  if (quoteGo) quoteGo.addEventListener('click', function () {
    if (!basket.length) { setBasketOpen(true); return; }
    toInquiry(basket);
  });

  /* ── 품목 상세 (규격 선택) ──────────────────────────────────── */
  var dlg = $('pdetail');
  var pdName = $('pdName'), pdBrand = $('pdBrand'), pdCat = $('pdCat'),
      pdSpec = $('pdSpec'), pdImg = $('pdImg'), pdImgCap = $('pdImgCap'),
      pdNote = $('pdNote'), pdAdd = $('pdAdd'), pdAsk = $('pdAsk'), pdInq = $('pdInq'),
      pdSizesBox = $('pdSizes'), pdSizeChips = $('pdSizeChips'),
      pdSizeCount = $('pdSizeCount'), pdVariant = $('pdVariant'),
      pdPackRow = $('pdPackRow'), pdPack = $('pdPack');
  var current = null;      /* 열려 있는 카드 */
  var currentItem = null;  /* 카드에서 선택된 규격의 품목 */

  function paintVariant(p) {
    var multi = current && current.variants.length > 1;
    pdName.textContent = multi ? current.base : p.n;
    pdBrand.textContent = p.b;
    pdCat.textContent = CAT_LABEL[p.c] || '';
    /* 모달 상단 '규격' — 선택한 규격이 그대로 보이도록 한다. 규격 칩 표기(vl)가 있으면 그것을,
       없으면 치수·용량, 둘 다 없으면 상담 확인 */
    var vlab = metaOf(p).vlabel;
    pdSpec.textContent = (vlab && vlab !== '규격 미표기') ? vlab : (specText(p) || '규격 미표기 — 상담 확인');
    if (pdVariant) {
      pdVariant.hidden = !multi;
      pdVariant.textContent = multi ? p.n : '';
    }
    if (pdPackRow) {
      pdPackRow.hidden = !p.pk;
      if (pdPack) pdPack.textContent = p.pk ? p.pk + '개' : '';
    }
    var real = !!p.img;
    if (pdInq) {
      pdInq.hidden = !p.inq;
      pdInq.textContent = '취급문의 품목은 공장 재고 확인 후 발주 가능합니다. 규격·납기는 상담으로 확인해 드립니다.';
    }
    pdImg.src = imageFor(p);
    pdImg.alt = p.n + ' — ' + (CAT_LABEL[p.c] || '') + (real ? ' 제품 이미지' : ' 품목 예시 이미지');
    if (pdImgCap) pdImgCap.textContent = real ? '제조사·유통 카탈로그 실제 제품 사진 · 실제 제품과 다를 수 있음' : '품목 예시 이미지 · 실제 제품과 다를 수 있음';
    pdNote.textContent = p.inq
      ? '표기된 규격은 상품명 기준입니다. 실제 규격·포장 단위는 상담으로 확인해 드립니다.'
      : (p.u
        ? '브랜드 공식 홈페이지에 게시된 취급 품목입니다. 실제 재고·규격·납기는 상담으로 확인합니다.'
        : '취급 품목으로 정리한 상품입니다. 실제 재고·규격·납기는 상담으로 확인합니다.');
    pdAdd.textContent = inBasket(p) ? '담김 ✓' : (multi ? '이 규격 견적 담기' : '견적 담기');
    if (pdSizeChips) {
      Array.prototype.forEach.call(pdSizeChips.children, function (chip) {
        var on = chip.getAttribute('data-id') === p.id;
        chip.classList.toggle('is-on', on);
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
  }

  function selectVariant(p) {
    if (!p) return;
    currentItem = p;
    paintVariant(p);
  }

  function openDetail(view, pick) {
    if (!dlg || !dlg.showModal) return;
    current = view;
    var vs = view.variants;
    if (pdSizeChips) pdSizeChips.innerHTML = '';
    if (pdSizesBox) pdSizesBox.hidden = vs.length < 2;
    if (pdSizeCount) pdSizeCount.textContent = vs.length > 1 ? '· ' + vs.length + '종' : '';
    if (vs.length > 1 && pdSizeChips) {
      var inqN = 0;
      vs.forEach(function (p) { if (p.inq) inqN += 1; });
      var mixed = inqN > 0 && inqN < vs.length;
      vs.forEach(function (p) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'size-chip';
        chip.setAttribute('data-id', p.id);
        chip.setAttribute('aria-pressed', 'false');
        chip.textContent = metaOf(p).vlabel + (mixed && p.inq ? ' · 취급문의' : '');
        chip.title = p.n;
        chip.addEventListener('click', function () { selectVariant(p); });
        pdSizeChips.appendChild(chip);
      });
    }
    selectVariant(pick || vs[0]);
    dlg.showModal();
  }

  var pdClose = $('pdClose');
  if (pdClose) pdClose.addEventListener('click', function () { if (dlg) dlg.close(); });
  if (dlg) dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  if (pdAdd) pdAdd.addEventListener('click', function () {
    if (!currentItem) return;
    var added = addToBasket(currentItem);
    pdAdd.textContent = added ? '담김 ✓' : '이미 담김';
    render(true);
    if (dlg && dlg.open) dlg.close();
    setBasketOpen(true);
  });
  if (pdAsk) pdAsk.addEventListener('click', function (e) {
    if (!currentItem) return;
    e.preventDefault();
    toInquiry([{
      n: currentItem.n, b: currentItem.b, c: currentItem.c, s: specText(currentItem),
      q: currentItem.inq ? 1 : 0
    }]);
  });

  /* ── 실제 제품 사진 모아보기 ───────────────────────────────
     사진 1,045컷을 한 번에 DOM으로 만들면 클릭 직후 화면이 멈춘다(품목 2,443건을 사진마다
     filter로 훑어 255만 번 비교하는 구조였다). 사진 → 품목 역인덱스를 한 번만 만들어 두고
     60컷씩 나눠 그린다. 대화상자를 열면 즉시 첫 60컷이 보이고, 끝까지 스크롤하면 이어서 채운다. */
  var shotDlg = $('shotGallery'), shotGrid = $('shotGrid');
  var shotMoreWrap = $('shotMore'), shotMoreBtn = $('shotMoreBtn');
  var SHOTS = null, shotShown = 0;
  var SHOT_PAGE = 60;
  var shotObserver = null;

  function shotList() {
    if (SHOTS) return SHOTS;
    var byImg = new Map(), order = [];
    PRODUCTS.forEach(function (p) {
      if (!p.img) return;
      var arr = byImg.get(p.img);
      if (!arr) { arr = []; byImg.set(p.img, arr); order.push(p.img); }
      arr.push(p);
    });
    SHOTS = order.map(function (img) {
      var same = byImg.get(img);
      var sorted = same.slice().sort(function (a, b) {
        var x = sizeValue(a), y = sizeValue(b);
        if (x !== null && y !== null && x !== y) return x - y;
        return 0;
      });
      var p = same[0];
      return { p: p, name: same.length > 1 ? metaOf(p).base : p.n, same: sorted };
    });
    return SHOTS;
  }

  function shotTile(item) {
    var p = item.p;
    var fig = document.createElement('button');
    fig.type = 'button';
    fig.className = 'shot';
    var im = document.createElement('img');
    setPhoto(im, p, 320);
    im.alt = item.name + ' — ' + (CAT_LABEL[p.c] || '') + ' 실제 제품 사진';
    im.width = 320; im.height = 320;
    im.loading = 'lazy';
    im.decoding = 'async';
    var cap = document.createElement('span');
    cap.className = 'shot-cap';
    var strong = document.createElement('strong');
    strong.textContent = item.name;
    var em = document.createElement('em');
    em.textContent = p.b + ' · ' + (CAT_LABEL[p.c] || '') + (item.same.length > 1 ? ' · ' + sizeSummary(item.same) : '');
    cap.appendChild(strong);
    cap.appendChild(em);
    fig.appendChild(im);
    fig.appendChild(cap);
    fig.addEventListener('click', function () { openFromProduct(p); });
    return fig;
  }

  function paintShots(to) {
    if (!shotGrid) return;
    var list = shotList();
    var end = Math.min(to, list.length);
    if (end <= shotShown) return;
    var frag = document.createDocumentFragment();
    for (var i = shotShown; i < end; i += 1) frag.appendChild(shotTile(list[i]));
    shotGrid.appendChild(frag);
    /* 감시용 끝 표시는 항상 마지막 항목으로 — 그래야 이어 그리기가 순서대로 붙는다 */
    if (shotSentinel) shotGrid.appendChild(shotSentinel);
    shotShown = end;
    var rest = list.length - shotShown;
    if (shotMoreWrap) shotMoreWrap.hidden = rest <= 0;
    if (shotMoreBtn) {
      shotMoreBtn.hidden = rest <= 0;
      shotMoreBtn.textContent = '사진 더 보기 (남은 ' + num(rest) + '컷)';
    }
    /* 끝이 화면에 들어와 있으면 이어서 더 그린다 */
    if (shotObserver && shotSentinel && rest > 0) { shotObserver.disconnect(); shotObserver.observe(shotSentinel); }
  }

  var shotSentinel = null;
  if (shotGrid) {
    shotSentinel = document.createElement('div');
    shotSentinel.className = 'shot-sentinel';
    shotSentinel.setAttribute('aria-hidden', 'true');
    shotGrid.appendChild(shotSentinel);
  }
  if (shotSentinel && window.IntersectionObserver && shotGrid) {
    shotObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) paintShots(shotShown + SHOT_PAGE); });
    }, { root: shotGrid, rootMargin: '400px' });
  }
  if (shotMoreBtn) shotMoreBtn.addEventListener('click', function () { paintShots(shotShown + SHOT_PAGE); });

  function openGallery() {
    if (!shotDlg || !shotDlg.showModal) return;
    shotDlg.showModal();
    if (shotGrid) shotGrid.scrollTop = 0;
    paintShots(shotShown ? shotShown : SHOT_PAGE);
  }
  function openFromProduct(p) {
    var view = null;
    GROUPS.some(function (g) {
      if (g.variants.indexOf(p) >= 0) { view = g; return true; }
      return false;
    });
    if (shotDlg && shotDlg.open) shotDlg.close();
    if (view) openDetail(view, p);
  }
  var shotOpen = $('shotOpen');
  if (shotOpen) shotOpen.addEventListener('click', openGallery);
  var shotClose = $('shotClose');
  if (shotClose) shotClose.addEventListener('click', function () { shotDlg.close(); });
  if (shotDlg) shotDlg.addEventListener('click', function (e) { if (e.target === shotDlg) shotDlg.close(); });

  /* ── 목록 그리기 ────────────────────────────────────────────── */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function render(keepShown) {
    if (!grid) return;
    var list = filtered();
    lastList = list;
    var total = list.length;
    /* 보던 개수를 유지하되, 걸러진 목록보다 많이 그리지 않는다(빈 카드 참조 오류 방지) */
    shown = keepShown ? Math.min(Math.max(PAGE_SIZE, shown), total) : Math.min(PAGE_SIZE, total);
    grid.innerHTML = '';
    if (countEl) {
      var filteredNow = state.cat !== 'all' || state.brand || state.q || state.size;
      countEl.innerHTML = filteredNow
        ? '<strong>' + num(total) + '</strong>개 카드' +
          (state.cat !== 'all' ? ' · ' + esc(CAT_LABEL[state.cat]) : '') +
          ' <span class="cat-count-all">/ 전체 ' + num(GROUPS.length) + '개 카드 · ' + num(PRODUCTS.length) + '개 품목</span>'
        : '대표 카드 <strong>' + num(total) + '</strong>개 <span class="cat-count-all">/ 취급 품목 ' + num(PRODUCTS.length) + '개 · 실제 제품 사진 ' + num(SHOT_COUNT) + '컷</span>';
    }
    if (emptyEl) emptyEl.hidden = total > 0;
    appendCards(list, 0, shown);
    paintMore(total);
    syncUrl();
  }

  function paintMore(total) {
    if (!moreBtn) return;
    var rest = total - shown;
    if (moreWrap) moreWrap.hidden = rest <= 0;
    moreBtn.hidden = rest <= 0;
    if (rest > 0) moreBtn.textContent = '더 보기 (남은 ' + num(rest) + '개)';
  }

  if (moreBtn) {
    moreBtn.addEventListener('click', function () {
      var list = lastList || filtered();
      var to = Math.min(shown + PAGE_SIZE, list.length);
      appendCards(list, shown, to);
      shown = to;
      paintMore(list.length);
    });
  }

  function appendCards(list, from, to) {
    if (!grid || to <= from) return;
    var frag = document.createDocumentFragment();
    for (var idx = from; idx < to; idx += 1) frag.appendChild(buildCard(list[idx]));
    grid.appendChild(frag);
  }

  /* 대표 카드가 품고 있는 규격 설명 — "8종 · 20cm~34cm" */
  function sizeSummary(vs) {
    var nums = [], unit = null, ok = true;
    vs.forEach(function (p) {
      var s = specsOf(p)[0];
      if (!s || typeof s.v !== 'number' || (s.u !== 'cm' && s.u !== 'mm' && s.u !== 'L' && s.u !== 'ml')) ok = false;
      else {
        if (unit && unit !== s.u) ok = false;
        unit = s.u;
        nums.push(s.v);
      }
    });
    if (ok && nums.length) {
      var mn = Math.min.apply(null, nums), mx = Math.max.apply(null, nums);
      var u = unit === 'mm' ? 'mm' : unit;
      return mn === mx ? mn + u : mn + u + '~' + mx + u;
    }
    var labels = vs.map(function (p) { return metaOf(p).vlabel; });
    return labels.slice(0, 3).join(' · ') + (labels.length > 3 ? ' 외' : '');
  }

  function buildCard(view) {
    var vs = view.variants;
    var multi = vs.length > 1;
    var photo = cardPhoto(vs);
    var title = cardTitle(view);
    var card = document.createElement('article');
    card.className = 'pcard' + (multi ? ' pcard-group' : '');

    var media = document.createElement('button');
    media.type = 'button';
    media.className = 'pcard-media';
    media.setAttribute('aria-label', title + ' 상세 보기');
    var img = document.createElement('img');
    setPhoto(img, photo, 400);
    img.alt = photo.n + ' — ' + (CAT_LABEL[view.c] || '') + (photo.img ? ' 실제 제품 사진' : ' 품목 예시 이미지');
    img.width = 800; img.height = 800;
    img.loading = 'lazy';
    img.decoding = 'async';
    media.appendChild(img);
    if (photo.img) {
      var tag = document.createElement('span');
      tag.className = 'pcard-shot';
      tag.textContent = '실사진';
      media.appendChild(tag);
    }
    /* 취급문의 — 공장 재고 확인 후 발주 가능한 품목 */
    var inqN = 0;
    vs.forEach(function (p) { if (p.inq) inqN += 1; });
    if (inqN) {
      var inqTag = document.createElement('span');
      inqTag.className = 'pcard-inq' + (inqN === vs.length ? '' : ' is-part');
      inqTag.textContent = inqN === vs.length ? '취급문의' : '일부 취급문의';
      inqTag.title = inqN === vs.length
        ? '취급문의 품목은 공장 재고 확인 후 발주 가능합니다. 상담으로 확인해 드립니다.'
        : '이 카드의 일부 규격은 공장 재고 확인 후 발주 가능합니다. 상담으로 확인해 드립니다.';
      media.appendChild(inqTag);
    }
    /* 카드에 보이는 사진의 규격을 기본 선택해 연다 */
    media.addEventListener('click', function () { openDetail(view, photo); });

    var body = document.createElement('div');
    body.className = 'pcard-body';

    var meta = document.createElement('p');
    meta.className = 'pcard-meta';
    meta.innerHTML = '<span>' + esc(view.b) + '</span><span>' + esc(CAT_LABEL[view.c] || '') + '</span>';

    var h = document.createElement('h3');
    h.className = 'pcard-name';
    var nameBtn = document.createElement('button');
    nameBtn.type = 'button';
    nameBtn.textContent = title;
    nameBtn.addEventListener('click', function () { openDetail(view, photo); });
    h.appendChild(nameBtn);

    var spec = document.createElement('p');
    spec.className = 'pcard-spec';
    if (multi) {
      spec.innerHTML = '<span class="pcard-size-badge">규격 ' + vs.length + '종</span> ' + esc(sizeSummary(vs));
    } else {
      spec.textContent = specText(vs[0]) ? '규격 ' + specText(vs[0]) : '규격 상담 확인';
    }

    var foot = document.createElement('div');
    foot.className = 'pcard-foot';
    var price = document.createElement('span');
    price.className = 'pcard-price';
    price.textContent = '가격 상담';
    var add = document.createElement('button');
    add.type = 'button';
    if (multi) {
      add.className = 'pcard-add is-pick';
      add.textContent = '규격 선택';
      /* 카드에 보이는 사진의 규격을 기본 선택해 연다(사진 클릭과 같은 동작) */
      add.addEventListener('click', function () { openDetail(view, photo); });
    } else {
      var p = vs[0];
      add.className = 'pcard-add' + (inBasket(p) ? ' is-in' : '');
      add.textContent = inBasket(p) ? '담김 ✓' : '+ 견적 담기';
      add.addEventListener('click', function () {
        if (addToBasket(p)) {
          add.textContent = '담김 ✓';
          add.classList.add('is-in');
        }
        setBasketOpen(true);
      });
    }
    foot.appendChild(price);
    foot.appendChild(add);

    body.appendChild(meta);
    body.appendChild(h);
    body.appendChild(spec);
    body.appendChild(foot);
    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  /* ── 수치 표기(SSOT) ────────────────────────────────────
     화면의 품목·카드·사진·브랜드 수는 모두 카탈로그에서 센 값으로 채운다.
     HTML에 적힌 숫자는 JS 없이 볼 때만 쓰는 기본값이다. */
  var SSOT = { items: PRODUCTS.length, cards: GROUPS.length, photos: SHOT_COUNT, brands: 0 };
  var BRAND_COUNT = {};
  (function () {
    PRODUCTS.forEach(function (p) { BRAND_COUNT[p.b] = (BRAND_COUNT[p.b] || 0) + 1; });
    SSOT.brands = Object.keys(BRAND_COUNT).length;
  })();
  var TOP_BRANDS = document.querySelectorAll('#brands .bsum').length;

  function fillSsot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-ssot]'), function (el) {
      var k = el.getAttribute('data-ssot');
      var v = SSOT[k];
      if (k === 'brandsTop') v = TOP_BRANDS;
      if (k === 'brandsRest') v = Math.max(SSOT.brands - TOP_BRANDS, 0);
      if (v === undefined) return;
      el.textContent = num(v);
    });
    /* 버튼처럼 flex 안에 글자를 넣으면 span이 flex 항목이 되어 띄어쓰기가 끼므로 통째로 바꾼다 */
    Array.prototype.forEach.call(document.querySelectorAll('[data-ssot-label]'), function (el) {
      var k = el.getAttribute('data-ssot-label');
      var v = SSOT[k];
      if (v === undefined) return;
      el.textContent = (k === 'photos' ? '실제 제품 사진 ' + num(v) + '컷 보기' : num(v));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-bcount]'), function (el) {
      var c = BRAND_COUNT[el.getAttribute('data-bcount')];
      el.textContent = c ? num(c) + '품목' : '상담 확인';
    });
  }

  /* ── 주소(URL) 동기화 ────────────────────────────────────
     products.html?cat=pot&brand=TOSCO&size=s3&sort=name&q=밧드
     검색어·분류·브랜드·규격·정렬을 바꾸면 주소도 따라 바뀌고, 그 주소로 열면 같은 화면이 된다. */
  var INIT_SEARCH = (function () {
    try { return new URLSearchParams(window.location.search).toString(); } catch (e) { return ''; }
  })();
  var urlReady = false;

  function syncUrl() {
    if (!urlReady) return;
    var sp = new URLSearchParams();
    if (state.cat && state.cat !== 'all') sp.set('cat', state.cat);
    if (state.brand) sp.set('brand', state.brand);
    if (state.size) sp.set('size', state.size);
    if (state.sort && state.sort !== 'photo') sp.set('sort', state.sort);
    if (state.qraw) sp.set('q', state.qraw);
    var qs = sp.toString();
    var url = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
    try { window.history.replaceState({ gc: 1 }, '', url); } catch (e) {}
  }

  function applyUrl(search) {
    var sp;
    try { sp = new URLSearchParams(search === undefined ? window.location.search : search); } catch (e) { return; }
    if (!sp.toString()) return;
    var cat = sp.get('cat'), brand = sp.get('brand'), size = sp.get('size'),
        sort = sp.get('sort'), kw = sp.get('q');
    if (cat && CAT_LABEL[cat] && chipWrap) {
      state.cat = cat;
      Array.prototype.forEach.call(chipWrap.children, function (c) {
        var on = c.getAttribute('data-cat') === cat;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      paintCatHead();
    }
    if (brand && brandSel) {
      var has = false;
      Array.prototype.forEach.call(brandSel.options, function (o) { if (o.value === brand) has = true; });
      if (has) { brandSel.value = brand; state.brand = brand; }
    }
    if (size && sizeSel) {
      var okSize = false;
      Array.prototype.forEach.call(sizeSel.options, function (o) { if (o.value === size) okSize = true; });
      if (okSize) { sizeSel.value = size; state.size = size; }
    }
    if (sort && sortSel) { sortSel.value = sort; state.sort = sort; }
    if (kw && q) {
      q.value = kw;
      setQuery(kw);
      if (qClear) qClear.hidden = !kw;
    }
    render();
  }

  fillSsot();
  paintBasket();
  paintCatHead();
  /* 첫 render는 주소를 건드리지 않고, 주소에 실린 조건을 먼저 읽어 적용한다 */
  applyUrl(INIT_SEARCH);
  urlReady = true;
  render();
  window.addEventListener('popstate', function () { applyUrl(); });
})();
