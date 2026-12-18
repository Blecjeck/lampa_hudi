/* Lampa: Зважені та щасливі, сезон 5. Original YouTube links only. */
(function () {
  "use strict";
  var episodes = /*DATA_START*/[{"episode":1,"date":"27.08.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-27-08-2015.html","parts":[{"part":1,"id":"_EPgm4LzBjE"}],"complete":false},{"episode":2,"date":"03.09.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-03-09-2015.html","parts":[{"part":1,"id":"ztD7IGLlVJM"}],"complete":false},{"episode":3,"date":"10.09.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-10-09-2015.html","parts":[{"part":1,"id":"FG8EYlsTkEc"}],"complete":false},{"episode":4,"date":"17.09.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-17-09-2015.html","parts":[{"part":1,"id":"7LeGCpA3xAI"}],"complete":false},{"episode":5,"date":"24.09.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-24-09-2015.html","parts":[{"part":1,"id":"XtmL3tR3eME"}],"complete":false},{"episode":6,"date":"01.10.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-01-10-2015.html","parts":[{"part":1,"id":"5IPinefhetM"}],"complete":false},{"episode":7,"date":"08.10.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-08-10-2015.html","parts":[{"part":1,"id":"bQC7Hi0PuVM"}],"complete":false},{"episode":8,"date":"15.10.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-15-10-2015.html","parts":[{"part":1,"id":"MiOW5Cl_ueg"}],"complete":false},{"episode":9,"date":"22.10.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-22-10-2015.html","parts":[{"part":1,"id":"6CkGCmWDyXk"}],"complete":false},{"episode":10,"date":"29.10.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-29-10-2015.html","parts":[{"part":1,"id":"Jzs2ZKec6-E"}],"complete":false},{"episode":11,"date":"05.11.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-05-11-2015.html","parts":[{"part":1,"id":"HBxxjeZah_4"}],"complete":false},{"episode":12,"date":"12.11.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-12-11-2015.html","parts":[{"part":1,"id":"hYpFAG_yWVQ"}],"complete":false},{"episode":13,"date":"19.11.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-19-11-2015.html","parts":[{"part":1,"id":"VPgjJVBrUN4"}],"complete":false},{"episode":14,"date":"26.11.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-26-11-2015.html","parts":[{"part":1,"id":"IduLvmyqD-k"}],"complete":false},{"episode":15,"date":"03.12.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-03-12-2015.html","parts":[{"part":1,"id":"dU2lfjxuhfc"}],"complete":false},{"episode":16,"date":"10.12.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-10-12-2015.html","parts":[{"part":1,"id":"vhJLcNi6NdM"}],"complete":false},{"episode":17,"date":"17.12.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-17-12-2015.html","parts":[{"part":1,"id":"RrNIvZSVwQI"}],"complete":false},{"episode":18,"date":"24.12.2015","page":"https://liveam.tv/zvazheni-ta-shhaslivi-24-12-2015.html","parts":[{"part":1,"id":"Tx28apBFqvw"}],"complete":false}]/*DATA_END*/;
  var title = 'Зважені та щасливі';
  var seasonTitle = title + ' — сезон 5 (2015)';
  var key = 'zvazheni-s5-menu';

  function notify(s) { if (window.Lampa && Lampa.Noty) Lampa.Noty.show(s); }
  function back() { Lampa.Controller.toggle('menu'); }
  function closePicker() { if (Lampa.Select.close) Lampa.Select.close(); }
  function label(e) {
    return 'Выпуск ' + e.episode + (e.episode === 18 ? ' · Финал' : '');
  }
  function video(e, p) {
    var name = seasonTitle + ' · ' + label(e) + ' · Часть ' + p.part;
    return {
      title: name, subtitle: 'СТБ · YouTube',
      id: p.id, youtube: true,
      url: 'https://www.youtube.com/watch?v=' + p.id,
      thumbnail: 'https://i.ytimg.com/vi/' + p.id + '/mqdefault.jpg',
      timeline: {hash: 'zvazheni-s5-e' + e.episode + '-p' + p.part, title: name}
    };
  }
  function play(e, p) {
    closePicker();
    back();
    try {
      var playlist = e.parts.map(function (x) { return video(e,x); });
      var chosen = video(e,p);
      Lampa.Player.play(chosen);
      if (Lampa.Player.playlist) Lampa.Player.playlist(playlist);
    } catch (err) { notify('Не удалось открыть YouTube: ' + err.message); }
  }
  function chooseParts(e) {
    var items = e.parts.map(function(p) {
      var v = video(e,p);
      return {title: 'Часть ' + p.part, subtitle: 'Оригинальное видео СТБ', part: p,
        template: 'selectbox_icon', icon: '<img class="size-youtube" src="' + v.thumbnail + '">'};
    });
    if (!e.complete) items.push({title:'Остальные части: каталог ещё не собран',subtitle:e.page,disabledMessage:true});
    Lampa.Select.show({
      title: label(e) + ' — ' + e.date,
      items: items,
      onSelect: function(item) {
        if (item.disabledMessage) { notify('Для всех частей обновите каталог скриптом collect.py'); return; }
        if (item.part) play(e,item.part);
      },
      onBack: function() { closePicker(); back(); setTimeout(showEpisodes, 0); }
    });
  }
  function showEpisodes() {
    Lampa.Select.show({
      title: seasonTitle,
      items: episodes.map(function(e) {
        return {title: label(e), subtitle: e.date + ' · ' + (e.complete ? e.parts.length + ' частей' : 'тест: часть 1'), episode:e};
      }),
      onSelect: function(item) {
        if (!item.episode) return;
        closePicker();
        setTimeout(function(){chooseParts(item.episode);},0);
      },
      onBack:back
    });
  }
  function init() {
    if (document.getElementById(key)) return;
    var menu = $('.menu .menu__list').eq(0);
    if (!menu.length) return;
    var item = $('<li id="' + key + '" class="menu__item selector"><div class="menu__ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/></svg></div><div class="menu__text"></div></li>');
    item.find('.menu__text').text(title);
    item.on('hover:enter',showEpisodes);
    menu.append(item);
  }
  if (!window.Lampa) return;
  if (window.appready) init();
  else Lampa.Listener.follow('app',function(e){if(e.type === 'ready') init();});
})();
