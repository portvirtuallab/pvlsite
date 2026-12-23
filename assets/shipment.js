/* PVL.ONE — "Try a shipment": one operation in five steps, on the home page.
   All visible copy lives in TEXT and every figure in DATA, so ES and FR only need
   another TEXT entry. The same story is in index.html as plain text, for readers
   without JavaScript. No dependencies, nothing is sent or stored. */
(function () {
  'use strict';

  var root = document.querySelector('[data-shipment]');
  if (!root) return;

  var DATA = {
    file: 'MQ-01', sale: 1350, deadline: 6,
    quotes: { A: { cost: 900, days: 8 }, B: { cost: 1100, days: 5 } }
  };

  var TEXT = {
    en: {
      steps: ['Request', 'Quotes', 'Pick-up', 'Document', 'Result'],
      stepOf: 'Step {n} of 5',
      back: 'Back', next: 'Next', skip: 'Skip to the result', restart: 'Start again',
      scene: 'Illustration of a port with a warehouse, a railway, a crane, a quay and a ship.',
      sum: { file: 'File', route: 'Route', due: 'Deadline', quote: 'Quote', margin: 'Margin' },
      route: 'Barcelona to Genoa', due: '6 days', none: 'Not chosen',
      s1: {
        title: 'A client needs olive oil in Genoa',
        body: 'It has to travel from Barcelona, door to door, in 6 days. Who should take the file?',
        options: [
          { id: 'line', name: 'SDG Lines', role: 'Shipping line', reply: 'SDG Lines runs the ships. Someone else has to organise the whole journey for the client.' },
          { id: 'ff', name: 'Playforwarding', role: 'Freight forwarder', reply: 'Right. The freight forwarder organises the journey and answers to the client. File MQ-01 is yours.' },
          { id: 'road', name: 'Play Haulier', role: 'Road haulier', reply: 'Play Haulier moves the cargo by road. Someone else has to organise the whole journey for the client.' }
        ]
      },
      s2: {
        title: 'SDG Lines sends two quotes',
        body: 'Both prices cover all costs, and both times are door to door. You can change your mind.',
        quote: 'Quote {q}', days: '{d} days',
        A: 'Cheaper, but it arrives 2 days after the client’s deadline.',
        B: 'It costs €200 more and arrives 1 day before the deadline.'
      },
      s3: {
        title: 'Send Play Haulier to collect the cargo',
        body: 'The truck has to reach the quay before the ship can load.',
        action: 'Send the truck',
        done: 'Booking confirmed',
        doneBody: 'The truck is at the quay and SDG Lines has confirmed space on board.'
      },
      s4: {
        title: 'The file fills in the document',
        body: 'Highlighted details come straight from file MQ-01, so nobody types them twice.',
        doc: 'Draft transport document', note: 'Illustrative example, not an ERP screen',
        fields: [['Reference', 'MQ-01', 1], ['Forwarder', 'Playforwarding', 1], ['Carrier', 'SDG Lines', 1], ['From', 'Barcelona', 1], ['To', 'Genoa', 1], ['Goods', 'Olive oil', 1], ['Gross weight', 'To be completed', 0]]
      },
      s5: {
        title: 'What would your students choose?',
        body: 'The client pays €1,350. Compare what each quote leaves.',
        cost: 'Costs', margin: 'Margin', arrival: 'Arrival',
        late: '2 days late', ok: 'On time', yours: 'Your choice', demo: 'Request a demo'
      }
    }
  };
  var T = TEXT[document.documentElement.lang] || TEXT.en;

  var state = { step: 1, role: null, quote: null, booked: false };

  function euro(n) { return '€' + String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
  function margin(q) { return DATA.sale - DATA.quotes[q].cost; }
  function fill(s, o) { return s.replace(/\{(\w)\}/g, function (m, k) { return o[k]; }); }

  var SCENE =
    '<svg viewBox="0 0 640 380" preserveAspectRatio="xMidYMax meet" role="img" aria-label="' + T.scene + '">' +
    '<rect width="640" height="380" fill="#E7F4FC"/>' +
    '<circle cx="530" cy="74" r="30" fill="#F9B233"/>' +
    '<path d="M0 214 90 150l70 46 86-70 104 88z" fill="#C7DFF0"/>' +
    '<path d="M0 214h400v166H0z" fill="#DCE6EE"/>' +
    '<path d="M400 268h240v112H400z" fill="#009FE3"/>' +
    '<path d="M400 268h240v14H400z" fill="#5CC3EE"/>' +
    '<path d="M386 246h18v134h-18z" fill="#8FA3B8"/>' +
    /* railway */
    '<path d="M0 238h386" stroke="#65758A" stroke-width="3"/><path d="M0 244h386" stroke="#65758A" stroke-width="5" stroke-dasharray="3 10"/>' +
    '<g><path d="M196 214h44v20h-44z" fill="#E84E1B"/><path d="M244 214h44v20h-44z" fill="#164194"/><path d="M148 208h42v26h-42z" fill="#0B2D63"/><path d="M154 213h12v9h-12z" fill="#CBE9F9"/></g>' +
    /* road */
    '<path d="M0 312h386v34H0z" fill="#5B6B7E"/><path d="M8 329h370" stroke="#fff" stroke-width="2" stroke-dasharray="14 12"/>' +
    /* warehouse */
    '<path d="M22 250 82 222l60 28v62H22z" fill="#fff"/><path d="M14 252 82 220l68 32" fill="none" stroke="#164194" stroke-width="7" stroke-linejoin="round"/><path d="M56 270h52v42H56z" fill="#0B2D63"/><path d="M56 280h52M56 290h52M56 300h52" stroke="#44639B" stroke-width="2"/>' +
    /* route */
    '<path class="ship-route-bg" d="M82 329H350V150H480V232H640"/>' +
    '<path class="ship-route" pathLength="100" d="M82 329H350V150H480V232H640"/>' +
    /* ship */
    '<g class="ship-vessel"><path d="M426 262h196l-20 46H444z" fill="#0B2D63"/><path d="M430 270h188" stroke="#E84E1B" stroke-width="4"/><path d="M578 216h30v46h-30z" fill="#fff"/><path d="M583 223h20v8h-20z" fill="#164194"/><path d="M506 240h32v22h-32z" fill="#009FE3"/><path d="M540 240h32v22h-32z" fill="#E84E1B"/><path d="M506 217h32v22h-32z" fill="#164194"/><path class="ship-onboard" d="M462 240h38v22h-38z" fill="#F9B233"/></g>' +
    /* crane */
    '<g fill="none" stroke="#E84E1B" stroke-width="7" stroke-linejoin="round"><path d="M330 312V142M374 312V142M330 226h44M306 142h196M352 142V104M352 104 306 142M352 104l138 38"/></g><path d="M338 146h28v20h-28z" fill="#0B2D63"/><path d="M480 146v52" stroke="#0B2D63" stroke-width="2.5"/>' +
    /* truck */
    '<g class="ship-truck"><path class="ship-ontruck" d="M96 298h48v26H96z" fill="#F9B233"/><path d="M92 324h84v6H92z" fill="#0B2D63"/><path d="M148 304h18l10 12v12h-28z" fill="#164194"/><path d="M160 308h6l6 8h-12z" fill="#CBE9F9"/><g fill="#10233D"><circle cx="106" cy="333" r="6"/><circle cx="122" cy="333" r="6"/><circle cx="162" cy="333" r="6"/></g></g>' +
    '</svg>';

  root.innerHTML =
    '<ol class="ship-steps">' + T.steps.map(function (s) { return '<li><span>' + s + '</span></li>'; }).join('') + '</ol>' +
    '<div class="ship-main"><div class="ship-scene">' + SCENE + '</div>' +
    '<div class="ship-panel"><p class="ship-count"></p><h3 class="ship-title" tabindex="-1"></h3><p class="ship-body"></p>' +
    '<div class="ship-content"></div><p class="ship-reply" role="status"></p>' +
    '<div class="ship-nav"><button type="button" class="btn btn-secondary btn-sm" data-go="back">' + T.back + '</button>' +
    '<button type="button" class="btn btn-primary btn-sm" data-go="next">' + T.next + '</button>' +
    '<button type="button" class="ship-skip" data-go="skip"></button></div></div></div>' +
    '<dl class="ship-sum"></dl>';

  function $(s) { return root.querySelector(s); }

  function option(attr, id, on, inner) {
    return '<button type="button" class="ship-option" ' + attr + '="' + id + '" aria-pressed="' + on + '">' + inner + '</button>';
  }

  function content() {
    var s = T['s' + state.step];
    if (state.step === 1) {
      return s.options.map(function (o) {
        return option('data-role', o.id, state.role === o.id, '<b>' + o.name + '</b><small>' + o.role + '</small>');
      }).join('');
    }
    if (state.step === 2) {
      return ['A', 'B'].map(function (q) {
        var d = DATA.quotes[q];
        return option('data-quote', q, state.quote === q, '<b>' + fill(s.quote, { q: q }) + '</b><small>' + fill(s.days, { d: d.days }) + '</small><strong>' + euro(d.cost) + '</strong>');
      }).join('');
    }
    if (state.step === 3) {
      return state.booked
        ? '<div class="ship-booking"><span class="badge badge-ok">' + s.done + '</span></div>'
        : '<button type="button" class="btn btn-sun" data-book>' + s.action + '</button>';
    }
    if (state.step === 4) {
      return '<div class="ship-doc"><p><b>' + s.doc + '</b><small>' + s.note + '</small></p><dl>' + s.fields.map(function (f) {
        return '<div' + (f[2] ? ' class="is-filled"' : '') + '><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>';
      }).join('') + '</dl></div>';
    }
    return '<div class="ship-results">' + ['A', 'B'].map(function (q) {
      var late = DATA.quotes[q].days > DATA.deadline;
      return '<div class="ship-result' + (state.quote === q ? ' is-yours' : '') + '"><h4>' + fill(T.s2.quote, { q: q }) +
        (state.quote === q ? ' <span>' + s.yours + '</span>' : '') + '</h4><dl>' +
        '<div><dt>' + s.cost + '</dt><dd>' + euro(DATA.quotes[q].cost) + '</dd></div>' +
        '<div class="is-margin"><dt>' + s.margin + '</dt><dd>' + euro(margin(q)) + '</dd></div>' +
        '<div><dt>' + s.arrival + '</dt><dd><span class="badge ' + (late ? 'badge-stop' : 'badge-ok') + '">' + (late ? s.late : s.ok) + '</span></dd></div></dl></div>';
    }).join('') + '</div><a class="btn btn-primary" href="demo.html">' + s.demo + '</a>';
  }

  function reply() {
    if (state.step === 1 && state.role) return T.s1.options.filter(function (o) { return o.id === state.role; })[0].reply;
    if (state.step === 2 && state.quote) return T.s2[state.quote];
    if (state.step === 3 && state.booked) return T.s3.doneBody;
    return '';
  }

  function ready() {
    if (state.step === 1) return state.role === 'ff';
    if (state.step === 2) return !!state.quote;
    if (state.step === 3) return state.booked;
    return true;
  }

  function render() {
    var s = T['s' + state.step], last = state.step === 5;
    root.setAttribute('data-step', state.step);
    root.classList.toggle('is-booked', state.booked);
    [].forEach.call(root.querySelectorAll('.ship-steps li'), function (li, i) {
      li.className = i + 1 < state.step ? 'is-done' : '';
      if (i + 1 === state.step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $('.ship-count').textContent = fill(T.stepOf, { n: state.step });
    $('.ship-title').textContent = s.title;
    $('.ship-body').textContent = s.body;
    $('.ship-content').innerHTML = content();
    $('.ship-reply').textContent = reply();
    $('[data-go="back"]').hidden = state.step === 1;
    $('[data-go="next"]').hidden = last;
    $('[data-go="next"]').disabled = !ready();
    $('[data-go="skip"]').textContent = last ? T.restart : T.skip;

    var q = state.quote;
    var rows = [
      [T.sum.file, DATA.file], [T.sum.route, T.route], [T.sum.due, T.due],
      [T.sum.quote, q ? q + ', ' + euro(DATA.quotes[q].cost) : T.none],
      [T.sum.margin, q ? euro(margin(q)) : '–']
    ];
    $('.ship-sum').innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
  }

  function go(step) {
    state.step = step;
    render();
    var title = $('.ship-title');
    title.focus({ preventScroll: true });
    /* only move the page when the new step starts above the visible area */
    if (title.getBoundingClientRect().top < 90) $('.ship-panel').scrollIntoView({ block: 'start' });
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var role = b.getAttribute('data-role'), quote = b.getAttribute('data-quote'), to = b.getAttribute('data-go');
    if (role || quote) {
      if (role) state.role = role; else state.quote = quote;
      render();
      $(role ? '[data-role="' + role + '"]' : '[data-quote="' + quote + '"]').focus({ preventScroll: true });
    } else if (b.hasAttribute('data-book')) {
      state.booked = true;
      render();
      $('[data-go="next"]').focus({ preventScroll: true });
    } else if (to === 'next') go(state.step + 1);
    else if (to === 'back') go(state.step - 1);
    else if (to === 'skip') {
      if (state.step === 5) { state.role = state.quote = null; state.booked = false; go(1); } else go(5);
    }
  });

  root.hidden = false;
  render();
})();
