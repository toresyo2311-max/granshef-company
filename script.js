/* 주식회사 그랑쉐프 — corporate site interactions */
(function () {
  'use strict';

  document.documentElement.setAttribute('data-js-ready', 'true');

  var header = document.getElementById('siteHeader');
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');

  /* header state */
  var onScroll = function () {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 12);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* mobile menu */
  if (burger && nav) {
    var setMenu = function (open) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      nav.classList.toggle('open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 860) {
        nav.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  }

  /* reveal on scroll */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ?reveal=all — show every reveal block at once (captures, printing) */
  try {
    if (new URLSearchParams(window.location.search).get('reveal') === 'all') {
      revealEls.forEach(function (el) { el.classList.add('in'); });
    }
  } catch (e) {}

  /* stagger children of grids */
  document.querySelectorAll('.cards, .grid-8, .values, .certs, .client-grid').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.style.transitionDelay = (i * 70) + 'ms';
    });
  });

  /* ── shared helpers: smooth scroll, quote prefill, clipboard ───────── */
  var scrollToEl = function (el) {
    if (!el) return;
    var top = el.getBoundingClientRect().top + window.scrollY - (window.innerWidth > 860 ? 76 : 64);
    window.scrollTo({ top: top, behavior: 'smooth' });
  };

  var requestQuote = function (opts) {
    var form = document.getElementById('inquiryForm');
    var contact = document.getElementById('contact');
    if (!form || !contact) return;

    var brandInput = form.querySelector('[name="brand"]');
    var msg = form.querySelector('[name="message"]');
    var company = form.querySelector('[name="company"]');

    if (brandInput) brandInput.value = opts.brand || '';
    if (msg) {
      msg.value = opts.message;
      msg.classList.add('is-prefilled');
      window.setTimeout(function () { msg.classList.remove('is-prefilled'); }, 1800);
    }

    var result = document.getElementById('formResult');
    if (result) result.hidden = true;

    scrollToEl(contact);
    window.setTimeout(function () {
      if (company && window.innerWidth > 860) company.focus({ preventScroll: true });
    }, 520);
  };

  var copyText = function (text, onDone, onFail) {
    var fallback = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok && onDone) onDone(); else if (!ok && onFail) onFail();
      } catch (e) {
        if (onFail) onFail();
      }
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (onDone) onDone();
      }).catch(fallback);
    } else {
      fallback();
    }
  };

  /* address copy */
  var copyAddrBtn = document.getElementById('copyAddr');
  var copyNote = document.getElementById('copyNote');
  if (copyAddrBtn) {
    var addr = copyAddrBtn.getAttribute('data-addr') || '';
    copyAddrBtn.addEventListener('click', function () {
      var say = function (msg) {
        if (!copyNote) return;
        copyNote.textContent = msg;
        copyNote.classList.add('is-on');
        window.setTimeout(function () { copyNote.classList.remove('is-on'); }, 2600);
      };
      copyText(addr, function () {
        say('사업장 주소가 복사되었습니다 — ' + addr);
      }, function () {
        say('복사가 차단되었습니다. 주소를 직접 선택해 주세요 — ' + addr);
      });
    });
  }

  /* package cards → quote prefill */
  document.addEventListener('click', function (e) {
    var pack = e.target.closest('a[data-quote]');
    if (!pack) return;
    var name = pack.getAttribute('data-quote');
    requestQuote({
      message: '[' + name + '] 구성으로 납품 견적을 문의합니다.\n\n' +
        '· 업체 / 매장 : \n' +
        '· 필요 품목 : \n' +
        '· 수량 : \n' +
        '· 납품 장소 : \n' +
        '· 희망 납기 : '
    });
  });

  /* mobile floating bar hides over the contact section */
  var floatBar = document.getElementById('floatBar');
  var contactSection = document.getElementById('contact');
  if (floatBar && contactSection && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        floatBar.classList.toggle('is-hidden', entry.isIntersecting);
      });
    }, { threshold: 0.14 }).observe(contactSection);
  }

  /* brand picker + detail */
  var BRANDS = [
    {
      self: true, no: '자체', name: '그랑쉐프', en: 'GRANDCHEF · 자체 브랜드 · SINCE 2001', cat: 'own', catLabel: '자체 브랜드',
      desc: '주식회사 그랑쉐프가 직접 기획하고 공급하는 대표 자체 브랜드입니다. 2001년 부산에서 시작해 가정용 냄비·프라이팬부터 업소용 대형 볶음솥·전판, 식기·밀폐용기까지 취급 폭을 넓혀 왔습니다. 그랑쉐프몰·종합주방몰을 통해 판매합니다.',
      itemsLabel: '취급 품목',
      items: ['냄비·프라이팬·주전자', '식기·수저·밀폐용기', '업소용 볶음솥·전판·밧드', '플라스틱 성형용기(직접 제조)'],
      url: 'products.html', urlLabel: 'products.html', linkLabel: '취급상품 보기'
    },
    {
      self: true, no: '자체', name: '그랜드쿡', en: 'GRANDCOOK · 자체 브랜드', cat: 'own', catLabel: '자체 브랜드',
      desc: '주식회사 그랑쉐프가 그랑쉐프와 함께 운영하는 자체 브랜드입니다. 같은 공급망에서 품목을 구성해 그랑쉐프몰·종합주방몰로 공급하며, 품목 구성은 시즌과 거래처에 따라 달라집니다. 취급 여부는 문의로 확인해 주십시오.',
      itemsLabel: '취급 품목',
      items: ['냄비·프라이팬·주전자', '식기·수저·조리도구', '업소·급식용 주방기물', '주방가전·생활용품'],
      url: 'products.html', urlLabel: 'products.html', linkLabel: '취급상품 보기'
    },
    {
      no: '01', name: 'PN풍년', en: 'PN PUNGNYUN · SINCE 1954', cat: 'cook', catLabel: '냄비·팬',
      desc: '1954년 국내 최초 압력솥을 만든 압력솥·쿡웨어 대표 브랜드. 압력솥부터 IH 냄비, 주방소품까지 취급합니다.',
      items: ['풍년1954 뉴 손주물 압력솥', '몽꽁떼 스튜팟 IH', '위더스 티앤쿡 케틀팟 IH', '꾸노 폴딩 실리콘 채반', '위더스 프레시 밧드'],
      url: 'https://www.pn.co.kr/home', urlLabel: 'pn.co.kr'
    },
    {
      no: '02', name: '키친플라워', en: 'NAMYANG KITCHEN FLOWER · 쿠킨', cat: 'cook', catLabel: '냄비·팬',
      desc: '(주)남양키친플라워의 주방·생활용품 브랜드. 쿠킨 라인의 냄비·전기포트·밥솥·믹서를 자사몰에서 만납니다.',
      items: ['브리오 인덕션 멀티팟 4P 세트', '쿠킨 꼬꼬 경량 뚝배기 IH냄비', '쿠킨 IH 인덕션 스테인리스 주전자', '쿠킨 전기 보온 밥솥 (KCJ-380CP)', '원터치 스테인리스 304 밀폐용기 4종'],
      url: 'https://kitchenflower.co.kr/', urlLabel: 'kitchenflower.co.kr'
    },
    {
      no: '03', name: '테팔', en: 'TEFAL · FRANCE', cat: 'cook', catLabel: '냄비·팬',
      desc: '프라이팬·쿡웨어 세계 판매 1위 브랜드. 티타늄 코팅과 열센서, 풀와이드 인덕션 기술로 알려져 있습니다.',
      items: ['인덕션 티타늄 3X 프라이팬 28cm', '스타트앤쿡 프라이팬', '델리시오 프라이팬', '인덕션 스테인리스 스틸 냄비', '에브리데이 곰솥 10L'],
      url: 'https://www.tefal.co.kr/', urlLabel: 'tefal.co.kr'
    },
    {
      no: '04', name: '해피콜', en: 'HAPPYCALL · HC COMPANY', cat: 'cook', catLabel: '냄비·팬',
      desc: 'HC컴퍼니의 생활 주방 브랜드. 프라이팬·궁중팬·양면팬·냄비와 블렌더 등 주방가전을 함께 판매합니다.',
      items: ['다이아몬드 포셀 인덕션 프라이팬 28cm', '다이아몬드 포셀 인덕션 궁중팬 28cm', '모던 티타늄 인덕션 프라이팬·궁중팬 세트 2P', '컴플리트 티타늄 계란말이팬', '다이아몬드 인덕션 냄비세트 4종'],
      url: 'https://www.happycall.kr/', urlLabel: 'happycall.kr'
    },
    {
      no: '05', name: '키친아트', en: 'KITCHEN ART · INCHEON', cat: 'cook', catLabel: '냄비·팬',
      desc: '압력솥·냄비·쌀통까지 아우르는 국내 주방용품 제조사. 통3중·통오중 스테인리스과 IH 라인을 갖추고 있습니다.',
      items: ['포르트플러스 통3중 압력솥', 'Easy 압력솥 1.2L', '갤럭시 5 스테인리스 POT', '금상첨화 인덕션 궁중전골 냄비 24cm', '헥사 통오중 엠보 냄비', 'Easy 진공쌀통 10kg'],
      url: 'https://www.kitchenart.co.kr/', urlLabel: 'kitchenart.co.kr'
    },
    {
      no: '06', name: '선학', en: 'SUNHAK CO., LTD. · PAJU', cat: 'cook', catLabel: '냄비·팬',
      desc: '경기 파주 자체 공장에서 IH 냄비·찜솥·오븐글라스·밀폐용기를 직접 만드는 주방용품 제조사입니다.',
      items: ['IH 스테인리스 라면냄비', 'IH 스테인리스 전골냄비', '스테인리스 IH 2단 찜솥', '스위칠랜드 아미 저압냄비 5L·7L', 'SH 오븐글라스 세트', '스위칠랜드아미 스테인리스 밀폐용기'],
      url: 'https://sunhakco.kr/', urlLabel: 'sunhakco.kr'
    },
    {
      no: '07', name: '퀸센스', en: 'QUEENSENSE · SESHIN', cat: 'cook', catLabel: '냄비·팬',
      desc: '세신퀸센스(주)의 쿡웨어 브랜드. 통3중·통5중 스테인리스과 IH 세라믹, 밀폐용기까지 폭넓게 갖췄습니다.',
      items: ['아띠 스테인리스 통3중 양수냄비 18·20·24cm', '모던304 인덕션 양수냄비 18cm', '올보르 스테인리스304 IH 양수냄비 16·20cm', '쿠치니 던켈 IH 세라믹 양수냄비 20·24cm', 'CESSIN 7PLY 316 양수20·곰솥30'],
      url: 'https://seshinmall.com/', urlLabel: 'seshinmall.com'
    },
    {
      no: '08', name: '리빙코리아', en: 'LIVING KOREA · LIVINGWELL', cat: 'appliance', catLabel: '주방가전',
      desc: '(주)리빙앤코리아의 생활가전 브랜드. 에어프라이어·전기오븐 등 주방가전을 자체 기획·유통합니다.',
      items: ['올스테인리스 대용량 에어프라이어 AF300', '40L 대용량 컨벤션 전기오븐 AF400', '영업용 75L 초대형 전기오븐 OV750', '컨벡션 전기오븐 48L', '2in1 무선청소기 VC310'],
      url: 'https://livingkorea.kr/', urlLabel: 'livingkorea.kr'
    },
    {
      no: '09', name: '제니얼', en: 'ZENIAL · HWASEONG', cat: 'tool', catLabel: '조리도구·수저',
      desc: '경기 화성의 주방조리기구 제조사. 쿠치나 IH 세라믹웍과 조리도구·칼류를 생산합니다.',
      items: ['쿠치나 IH 인덕션 세라믹 웍 26cm', '돌핀 식도 칼블럭 세트 622', '돌핀 과도(톱니)', '다용도 스테인리스 주방 1004가위', 'GC시리즈 바움 3P'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 미운영'
    },
    {
      no: '10', name: '이라이프', en: 'ELIFE · LOTTE PACKAGING SOLUTIONS', cat: 'living', catLabel: '식기·생활',
      desc: '롯데패키징솔루션즈(주)의 생활용품 브랜드. 밀폐용기·호일·위생백·일회용품 등 2,000여 품목을 취급합니다.',
      items: ['유리 밀폐용기 원형 640ml', '종이호일 알뜰형 30cm×20m', '이중 지퍼백 특대형', '1+1 위생롤백 대형 30×40', '이라이프 리빙박스 XXL 58.5L', '다회용 접시·컵'],
      url: 'https://lotteelife.co.kr/', urlLabel: 'lotteelife.co.kr'
    },
    {
      no: '11', name: '동진쉐프', en: 'DONGJIN CHEF · KITCHENWELL · GIMPO', cat: 'cook', catLabel: '냄비·팬',
      desc: '경기도 김포의 주방용품 제조사 (주)동진셰프. 자체 브랜드 키친웰로 IH 냄비·프라이팬·웍을 생산하고, 국내 유통과 수출을 함께 합니다.',
      items: ['루나쿠체 IH 프라이팬·웍', '미다스 IH 프라이팬·웍', '블랙에지 IH 프라이팬·웍', '오르세 세라믹 냄비세트', '2단 샤브샤브 냄비'],
      url: 'https://kitchenwell.co.kr/', urlLabel: 'kitchenwell.co.kr'
    },
    {
      no: '12', name: '매직쉐프', en: 'MAGIC CHEF KOREA', cat: 'appliance', catLabel: '주방가전',
      desc: '(주)매직쉐프코리아의 주방·생활가전 브랜드. 전자레인지·오븐·에어프라이어부터 냉장고·제빙기까지 폭넓게 취급합니다.',
      items: ['5L 전기주전자 MEK-L500SKP', '23L 전자레인지 MWM-M23FW', '에어프라이어 4.5L MAF-Y550IV', '20L 복합오븐 MAO-G200W', '전기압력밥솥 3L MRC-L30B'],
      url: 'https://magicchefkorea.co.kr/', urlLabel: 'magicchefkorea.co.kr'
    },
    {
      no: '13', name: '영진알루미늄', en: 'YEONGJIN ALUMINIUM · DAEGU', cat: 'cook', catLabel: '냄비·팬',
      desc: '대구 달서구의 알루미늄 주방기물 제조사. 양은냄비·들통·곰솥처럼 업소에서 많이 쓰는 알루미늄 제품을 만듭니다.',
      items: ['영진 양은냄비(황냄비) 16~40cm', '알루미늄 들통', '알루미늄 곰솥', '양은 주전자', '알루미늄 프라이팬'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '14', name: '대원경금속', en: 'DAEWON KYUNG METAL · DAEGU', cat: 'cook', catLabel: '냄비·팬',
      desc: '대구 달서구 대천동의 알루미늄 주방용품 제조사. 양은냄비(황냄비)와 업소용 알루미늄 기물, 원오봉 알루미늄 밥통을 생산합니다. (대원알미늄과 같은 회사)',
      items: ['대원 황냄비(양은) 편수 16~24cm', '양은 양수냄비 16~30cm', '업소용 대형 황냄비', '알루미늄 들통', '원오봉 알루미늄 밥통 왕대·특대·왕왕대·특왕대'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '15', name: '한국도자기', en: 'HANKOOK PORCELAIN · CHEONGJU', cat: 'living', catLabel: '식기·생활',
      desc: '1943년부터 청주 공장에서 만드는 국내 대표 도자기 그릇 브랜드. 본차이나 식기와 프라우나 컬렉션을 판매합니다.',
      items: ['므아레 블랑 공기·대접·접시', '연(姸) 컬렉션 식기', '프라우나 티보에렘 오브제', '화이트블룸', '연리지 2인조 식기세트 16p'],
      url: 'https://www.hankook.com/', urlLabel: 'hankook.com'
    },
    {
      no: '16', name: '영수인터내셔널', en: 'YOUNGSOO INTERNATIONAL · SIHEUNG', cat: 'tool', catLabel: '조리도구·수저',
      desc: '경기 시흥의 목제품·주방용품·일회용품 수입유통 업체. 68쪽 카탈로그 기준 도마·절구공이·밀대 같은 목주방용품부터 옻칠·황옻칠·베트남 옻칠 수저와 젓가락, 일회용품·청소·생활용품까지 취급합니다.',
      items: ['국내 다리 도마 특호~4호', '옻칠 수저세트·황옻칠 숫가락 5P', '절구공이·목밀대 대~미니소', '대나무 조리도구', '일회용 대나무 젓가락 100P'],
      url: 'https://youngsoo.co.kr/', urlLabel: 'youngsoo.co.kr'
    },
    {
      no: '17', name: '홈즈', en: 'HOMZ KOREA · MS JANE', cat: 'living', catLabel: '식기·생활',
      desc: '1996년부터 수납·정리용품을 만들어 온 (주)홈즈코리아. 수납·정리용품을 자체 브랜드로 판매합니다.',
      items: ['Ms JANE 수납·정리용품', '욕실·세탁실 정리용품', '벽장·서랍 정리용품'],
      url: 'http://www.homzstore.com/', urlLabel: 'homzstore.com'
    },
    {
      no: '18', name: '네오플램', en: 'NEOFLAM · WONJU', cat: 'cook', catLabel: '냄비·팬',
      desc: '강원 원주에 본사·공장을 둔 주방용품 브랜드. PFAS-free 코팅 쿡웨어와 밀폐용기, 테이블웨어를 취급합니다.',
      items: ['피카 IH 인덕션 냄비·프라이팬', '대니쉬 IH 인덕션 프라이팬 24cm', '소이 인덕션 편수냄비 18cm', '엣지 통3중 IH 스테인리스 프라이팬 28cm', '까사 오브제 TPU 도마'],
      url: 'https://neoflamshop.co.kr/', urlLabel: 'neoflamshop.co.kr'
    },
    {
      no: '19', name: '화영', en: 'HWA YOUNG · INCHEON', cat: 'living', catLabel: '식기·생활',
      desc: '인천 남동공단의 업소용 스테인리스·티타늄 그릇류 제조·유통 업체. 화영·태림·태조 브랜드를 운영합니다.',
      items: ['업소용 스테인리스 그릇·기물', '티타늄 그릇류', '스테인리스 수저', '업소용 조리기구'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 접속 불가'
    },
    {
      no: '20', name: '그라첸', en: 'GRACHEN · HWASEONG', cat: 'cook', catLabel: '냄비·팬',
      desc: '경기 화성의 주방용품 수입·유통사. 데이세븐·셰프라인 등 인덕션 쿡웨어와 업소용 주방기물을 들여옵니다.',
      items: ['데이세븐 비타 IH 3중 올스테인리스 편수냄비 16cm', '조선 티타늄 IH 편수냄비 18cm', '셰프쿡 4단 찜전골 스테인리스 냄비', '셰프라인 스테인리스 스틸 주전자', '그라첸 타워 미니들통 22cm'],
      url: '', urlLabel: '수입사 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '21', name: '로이첸', en: 'ROICHEN · SEOUL', cat: 'cook', catLabel: '냄비·팬',
      desc: '서울 송파의 주방·생활용품 브랜드. 손잡이에 조리도구가 붙는 아이마그넷과 스핀웹 쿡웨어로 알려져 있습니다.',
      items: ['아이마그넷 인덕션 프라이팬·멀티팬', 'IH 스핀웹 사각 멀티 프라이팬 5종세트', 'IH 그레이트팬·바리에팬 28cm', '아이마그넷 실리콘 조리도구', '플로락 밀폐용기'],
      url: 'https://roichen.com/', urlLabel: 'roichen.com'
    },
    {
      no: '22', name: '세신유앤씨', en: 'SESHIN U&C · BUSAN', cat: 'supply', catLabel: '유통·도매',
      desc: '부산 강서구의 업소용 주방용품 유통사. 퀸센스 제품과 자체 스테인리스 식기·냄비를 공급합니다.',
      items: ['세신유앤씨 4찬 식판', '인덕션겸용 스테인리스 라면냄비', '퀸센스 인덕션 라면냄비', '업소용 스테인리스 식기'],
      url: 'https://minishop.gmarket.co.kr/seshinunc', urlLabel: 'gmarket 세신유앤씨'
    },
    {
      no: '23', name: '동복무역', en: 'DONGBOK TRADING · INCHEON', cat: 'living', catLabel: '식기·생활',
      desc: '인천 남동구에서 30여 년간 주방용품을 수입·유통해 온 업체. 스테인리스 양푼·믹싱볼 같은 업소용 기물이 주력입니다.',
      items: ['스테인리스 양푼', '스테인리스 믹싱볼', '스테인리스 반찬통', '스테인리스 국자', '절구'],
      url: 'https://dongbok.kr/', urlLabel: 'dongbok.kr'
    },
    {
      no: '24', name: 'TOSCO', en: 'TOSCO · EUGENE TOSCO', cat: 'cook', catLabel: '냄비·팬',
      desc: '인천 남동공단의 업소용 주방용품 제조사 (주)유진토스코의 브랜드. 경질·코팅 프라이팬과 냄비 400여 종을 만듭니다.',
      items: ['토스코 경질 프라이팬 18~36', 'IH 사각 에그팬 22cm', '하이본 경질 편수냄비 18cm', '경질 중화웍(중국팬)', '업소용 2·3단 대형 찜솥'],
      url: 'http://www.eugenetosco.com', urlLabel: 'eugenetosco.com'
    },
    {
      no: '25', name: '플랜비스', en: 'PLANVIS · BUSAN', cat: 'supply', catLabel: '유통·도매',
      desc: '부산 해운대구의 주방·생활용품 유통사. 주방용품과 가정용 유리·도자기 제품을 도소매로 공급합니다.',
      items: ['주방용품', '가정용 유리·도자기', '생활용품'],
      url: '', urlLabel: '취급처 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '26', name: '화성연료', en: 'HWASEONG FUEL · CHILGOK', cat: 'supply', catLabel: '유통·도매',
      desc: '경북 칠곡의 착화탄·숯 제조사 (주)화성연료. 1975년부터 번개탄과 바로타숯을 만들어 업소·마트 채널에 공급하고, 그릴·캠핑용품도 함께 다룹니다.',
      items: ['화성연료 번개탄 220g', '착화탄(바로타숯)', '바베큐용 참숯·백탄', '그릴·캠핑용품'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '27', name: '대명멜라민', en: 'DAEMYUNG MELAMINE · KOREA', cat: 'living', catLabel: '식기·생활',
      desc: '업소·식당용 멜라민 식기를 만드는 국산 브랜드. 그레인·뉴잎 라인의 접시·찬기·공기·우동기를 업소용으로 공급합니다.',
      items: ['그레인 멜라민 신 원형접시 6~18인치', '그레인 멜라민 웰빙 사각3절접시', '뉴잎 멜라민 웰빙 1칸 사각찬기', '그레인 멜라민 민공기', '그레인 멜라민 우동기', '그레인 멜라민 덴다시'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '28', name: '오성세라믹', en: 'OSUNG CERAMICS · SANCHEONG', cat: 'living', catLabel: '식기·생활',
      desc: '경남 산청에서 점토와 황토로 그릇을 굽는 도자기 제조사 (주)오성세라믹. 도자기 솥과 약탕기를 주력으로 만듭니다.',
      items: ['도자기 솥', '약탕기', '황토 도자기 용기'],
      url: 'http://osungceramic.co.kr', urlLabel: 'osungceramic.co.kr'
    },
    {
      no: '29', name: '월드종합주방', en: 'WORLD KITCHEN · BUSAN', cat: 'supply', catLabel: '유통·도매',
      desc: '업소용 주방용품 전문 스토어. 대형 코팅 프라이팬·볶음솥(36~60cm)과 코팅웍, 주방가위, 스테인리스·PC 밧드와 튀김 바스켓까지 업소에서 쓰는 기물을 모아 공급합니다.',
      items: ['업소용 대형 코팅 프라이팬 36~60cm', '유진토스코 업소용 코팅웍', '업소용 PC·스테인리스 밧드(바트)', '튀김 바스켓', '오복 업소용 주방가위'],
      url: 'https://smartstore.naver.com/world_-', urlLabel: 'smartstore.world_-'
    },
    {
      no: '30', name: '직영 공급', en: 'GRANDCHEF 직영 공급', cat: 'supply', catLabel: '유통·도매',
      desc: '그랑쉐프가 직영으로 공급하는 취급분입니다. 브랜드 표기가 따로 없는 직영 상품을 한데 묶어 머그·컵, 공기·접시, 수저·젓가락, 조리도구·칼, 생활용품까지 정리했습니다. 실제 재고·규격·납기는 상담으로 확인합니다.',
      items: ['IH모노포트 양수·전골·편수', '머그·유리컵·텀블러', '공기·접시·찬기·면기', '수저·젓가락 세트', '조리도구·칼·채반'],
      url: '', urlLabel: '직영 공급', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '31', name: '페나테스', en: '취급 거래처 · 조리도구·수저', cat: 'tool', catLabel: '조리도구·수저',
      desc: '수저와 주방 소도구를 공급하는 취급 거래처입니다. 버들·체리·큐브 수저세트, 어린이 수저, 국자·집게·찜기·오프너·식도를 취급합니다.',
      items: ['버들수저·버들티스푼 3p', '체리수저·큐브수저', '토끼 어린이수저', '부페집게·통닭집게', '찜기·멸치다시망'],
      url: '', urlLabel: '취급처 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '32', name: '키친프리', en: '취급 거래처 · 스테인리스 식기', cat: 'living', catLabel: '식기·생활',
      desc: '업소·가정용 스테인리스·멜라민 식기와 조리도구를 공급하는 거래처입니다. 이중탕기·이중찬기·이중공기, 펀칭볼·채반, 멜라민 앞접시·볼, 인덕션 소테팬 등을 취급합니다.',
      items: ['이중탕기 대·중·소·특대', '스텐이중찬기 1~4호', '펀칭볼·펀칭채반', '멜라민 앞접시·원형볼', '인덕션소테팬 22~28cm'],
      url: '', urlLabel: '취급처 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '33', name: '진성울트라', en: '취급 거래처 · 업소용 기물', cat: 'supply', catLabel: '유통·도매',
      desc: '업소용 주방기물을 만드는 거래처입니다. PC계량컵, 건지기·뜰채·채망, 페스트푸드쟁반, 양념식판, 간식판 등 업소·급식용 기물을 취급합니다.',
      items: ['PC계량컵 500·1000·2000ml', '진성건지기 A 1~5호', '국수·만두건지기', '파이브뜰채', '논슬립 페스트푸드쟁반', '양념식판 1~4구'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '34', name: '세호', en: '취급 거래처 · 밧드(바트)', cat: 'supply', catLabel: '유통·도매',
      desc: '스테인리스·PC 밧드(바트)를 공급하는 거래처입니다. PC밧드 2·4·6·8인치와 PC밧드커버, 밧드카바, 스테인리스 풀밧드 등을 취급합니다.',
      items: ['PC밧드 2·4·6·8인치(1/2~1/9)', 'PC밧드커버', '밧드카바 1/9~6', '풀밧드 2·4·6인치'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '35', name: '한성', en: '취급 거래처 · 주방 소도구', cat: 'tool', catLabel: '조리도구·수저',
      desc: '주방 소도구를 만드는 거래처입니다. 감자칼·감자다지기·계란절단기, 거품기·주걱·뒤지게집게, 칼갈이·오프너 등 조리 소도구를 취급합니다.',
      items: ['Y감자칼·양면감자칼·호박감자칼', '감자다지기·계란절단기', '특A거품기·롱거품기', '한성주걱 대·특대', '숫돌링칼갈이·종합오프너'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '36', name: '쿡스넷', en: '취급 거래처 · 국자·주걱', cat: 'tool', catLabel: '조리도구·수저',
      desc: '국자·주걱·집게와 뚝배기 받침을 공급하는 거래처입니다. 쿡스넷 국자·라면국자, 만두집게, 반원뒤지게, 뚝배기받침 등을 취급합니다.',
      items: ['쿡스넷국자 소·특대', '쿡스넷라면국자', '쿡스넷만두 대·소·특대', '쿡스넷주걱 대·특대', '뚝배기받침 대·중·소'],
      url: '', urlLabel: '취급처 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '37', name: '와우예스굳', en: '취급 거래처 · 키친아트 Wise', cat: 'cook', catLabel: '냄비·팬',
      desc: '키친아트 Wise IH 라인을 공급하는 유통 거래처입니다. IH 와이즈 양수·전골·프라이팬을 취급하며, 품명에 키친아트 표기가 함께 있습니다.',
      items: ['IH 와이즈 양수 16·20·24cm', 'IH 와이즈 전골 24cm', 'IH와이즈 프라이팬 20·24cm'],
      url: '', urlLabel: '취급처 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '38', name: '천성', en: '취급 거래처 · 업소용 조리도구', cat: 'tool', catLabel: '조리도구·수저',
      desc: '업소용 조리도구를 만드는 거래처입니다. 삼각·헤라·사각 스펜치(스페치)와 스텐 호떡누르개 등을 취급합니다.',
      items: ['천성삼각스펜치·헤라스펜치', '천성사각스페치 대·중·소', '스텐 호떡누르개'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '39', name: '현은산업', en: '취급 거래처 · 식도·가위', cat: 'tool', catLabel: '조리도구·수저',
      desc: '식도·과도·가위 등 칼류를 공급하는 거래처입니다. 에이스식도·포에버식도, 크로바과도, 키친플라워 HE 주방용가위 등을 취급합니다.',
      items: ['에이스식도 대·중', '포에버식도', '크로바과도', '키친플라워 HE-1·HE-2 주방용가위'],
      url: '', urlLabel: '취급처 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '40', name: '리빙온', en: '취급 거래처 · 불판·가스용품', cat: 'cook', catLabel: '냄비·팬',
      desc: '불판·그릴팬과 가스용품을 공급하는 거래처입니다. 리빙온 원형·사각 불판, 클로즈 그릴팬, 가스렌지, 멀티가스점화기 등을 취급합니다.',
      items: ['리빙온 원형불판(원형·사각)', '클로즈그릴팬 30×23cm', '리빙온 가스렌지 100번', '리빙온 멀티가스점화기'],
      url: '', urlLabel: '취급처 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '41', name: '가온', en: '취급 거래처 · 심플팬', cat: 'cook', catLabel: '냄비·팬',
      desc: '프라이팬을 만드는 거래처입니다. 심플팬 양수 20·24cm, 편수 16·18cm를 취급합니다.',
      items: ['심플팬 양수 20·24cm', '심플팬 편수 16·18cm'],
      url: '', urlLabel: '제조사 직거래', offNote: '공식 홈페이지 미확인'
    },
    {
      no: '42', name: '삼호썬샤인', en: 'SAMHO SUNSHINE · 피올라·썬샤인·클래딘', cat: 'cook', catLabel: '냄비·팬·조리도구',
      desc: '주방용품 전문 유통업체 (주)삼호썬샤인의 브랜드입니다. 가정용 피올라(PIOLA)와 업소용 썬샤인(SUNSHINE) 라인으로 세라믹 프라이팬·냄비, 인덕션 스텐 팬, 실리콘 조리도구, 주방가위, 식도·과도를 취급합니다.',
      items: ['피올라 세라믹 포레 프라이팬·냄비', '피올라 인덕션 스텐 후라이팬·궁중팬', '피올라 다크엘프·세라믹 우드엣지 프라이팬', '피올라 실릭 실리콘 조리도구', '썬샤인 피올라 가위 · 클래딘 산도쿠식도'],
      url: 'https://sites.google.com/view/samhosunshine', linkLabel: '회사 소개 페이지 열기', urlLabel: 'sites.google.com/view/samhosunshine'
    }
  ];

  /* 분류별 브랜드 수 — 위 목록(BRANDS)에서 계산해 화면 표기와 실제 목록을 맞춥니다 */
  var BRAND_CAT_ROWS = [
    ['own', '자체 브랜드'],
    ['cook', '냄비·팬'],
    ['appliance', '주방가전'],
    ['tool', '조리도구·수저'],
    ['living', '식기·생활'],
    ['supply', '유통·도매']
  ];
  var brandCatCount = {};
  BRANDS.forEach(function (b) { brandCatCount[b.cat] = (brandCatCount[b.cat] || 0) + 1; });
  /* 협력 브랜드·거래처 수(자체 브랜드 제외) — 화면의 '41곳' 표기를 한 곳에서 채운다 */
  var partnerCount = BRANDS.filter(function (b) { return !b.self; }).length;
  Array.prototype.forEach.call(document.querySelectorAll('[data-brand-dir]'), function (el) {
    if (el.getAttribute('data-brand-dir') === 'partner') el.textContent = String(partnerCount);
    if (el.getAttribute('data-brand-dir') === 'all') el.textContent = String(BRANDS.length);
  });
  Array.prototype.forEach.call(document.querySelectorAll('.brand-filter .chip'), function (chip) {
    var key = chip.getAttribute('data-filter');
    var num = key === 'all' ? BRANDS.length : (brandCatCount[key] || 0);
    var bEl = chip.querySelector('b');
    if (bEl) bEl.textContent = String(num);
  });

  var picker = document.getElementById('brandPicker');
  var detail = document.getElementById('brandDetail');

  if (picker && detail) {
    var current = -1;

    var hintHTML = function () {
      var box = document.createElement('div');
      box.className = 'bd-idle';

      var k = document.createElement('p');
      k.className = 'bd-idle-k';
      k.textContent = '취급 브랜드 안내';

      var lead = document.createElement('p');
      lead.className = 'bd-idle-lead';
      lead.textContent = '분류를 고르거나 브랜드를 선택하시면 브랜드 안내, 대표 취급 제품, 공식 홈페이지 링크가 표시됩니다.';

      var ul = document.createElement('ul');
      ul.className = 'bd-idle-list';
      BRAND_CAT_ROWS.forEach(function (row) {
        var li = document.createElement('li');
        var nm = document.createElement('strong');
        nm.textContent = row[1];
        var ct = document.createElement('span');
        ct.textContent = (brandCatCount[row[0]] || 0) + '곳';
        li.appendChild(nm);
        li.appendChild(ct);
        ul.appendChild(li);
      });

      var note = document.createElement('p');
      note.className = 'bd-idle-note';
      note.textContent = '목록에 없는 브랜드와 품목도 상담으로 확인해 드립니다.';

      box.appendChild(k);
      box.appendChild(lead);
      box.appendChild(ul);
      box.appendChild(note);
      return box;
    };

    var renderDetail = function (b) {
      detail.innerHTML = '';

      var cat = document.createElement('span');
      cat.className = 'bd-cat' + (b.self ? ' is-self' : '');
      cat.textContent = b.catLabel;

      var h = document.createElement('h3');
      h.className = 'bd-name';
      h.textContent = b.name;

      var en = document.createElement('p');
      en.className = 'bd-en';
      en.textContent = b.en;

      var desc = document.createElement('p');
      desc.className = 'bd-desc';
      desc.textContent = b.desc;

      var sub = document.createElement('h4');
      sub.className = 'bd-sub';
      sub.textContent = b.itemsLabel || '대표 취급 제품';

      var ul = document.createElement('ul');
      ul.className = 'bd-items';
      b.items.forEach(function (it) {
        var li = document.createElement('li');
        li.textContent = it;
        ul.appendChild(li);
      });

      detail.appendChild(cat);
      detail.appendChild(h);
      detail.appendChild(en);
      detail.appendChild(desc);

      /* 품목 수는 카탈로그 마스터에서 센 값(assets/brand-counts.js) — 화면마다 숫자가 어긋나지 않게 */
      var bc = window.GC_BRAND_COUNTS;
      var bcnt = bc && bc.counts ? bc.counts[b.name] : 0;
      if (bcnt) {
        var cntWrap = document.createElement('p');
        cntWrap.className = 'bd-count';
        var cntStrong = document.createElement('strong');
        cntStrong.textContent = '취급 품목 ' + String(bcnt).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '개';
        var cntLink = document.createElement('a');
        cntLink.href = 'products.html?brand=' + encodeURIComponent(b.name);
        cntLink.textContent = '취급상품에서 보기 →';
        cntWrap.appendChild(cntStrong);
        cntWrap.appendChild(cntLink);
        detail.appendChild(cntWrap);
      }
      detail.appendChild(sub);
      detail.appendChild(ul);

      if (b.url) {
        var a = document.createElement('a');
        a.className = 'bd-link';
        a.href = b.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        var lab = document.createElement('span');
        lab.textContent = (b.linkLabel || '공식 홈페이지 열기') + ' ↗';
        if (b.self) a.classList.add('own');
        var u = document.createElement('span');
        u.className = 'bd-url';
        u.textContent = b.urlLabel;
        a.appendChild(lab);
        a.appendChild(u);
        detail.appendChild(a);
      } else {
        var off = document.createElement('span');
        off.className = 'bd-link off';
        off.textContent = (b.offNote || '공식 홈페이지 미운영') + ' · ' + b.urlLabel;
        detail.appendChild(off);
      }

      var quote = document.createElement('button');
      quote.type = 'button';
      quote.className = 'bd-quote';
      quote.setAttribute('data-brand', b.name);
      var quoteTxt = document.createElement('span');
      quoteTxt.textContent = '이 브랜드 납품 견적 문의';
      var quoteArrow = document.createElement('span');
      quoteArrow.className = 'bd-quote-arrow';
      quoteArrow.setAttribute('aria-hidden', 'true');
      quoteArrow.textContent = '→';
      quote.appendChild(quoteTxt);
      quote.appendChild(quoteArrow);
      quote.addEventListener('click', function () {
        requestQuote({
          brand: b.name,
          message: '[' + b.name + '] 제품 납품 견적을 문의합니다.\n\n' +
            '· 희망 품목 : \n' +
            '· 수량 : \n' +
            '· 납품 장소 : \n' +
            '· 희망 납기 : '
        });
      });
      detail.appendChild(quote);
    };

    BRANDS.forEach(function (b, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bpick' + (b.self ? ' is-self' : '');
      btn.setAttribute('data-cat', b.cat);
      btn.setAttribute('data-index', String(i));

      var no = document.createElement('span');
      no.className = 'bpick-no';
      no.textContent = b.self ? '자체 브랜드' : b.no;
      var nm = document.createElement('span');
      nm.className = 'bpick-name';
      nm.textContent = b.name;

      btn.appendChild(no);
      btn.appendChild(nm);
      if (!b.self) {
        var ct = document.createElement('span');
        ct.className = 'bpick-cat';
        ct.textContent = b.catLabel;
        btn.appendChild(ct);
      }
      btn.setAttribute('aria-pressed', 'false');

      btn.addEventListener('click', function () {
        current = i;
        Array.prototype.forEach.call(picker.children, function (c) {
          var on = c === btn;
          c.classList.toggle('is-on', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderDetail(b);
        if (window.innerWidth <= 1024) {
          var top = detail.getBoundingClientRect().top + window.scrollY - 76;
          window.scrollTo({ top: top, behavior: 'smooth' });
        }
      });

      picker.appendChild(btn);
    });

    /* deep link: ?brand=11 or ?brand=동진쉐프 opens that brand */
    var wanted = null;
    try {
      wanted = new URLSearchParams(window.location.search).get('brand');
    } catch (e) {
      wanted = null;
    }
    if (wanted) {
      wanted = wanted.trim();
      var kids = picker.children;
      for (var wi = 0; wi < kids.length; wi += 1) {
        var bd = BRANDS[wi];
        if (bd.no === wanted || bd.name === wanted) {
          kids[wi].click();
          break;
        }
      }
    }

    /* category filter */
    var chips = Array.prototype.slice.call(document.querySelectorAll('.brand-filter .chip'));
    var bpicks = Array.prototype.slice.call(picker.children);

    if (current === -1) {
      detail.innerHTML = '';
      detail.appendChild(hintHTML());
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var key = chip.getAttribute('data-filter');
        chips.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('is-on', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        bpicks.forEach(function (btn) {
          var show = key === 'all' || btn.getAttribute('data-cat') === key;
          btn.classList.toggle('hide', !show);
          if (show) btn.classList.add('in');
        });
        if (current > -1) {
          var sel = BRANDS[current];
          if (key !== 'all' && sel.cat !== key) {
            current = -1;
            Array.prototype.forEach.call(picker.children, function (c) {
              c.classList.remove('is-on');
              c.setAttribute('aria-pressed', 'false');
            });
            detail.innerHTML = '';
            detail.appendChild(hintHTML());
          }
        }
      });
    });
  }

  /* active nav link */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var targets = links.map(function (a) {
    return document.querySelector(a.getAttribute('href'));
  }).filter(Boolean);

  if ('IntersectionObserver' in window && targets.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + entry.target.id;
          a.style.color = on ? 'var(--ink)' : '';
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    targets.forEach(function (t) { spy.observe(t); });
  }

  /* inquiry form — POST to the Google Apps Script web app, mail app only as fallback */
  var form = document.getElementById('inquiryForm');
  var note = document.getElementById('formNote');
  var result = document.getElementById('formResult');
  var resultText = document.getElementById('resultText');
  var mailtoBtn = document.getElementById('mailtoBtn');
  var copyMsgBtn = document.getElementById('copyMsgBtn');
  var copyState = document.getElementById('copyState');
  var success = document.getElementById('formSuccess');
  var successSummary = document.getElementById('successSummary');
  var successNote = document.getElementById('successNote');
  var submitBtn = form ? form.querySelector('button[type="submit"]') : null;
  var submitLabel = submitBtn ? submitBtn.textContent : '문의 남기기';
  var sending = false;
  var quoteItems = [];

  var MAIL_TO = 'grandchef@naver.com';
  var MAIL_CC = 'grandcook.com@gmail.com';
  /* Apps Script 웹앱 — JSON 헤더를 붙이지 않고 text/plain 단순 요청으로 보낸다(프리플라이트 회피) */
  var INQUIRY_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwiItioML9UFBYTNoxQu9DHytpiy06jlpuPVw2uiKCpb02o5R6azJ1_t0LDapPfb3MI/exec';

  var say = function (msg, isError) {
    if (!note) return;
    note.textContent = msg;
    note.classList.toggle('error', !!isError);
  };

  var pad2 = function (n) { return ('0' + n).slice(-2); };

  var stamp = function () {
    var now = new Date();
    return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate()) +
      ' ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());
  };

  var buildItemsText = function (items) {
    return items.map(function (it, i) {
      var line = (i + 1) + '. ' + (it.n || '') +
        (it.b ? ' / ' + it.b : '') + (it.s ? ' / ' + it.s : '');
      if (it.q === 1 || it.q === true) line += ' (취급문의)';
      return line;
    }).join('\n');
  };

  var buildSummary = function (data) {
    var now = new Date();
    var ts = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2) +
      ' ' + ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    return [
      '[그랑쉐프 홈페이지 납품 문의]',
      '',
      '회사명 : ' + (data.company || ''),
      '담당자 : ' + (data.name || ''),
      '연락처 : ' + (data.phone || ''),
      '이메일 : ' + (data.email || '-'),
      '문의 유형 : ' + (data.type || '-'),
      '관심 브랜드 : ' + (data.brand || '-'),
      '',
      '문의 내용',
      (data.message || ''),
      '',
      '— 개인정보 수집·이용 동의 : 필수 항목 동의함 (작성 시각 ' + ts + ' 기준)',
      '— 신상품·행사 정보 수신 동의 : ' + (data.agreeMarketing ? '동의함' : '동의하지 않음'),
      '',
      '— 주식회사 그랑쉐프 홈페이지 문의 폼에서 작성되었습니다.'
    ].join('\n');
  };

  var setBusy = function (on) {
    sending = on;
    form.classList.toggle('is-busy', on);
    form.setAttribute('aria-busy', on ? 'true' : 'false');
    if (!submitBtn) return;
    submitBtn.disabled = on;
    submitBtn.textContent = on ? '접수 중...' : submitLabel;
  };

  var hidePanels = function () {
    if (result) { result.hidden = true; result.classList.remove('is-on'); }
    if (success) { success.hidden = true; success.classList.remove('is-on'); }
  };

  var scrollToPanel = function (el) {
    if (!el) return;
    window.setTimeout(function () {
      var top = el.getBoundingClientRect().top + window.scrollY - (window.innerWidth > 860 ? 90 : 76);
      window.scrollTo({ top: top, behavior: 'smooth' });
    }, 80);
  };

  var showSuccess = function (data) {
    hidePanels();
    if (successSummary) {
      successSummary.innerHTML = '';
      var rows = [
        ['담당자', (data.name || '').trim()],
        ['회사명', (data.company || '').trim()],
        ['연락처', (data.phone || '').trim()],
        ['문의 유형', (data.type || '').trim()],
        ['견적 품목', quoteItems.length ? quoteItems.length + '건' : ''],
        ['접수 일시', stamp()]
      ];
      rows.forEach(function (row) {
        if (!row[1]) return;
        var wrap = document.createElement('div');
        var dt = document.createElement('dt');
        var dd = document.createElement('dd');
        dt.textContent = row[0];
        dd.textContent = row[1];
        wrap.appendChild(dt);
        wrap.appendChild(dd);
        successSummary.appendChild(wrap);
      });
    }
    if (successNote) {
      successNote.textContent = (data.email || '').trim()
        ? '접수 내용은 담당자에게 전달되었습니다. 급하신 문의는 전화(051-892-8930)로 연락 주세요.'
        : '회신받으실 이메일을 적지 않으셨으니 담당자가 연락처로 연락드립니다. 급하신 문의는 전화(051-892-8930)로 주세요.';
    }
    say('', false);
    form.reset();
    quoteItems = [];
    Array.prototype.forEach.call(form.querySelectorAll('.field.invalid'), function (el) {
      el.classList.remove('invalid');
    });
    if (success) {
      success.hidden = false;
      success.classList.add('is-on');
      success.focus({ preventScroll: true });
      scrollToPanel(success);
    }
  };

  var showFallback = function (data, text, href, reason) {
    hidePanels();
    if (mailtoBtn) mailtoBtn.setAttribute('href', href);
    if (resultText) resultText.textContent = text;
    if (copyState) copyState.textContent = '메일 앱에서 ‘보내기’를 눌러야 접수됩니다. 메일 앱이 없으면 내용을 복사해 보내시거나 전화(051-892-8930)로 연락 주세요.';
    say(reason, true);
    if (result) {
      result.hidden = false;
      result.classList.add('is-on');
      scrollToPanel(result);
    }
  };

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;

      var required = Array.prototype.slice.call(form.querySelectorAll('[required]'));
      var firstBad = null;

      required.forEach(function (el) {
        var field = el.closest('.field');
        var val = String(el.value).trim();
        /* 필수 항목은 '비어 있지 않은가'만 본다 — 담당자 이름이 한 글자('김')여도 통과해야 한다 */
        var ok = el.type === 'checkbox' ? el.checked : val.length >= 1;
        if (el.name === 'phone') {
          ok = val.replace(/[^0-9]/g, '').length >= 9;
        }
        if (el.name === 'message') {
          ok = val.length >= 10;
        }
        if (el.type === 'email' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          ok = false;
        }
        if (field) field.classList.toggle('invalid', !ok);
        if (!ok && !firstBad) firstBad = el;
      });

      /* 선택 입력인 이메일도 값이 있으면 형식을 본다 — 'abc' 같은 값이 그대로 접수되지 않게 */
      var emailEl = form.querySelector('input[type="email"]');
      if (emailEl) {
        var ev = String(emailEl.value).trim();
        var eok = !ev || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ev);
        var ef = emailEl.closest('.field');
        if (ef) ef.classList.toggle('invalid', !eok);
        if (!eok && !firstBad) firstBad = emailEl;
      }

      if (firstBad) {
        hidePanels();
        say(firstBad.name === 'message'
          ? '문의 내용을 10자 이상 적어 주세요.'
          : firstBad.name === 'phone'
            ? '연락처를 정확히 적어 주세요. (숫자 9자리 이상)'
            : firstBad.type === 'email'
              ? '이메일 주소 형식을 확인해 주세요. (예: name@company.com)'
              : '필수 항목을 확인해 주세요.', true);
        firstBad.focus();
        return;
      }

      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });

      var text = buildSummary(data);
      var subject = '[그랑쉐프 홈페이지 문의] ' +
        (data.company || '').trim() + ' ' + (data.name || '').trim();
      var href = 'mailto:' + MAIL_TO +
        '?cc=' + encodeURIComponent(MAIL_CC) +
        '&subject=' + encodeURIComponent(subject.trim()) +
        '&body=' + encodeURIComponent(text);

      var payload = {
        name: (data.name || '').trim(),
        company: (data.company || '').trim(),
        phone: (data.phone || '').trim(),
        email: (data.email || '').trim(),
        interest: data.type || '',
        brand: (data.brand || '').trim(),
        message: data.message || '',
        agreeMarketing: data.agreeMarketing ? '동의함' : '동의하지 않음',
        website: data.website || ''
      };
      if (quoteItems.length) payload.items = buildItemsText(quoteItems);
      /* 허니팟(website)에 값이 있으면 서버가 메일을 보내지 않고 {"ok":true}만 돌려준다 — 봇에게는 정상 접수처럼 보인다 */

      hidePanels();
      setBusy(true);
      say('문의를 접수하는 중입니다...', false);

      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = window.setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
      var done = function () {
        window.clearTimeout(timer);
        setBusy(false);
      };

      fetch(INQUIRY_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (res) {
          if (!res.ok) throw new Error('http_' + res.status);
          return res.json();
        })
        .then(function (res) {
          done();
          if (res && res.ok === true) {
            showSuccess(data);
            return;
          }
          showFallback(data, text, href,
            '접수가 완료되지 않았습니다. 메일 앱 또는 전화(051-892-8930)로 문의해 주세요.');
        })
        .catch(function () {
          done();
          showFallback(data, text, href,
            '접수 연결이 되지 않았습니다. 메일 앱 또는 전화(051-892-8930)로 문의해 주세요.');
        });
    });

    if (copyMsgBtn && resultText) {
      copyMsgBtn.addEventListener('click', function () {
        copyText(resultText.textContent, function () {
          if (copyState) copyState.textContent = '문의 내용이 복사되었습니다. 두 주소(grandchef@naver.com · grandcook.com@gmail.com)로 보내주세요.';
          copyMsgBtn.textContent = '복사됨';
          window.setTimeout(function () { copyMsgBtn.textContent = '내용 복사'; }, 2400);
        }, function () {
          if (copyState) copyState.textContent = '복사가 차단되었습니다. 아래 내용을 직접 선택해 복사해 주세요.';
        });
      });
    }
  }

  /* 견적 바구니(products.html)에서 넘어온 상품 목록을 문의 내용에 채운다 */
  try {
    var rawQuote = window.sessionStorage.getItem('gc_quote_items');
    if (rawQuote && form) {
      var items = JSON.parse(rawQuote);
      if (Array.isArray(items) && items.length) {
        quoteItems = items;
        var msgEl = form.querySelector('[name="message"]');
        var brandEl = form.querySelector('[name="brand"]');
        var lines = ['[' + (items.length > 1 ? '상품 묶음 견적 문의' : '상품 견적 문의') + '] ' + items.length + '건', ''];
        var inqN = 0;
        items.forEach(function (it, i) {
          var inq = it.q === 1 || it.q === true;
          if (inq) inqN += 1;
          lines.push('· 상품 ' + (i + 1) + ' : ' + it.n + (inq ? ' (취급문의)' : '') +
            (it.b ? ' (' + it.b + (it.s ? ' · ' + it.s : '') + ')' : ''));
        });
        if (inqN) {
          lines.push('', '· 취급문의 ' + inqN + '건 : 공장 재고 확인 후 발주 가능한 품목입니다. 규격·납기는 상담으로 확인해 주세요.');
        }
        lines.push('', '· 업체 / 매장 : ', '· 수량 : ', '· 납품 장소 : ', '· 희망 납기 : ');
        if (msgEl) {
          msgEl.value = lines.join('\n');
          msgEl.classList.add('is-prefilled');
          window.setTimeout(function () { msgEl.classList.remove('is-prefilled'); }, 1800);
        }
        if (brandEl && items.length === 1 && items[0].b) brandEl.value = items[0].b;
        window.sessionStorage.removeItem('gc_quote_items');
      }
    }
  } catch (e) {}

  /* smooth anchor offset for older Safari */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id === '#' || id.length < 2) return;
    var t = document.querySelector(id);
    if (!t) return;
    e.preventDefault();
    var top = t.getBoundingClientRect().top + window.scrollY - (window.innerWidth > 860 ? 76 : 64);
    window.scrollTo({ top: top, behavior: 'smooth' });
    history.replaceState(null, '', id);
  });
})();
