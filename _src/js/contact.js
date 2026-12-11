/* CLAART — enquiry form
   Validates every field. There is no backend yet, so the form never pretends to send:
   on success it tells the visitor nothing was sent and offers the same details via WhatsApp. */
(function () {
  'use strict';
  var CLAART = window.CLAART;

  CLAART.initPage = function () {
    var form = document.getElementById('enquiry');
    var result = document.getElementById('form-result');
    var waBtn = document.getElementById('form-wa');
    var edit = document.getElementById('form-edit');
    document.querySelectorAll('.c-act b:empty').forEach(function (b) { b.textContent = CLAART.phoneDisplay; });
    if (!form) return;

    var chips = form.querySelector('.chips');
    var bar = document.querySelector('.form-prog');
    var barN = document.getElementById('prog-n');
    var msg = document.getElementById('f-msg');
    var msgN = document.getElementById('msg-n');
    function progress() {
      var n = 0;
      ['f-name', 'f-phone'].forEach(function (id) { if (document.getElementById(id).checkValidity() && document.getElementById(id).value) n++; });
      if (form.querySelector('input[name="interest"]:checked')) n++;
      barN.textContent = n;
      bar.style.setProperty('--p', n / 3);
      bar.classList.toggle('is-full', n === 3);
    }
    form.addEventListener('input', progress);
    form.addEventListener('change', function () {
      if (chips && form.querySelector('input[name="interest"]:checked')) chips.classList.remove('is-invalid');
      progress();
    });
    if (msg) msg.addEventListener('input', function () { msgN.textContent = msg.value.length; });

    // validate a field as soon as the visitor leaves it
    form.querySelectorAll('input:not([type=radio]), select, textarea').forEach(function (f) {
      f.addEventListener('blur', function () {
        if (f.value || f.required) f.classList.toggle('is-invalid', !f.checkValidity());
        f.classList.toggle('is-valid', f.value !== '' && f.checkValidity());
      });
      f.addEventListener('input', function () {
        if (f.classList.contains('is-invalid') && f.checkValidity()) {
          f.classList.remove('is-invalid'); f.classList.add('is-valid');
        }
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      form.querySelectorAll('input:not([type=radio]), select, textarea').forEach(function (f) {
        f.value = f.value.trim ? f.value.trim() : f.value;
        var valid = f.checkValidity();
        f.classList.toggle('is-invalid', !valid);
        f.classList.toggle('is-valid', valid && f.value !== '');
        if (!valid && ok) { ok = false; f.focus(); }
      });
      if (!form.querySelector('input[name="interest"]:checked')) {
        chips.classList.add('is-invalid');
        if (ok) { chips.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        ok = false;
      }
      if (!ok) return;

      var d = new FormData(form);
      var lines = [
        'Hi CLAART, I would like to enquire.',
        'Name: ' + d.get('name'),
        'Phone: ' + d.get('phone'),
        d.get('email') ? 'Email: ' + d.get('email') : '',
        d.get('city') ? 'City/area: ' + d.get('city') : '',
        'Interested in: ' + d.get('interest'),
        d.get('message') ? 'Message: ' + d.get('message') : ''
      ].filter(Boolean);
      waBtn.href = CLAART.waLink(lines.join('\n'));
      form.hidden = true;
      result.hidden = false;
      result.focus();
    });

    edit.addEventListener('click', function () {
      result.hidden = true;
      form.hidden = false;
      form.querySelector('input').focus();
    });
  };
})();
