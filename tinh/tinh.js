/* AUREN, bản web tĩnh: giỏ hàng, tài khoản, đơn hàng chỉ nằm trong trình duyệt của người xem.
   Không có máy chủ, không gửi thông tin đi đâu. */
(function () {
  var D = window.AUREN_DL, GOC = document.currentScript.src.replace(/\/tinh\/tinh\.js.*$/, '');
  var $ = window.jQuery;
  var T = window.AUREN_TINH = {};

  /* ---------- Tiện ích ---------- */
  function doc(k, m) { try { var v = JSON.parse(localStorage.getItem('auren-' + k)); return v == null ? m : v; } catch (e) { return m; } }
  function ghi(k, v) { try { localStorage.setItem('auren-' + k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function so(n) { return Math.round(n).toLocaleString('vi-VN').replace(/,/g, '.'); }
  function tien(n) { return '<span class="woocommerce-Price-amount amount"><bdi>' + so(n) + '<span class="woocommerce-Price-currencySymbol" translate="no" dir="auto">&#8363;</span></bdi></span>'; }
  function boDau(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function u(d) { return GOC + d; }
  function thamSo(k) { return new URLSearchParams(location.search).get(k); }
  var THEO = {}; D.sp.forEach(function (p) { THEO[p.id] = p; });
  function sp(id) { return THEO[id]; }
  function mon(m) { // Một dòng trong giỏ, kèm tên, giá, ảnh lấy từ danh sách sản phẩm.
    var p = sp(m.id); if (!p) return null;
    var b = m.bien ? p.bien.filter(function (x) { return x.id === m.bien; })[0] : null;
    if (p.bien.length && !b) return null;
    var g = b || p; return { id: m.id, bien: m.bien || 0, sl: m.sl, ten: g.ten, gia: g.gia, anh: g.anh || p.anh, link: g.link };
  }
  function gioDu() { return doc('gio', []).map(mon).filter(Boolean); }
  function tong(ds) { return ds.reduce(function (t, m) { return t + m.gia * m.sl; }, 0); }
  function dem(ds) { return ds.reduce(function (t, m) { return t + m.sl; }, 0); }

  var hen;
  function bao(chu, link, chuLink) {
    var n = document.querySelector('.at-bao');
    if (!n) { n = document.createElement('div'); n.className = 'at-bao'; n.setAttribute('role', 'status'); document.body.appendChild(n); }
    n.innerHTML = esc(chu) + (link ? '<a href="' + esc(link) + '">' + esc(chuLink) + '</a>' : '');
    requestAnimationFrame(function () { n.classList.add('hien'); });
    clearTimeout(hen); hen = setTimeout(function () { n.classList.remove('hien'); }, 5000);
  }
  function hopBao(loai, html) {
    var loi = loai === 'error';
    return '<' + (loi ? 'ul' : 'div') + ' class="woocommerce-' + loai + ' message-wrapper" role="alert">' + (loi ? '<li>' : '') +
      '<div class="message-container container ' + (loi ? 'alert-color' : loai === 'message' ? 'success-color' : '') + ' medium-text-center">' + html + '</div>' + (loi ? '</li></ul>' : '</div>');
  }

  /* ---------- Giỏ hàng ---------- */
  function them(id, bien, sl, dat) {
    var g = doc('gio', []), c = g.filter(function (m) { return m.id === id && (m.bien || 0) === (bien || 0); })[0];
    if (!c) g.push({ id: id, bien: bien || 0, sl: sl }); else c.sl = dat ? sl : c.sl + sl;
    ghi('gio', g); veDau();
  }
  function veDau() { // Số lượng và tổng tiền trên đầu trang.
    var ds = gioDu(), n = dem(ds), t = tien(tong(ds));
    document.querySelectorAll('.header-cart-link .cart-icon strong').forEach(function (x) { x.textContent = n; });
    document.querySelectorAll('.header-cart-link .cart-price').forEach(function (x) { x.innerHTML = t; });
  }
  function veTaiKhoan() { // Đăng nhập rồi thì đổi nút "Đăng nhập" trên đầu trang thành "Tài khoản".
    var k = khach(); if (!k) return;
    document.querySelectorAll('li.account-item').forEach(function (li, i) {
      if (D.dauTrang[i]) { var t = document.createElement('div'); t.innerHTML = D.dauTrang[i]; if (t.firstElementChild) li.replaceWith(t.firstElementChild); }
    });
    document.querySelectorAll('#footer .ux-menu-link__text').forEach(function (x) { if (x.textContent.trim() === 'Đăng nhập') x.textContent = 'Tài khoản'; });
  }

  T.gio = function () {
    var hop = document.querySelector('[data-at-gio]'), rong = document.querySelector('[data-at-rong]');
    function ve() {
      var ds = gioDu(); hop.hidden = !ds.length; rong.hidden = !!ds.length;
      hop.querySelectorAll('tr.cart_item').forEach(function (x) { x.remove(); });
      var k = khach(), hn = !!(k && k.dc && k.dc.tinh === 'Hà Nội'), ship = hn ? 0 : D.phiShip, tb = hop.querySelector('.woocommerce-cart-form__contents tbody');
      tb.insertAdjacentHTML('afterbegin', ds.map(function (m, i) {
        return '<tr class="woocommerce-cart-form__cart-item cart_item" data-i="' + m.id + '-' + m.bien + '"><td class="product-remove"><a href="#" class="remove" aria-label="Xóa ' + esc(m.ten) + ' khỏi giỏ hàng">&times;</a></td>' +
          '<td class="product-thumbnail"><a href="' + esc(m.link) + '"><img width="247" height="296" src="' + esc(m.anh) + '" alt="' + esc(m.ten) + '"></a></td>' +
          '<td class="product-name" data-title="Sản phẩm"><a href="' + esc(m.link) + '">' + esc(m.ten) + '</a><div class="show-for-small mobile-product-price"><span class="mobile-product-price__qty">' + m.sl + ' x </span>' + tien(m.gia) + '</div></td>' +
          '<td class="product-price" data-title="Giá">' + tien(m.gia) + '</td><td class="product-quantity" data-title="Số lượng"><div class="ux-quantity quantity buttons_added">' +
          '<input type="button" value="-" class="ux-quantity__button ux-quantity__button--minus button minus is-form"><label class="screen-reader-text" for="sl' + i + '">' + esc(m.ten) + ' số lượng</label>' +
          '<input type="number" id="sl' + i + '" class="input-text qty text" value="' + m.sl + '" min="0" step="1" inputmode="numeric" autocomplete="off">' +
          '<input type="button" value="+" class="ux-quantity__button ux-quantity__button--plus button plus is-form"></div></td>' +
          '<td class="product-subtotal" data-title="Tạm tính">' + tien(m.gia * m.sl) + '</td></tr>';
      }).join(''));
      hop.querySelector('.shipping__list').innerHTML = '<li class="shipping__list_item"><label class="shipping__list_label">' + (hn ? 'Miễn phí giao hàng (Hà Nội)' : 'Giao hàng tiêu chuẩn: ' + tien(ship)) + '</label></li>';
      var dich = hop.querySelector('.woocommerce-shipping-destination'); if (dich) dich.textContent = hn ? 'Theo địa chỉ bạn đã lưu.' : 'Hà Nội được miễn phí. Bạn chọn tỉnh / thành phố ở bước thanh toán.';
      hop.querySelector('.cart-subtotal td').innerHTML = tien(tong(ds));
      hop.querySelector('.order-total td').innerHTML = '<strong>' + tien(tong(ds) + ship) + '</strong>';
      veDau();
    }
    function luu() {
      var g = []; hop.querySelectorAll('tr.cart_item').forEach(function (r) {
        var a = r.dataset.i.split('-').map(Number), n = Math.max(0, parseInt(r.querySelector('.qty').value, 10) || 0);
        if (n) g.push({ id: a[0], bien: a[1], sl: Math.min(n, 999) });
      }); ghi('gio', g); ve();
    }
    hop.addEventListener('click', function (e) {
      if (e.target.closest('a.remove')) { e.preventDefault(); var r = e.target.closest('tr'); r.remove(); luu(); }
    });
    hop.querySelector('form.woocommerce-cart-form').addEventListener('submit', function (e) { e.preventDefault(); luu(); bao('Đã cập nhật giỏ hàng.'); });
    ve();
  };

  /* ---------- Tài khoản ---------- */
  function khach() { var e = doc('phien', ''); return e ? doc('khach', {})[e] || null : null; }
  function luuKhach(k) { var t = doc('khach', {}); t[k.email] = k; ghi('khach', t); }
  function vaoXong() { location.href = thamSo('auren_ve') === 'thanh-toan' ? u('/thanh-toan/') : u('/tai-khoan/'); }
  function ra() { ghi('phien', ''); location.href = u('/tai-khoan/'); }
  function donCua(k) { return doc('don', []).filter(function (d) { return d.email === k.email; }); }

  function chiTietDon(d) {
    function dc(a, thu) { return '<address>' + esc(a.ten + ' ' + a.ho) + '<br>' + esc(a.diaChi) + '<br>' + esc(a.tinh) + '<p class="woocommerce-customer-details--phone">' + esc(a.sdt) + '</p>' + (thu ? '<p class="woocommerce-customer-details--email">' + esc(thu) + '</p>' : '') + '</address>'; }
    function h(a, b) { return '<tr><th scope="row">' + a + '</th><td>' + b + '</td></tr>'; }
    return '<section class="woocommerce-order-details"><h2 class="woocommerce-order-details__title">Chi tiết đơn hàng</h2><table class="woocommerce-table woocommerce-table--order-details shop_table order_details"><thead><tr><th class="product-name">Sản phẩm</th><th class="product-total">Tổng</th></tr></thead><tbody>' +
      d.mon.map(function (m) { return '<tr class="woocommerce-table__line-item order_item"><td class="product-name"><a href="' + esc(m.link) + '">' + esc(m.ten) + '</a> <strong class="product-quantity">&times;&nbsp;' + m.sl + '</strong></td><td class="product-total">' + tien(m.gia * m.sl) + '</td></tr>'; }).join('') +
      '</tbody><tfoot>' + h('Tổng số phụ:', tien(tong(d.mon))) + h('Vận chuyển:', d.ship ? tien(d.ship) + ' qua Giao hàng tiêu chuẩn' : 'Miễn phí giao hàng (Hà Nội)') + h('Tổng cộng:', tien(tong(d.mon) + d.ship)) + h('Phương thức thanh toán:', esc(d.tra)) + (d.ghiChu ? h('Ghi chú:', esc(d.ghiChu)) : '') + '</tfoot></table></section>' +
      '<section class="woocommerce-customer-details"><section class="woocommerce-columns woocommerce-columns--2 woocommerce-columns--addresses col2-set addresses"><div class="col-1"><h2 class="woocommerce-column__title">Địa chỉ thanh toán</h2>' + dc(d.dc, d.thu) + '</div><div class="col-2"><h2 class="woocommerce-column__title">Địa chỉ giao hàng</h2>' + dc(d.giao) + '</div></section></section>';
  }

  T.taiKhoan = function (muc) {
    var vao = document.querySelector('[data-at-vao]'), trong = document.querySelector('[data-at-trong]'), k = khach();
    if (vao) vao.hidden = !!k;
    if (!k) {
      if (!vao) return location.replace(u('/tai-khoan/'));
      if (thamSo('auren_ve') === 'thanh-toan') vao.querySelector('.woocommerce').insertAdjacentHTML('afterbegin', hopBao('info', 'Bạn đăng nhập hoặc đăng ký tài khoản để mua hàng nhé. Giỏ hàng vẫn được giữ nguyên.'));
      return;
    }
    if (vao && thamSo('auren_ve') === 'thanh-toan') return location.replace(u('/thanh-toan/'));
    trong.hidden = false;
    var o = trong.querySelector('.woocommerce-MyAccount-content');
    if (muc === 'chinh') o.querySelectorAll('strong').forEach(function (x) { x.textContent = k.hien; });
    if (muc === 'don') {
      var ds = donCua(k).slice().reverse();
      o.innerHTML = ds.length ? '<table class="woocommerce-orders-table woocommerce-MyAccount-orders shop_table shop_table_responsive my_account_orders account-orders-table"><thead><tr><th scope="col">Đơn hàng</th><th scope="col">Ngày</th><th scope="col">Trạng thái</th><th scope="col">Tổng</th><th scope="col">Hành động</th></tr></thead><tbody>' +
        ds.map(function (d) { var l = u('/tai-khoan/view-order/?don=' + d.so); return '<tr class="woocommerce-orders-table__row order"><th scope="row" data-title="Đơn hàng"><a href="' + l + '">#' + d.so + '</a></th><td data-title="Ngày">' + esc(d.ngay) + '</td><td data-title="Trạng thái">Đang xử lý</td><td data-title="Tổng">' + tien(tong(d.mon) + d.ship) + ' cho ' + dem(d.mon) + ' mục</td><td data-title="Hành động"><a href="' + l + '" class="woocommerce-button button view">Xem</a></td></tr>'; }).join('') + '</tbody></table>'
        : hopBao('info', 'Bạn chưa có đơn hàng nào. <a class="woocommerce-Button wc-forward button" href="' + u('/cua-hang/') + '">Duyệt sản phẩm</a>');
    }
    if (muc === 'xem') {
      var d = donCua(k).filter(function (x) { return String(x.so) === thamSo('don'); })[0];
      o.innerHTML = d ? '<p>Đơn hàng #<mark class="order-number">' + d.so + '</mark> đã được đặt lúc <mark class="order-date">' + esc(d.ngay) + '</mark> và hiện tại là <mark class="order-status">Đang xử lý</mark>.</p>' + chiTietDon(d) : hopBao('error', 'Không tìm thấy đơn hàng này trong trình duyệt của bạn.');
    }
    if (muc === 'dia-chi') {
      var a = k.dc || { ten: '', ho: '', diaChi: '', tinh: '', sdt: '' };
      o.innerHTML = '<div class="woocommerce-notices-wrapper"></div><p>Địa chỉ này được điền sẵn ở trang thanh toán.</p><form data-at="dia-chi">' +
        [['ten', 'Tên', 'first'], ['ho', 'Họ', 'last'], ['diaChi', 'Địa chỉ', 'wide'], ['sdt', 'Số điện thoại', 'wide']].map(function (f) { return '<p class="form-row form-row-' + f[2] + '"><label for="dc-' + f[0] + '">' + f[1] + '</label><input type="text" class="input-text" id="dc-' + f[0] + '" name="' + f[0] + '" value="' + esc(a[f[0]]) + '" required></p>'; }).join('') +
        '<p class="form-row form-row-wide"><label for="dc-tinh">Tỉnh / Thành phố</label><select id="dc-tinh" name="tinh" required><option value="">Chọn tỉnh / thành phố</option>' + D.tinh.map(function (t) { return '<option' + (t === a.tinh ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></p><div class="clear"></div><p><button class="button" type="submit">Lưu địa chỉ</button></p><p class="at-ghi">Địa chỉ chỉ lưu trong trình duyệt này, không gửi đi đâu.</p></form>';
    }
    if (muc === 'chi-tiet') { var f = o.querySelector('form'); f.account_first_name.value = k.ten || ''; f.account_last_name.value = k.ho || ''; f.account_display_name.value = k.hien; f.account_email.value = k.email; f.account_email.readOnly = true; }
  };

  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href*="action=logout"],a[href*="customer-logout"]'); if (a) { e.preventDefault(); ra(); } });

  /* ---------- Thanh toán ---------- */
  T.thanhToan = function () {
    var ds = gioDu(), k = khach(), f = document.querySelector('form.checkout');
    if (!ds.length) return location.replace(u('/gio-hang/'));
    if (!k) return location.replace(u('/tai-khoan/?auren_ve=thanh-toan'));
    f.noValidate = true;
    var a = k.dc || {}; f.billing_first_name.value = a.ten || k.ten || ''; f.billing_last_name.value = a.ho || k.ho || ''; f.billing_address_1.value = a.diaChi || ''; f.billing_phone.value = a.sdt || ''; f.billing_city.value = a.tinh || ''; f.billing_email.value = k.email;
    function khac() { return f.ship_to_different_address.checked; }
    function phi() { var l = khac() ? 'shipping' : 'billing'; return f[l + '_country'].value === 'VN' && f[l + '_city'].value === 'Hà Nội' ? 0 : D.phiShip; }
    function ve() {
      var b = f.querySelector('.woocommerce-checkout-review-order-table'), s = phi(), t = tong(ds);
      b.tBodies[0].innerHTML = ds.map(function (m) { return '<tr class="cart_item"><td class="product-name">' + esc(m.ten) + '&nbsp;<strong class="product-quantity">&times;&nbsp;' + m.sl + '</strong></td><td class="product-total">' + tien(m.gia * m.sl) + '</td></tr>'; }).join('');
      b.querySelector('.cart-subtotal td').innerHTML = tien(t);
      b.querySelector('.shipping__list').innerHTML = '<li class="shipping__list_item"><label class="shipping__list_label">' + (s ? 'Giao hàng tiêu chuẩn: ' + tien(s) : 'Miễn phí giao hàng (Hà Nội)') + '</label></li>';
      b.querySelector('.order-total td').innerHTML = '<strong>' + tien(t + s) + '</strong>';
    }
    var hopGiao = f.querySelector('.shipping_address');
    function doi() {
      hopGiao.style.display = khac() ? '' : 'none';
      f.querySelectorAll('.payment_box').forEach(function (x) { x.style.display = x.classList.contains('payment_method_' + f.payment_method.value) ? '' : 'none'; });
      ve();
    }
    $(f).on('change', 'select,[type=checkbox],[type=radio]', doi); doi();
    var tenO = { first_name: 'Tên', last_name: 'Họ', city: 'Tỉnh / Thành phố', address_1: 'Địa chỉ', phone: 'Số điện thoại', email: 'Địa chỉ email' };
    f.addEventListener('submit', function (e) {
      e.preventDefault(); e.stopImmediatePropagation();
      var loi = [], dau, nhom = khac() ? ['billing', 'shipping'] : ['billing'];
      nhom.forEach(function (l) {
        Object.keys(tenO).forEach(function (o) {
          var i = f[l + '_' + o]; if (!i) return; var v = i.value.trim(), sai = '';
          if (!v) sai = '<strong>Mục ' + tenO[o] + (l === 'shipping' ? ' (giao hàng)' : '') + '</strong> là mục bắt buộc.';
          else if (o === 'phone' && !/^[\d\s().+-]{8,}$/.test(v)) sai = '<strong>Số điện thoại</strong> chưa đúng.';
          else if (o === 'email' && !/^\S+@\S+\.\S+$/.test(v)) sai = '<strong>Địa chỉ email</strong> chưa đúng.';
          i.closest('.form-row').classList.toggle('at-loi', !!sai); if (sai) { loi.push(sai); dau = dau || i; }
        });
      });
      f.querySelectorAll('.at-hop').forEach(function (x) { x.remove(); });
      if (loi.length) { f.insertAdjacentHTML('afterbegin', '<div class="at-hop">' + loi.map(function (x) { return hopBao('error', x); }).join('') + '</div>'); f.scrollIntoView({ behavior: 'smooth' }); dau.focus({ preventScroll: true }); return; }
      function dc(l) { return { ten: f[l + '_first_name'].value.trim(), ho: f[l + '_last_name'].value.trim(), diaChi: f[l + '_address_1'].value.trim(), tinh: f[l + '_city'].value, sdt: f[l + '_phone'].value.trim() }; }
      var tat = doc('don', []), nay = new Date(), d = { so: 1001 + tat.length, email: k.email, thu: f.billing_email.value.trim(), ngay: [nay.getDate(), nay.getMonth() + 1].map(function (x) { return ('0' + x).slice(-2); }).join('/') + '/' + nay.getFullYear(),
        mon: ds, ship: phi(), tra: f.querySelector('label[for="' + f.querySelector('[name=payment_method]:checked').id + '"]').textContent.trim(), ghiChu: f.order_comments ? f.order_comments.value.trim() : '', dc: dc('billing'), giao: dc(khac() ? 'shipping' : 'billing') };
      tat.push(d); ghi('don', tat); k.dc = d.dc; if (!k.ten) { k.ten = d.dc.ten; k.ho = d.dc.ho; } luuKhach(k); ghi('gio', []);
      location.href = u('/thanh-toan/order-received/?don=' + d.so);
    }, true);
  };
  T.nhanDon = function () {
    var k = khach(), d = k && donCua(k).filter(function (x) { return String(x.so) === thamSo('don'); })[0], o = document.querySelector('.woocommerce-order');
    if (!d) { o.innerHTML = '<div class="col">' + hopBao('info', 'Không tìm thấy đơn hàng này trong trình duyệt của bạn.') + '</div>'; return; }
    o.innerHTML = '<div class="large-7 col"><p>Đây là đơn đặt thử trên web trình diễn, không giao hàng và không thu tiền.</p>' + chiTietDon(d) + '</div><div class="large-5 col"><div class="is-well col-inner entry-content"><p class="success-color woocommerce-notice woocommerce-notice--success woocommerce-thankyou-order-received"><strong>Cảm ơn bạn. Đơn hàng của bạn đã được nhận.</strong></p><ul class="woocommerce-order-overview woocommerce-thankyou-order-details order_details">' +
      [['order', 'Mã đơn hàng:', d.so], ['date', 'Ngày:', esc(d.ngay)], ['email', 'Email:', esc(d.thu)], ['total', 'Tổng cộng:', tien(tong(d.mon) + d.ship)], ['method', 'Phương thức thanh toán:', esc(d.tra)]].map(function (x) { return '<li class="' + x[0] + '">' + x[1] + ' <strong>' + x[2] + '</strong></li>'; }).join('') + '</ul><div class="clear"></div></div></div>';
  };

  /* ---------- So sánh ---------- */
  T.soSanh = function () {
    var ids = ((thamSo('ids') || '') + ',' + (thamSo('them') || '')).split(',').map(Number), ds = [];
    ids.forEach(function (i) { var p = sp(i); if (p && ds.indexOf(p) < 0 && ds.length < 4) ds.push(p); });
    var chon = ds.map(function (p) { return p.id; }), l = u('/so-sanh/'), h = '<div class="auren-sosanh" data-ids="' + chon.join(',') + '"><h1>So sánh sản phẩm</h1>';
    if (ds.length < 4) h += '<form class="auren-them" method="get" action="' + l + '"><input type="hidden" name="ids" value="' + chon.join(',') + '"><label for="auren-them">' + (ds.length ? 'Thêm máy để so sánh' : 'Chọn máy đầu tiên') + '</label><div><select id="auren-them" name="them" required><option value="">Chọn sản phẩm</option>' +
      D.loai.map(function (c) { var o = D.sp.filter(function (p) { return p.loai.indexOf(c[0]) > -1 && chon.indexOf(p.id) < 0; }).sort(function (a, b) { return a.ten.localeCompare(b.ten, 'vi'); }); return o.length ? '<optgroup label="' + esc(c[1]) + '">' + o.map(function (p) { return '<option value="' + p.id + '">' + esc(p.ten) + '</option>'; }).join('') + '</optgroup>' : ''; }).join('') + '</select><button type="submit" class="button">Thêm</button></div></form>';
    if (!ds.length) h += '<p class="auren-trong">Bạn cũng có thể bấm nút "So sánh" ở từng sản phẩm trong <a href="' + u('/cua-hang/') + '">cửa hàng</a>. Mỗi lần so sánh được tối đa 4 máy.</p>';
    else {
      var bang = {}; ds.forEach(function (p) { Object.keys(p.thongSo).forEach(function (t) { (bang[t] = bang[t] || {})[p.id] = p.thongSo[t]; }); });
      var ten = Object.keys(bang).sort(function (a, b) { return Object.keys(bang[b]).length - Object.keys(bang[a]).length; });
      var dau = { 'Loại': {}, 'Tình trạng': {} }; ds.forEach(function (p) { dau['Loại'][p.id] = p.tenLoai; dau['Tình trạng'][p.id] = p.con ? 'Còn hàng' : 'Hết hàng'; });
      if (ds.length > 1) h += '<label class="auren-khac"><input type="checkbox"> Chỉ hiện điểm khác nhau</label>';
      h += '<div class="auren-cuon" tabindex="0" role="region" aria-label="Bảng so sánh"><table style="--so-may:' + ds.length + '"><thead><tr><td></td>' + ds.map(function (p) {
        return '<th scope="col"><a class="auren-bo" href="' + l + '?ids=' + chon.filter(function (i) { return i !== p.id; }).join(',') + '" aria-label="Bỏ ' + esc(p.ten) + ' khỏi bảng">&times;</a><a href="' + esc(p.link) + '"><img width="247" height="296" src="' + esc(p.anh) + '" alt="' + esc(p.ten) + '"><b>' + esc(p.ten) + '</b></a><span class="auren-gia">' + p.giaHtml + '</span>' +
          (p.con ? '<a class="button auren-mua" rel="nofollow" href="' + (p.bien.length ? esc(p.link) : u('/?add-to-cart=' + p.id + '&auren_mua=1')) + '">' + (p.bien.length ? 'Chọn màu để mua' : 'Mua') + '</a>' : '') + '</th>';
      }).join('') + '</tr></thead><tbody>' + Object.keys(dau).concat(ten).map(function (t) {
        var o = dau[t] || bang[t], gt = chon.map(function (i) { return o[i]; }), khac = gt.some(function (x) { return x !== gt[0]; });
        return '<tr' + (khac ? '' : ' class="auren-giong"') + '><th scope="row">' + esc(t) + '</th>' + gt.map(function (x) { return '<td>' + (x ? esc(x).replace(/\n/g, '<br>') : '<span class="auren-ko">Chưa có thông tin</span>') + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    }
    document.querySelector('.auren-sosanh').outerHTML = h + '</div>';
  };

  /* ---------- Lọc, sắp xếp, tìm kiếm ---------- */
  function tim(chu, ds) { // Khớp tên trước, rồi loại hàng và hãng. Phần mô tả chỉ dùng khi hai mức đầu không có gì.
    var tu = boDau(chu).split(' ').filter(Boolean); if (!tu.length) return ds;
    var muc = [[], [], []];
    ds.forEach(function (p) {
      var a = boDau(p.ten), b = a + ' ' + boDau(p.tenLoai + ' ' + p.hang), c = b + ' ' + boDau(p.moTa), co = function (x) { return tu.every(function (t) { return x.indexOf(t) > -1; }); };
      if (co(a)) muc[0].push(p); else if (co(b)) muc[1].push(p); else if (co(c)) muc[2].push(p);
    });
    var kq = muc[0].concat(muc[1]); return kq.length ? kq : muc[2];
  }
  function xep(ds, kieu) {
    var c = { price: function (a, b) { return a.gia - b.gia; }, 'price-desc': function (a, b) { return b.gia - a.gia; }, date: function (a, b) { return b.ngay - a.ngay || b.id - a.id; }, popularity: function (a, b) { return b.ban - a.ban || b.id - a.id; } }[kieu];
    return c ? ds.slice().sort(c) : ds;
  }
  T.loc = function (ids, laTim) {
    var q = new URLSearchParams(location.search), kieu = q.get('orderby') || 'menu_order', min = Number(q.get('min_price')) || 0, max = Number(q.get('max_price')) || Infinity, s = q.get('s') || '';
    var hop = document.querySelector('.shop-container'), chon = document.querySelectorAll('select.orderby');
    chon.forEach(function (x) { x.value = kieu; if (x.selectedIndex < 0) x.selectedIndex = 0; });
    document.querySelectorAll('form.woocommerce-ordering, .widget_price_filter form').forEach(function (f) { // Sắp xếp giữ khoảng giá, lọc giá giữ cách sắp xếp.
      q.forEach(function (v, k) { if (!f.querySelector('[name="' + k + '"]')) { var i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); } });
    });
    if (laTim) {
      document.title = 'Kết quả tìm kiếm cho "' + s + '" – AUREN';
      document.querySelectorAll('.woocommerce-breadcrumb').forEach(function (b) { b.innerHTML = '<a href="' + u('/') + '">Trang chủ</a> <span class="divider">/</span> Kết quả tìm kiếm cho "' + esc(s) + '"'; });
      document.querySelectorAll('.shop-page-title h1, h1.page-title').forEach(function (h) { h.textContent = 'Kết quả tìm kiếm: “' + s + '”'; });
      document.querySelectorAll('input.search-field, input[name=s]').forEach(function (i) { i.value = s; });
    } else if (!q.has('orderby') && !q.has('min_price') && !q.has('max_price')) return;
    var ds = laTim ? tim(s, D.sp) : ids.map(sp).filter(Boolean);
    ds = xep(ds.filter(function (p) { return p.gia >= min && p.gia <= max; }), kieu);
    var luoi = hop.querySelector('.products');
    hop.querySelectorAll('.woocommerce-pagination').forEach(function (x) { x.remove(); });
    document.querySelectorAll('.woocommerce-result-count').forEach(function (x) { x.textContent = 'Hiển thị ' + ds.length + ' kết quả'; });
    luoi.innerHTML = ds.map(function (p) { return D.the[p.id]; }).join('');
    if (!ds.length) luoi.innerHTML = '<div class="col large-12">' + hopBao('info', 'Không tìm thấy sản phẩm nào khớp với lựa chọn của bạn.') + '</div>';
    if (q.has('min_price')) ['min_price', 'max_price'].forEach(function (n) { var o = document.getElementById(n); if (o && q.get(n)) o.value = q.get(n); });
  };

  /* ---------- Trả lời thay cho máy chủ: khung chat, ô tìm kiếm, xem nhanh ---------- */
  function kho(q) {
    var id = {}, ds = D.sp.filter(function (p) {
      return (!q.get('category') || q.get('category').split(',').some(function (c) { return p.loai.indexOf(Number(c)) > -1; })) && (!q.get('min_price') || p.gia >= Number(q.get('min_price'))) && (!q.get('max_price') || p.gia <= Number(q.get('max_price'))) && (q.get('on_sale') !== 'true' && q.get('on_sale') !== '1' || p.sale);
    });
    if (q.get('search')) ds = tim(q.get('search'), ds);
    if (q.get('orderby')) ds = xep(ds, q.get('orderby') === 'price' && q.get('order') !== 'asc' ? 'price-desc' : q.get('orderby'));
    D.kho.forEach(function (p) { id[p.id] = p; });
    return ds.map(function (p) { return id[p.id]; }).filter(Boolean).slice(0, Number(q.get('per_page')) || 10);
  }
  var fetchCu = window.fetch;
  window.fetch = function (x, c) {
    var l = String(x && x.url || x);
    if (l.indexOf('/wc/store/v1/products') > -1) return Promise.resolve(new Response(JSON.stringify(kho(new URL(l, location.href).searchParams)), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    return fetchCu.apply(this, arguments);
  };
  $.ajaxTransport('+*', function (o) {
    if (o.url.indexOf('admin-ajax.php') < 0 && o.url.indexOf('wc-ajax=') < 0) return;
    var q = new URLSearchParams((o.url.split('?')[1] || '') + '&' + (typeof o.data === 'string' ? o.data : ''));
    return { abort: function () {}, send: function (h, xong) {
      var viec = q.get('action');
      if (viec === 'flatsome_quickview') return fetchCu(u('/tinh/xem-nhanh/' + Number(q.get('product')) + '.html')).then(function (r) { return r.text(); }).then(function (t) { xong(200, 'OK', { html: t, text: t }, 'Content-Type: text/html'); }, function () { xong(500, 'Lỗi', {}); });
      var kq = {};
      if (viec === 'flatsome_ajax_search_products') {
        var ds = tim(q.get('query') || '', D.sp).slice(0, 10);
        kq = { suggestions: ds.length ? ds.map(function (p) { return { type: 'Product', id: p.id, value: p.ten, url: p.link, img: p.anhNho, price: p.giaHtml }; }) : [{ id: -1, value: 'Không tìm thấy sản phẩm nào.', url: '' }] };
      }
      setTimeout(function () { xong(200, 'OK', { text: JSON.stringify(kq) }, 'Content-Type: application/json'); }, 0);
    } };
  });

  /* ---------- Nút bấm và biểu mẫu ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="add-to-cart="]'); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    var q = new URL(a.href, location.href).searchParams, p = sp(Number(q.get('add-to-cart'))); if (!p) return;
    if (p.bien.length) { location.href = p.link; return; }
    if (q.get('auren_mua')) { them(p.id, 0, 1, true); location.href = u('/thanh-toan/'); return; }
    them(p.id, 0, 1); a.classList.add('added'); bao('Đã thêm ' + p.ten + ' vào giỏ.', u('/gio-hang/'), 'Xem giỏ hàng');
  }, true);

  document.addEventListener('submit', function (e) {
    var f = e.target, nut = e.submitter;
    if (f.matches('form.cart')) {
      e.preventDefault();
      var b = f.querySelector('[name=variation_id]'), n = f.querySelector('button[name=add-to-cart],input[name=add-to-cart]'), p = sp(Number(n && n.value)); if (!p) return;
      if (p.bien.length && !Number(b && b.value)) return bao('Bạn chọn màu trước nhé.');
      var mua = nut && /auren_mua/.test(nut.getAttribute('formaction') || ''), sl = Math.max(1, parseInt((f.querySelector('.qty') || {}).value, 10) || 1);
      them(p.id, b ? Number(b.value) : 0, sl, mua);
      if (mua) location.href = u('/thanh-toan/'); else bao('Đã thêm ' + p.ten + ' vào giỏ.', u('/gio-hang/'), 'Xem giỏ hàng');
    } else if (f.matches('form.login,form.register')) {
      e.preventDefault();
      var dk = f.matches('.register'), thu = f.querySelector('input[type=email],input[name=username]').value.trim().toLowerCase(), ds = doc('khach', {}), loi = '';
      if (!/^\S+@\S+\.\S+$/.test(thu)) loi = 'Bạn nhập địa chỉ email nhé.';
      else if (dk && ds[thu]) loi = 'Email này đã đăng ký trên trình duyệt này. Bạn đăng nhập nhé.';
      else if (!dk && !ds[thu]) loi = 'Chưa có tài khoản nào dùng email này trên trình duyệt này. Bạn đăng ký ở ô bên cạnh nhé.';
      f.querySelectorAll('.at-hop').forEach(function (x) { x.remove(); });
      if (loi) { f.insertAdjacentHTML('afterbegin', '<div class="at-hop">' + hopBao('error', loi) + '</div>'); return; }
      if (dk) luuKhach({ email: thu, hien: thu.split('@')[0] });
      ghi('phien', thu); vaoXong();
    } else if (f.matches('form.edit-account')) {
      e.preventDefault(); var k = khach(); k.ten = f.account_first_name.value.trim(); k.ho = f.account_last_name.value.trim(); k.hien = f.account_display_name.value.trim() || k.hien; luuKhach(k); bao('Đã lưu thay đổi.');
    } else if (f.matches('[data-at="dia-chi"]')) {
      e.preventDefault(); var k2 = khach(); k2.dc = { ten: f.ten.value.trim(), ho: f.ho.value.trim(), diaChi: f.diaChi.value.trim(), tinh: f.tinh.value, sdt: f.sdt.value.trim() }; luuKhach(k2); bao('Đã lưu địa chỉ.');
    } else if (f.matches('.wpforms-form')) {
      e.preventDefault(); f.outerHTML = '<div class="at-xong" role="status"><strong>Cảm ơn bạn đã thử biểu mẫu.</strong><br>Đây là bản web trình diễn nên lời nhắn không được gửi đi.</div>';
    } else if (f.matches('.comment-form')) { e.preventDefault(); bao('Bản trình diễn không nhận đánh giá.'); }
    else if (f.querySelector('[name=coupon_code]') && !f.matches('form.checkout')) { e.preventDefault(); bao('Mã giảm giá này không tồn tại.'); }
  }, true);

  /* Vào thẳng đường dẫn có ?add-to-cart= hoặc ?s= ở trang chủ */
  if (location.href.split(/[?#]/)[0].replace(/\/$/, '') === GOC) {
    if (thamSo('s') !== null) location.replace(u('/tim-kiem/' + location.search));
    var vao = sp(Number(thamSo('add-to-cart'))); if (vao) { if (vao.bien.length) location.replace(vao.link); else { them(vao.id, 0, 1, true); location.replace(u(thamSo('auren_mua') ? '/thanh-toan/' : '/gio-hang/')); } }
  }
  // Ảnh trong bài mô tả lấy từ web khác, có tấm đã bị nơi đó gỡ: ẩn đi cho khỏi hiện khung vỡ.
  window.addEventListener('error', function (e) { var i = e.target; if (i && i.tagName === 'IMG' && i.src.indexOf(GOC) !== 0) i.style.display = 'none'; }, true);
  function ve() { veDau(); veTaiKhoan(); }
  T.dau = ve; // Gọi ngay sau phần đầu trang để số trong giỏ không nhấp nháy.
  document.addEventListener('DOMContentLoaded', ve);
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
  window.addEventListener('storage', function (e) { if (e.key === 'auren-gio') veDau(); });
})();
