/* 전문가 풀 신청 → 한글(HWPX) 서식 채우기: 2027 전문멘토 등록 양식, [서식 7] 내·외부 전문가 참여 동의서
   서식 원본: assets/forms/mentor-reg-2027.hwpx, mentor-agree-2027.hwpx (빈 서식)
   브라우저에서 JSZip으로 열어 표 칸·날짜·서명란을 채우고, 서명 PNG를 그림으로 넣어 내려받습니다. */
(function () {
  var HP = 'http://www.hancom.co.kr/hwpml/2011/paragraph', HH = 'http://www.hancom.co.kr/hwpml/2011/head', OPF = 'http://www.idpf.org/2007/opf/';
  var ROOT = '../assets/forms/';
  function loadZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'vendor/jszip.min.js'; s.onload = function () { ok(window.JSZip); }; s.onerror = function () { no(new Error('JSZip을 불러오지 못했습니다.')); }; document.head.appendChild(s); });
  }
  function kids(n, ns, tag) { return Array.prototype.filter.call(n.childNodes, function (c) { return c.namespaceURI === ns && c.localName === tag; }); }
  function all(n, ns, tag) { return Array.prototype.slice.call(n.getElementsByTagNameNS(ns, tag)); }
  function up(n, tag) { while (n && !(n.namespaceURI === HP && n.localName === tag)) n = n.parentNode; return n; }
  function dropLS(p) { kids(p, HP, 'linesegarray').forEach(function (l) { p.removeChild(l); }); }
  function setRun(doc, r, text) { all(r, HP, 't').forEach(function (t) { t.parentNode.removeChild(t); }); var t = doc.createElementNS(HP, 'hp:t'); t.textContent = text; r.appendChild(t); }
  function setPara(doc, p, text) {
    dropLS(p);
    var runs = kids(p, HP, 'run');
    if (!runs.length) { var nr = doc.createElementNS(HP, 'hp:run'); nr.setAttribute('charPrIDRef', '0'); p.insertBefore(nr, p.firstChild); runs = [nr]; }
    runs.forEach(function (r, i) { if (i) { all(r, HP, 't').forEach(function (t) { t.parentNode.removeChild(t); }); if (!r.childNodes.length) p.removeChild(r); } });
    setRun(doc, runs[0], text);
  }
  function cell(tbl, row, col) {
    return all(tbl, HP, 'tc').filter(function (tc) { var a = kids(tc, HP, 'cellAddr')[0]; return a && +a.getAttribute('rowAddr') === row && +a.getAttribute('colAddr') === col; })[0];
  }
  function fill(doc, tbl, row, col, lines) {
    var tc = cell(tbl, row, col); if (!tc) return;
    var sub = kids(tc, HP, 'subList')[0], ps = kids(sub, HP, 'p'), tpl = ps[0];
    ps.slice(1).forEach(function (p) { sub.removeChild(p); });
    lines = (Array.isArray(lines) ? lines : [lines]).map(function (x) { return String(x == null ? '' : x); });
    if (!lines.length) lines = [''];
    lines.forEach(function (L, i) { var p = i ? tpl.cloneNode(true) : tpl; if (i) sub.appendChild(p); setPara(doc, p, L); });
  }
  function findT(doc, re, nth) { var hits = all(doc, HP, 't').filter(function (t) { return re.test(t.textContent); }); return hits[nth || 0]; }
  /* 서명 그림(글자처럼 취급) 한 개를 run으로 만듦 */
  function picRun(doc, charPr, w, h) {
    var id = String(Math.floor(Math.random() * 9e8) + 1e8);
    var x = '<hp:run xmlns:hp="' + HP + '" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core" charPrIDRef="' + charPr + '"><hp:pic id="' + id + '" zOrder="20" numberingType="PICTURE" textWrap="SQUARE" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" href="" groupLevel="0" instid="' + id + '" reverse="0"><hp:offset x="0" y="0"/><hp:orgSz width="' + w + '" height="' + h + '"/><hp:curSz width="' + w + '" height="' + h + '"/><hp:flip horizontal="0" vertical="0"/><hp:rotationInfo angle="0" centerX="' + (w / 2) + '" centerY="' + (h / 2) + '" rotateimage="1"/><hp:renderingInfo><hc:transMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:scaMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:rotMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/></hp:renderingInfo><hp:imgRect><hc:pt0 x="0" y="0"/><hc:pt1 x="' + w + '" y="0"/><hc:pt2 x="' + w + '" y="' + h + '"/><hc:pt3 x="0" y="' + h + '"/></hp:imgRect><hp:imgClip left="0" right="' + w + '" top="0" bottom="' + h + '"/><hp:inMargin left="0" right="0" top="0" bottom="0"/><hp:imgDim dimwidth="' + w + '" dimheight="' + h + '"/><hc:img binaryItemIDRef="PNSSIGN" bright="0" contrast="0" effect="REAL_PIC" alpha="0"/><hp:effects/><hp:sz width="' + w + '" widthRelTo="ABSOLUTE" height="' + h + '" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:shapeComment/></hp:pic></hp:run>';
    return doc.importNode(new DOMParser().parseFromString(x, 'application/xml').documentElement, true);
  }
  /* "작성자 :      (서명 또는 인)" 같은 줄을 "작성자 : 홍길동 [서명] (서명 또는 인)"으로 */
  function signLine(doc, re, before, after, hasSign) {
    var t = findT(doc, re); if (!t) return;
    var r = up(t, 'run'), p = up(r, 'p'), cp = r.getAttribute('charPrIDRef') || '0';
    dropLS(p); setRun(doc, r, before);
    if (!hasSign) { setRun(doc, r, before + after); return; }
    var pr = picRun(doc, cp, 4800, 1440), tail = r.cloneNode(false); setRun(doc, tail, after);
    p.insertBefore(pr, r.nextSibling); p.insertBefore(tail, pr.nextSibling);
  }
  function addImage(zip, docs, png) {
    zip.file('BinData/PNSSIGN.png', png);
    var hpf = docs.hpf, man = hpf.getElementsByTagNameNS(OPF, 'manifest')[0];
    var it = hpf.createElementNS(OPF, 'opf:item'); it.setAttribute('id', 'PNSSIGN'); it.setAttribute('href', 'BinData/PNSSIGN.png'); it.setAttribute('media-type', 'image/png'); it.setAttribute('isEmbeded', '1'); man.appendChild(it);
    var hd = docs.head, ref = hd.getElementsByTagNameNS(HH, 'refList')[0], bl = ref.getElementsByTagNameNS(HH, 'binDataList')[0];
    if (!bl) { bl = hd.createElementNS(HH, 'hh:binDataList'); ref.appendChild(bl); }
    var n = kids(bl, HH, 'binItem').length, bi = hd.createElementNS(HH, 'hh:binItem');
    bi.setAttribute('id', String(n)); bi.setAttribute('Type', 'Embedding'); bi.setAttribute('BinData', 'PNSSIGN.png'); bi.setAttribute('Format', 'png'); bl.appendChild(bi); bl.setAttribute('itemCnt', String(n + 1));
  }
  function ser(doc, orig) { var decl = (/^<\?xml[^>]*\?>/.exec(orig) || ['<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>'])[0]; return decl + new XMLSerializer().serializeToString(doc).replace(/^<\?xml[^>]*\?>/, ''); }
  function dateKo(at) { var m = /(\d{4})-(\d\d)-(\d\d)/.exec(at || '') || []; var d = m[1] ? m : /(\d{4})-(\d\d)-(\d\d)/.exec(new Date(Date.now() + 9 * 3600e3).toISOString()); return d[1] + '년 ' + (+d[2]) + '월 ' + (+d[3]) + '일'; }
  function fieldsText(x) { return (x.fields || []).map(function (f) { return f.top + (f.subs && f.subs.length ? '(' + f.subs.join(', ') + ')' : ''); }).join(' / '); }

  function build(file, x, png, edit) {
    return Promise.all([loadZip(), fetch(ROOT + file).then(function (r) { if (!r.ok) throw new Error('서식 파일을 불러오지 못했습니다.'); return r.arrayBuffer(); })]).then(function (a) {
      return a[0].loadAsync(a[1]).then(function (zip) {
        var names = ['Contents/section0.xml', 'Contents/header.xml', 'Contents/content.hpf'];
        return Promise.all(names.map(function (n) { return zip.file(n).async('string'); })).then(function (txt) {
          var P = new DOMParser(), docs = { sec: P.parseFromString(txt[0], 'application/xml'), head: P.parseFromString(txt[1], 'application/xml'), hpf: P.parseFromString(txt[2], 'application/xml') };
          edit(docs.sec, !!png);
          if (png) addImage(zip, docs, png);
          return zip.file('mimetype').async('string').then(function (mt) { zip.file('mimetype', mt, { compression: 'STORE' });
          zip.file(names[0], ser(docs.sec, txt[0])); zip.file(names[1], ser(docs.head, txt[1])); zip.file(names[2], ser(docs.hpf, txt[2]));
          return zip.generateAsync({ type: 'blob', mimeType: 'application/hwp+zip', compression: 'DEFLATE' }); });
        });
      });
    });
  }

  /* 2027 전문멘토 등록 양식 (붙임1 인적사항 + 붙임2 개인정보 동의서) */
  function reg(x, png) {
    return build('mentor-reg-2027.hwpx', x, png, function (doc, hasSign) {
      var tbl = all(doc, HP, 'tbl')[0];
      fill(doc, tbl, 1, 1, x.name); fill(doc, tbl, 1, 3, (x.birth || '').replace(/-/g, '.'));
      fill(doc, tbl, 2, 1, x.phone); fill(doc, tbl, 2, 3, x.email);
      fill(doc, tbl, 3, 1, x.addr || ''); fill(doc, tbl, 4, 1, fieldsText(x));
      fill(doc, tbl, 5, 1, x.org || ''); fill(doc, tbl, 5, 3, x.title || '');
      var edu = x.edu || [], rows = [8, 9];
      rows.forEach(function (row, i) { var part = i < rows.length - 1 ? (edu[i] ? [edu[i]] : []) : edu.slice(i); fill(doc, tbl, row, 0, part.map(function (e) { return e[0]; })); fill(doc, tbl, row, 1, part.map(function (e) { return e[1]; })); fill(doc, tbl, row, 3, part.map(function (e) { return e[2]; })); });
      var certs = x.certs || [];
      if (!certs.length && x.cert) certs = [['', x.cert, '']];
      fill(doc, tbl, 12, 0, certs.map(function (c) { return c[0]; })); fill(doc, tbl, 12, 1, certs.map(function (c) { return c[1]; })); fill(doc, tbl, 12, 3, certs.map(function (c) { return c[2]; }));
      fill(doc, tbl, 14, 0, String(x.career || '').split(/\r?\n/).filter(function (l) { return l.trim(); }));
      var day = dateKo(x.at);
      [/^\s*2026년\s+월\s+일\s*$/, /^\s*2026년\s+월\s+일\s*$/].forEach(function (re) { var t = findT(doc, re); if (t) { dropLS(up(t, 'p')); t.textContent = day; } });
      signLine(doc, /^작성자\s*:\s+\(서명 또는 인\)/, '작성자 : ' + x.name + ' ', ' (서명 또는 인)', hasSign);
      signLine(doc, /^동의자 성명\s*:\s+\(서명 또는 인\)/, '동의자 성명 : ' + x.name + ' ', ' (서명 또는 인)', hasSign);
      /* 선택 항목 동의 여부: [수집 필수 동의/비동의, 수집 선택, 제공 필수, 제공 선택] */
      var opts = all(doc, HP, 't').filter(function (t) { return /^[■□] 동의(함|하지 않음)\s*$/.test(t.textContent); });
      opts.forEach(function (t, i) { var pair = Math.floor(i / 2) % 2, yes = i % 2 === 0, on = pair === 0 ? yes : (x.agreeOpt === false ? !yes : yes); t.textContent = t.textContent.replace(/^[■□]/, on ? '■' : '□'); });
    });
  }
  /* [서식 7] 내·외부 전문가 참여 동의서 */
  function agree(x, png) {
    return build('mentor-agree-2027.hwpx', x, png, function (doc, hasSign) {
      var tbl = all(doc, HP, 'tbl')[0];
      fill(doc, tbl, 1, 0, x.name); fill(doc, tbl, 1, 1, x.org || ''); fill(doc, tbl, 1, 2, x.title || '');
      fill(doc, tbl, 1, 3, (x.fields || []).map(function (f) { return f.top; }).join(', '));
      var t = findT(doc, /^년\s+월\s+일$/); if (t) { dropLS(up(t, 'p')); t.textContent = dateKo(x.at); }
      var s = findT(doc, /서약인\s+\(인\)/);
      if (s) { var lead = (/^\s*/.exec(s.textContent) || [''])[0]; signLine(doc, /서약인\s+\(인\)/, lead + '서약인 ' + x.name + ' ', ' (인)', hasSign); }
    });
  }
  window.PNSHwpx = { reg: reg, agree: agree };
})();
