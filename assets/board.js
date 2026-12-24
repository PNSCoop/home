/* 사람과세상 게시판: 목록(board/index.html)과 글 보기(board/view.html)
   데이터: data/<게시판>.json(목록), data/posts/<게시판>/<id>.json(글), data/latest.json(메인) */
(function(){
  var BOARDS = {
    notice: { name:'공지사항', desc:'사람과세상의 공지와 모집 안내입니다.' },
    news:   { name:'사회연대경제 소식', desc:'사회연대경제 관련 공고, 행사, 지원사업 소식을 모읍니다.' },
    data:   { name:'자료실', desc:'매뉴얼, 지침, 보고서 등 실무 자료입니다.' },
    blog:   { name:'블로그', desc:'사람과세상의 활동 이야기입니다.' },
    insight:{ name:'인사이트 칼럼', desc:'사람과세상 임직원과 전문가가 현장에서 길어 올린 생각을 나눕니다.' },
    press:  { name:'보도자료·뉴스레터', desc:'보도자료, 언론보도, 뉴스레터를 모았습니다.' }
  };
  var ORDER = ['notice','insight','news','data','blog','press'];
  var MEDIA = 'https://pnscoop.github.io/home-media/';   /* 옛 게시판 사진 저장소 */
  var PER = 15, TODAY = new Date().toISOString().slice(0,10);
  var root = (document.currentScript && document.currentScript.getAttribute('data-root')) || '../';

  var EN = window.PNS_LANG==='en';
  function D(b){ return root + (EN && b==='insight' ? 'data/en/' : 'data/'); }
  (function(){ var L=document.querySelectorAll('a.lang-link'); for(var i=0;i<L.length;i++){ var h=L[i].getAttribute('href')||''; if(location.search && h.indexOf('?')<0) L[i].setAttribute('href', h+location.search); } })();
  function $(s,el){ return (el||document).querySelector(s); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function q(k){ return new URLSearchParams(location.search).get(k); }
  /* 글 주소: 한국어는 미리 만든 페이지(/board/p/게시판/id), 영문은 view.html */
  var BR = EN ? '/en/board/' : root + 'board/';
  function vurl(b,id){ return EN ? BR+'view.html?b='+b+'&id='+encodeURIComponent(id) : BR+'p/'+b+'/'+encodeURIComponent(id); }
  /* 옛 주소(view.html?b=&id=)로 들어오면 새 주소로 (미리 만든 페이지가 아직 없을 때 돌아온 경우 s=1은 그대로) */
  if(!EN && /\/board\/view(\.html)?$/.test(location.pathname) && q('b') && q('id') && !q('s')) location.replace(vurl(q('b'), q('id')));
  function getJSON(u){ return fetch(u,{cache:'no-cache'}).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }); }
  function dateText(p){ return p.a ? p.d.slice(0,4)+'년' : p.d.replace(/-/g,'.'); }
  function media(path){ return !path ? '' : /^(https?:)?\//.test(path) ? path : MEDIA + String(path).replace(/^media\//,''); }
  function status(r){
    if(!r) return null;
    if(typeof r === 'string') return r;
    if(r.s && TODAY < r.s) return 'soon';
    if(r.e){ if(TODAY > r.e) return 'closed'; var d=(new Date(r.e)-new Date(TODAY))/864e5; return d<=3?'urgent':'open'; }
    return r.status || null;
  }
  var ST = { soon:['모집 예정','st-soon'], open:['모집 중','st-open'], urgent:['마감 임박','st-urgent'], closed:['마감','st-closed'], unknown:['일정 확인','st-closed'] };
  function badge(r){ var s=status(r); return s&&ST[s] ? '<span class="st '+ST[s][1]+'">'+ST[s][0]+'</span>' : ''; }

  /* ---------- 목록 ---------- */
  /* 전체 검색: ?q=낱말 (게시판 b 없이) — 모든 게시판의 제목·요약에서 찾음 */
  function renderSearchAll(kw){
    var box = $('#bd'); if(!box) return;
    var page = Math.max(1,+(q('p')||1));
    document.title = '전체 검색: '+kw+' | 사람과세상';
    $('#bd-title').textContent = '전체 검색';
    $('#bd-desc').textContent = '공지사항·인사이트 칼럼·사회연대경제 소식·자료실·블로그·보도자료에서 찾은 글입니다.';
    $('#bd-tabs').innerHTML = ORDER.map(function(k){ return '<a href="?b='+k+'&q='+encodeURIComponent(kw)+'">'+BOARDS[k].name+'</a>'; }).join('');
    var f = $('#bd-search'); f.q.value = kw; f.onsubmit = function(e){ e.preventDefault(); var v=f.q.value.trim(); if(v) location.search = '?q='+encodeURIComponent(v); };
    var K = kw.toLowerCase().split(/\s+/).filter(Boolean);
    Promise.all(ORDER.map(function(k){ return getJSON(D(k)+k+'.json').then(function(d){ return d.posts.filter(function(p){ return (!p.at || p.at <= TODAY); }).map(function(p){ p._b=k; return p; }); }).catch(function(){ return []; }); })).then(function(R){
      var list = [].concat.apply([], R).filter(function(p){ var h=(p.t+' '+(p.s||'')+' '+(p.c||'')).toLowerCase(); return K.every(function(w){ return h.indexOf(w)>=0; }); });
      list.sort(function(a,b){ return (b.d||'').localeCompare(a.d||''); });
      var pages = Math.max(1,Math.ceil(list.length/PER)); page=Math.min(page,pages);
      $('#bd-count').textContent = '찾은 글 '+list.length.toLocaleString()+'개';
      $('#bd-chips').innerHTML = '';
      box.className = 'bd-list';
      box.innerHTML = list.length ? list.slice((page-1)*PER,page*PER).map(function(p){ return '<a class="bd-row" href="'+vurl(p._b,p.id)+'"><span class="tag">'+BOARDS[p._b].name+'</span><span class="bd-t">'+esc(p.t)+'</span><time>'+dateText(p)+'</time></a>'; }).join('') : '<p class="bd-empty">찾은 글이 없습니다. 다른 낱말로 찾아보세요.</p>';
      var pg=''; var s0=Math.max(1,page-4), e0=Math.min(pages,s0+9), L=function(i){ return '?q='+encodeURIComponent(kw)+(i>1?'&p='+i:''); };
      if(pages>1){ if(page>1) pg+='<a href="'+L(page-1)+'" aria-label="이전 쪽">‹</a>'; for(var i=s0;i<=e0;i++) pg+='<a href="'+L(i)+'"'+(i===page?' aria-current="page"':'')+'>'+i+'</a>'; if(page<pages) pg+='<a href="'+L(page+1)+'" aria-label="다음 쪽">›</a>'; }
      $('#bd-pages').innerHTML = pg;
    });
  }
  function renderList(){
    if(!BOARDS[q('b')] && q('q')) return renderSearchAll(q('q'));
    var b = BOARDS[q('b')] ? q('b') : 'notice';
    var box = $('#bd'); if(!box) return;
    document.title = BOARDS[b].name + ' | 사람과세상';
    $('#bd-title').textContent = BOARDS[b].name;
    $('#bd-desc').textContent = BOARDS[b].desc;
    $('#bd-tabs').innerHTML = ORDER.map(function(k){ return '<a href="?b='+k+'"'+(k===b?' aria-current="page"':'')+'>'+BOARDS[k].name+'</a>'; }).join('') + [['events/','교육·행사'],['report/','월간 리포트'],['faq/','자주 묻는 질문'],['notify/','모집 알림 받기']].map(function(x){ return '<a href="'+root+x[0]+'">'+x[1]+'</a>'; }).join('');
    getJSON(D(b)+b+'.json').then(function(data){
      var vis = data.posts.filter(function(p){ return !p.at || p.at <= TODAY; });
      var all = vis.filter(function(p){ return p.pin; }).concat(vis.filter(function(p){ return !p.pin; })), cat = q('c')||'', kw = q('q')||'', only = q('open')==='1', page = Math.max(1,+(q('p')||1));
      var cats = {}; all.forEach(function(p){ cats[p.c]=(cats[p.c]||0)+1; });
      var hasRecruit = all.some(function(p){ return p.r; });
      function link(o){ var u=new URLSearchParams({b:b}); var v=Object.assign({c:cat,q:kw,open:only?'1':'',p:''},o); Object.keys(v).forEach(function(k){ if(v[k]) u.set(k,v[k]); }); return '?'+u.toString(); }
      $('#bd-chips').style.display = b==='insight' && all.length<12 ? 'none' : '';
      $('#bd-chips').innerHTML = '<a href="'+link({c:'',p:''})+'"'+(!cat?' aria-current="true"':'')+'>전체 <small>'+all.length+'</small></a>' +
        Object.keys(cats).sort(function(x,y){return cats[y]-cats[x];}).map(function(c){ return '<a href="'+link({c:c,p:''})+'"'+(c===cat?' aria-current="true"':'')+'>'+esc(c)+' <small>'+cats[c]+'</small></a>'; }).join('') +
        (hasRecruit ? '<a class="chip-open" href="'+link({open:only?'':'1',p:''})+'"'+(only?' aria-current="true"':'')+'>모집 중만 보기</a>' : '');
      var f = $('#bd-search'); f.q.value = kw; f.onsubmit = function(e){ e.preventDefault(); location.search = link({q:f.q.value.trim(),p:''}); };
      var list = all.filter(function(p){
        if(cat && p.c!==cat) return false;
        if(only){ var s=status(p.r); if(s!=='open'&&s!=='urgent'&&s!=='soon') return false; }
        if(kw && p.t.toLowerCase().indexOf(kw.toLowerCase())<0) return false;
        return true;
      });
      var pages = Math.max(1,Math.ceil(list.length/PER)); page=Math.min(page,pages);
      var rows = list.slice((page-1)*PER,page*PER);
      $('#bd-count').innerHTML = esc((kw||cat||only ? '찾은 글 ' : '전체 ')+list.length.toLocaleString()+'개') + (kw ? ' · <a href="?q='+encodeURIComponent(kw)+'">모든 게시판에서 찾기 →</a>' : '');
      if(!rows.length){ box.innerHTML='<p class="bd-empty">'+(only?'지금 모집 중인 글이 없습니다.':'글이 없습니다.')+'</p>'; }
      else if(b==='insight'){
        box.className='bd-cards ins-cards';
        box.innerHTML = rows.map(function(p){ return '<a class="bd-card ins-card" href="'+vurl(b,p.id)+'"><span class="bd-thumb">'+(p.th?'<img src="'+esc(media(p.th))+'" alt="" loading="lazy" onerror="this.remove()">':'')+'</span><span class="tag">'+esc(p.c)+'</span><b>'+esc(p.t)+'</b>'+(p.s?'<p>'+esc(p.s)+'</p>':'')+'<time>'+(p.pk?'<img class="ins-av" src="'+root+'assets/people/'+esc(p.pk)+'.svg" alt="">':'')+esc((p.w||'')+(p.wr?' '+p.wr:''))+'</time></a>'; }).join('');
      }
      else if(b==='blog'){
        box.className='bd-cards';
        box.innerHTML = rows.map(function(p){ return '<a class="bd-card" href="'+vurl(b,p.id)+'"><span class="bd-thumb">'+(p.th?'<img src="'+esc(media(p.th))+'" alt="" loading="lazy" onerror="this.remove()">':'')+'</span><span class="tag">'+esc(p.c)+'</span><b>'+esc(p.t)+'</b><time>'+dateText(p)+'</time></a>'; }).join('');
      } else {
        box.className = (b==='data'||b==='press') ? 'bd-list bd-thumbs' : 'bd-list';
        box.innerHTML = rows.map(function(p){ return '<a class="bd-row" href="'+vurl(b,p.id)+'">'+((b==='data'||b==='press')?'<span class="bd-thumb sm">'+(p.th?'<img src="'+esc(media(p.th))+'" alt="" loading="lazy" onerror="this.remove()">':'')+'</span>':'')+'<span class="tag">'+esc(p.c)+'</span><span class="bd-t">'+(p.pin?'<span class="st st-pin">고정</span>':'')+badge(p.r)+esc(p.t)+(p.f?' <i class="bd-clip" title="첨부 '+p.f+'개" aria-label="첨부 있음"></i>':'')+'</span><time>'+dateText(p)+'</time></a>'; }).join('');
      }
      var pg=''; var s=Math.max(1,page-4), e=Math.min(pages,s+9);
      if(pages>1){
        if(page>1) pg+='<a href="'+link({p:page-1})+'" aria-label="이전 쪽">‹</a>';
        for(var i=s;i<=e;i++) pg+='<a href="'+link({p:i})+'"'+(i===page?' aria-current="page"':'')+'>'+i+'</a>';
        if(page<pages) pg+='<a href="'+link({p:page+1})+'" aria-label="다음 쪽">›</a>';
      }
      $('#bd-pages').innerHTML = pg;
    }).catch(function(){ box.innerHTML='<p class="bd-empty">글 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>'; });
  }

  /* ---------- 글 보기 ---------- */
  function renderView(){
    var box = $('#pv'); if(!box) return;
    var qb = box.getAttribute('data-b') || q('b'), b = BOARDS[qb] ? qb : null, id = box.getAttribute('data-id') || q('id');
    if(!b || !id){ box.innerHTML='<p class="bd-empty">글을 찾을 수 없습니다.</p>'; return; }
    $('#bd-back').href = BR+'?b='+b; $('#bd-back').textContent = BOARDS[b].name+' 목록';
    $('#bd-crumb').innerHTML = '<a href="'+root+'">사람과세상</a> · <a href="'+BR+'?b='+b+'">'+BOARDS[b].name+'</a>';
    Promise.all([ getJSON(D(b)+'posts/'+b+'/'+encodeURIComponent(id)+'.json'), getJSON(D(b)+b+'.json').catch(function(){return {posts:[]};}) ]).then(function(r){
      var p = r[0], L = r[1].posts, i = L.findIndex(function(x){return x.id===id;});
      document.title = p.title + ' | 사람과세상';
      var body = (p.body||'').replace(/src="media\/([^"]+)"/g, function(_,m){ return 'src="'+MEDIA+m+'" loading="lazy" onerror="this.remove()"'; });
      var files = (p.files||[]).map(function(f){ return '<li><a href="'+esc(f.url)+'" target="_blank" rel="noopener"><i class="bd-clip" aria-hidden="true"></i>'+esc(f.name)+'</a>'+(f.bytes?' <small>'+(f.bytes>1048576?(f.bytes/1048576).toFixed(1)+'MB':Math.max(1,Math.round(f.bytes/1024))+'KB')+'</small>':'')+'</li>'; }).join('');
      box.innerHTML =
        '<header class="pv-head"><span class="tag">'+esc(p.cat)+'</span> '+badge(p.recruit)+
        '<h1>'+esc(p.title)+'</h1>'+'<p class="pv-meta"><time>'+(p.approx?p.date.slice(0,4)+'년 (옛 블로그에서 옮긴 글)':p.date.replace(/-/g,'.'))+'</time>'+(p.author && b!=='insight'?' · '+esc(p.author):'')+'</p></header>'+
        (p.apply && status(p.recruit)!=='closed' ? '<p class="pv-apply"><a class="btn btn-main" href="'+esc(p.apply)+'" target="_blank" rel="noopener">'+(status(p.recruit)==='soon'?'신청 페이지 미리 보기':'신청하기')+' ↗</a>'+(p.recruit&&p.recruit.e?'<small>'+esc(p.recruit.e.replace(/-/g,'.'))+'까지</small>':'')+'</p>' : '')+
        (files?'<ul class="pv-files" aria-label="첨부파일">'+files+'</ul>':'')+
        (b==='insight' && p.thumb && !/<img/.test(body.replace(/<figure class="ins-fig">[\s\S]*?<\/figure>/g,'')) ? '<p class="ins-hero"><img src="'+esc(media(p.thumb))+'" alt=""></p>' : '')+
        '<div class="pv-body">'+body+'</div>'+
        (b==='insight' && p.author ? '<aside class="ins-by">'+(p.person?'<img class="ava" src="'+root+'assets/people/'+esc(p.person)+'.svg" alt="'+esc(p.author)+' 캐리커처">':p.photo?'<img src="'+esc(media(p.photo))+'" alt="">':'')+'<div>'+(p.wt==='guest'?'<span class="ins-wt">객원 필자</span>':'')+'<b>'+esc(p.author)+(p.role?' <small>'+esc(p.role)+'</small>':'')+'</b>'+(p.bio?'<p>'+esc(p.bio)+'</p>':'')+'</div></aside>'+(p.wt==='org'?'':'<p class="ins-note">이 칼럼은 필자 개인의 견해이며 사람과세상의 공식 입장과 다를 수 있습니다.</p>') : '')+
        share(p)+
        ((b==='insight'||b==='blog') ? '<aside class="pv-cta"><div><b>'+(b==='insight'?'이 주제로 함께 일해 보고 싶으신가요?':'이런 현장을 함께 만들고 싶으신가요?')+'</b><p>교육·창업지원·CSR·ESG 협력 등 어떤 제안이든 편하게 남겨 주세요. 담당자가 1주일 안에 연락드립니다.</p></div><a class="btn btn-main" href="'+root+'partner/#contact" data-track="글 아래 협업 제안">협업 제안하기</a></aside>' : '')+
        (p.link?'<p><a class="btn btn-line" href="'+esc(p.link)+'" target="_blank" rel="noopener">기사 원문 보기</a></p>':'');
      var nav='';
      if(i>0) nav+='<a href="'+vurl(b,L[i-1].id)+'"><small>다음 글</small>'+esc(L[i-1].t)+'</a>';
      if(i>=0 && i<L.length-1) nav+='<a href="'+vurl(b,L[i+1].id)+'"><small>이전 글</small>'+esc(L[i+1].t)+'</a>';
      $('#pv-nav').innerHTML = nav;
    }).catch(function(){ box.innerHTML='<p class="bd-empty">글을 불러오지 못했습니다. 주소를 확인하거나 목록에서 다시 찾아 주세요.</p>'; });
  }

  /* ---------- 메인 '최근 소식' ---------- */
  function renderHome(){
    var box = $('#home-boards'); if(!box) return;
    getJSON(root+'data/latest.json').then(function(L){
      box.innerHTML = ['notice','news','data'].map(function(b){
        return '<div class="board"><h3>'+BOARDS[b].name+' <a href="board/?b='+b+'">더보기</a></h3><ul>'+
          (L[b]||[]).map(function(p){ return '<li><a href="'+vurl(b,p.id)+'"><span class="tag">'+esc(p.c)+'</span><span class="bd-t">'+badge(p.r)+esc(p.t)+'</span></a></li>'; }).join('')+'</ul></div>';
      }).join('');
      var bl = $('#home-blog');
      if(bl) bl.innerHTML = (L.blog||[]).map(function(p){ return '<a class="blog-card" href="'+vurl('blog',p.id)+'"><span class="bd-thumb">'+(p.th?'<img src="'+esc(media(p.th))+'" alt="" loading="lazy" onerror="this.remove()">':'')+'</span><span class="blog-txt"><span class="tag">블로그</span><b>'+esc(p.t)+'</b><span class="muted">'+esc(p.s||'')+'</span><time>'+dateText(p)+'</time></span></a>'; }).join('');
    }).catch(function(){});
  }


  /* ---------- 다른 페이지의 소식 묶음: <ul data-feed="news" data-cat="창업" data-limit="5"> ---------- */
  function kind(t){ return /결과/.test(t)?'결과':/교육|설명회|세미나|특강/.test(t)?'교육':/공모/.test(t)?'공모':/모집|공고|신청|접수/.test(t)?'모집':'안내'; }
  function renderFeeds(){
    document.querySelectorAll('[data-feed]').forEach(function(ul){
      var b = ul.getAttribute('data-feed'), cat = ul.getAttribute('data-cat'), n = +(ul.getAttribute('data-limit')||5);
      getJSON(D(b)+b+'.json').then(function(d){
        var L = d.posts.filter(function(p){ return (!cat || p.c===cat) && (!p.at || p.at <= TODAY); }).slice(0,n);
        ul.innerHTML = L.map(function(p){ return '<li><a href="'+vurl(b,p.id)+'"><span class="tag">'+kind(p.t)+'</span><span class="bd-t">'+badge(p.r)+esc(p.t)+'</span><time>'+dateText(p)+'</time></a></li>'; }).join('');
      }).catch(function(){});
    });
  }


  /* 관련 블로그 글: <div data-blog-feed data-match="창업|육성사업" data-limit="1"> */
  function renderBlogFeeds(){
    document.querySelectorAll('[data-blog-feed]').forEach(function(box){
      var re = new RegExp(box.getAttribute('data-match')||'.'), n = +(box.getAttribute('data-limit')||1), compact = box.hasAttribute('data-compact');
      getJSON(root+'data/blog.json').then(function(d){
        var L = d.posts.filter(function(p){ return re.test(p.t); }).slice(0,n);
        return Promise.all(L.map(function(p){ return getJSON(root+'data/posts/blog/'+encodeURIComponent(p.id)+'.json').then(function(x){ p.s=String(x.body||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().slice(0,90); return p; }).catch(function(){ return p; }); }));
      }).then(function(L){
        box.innerHTML = L.map(function(p){ return '<a class="blog-side" href="'+vurl('blog',p.id)+'"><span class="bd-thumb">'+(p.th?'<img src="'+esc(media(p.th))+'" alt="" loading="lazy" onerror="this.remove()">':'')+'</span>'+(compact?'':'<span class="tag">블로그</span>')+'<b>'+esc(p.t)+'</b>'+(!compact&&p.s?'<span class="muted">'+esc(p.s)+'</span>':'')+(compact?'':'<time>'+dateText(p)+'</time>')+'</a>'; }).join('');
      }).catch(function(){});
    });
  }

  /* 공유 버튼: 링크드인·페이스북·링크 복사 */

  /* 칼럼 그림: 누르면 화면에 크게 */
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('.ins-fig a'); if(!a) return;
    e.preventDefault();
    var o=document.createElement('div'); o.className='lb'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true');
    o.innerHTML='<img src="'+a.getAttribute('href')+'" alt=""><button type="button" aria-label="닫기">×</button>';
    function close(){ o.remove(); document.removeEventListener('keydown',k); }
    function k(ev){ if(ev.key==='Escape') close(); }
    o.addEventListener('click',close); document.addEventListener('keydown',k);
    document.body.appendChild(o);
  });
  function share(p){
    var u=encodeURIComponent('https://www.pns.or.kr'+(EN?'/en/board/view.html?b='+(p.board||'')+'&id='+p.id:'/board/p/'+(p.board||'')+'/'+p.id));
    return '<div class="pv-share" aria-label="공유하기"><span>공유</span>'+
      '<a href="https://www.linkedin.com/sharing/share-offsite/?url='+u+'" target="_blank" rel="noopener" data-track="공유: 링크드인">링크드인</a>'+
      '<a href="https://www.facebook.com/sharer/sharer.php?u='+u+'" target="_blank" rel="noopener" data-track="공유: 페이스북">페이스북</a>'+
      '<button type="button" onclick="var b=this;navigator.clipboard&&navigator.clipboard.writeText(decodeURIComponent(\''+u+'\')).then(function(){b.textContent=\'복사됨\'})" data-track="공유: 링크 복사">링크 복사</button></div>';
  }
  function fillPerson(){ var t=document.querySelector('#ins-by .p-tags[data-pk]'); if(!t||!t.getAttribute('data-pk')) return; fetch(root+'data/people.json').then(function(r){return r.json();}).then(function(L){ var x=L.filter(function(y){return y.k===t.getAttribute('data-pk');})[0]; if(!x) return; var m=document.querySelector('#ins-by .ins-meta'); if(m) m.textContent=x.meta; t.innerHTML=(x.tags||[]).map(function(g){return '<span>'+esc(g)+'</span>';}).join(''); }).catch(function(){}); }
  window.PNSBoard = { list:renderList, view:renderView, home:renderHome, BOARDS:BOARDS };
  document.addEventListener('DOMContentLoaded', function(){ renderList(); renderView(); renderHome(); renderFeeds(); renderBlogFeeds(); });
})();
