/* Network ship: each container turns to show the logo of one institution.
   Without JavaScript every logo is already visible. */
(function () {
  'use strict';
  [].forEach.call(document.querySelectorAll('[data-net]'), function (root) {
    var boxes = [].slice.call(root.querySelectorAll('.boxes li'));
    var name = root.querySelector('[data-net-name]');
    var button = root.querySelector('[data-net-all]');
    var brand = name.textContent, all = false;

    function open(li, stay) {
      clearTimeout(li.timer);
      li.classList.add('is-open');
      if (stay) li.timer = setTimeout(function () { li.classList.remove('is-open'); }, stay);
    }
    boxes.forEach(function (li) {
      li.addEventListener('pointerenter', function () {
        open(li);
        li.classList.add('is-near');
        name.textContent = li.querySelector('img').alt.split(' — ')[0];
        name.parentNode.classList.add('is-centre');
      });
      li.addEventListener('pointerleave', function () {
        open(li, 1800);
        li.classList.remove('is-near');
        name.textContent = brand;
        name.parentNode.classList.remove('is-centre');
      });
    });
    button.addEventListener('click', function () {
      all = !all;
      root.classList.toggle('is-all', all);
      button.textContent = all ? 'Close the containers' : 'Show all the logos';
    });
    button.hidden = false;
    root.classList.add('is-live');

    /* One wave along the ship the first time it comes into view. */
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var io = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      boxes.forEach(function (li, i) { setTimeout(function () { open(li, 1500); }, 300 + (i % 9) * 130); });
    }, { threshold: 0.45 });
    io.observe(root.querySelector('.boxes'));
  });
})();

/* Cover images: they fade every seven seconds. Same rules as the carousel. */
(function () {
  'use strict';
  var root = document.querySelector('[data-slides]');
  if (!root) return;
  var pics = [].slice.call(root.querySelectorAll('.ship-hero-slides picture'));
  var ctl = root.querySelector('.ship-hero-ctl');
  var dots = [].slice.call(ctl.querySelectorAll('[data-go]'));
  var hold = ctl.querySelector('[data-hold]');
  var paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var at = 0, timer;

  function show(i) {
    at = i;
    pics.forEach(function (p, n) {
      p.classList.toggle('is-on', n === i);
      if (n === i) p.querySelector('img').loading = 'eager';
    });
    dots.forEach(function (d, n) { d.setAttribute('aria-pressed', String(n === i)); });
  }
  function run() {
    clearInterval(timer);
    if (!paused) timer = setInterval(function () { if (!document.hidden) show((at + 1) % pics.length); }, 7000);
    hold.textContent = paused ? 'Play' : 'Pause';
  }
  dots.forEach(function (d, n) { d.addEventListener('click', function () { show(n); run(); }); });
  hold.addEventListener('click', function () { paused = !paused; run(); });
  ctl.hidden = false;
  run();
})();

/* Film: the copy sits over the poster until the visitor plays it. */
(function () {
  'use strict';
  var root = document.querySelector('[data-film]');
  if (!root) return;
  var video = root.querySelector('video');
  var button = root.querySelector('button');
  video.controls = false;
  video.tabIndex = -1;
  button.hidden = false;
  button.addEventListener('click', function () {
    root.classList.add('is-playing');
    video.controls = true;
    video.tabIndex = 0;
    video.focus({ preventScroll: true });
    video.play();
  });
  video.addEventListener('ended', function () {
    if (document.fullscreenElement) document.exitFullscreen();
    root.classList.remove('is-playing');
    video.controls = false;
    video.tabIndex = -1;
    video.load();
    button.focus({ preventScroll: true });
  });
})();
