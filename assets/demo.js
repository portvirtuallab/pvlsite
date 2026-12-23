/* PVL.ONE — demo request form.
   Sends to the endpoint in <meta name="pvl-demo-endpoint">. The server sets the
   recipient. Success appears only after the server accepts the request. With no
   endpoint nothing is sent, and the visitor can email the same answers. */
(function () {
  'use strict';
  var form = document.getElementById('demo-form');
  if (!form) return;
  var status = document.getElementById('demo-status');
  var button = form.querySelector('[type=submit]');
  var meta = document.querySelector('meta[name="pvl-demo-endpoint"]');
  var endpoint = meta && meta.content;
  var params = new URLSearchParams(location.search);
  var from = /^[a-z-]{1,40}$/.test(params.get('from') || '') ? params.get('from') : '';
  var sent = false;

  ['profile', 'ask'].forEach(function (name) {
    var value = params.get(name);
    var option = value && [].filter.call(form[name].options, function (o) { return o.value === value; })[0];
    if (option) form[name].value = value;
  });
  function label() { button.textContent = form.ask.value === 'demo' ? 'Request a demo' : 'Request a proposal'; }
  form.ask.addEventListener('change', label);
  label();

  function valid(input) {
    if (input.type === 'checkbox') return input.checked;
    if (input.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim());
    return input.value.trim() !== '';
  }
  function check(input) {
    var id = input.name + '-error';
    var note = document.getElementById(id);
    var ok = valid(input);
    if (ok) {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      if (note) note.remove();
    } else if (!note) {
      note = document.createElement('span');
      note.id = id;
      note.className = 'error-text';
      note.textContent = input.getAttribute('data-error');
      input.closest('.field').appendChild(note);
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', id);
    }
    return ok;
  }
  var required = [].slice.call(form.querySelectorAll('[data-error]'));
  required.forEach(function (input) {
    input.addEventListener('blur', function () { if (input.value.trim() && input.type !== 'checkbox') check(input); });
    input.addEventListener(input.type === 'checkbox' || input.tagName === 'SELECT' ? 'change' : 'input', function () { if (input.getAttribute('aria-invalid')) check(input); });
  });

  function say(kind, text) {
    status.className = 'demo-status' + (kind ? ' is-' + kind : '');
    status.textContent = text;
    status.focus();
  }
  function text(select) { return select.options[select.selectedIndex].text; }
  function mail() {
    var body = ['Name: ' + form.name.value, 'Email: ' + form.email.value, 'Institution: ' + form.institution.value, 'Country: ' + text(form.country), 'Profile: ' + text(form.profile), 'Request: ' + text(form.ask), '', form.message.value].join('\r\n');
    var a = document.createElement('a');
    a.href = 'mailto:international@escolaeuropea.eu?subject=' + encodeURIComponent('PVL: ' + text(form.ask)) + '&body=' + encodeURIComponent(body);
    a.textContent = 'Open an email with your answers';
    status.appendChild(document.createTextNode(' '));
    status.appendChild(a);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sent || button.disabled) return;
    var wrong = required.filter(function (input) { return !check(input); });
    if (wrong.length) { wrong[0].focus(); return; }
    if (!endpoint) {
      say('', 'Nothing has been sent yet: online requests are not active on this preview. Your answers are still here.');
      mail();
      return;
    }
    var data = { from: from };
    ['name', 'email', 'institution', 'country', 'profile', 'ask', 'message', 'website'].forEach(function (n) { data[n] = form.elements[n].value.trim(); });
    data.consent = true;
    button.disabled = true;
    button.textContent = 'Sending…';
    fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); })
      .then(function () {
        sent = true;
        button.textContent = 'Sent';
        say('ok', 'We have received your request. We will reply to ' + data.email + '.');
      })
      .catch(function () {
        button.disabled = false;
        label();
        say('error', 'Your request was not sent. Your answers are still here, so you can try again.');
        mail();
      });
  });
})();
