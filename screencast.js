/* Lampa Screen Cast v0.1.0 - LAN WebRTC/WHEP receiver */
(function () {
  'use strict';
  if (!window.Lampa || window.lampaScreenCastInitialized) return;
  window.lampaScreenCastInitialized = true;
  var MENU = 'lampa-local-screencast', CONTROL = 'local-screencast-player';
  var active = null, names = { win: 'Windows', mac: 'MacBook' };
  var PC = window.RTCPeerConnection || window.webkitRTCPeerConnection;
  function note(msg) { if (Lampa.Noty) Lampa.Noty.show(msg); }
  function back() { Lampa.Controller.toggle('menu'); }
  function get(slot) { try { return localStorage.getItem(MENU + '-' + slot) || ''; } catch (_) { return ''; } }
  function save(slot, ip) { try { localStorage.setItem(MENU + '-' + slot, ip); } catch (_) {} }
  function privateIP(s) {
    s = String(s || '').trim();
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) return '';
    var n = s.split('.').map(Number);
    if (n.some(function (x) { return x > 255; })) return '';
    if (!(n[0] === 10 || (n[0] === 172 && n[1] >= 16 && n[1] <= 31) || (n[0] === 192 && n[1] === 168))) return '';
    return n.join('.');
  }
  function input(slot) {
    back();
    Lampa.Input.edit({ title: 'Локальный IP ' + names[slot], value: get(slot), free: true, nosave: true }, function (s) {
      var ip = privateIP(s);
      back();
      if (!ip) { if (s) note('Нужен локальный IPv4, например 192.168.1.50'); }
      else save(slot, ip);
      setTimeout(show, 0);
    });
  }
  function show() {
    var rows = [];
    ['win', 'mac'].forEach(function (slot) {
      var ip = get(slot);
      rows.push({title: '▶ ' + names[slot], subtitle: ip || 'IP пока не настроен', slot: slot, action: 'play'});
      rows.push({title: 'Настроить ' + names[slot], subtitle: 'Изменить локальный IP', slot: slot, action: 'edit'});
    });
    rows.push({title: 'Диагностика WebRTC', subtitle: PC ? 'API обнаружен' : 'WebRTC не поддерживается', action: 'check'});
    Lampa.Select.show({title: 'Screen Cast · трансляция игр', items: rows, onBack: back, onSelect: function (item) {
      back();
      if (item.action === 'check') { note(PC ? 'WebRTC API доступен. Проверьте реальное подключение.' : 'В этой версии Tizen нет WebRTC API.'); return; }
      setTimeout(function () {
        if (item.action === 'edit' || !get(item.slot)) input(item.slot);
        else start(item.slot);
      }, 0);
    }});
  }
  function deleteSession(url) {
    if (!url) return;
    try { var x = new XMLHttpRequest(); x.open('DELETE', url, true); x.timeout = 3000; x.send(); } catch (_) {}
  }
  function stop(returnToMenu) {
    var s = active;
    active = null;
    if (s) {
      clearTimeout(s.timeout); clearTimeout(s.gatherTimer);
      if (s.xhr) try { s.xhr.abort(); } catch (_) {}
      if (s.pc) try { s.pc.close(); } catch (_) {}
      deleteSession(s.session);
      try { s.video.pause(); s.video.srcObject = null; } catch (_) {}
      if (s.layer.parentNode) s.layer.parentNode.removeChild(s.layer);
    }
    if (returnToMenu) { back(); setTimeout(show, 0); }
  }
  function status(s, msg) { if (active !== s) return; s.status.style.display = 'block'; s.status.textContent = msg; }
  function fail(s, msg) {
    if (active !== s) return;
    clearTimeout(s.timeout); clearTimeout(s.gatherTimer);
    if (s.pc) try { s.pc.close(); } catch (_) {}
    if (s.xhr) try { s.xhr.abort(); } catch (_) {}
    deleteSession(s.session); s.session = null;
    status(s, msg + ' · Назад — выход');
    s.failed = true;
  }
  function waitICE(s) {
    return new Promise(function (resolve, reject) {
      function done() {
        if (active !== s || s.failed) { reject(new Error('Остановлено')); return; }
        if (s.pc.iceGatheringState === 'complete') {
          clearTimeout(s.gatherTimer); s.pc.onicegatheringstatechange = null; resolve();
        }
      }
      s.pc.onicegatheringstatechange = done;
      s.gatherTimer = setTimeout(function () {
        s.pc.onicegatheringstatechange = null;
        reject(new Error('ICE: не удалось собрать сетевые адреса'));
      }, 6000);
      done();
    });
  }
  function sessionURL(base, location) {
    if (!location) return '';
    if (location.indexOf(base + '/') === 0) return location;
    if (location.charAt(0) === '/' && location.charAt(1) !== '/') return base + location;
    if (/^[a-zA-Z0-9_-]+$/.test(location)) return base + '/screen/' + location;
    return '';
  }
  function post(s) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      s.xhr = x;
      x.open('POST', s.base + '/screen/whep', true);
      x.setRequestHeader('Content-Type', 'application/sdp');
      x.timeout = 12000;
      x.onload = function () {
        if (x.status === 201 || x.status === 200) {
          s.session = sessionURL(s.base, x.getResponseHeader('Location'));
          if (active !== s || s.failed) { deleteSession(s.session); reject(new Error('Остановлено')); return; }
          resolve(x.responseText);
        } else if (x.status === 404) reject(new Error('Нет потока: запустите OBS'));
        else if (x.status === 401 || x.status === 403) reject(new Error('MediaMTX: доступ запрещён, проверьте IP телевизора'));
        else reject(new Error('MediaMTX: HTTP ' + x.status));
      };
      x.onerror = function () { reject(new Error('Нет доступа к MediaMTX (сеть, CORS или HTTP/HTTPS)')); };
      x.ontimeout = function () { reject(new Error('MediaMTX не отвечает')); };
      x.onabort = function () { reject(new Error('Остановлено')); };
      x.send(s.pc.localDescription.sdp);
    });
  }
  function start(slot) {
    var ip = privateIP(get(slot));
    if (!ip) { input(slot); return; }
    if (!PC || !PC.prototype.addTransceiver || !window.Promise) { note('Tizen не поддерживает необходимые WebRTC API'); return; }
    stop(false);
    var layer = document.createElement('div');
    layer.style.cssText = 'position:fixed;inset:0;top:0;left:0;right:0;bottom:0;z-index:2147483000;background:#000;overflow:hidden;';
    var v = document.createElement('video');
    v.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000;';
    v.autoplay = true; v.setAttribute('playsinline', ''); v.controls = false;
    var tag = document.createElement('div');
    tag.style.cssText = 'position:absolute;top:4%;left:4%;right:4%;padding:20px;background:rgba(0,0,0,.8);color:white;font-size:24px;line-height:1.5;border-radius:10px;';
    layer.appendChild(v); layer.appendChild(tag); document.body.appendChild(layer);
    var s = {layer:layer, video:v, status:tag, base:'http://' + ip + ':8889', failed:false};
    active = s;
    function play() {
      if (active !== s || s.failed || !v.srcObject) return;
      try {
        var p = v.play();
        if (p && p.catch) p.catch(function () { status(s, 'Нажмите OK для запуска изображения и звука'); });
      } catch (_) { status(s, 'Нажмите OK для запуска'); }
    }
    Lampa.Controller.add(CONTROL, {toggle:function(){}, back:function(){stop(true);}, enter:play});
    Lampa.Controller.toggle(CONTROL);
    layer.addEventListener('click', play);
    status(s, 'Подключение к ' + names[slot] + '… · Назад — выход');
    s.timeout = setTimeout(function () { fail(s, 'Нет изображения: проверьте OBS, UDP 8189 и кодек H.264'); }, 25000);
    v.onplaying = function () { if (active === s && !s.failed) { clearTimeout(s.timeout); tag.style.display = 'none'; } };
    v.onerror = function () { fail(s, 'Телевизор не смог декодировать поток'); };
    try {
      var pc = s.pc = new PC({iceServers: []});
      var stream = new MediaStream();
      pc.ontrack = function (e) {
        if (active !== s || s.failed) return;
        if (e.streams && e.streams[0]) {
          e.streams[0].getTracks().forEach(function (t) {
            if (!stream.getTracks().some(function (a) { return a.id === t.id; })) stream.addTrack(t);
          });
        } else if (!stream.getTracks().some(function (a) { return a.id === e.track.id; })) stream.addTrack(e.track);
        if (v.srcObject !== stream) v.srcObject = stream;
        play();
      };
      pc.oniceconnectionstatechange = function () {
        if (active !== s || s.failed) return;
        if (pc.iceConnectionState === 'failed') fail(s, 'WebRTC ICE: проверьте порт UDP 8189 и локальную сеть');
        if (pc.iceConnectionState === 'disconnected') status(s, 'Связь с компьютером потеряна · Назад — выход');
      };
      pc.addTransceiver('video', {direction:'recvonly'});
      pc.addTransceiver('audio', {direction:'recvonly'});
      pc.createOffer().then(function (offer) { return pc.setLocalDescription(offer); })
        .then(function () { return waitICE(s); })
        .then(function () { if (active !== s || s.failed) throw new Error('Остановлено'); return post(s); })
        .then(function (answer) { if (active !== s || s.failed) return; return pc.setRemoteDescription({type:'answer',sdp:answer}); })
        .catch(function (e) { if (active === s && !s.failed) fail(s, e.message || String(e)); });
    } catch (e) { fail(s, e.message || String(e)); }
  }
  function init() {
    if (document.getElementById(MENU)) return;
    var menu = $('.menu .menu__list').eq(0);
    if (!menu.length) return;
    var item = $('<li id="' + MENU + '" class="menu__item selector"><div class="menu__ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4M9 7l6 3-6 3z"/></svg></div><div class="menu__text">Screen Cast</div></li>');
    item.on('hover:enter', show); menu.append(item);
  }
  window.addEventListener('pagehide', function () { stop(false); });
  if (window.appready) init();
  else Lampa.Listener.follow('app', function(e){if(e.type === 'ready') init();});
})();
