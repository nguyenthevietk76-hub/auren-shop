(function () {
  var KHOA = 'auren-so-sanh', C = window.AUREN_SS || { trang: '/so-sanh/', toiDa: 4 }, thanh, hen;
  function doc() { try { var d = JSON.parse(localStorage.getItem(KHOA)); return Array.isArray(d) ? d.map(Number).filter(Boolean).slice(0, C.toiDa) : []; } catch (e) { return []; } }
  function ghi(d) { try { localStorage.setItem(KHOA, JSON.stringify(d)); } catch (e) {} ve(d); }
  function link(d) { return C.trang + (C.trang.indexOf('?') > -1 ? '&' : '?') + 'ids=' + d.join(','); }

  var bang = document.querySelector('.auren-sosanh');

  function dungThanh() {
    thanh = document.createElement('div'); thanh.className = 'auren-thanh'; thanh.hidden = true;
    var p = document.createElement('p'); p.setAttribute('role', 'status');
    var a = document.createElement('a');
    var b = document.createElement('button'); b.type = 'button'; b.textContent = '\u00d7'; b.setAttribute('aria-label', 'Bỏ chọn tất cả');
    b.onclick = function () { ghi([]); };
    thanh.append(p, a, b); document.body.appendChild(thanh);
  }
  function ve(d) {
    document.querySelectorAll('.auren-ss').forEach(function (n) {
      var co = d.indexOf(Number(n.dataset.id)) > -1;
      n.setAttribute('aria-pressed', co); n.firstElementChild.textContent = co ? 'Đã chọn so sánh' : 'So sánh';
    });
    if (bang) return;
    if (!thanh) dungThanh();
    thanh.hidden = !d.length;
    var a = thanh.querySelector('a'); a.href = link(d); a.textContent = d.length > 1 ? 'So sánh ' + d.length + ' máy' : 'Đã chọn 1 máy';
  }
  function nhac(chu) { var p = thanh.querySelector('p'); p.textContent = chu; clearTimeout(hen); hen = setTimeout(function () { p.textContent = ''; }, 4000); }

  document.addEventListener('click', function (e) {
    var n = e.target.closest && e.target.closest('.auren-ss'); if (!n) return;
    e.preventDefault();
    var d = doc(), id = Number(n.dataset.id), i = d.indexOf(id);
    if (i > -1) d.splice(i, 1);
    else if (d.length >= C.toiDa) return nhac('Chỉ so sánh được ' + C.toiDa + ' máy cùng lúc. Bỏ bớt một máy rồi chọn lại nhé.');
    else d.push(id);
    ghi(d);
    if (d.length === 1 && i < 0) nhac('Chọn thêm ít nhất 1 máy nữa để so sánh.'); else thanh.querySelector('p').textContent = '';
  });

  if (bang) {
    var coIds = /[?&](ids|them)=/.test(location.search), cu = doc();
    if (!coIds && cu.length) { location.replace(link(cu)); return; }
    ghi(bang.dataset.ids ? bang.dataset.ids.split(',').map(Number) : []);
    var o = bang.querySelector('.auren-khac input');
    if (o) { o.checked = false; o.onchange = function () { bang.classList.toggle('auren-chi-khac', o.checked); }; }
  } else ve(doc());
  window.addEventListener('storage', function (e) { if (e.key === KHOA) ve(doc()); });
  window.addEventListener('pageshow', function (e) { if (e.persisted && !bang) ve(doc()); });
})();
