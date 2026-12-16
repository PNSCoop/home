/* 공통 탭: <div class="tabbar" data-tabs> 안의 <button data-tab="패널id"> */
(function () {
  [].forEach.call(document.querySelectorAll('[data-tabs]'), function (bar) {
    var b = [].slice.call(bar.querySelectorAll('[data-tab]'));
    bar.setAttribute('role', 'tablist');
    function show(x) { b.forEach(function (y) { var on = y === x; y.setAttribute('aria-selected', on); var p = document.getElementById(y.getAttribute('data-tab')); if (p) p.hidden = !on; }); }
    b.forEach(function (x) { x.setAttribute('role', 'tab'); x.type = 'button'; x.addEventListener('click', function () { show(x); }); });
    show(b.filter(function (x) { return x.getAttribute('aria-selected') === 'true'; })[0] || b[0]);
  });
})();
