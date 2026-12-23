/* Formats: on small screens, compare any two formats. */
(function () {
  'use strict';
  var table = document.querySelector('.compare--pair');
  var picks = [].slice.call(document.querySelectorAll('.compare-pick select'));
  if (!table || picks.length !== 2) return;
  function draw(changed) {
    if (picks[0].value === picks[1].value) {
      var other = picks[changed === picks[0] ? 1 : 0];
      other.value = [].filter.call(other.options, function (o) { return o.value !== changed.value; })[0].value;
    }
    [].forEach.call(table.rows, function (row) {
      for (var i = 1; i < row.cells.length; i++) row.cells[i].classList.toggle('is-off', String(i) !== picks[0].value && String(i) !== picks[1].value);
    });
  }
  picks.forEach(function (p) { p.addEventListener('change', function () { draw(p); }); });
  draw(picks[0]);
})();
