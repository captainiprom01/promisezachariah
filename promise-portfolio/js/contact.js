/* Contact page: enquiry validation, submission, QR and business card. */
(function () {
  'use strict';
  var form = document.getElementById('enquiryForm');
  if (!form) return;

  var submit = document.getElementById('enquirySubmit');
  var status = document.getElementById('formStatus');
  var recaptchaToken = '';

  var FIELDS = ['name', 'email', 'category', 'message'];

  /* prefill from ?service= */
  var map = {
    web: 'Web development', fullstack: 'Full-stack development', ux: 'UI/UX & product design',
    mobile: 'Mobile application', ai: 'AI integration', security: 'Cybersecurity',
    network: 'Networking & infrastructure', graphic: 'Branding & graphic design', motion: 'Motion graphics', media: 'Photography & cinematography',
    brand: 'Branding & graphic design', design: 'UI/UX & product design',
  };
  var params = new URLSearchParams(location.search);
  var pre = map[params.get('service')];
  if (pre) {
    var select = document.getElementById('enCategory');
    Array.prototype.forEach.call(select.options, function (o) { if (o.value === pre) select.value = pre; });
  }

  function fieldOf(name) { return form.querySelector('[name="' + name + '"]'); }
  function wrapper(name) { var f = fieldOf(name); return f ? f.closest('.field') : null; }
  function setInvalid(name, bad) {
    var input = fieldOf(name);
    var w = wrapper(name);
    if (w) w.classList.toggle('invalid', bad);
    if (input) input.setAttribute('aria-invalid', String(Boolean(bad)));
  }

  function validate() {
    var errors = {};
    var name = fieldOf('name').value.trim();
    var email = fieldOf('email').value.trim();
    var category = fieldOf('category').value;
    var message = fieldOf('message').value.trim();
    if (name.length < 2) errors.name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Enter a valid email address.';
    if (!category) errors.category = 'Choose the closest category.';
    if (message.length < 20) errors.message = 'Tell me a little more — at least 20 characters.';
    FIELDS.forEach(function (f) { setInvalid(f, Boolean(errors[f])); });
    return errors;
  }

  FIELDS.forEach(function (name) {
    var input = fieldOf(name);
    if (!input) return;
    input.addEventListener('blur', function () {
      var errors = validate();
      setInvalid(name, Boolean(errors[name]));
    });
    input.addEventListener('input', function () {
      if (wrapper(name).classList.contains('invalid')) {
        var errors = validate();
        setInvalid(name, Boolean(errors[name]));
      }
    });
  });

  function banner(kind, text) {
    status.className = 'form-banner show ' + kind;
    status.textContent = text;
  }

  function setSubmitState(label, busy) {
    submit.disabled = busy;
    submit.setAttribute('aria-busy', String(Boolean(busy)));
    if (busy) {
      submit.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>' + label + '</span>';
      submit.classList.add('is-busy');
    } else {
      submit.innerHTML = 'Send enquiry <span class="arrow">→</span>';
      submit.classList.remove('is-busy');
    }
  }

  /* v3 reCAPTCHA issues a fresh token per submission */
  function requestToken() {
    if (!captchaKey) return Promise.resolve(true);
    recaptchaToken = '';
    return new Promise(function (resolve) {
      var started = Date.now();
      var finished = false;
      function finish(value) {
        if (finished) return;
        finished = true;
        resolve(Boolean(value));
      }
      function waitForCaptcha() {
        if (window.grecaptcha && window.grecaptcha.execute) {
          var run = function () {
            var execution;
            try { execution = window.grecaptcha.execute(captchaKey, { action: 'enquiry' }); } catch (e) { finish(false); return; }
            Promise.race([
              Promise.resolve(execution),
              new Promise(function (reject) { setTimeout(function () { reject(new Error('captcha-timeout')); }, 6500); }),
            ])
              .then(function (token) { recaptchaToken = token || ''; finish(recaptchaToken); })
              .catch(function () { finish(false); });
          };
          try {
            if (window.grecaptcha.ready) window.grecaptcha.ready(run);
            else run();
          } catch (e) { finish(false); }
          return;
        }
        if (Date.now() - started >= 7000) { finish(false); return; }
        setTimeout(waitForCaptcha, 100);
      }
      waitForCaptcha();
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submit.disabled) return;
    var errors = validate();
    if (Object.keys(errors).length) {
      banner('err', 'Please fix the highlighted fields and try again.');
      var first = FIELDS.find(function (f) { return errors[f]; });
      if (first) fieldOf(first).focus();
      return;
    }

    form.classList.add('is-checking');
    setSubmitState('Checking…', true);
    banner('progress', 'Checking your details…');
    requestToken().then(function (ready) {
      form.classList.remove('is-checking');
      if (!ready) {
        setSubmitState('', false);
        banner('err', 'Spam protection could not start. Refresh the page and try again.');
        return;
      }
      sendEnquiry();
    });
  });

  function sendEnquiry() {
    var data = {
      name: fieldOf('name').value.trim(),
      email: fieldOf('email').value.trim(),
      company: fieldOf('company').value.trim(),
      category: fieldOf('category').value,
      budget: fieldOf('budget').value,
      timeline: fieldOf('timeline').value,
      contactMethod: fieldOf('contactMethod').value,
      message: fieldOf('message').value.trim(),
      website: form.querySelector('[name="website"]').value,
      token: recaptchaToken,
    };

    setSubmitState('Sending…', true);
    banner('progress', 'Sending your enquiry…');

    fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (!res.ok || !res.d.ok) {
          var errs = (res.d && res.d.errors) || {};
          Object.keys(errs).forEach(function (k) {
            if (FIELDS.indexOf(k) > -1) {
              setInvalid(k, true);
              var w = wrapper(k);
              var e = w && w.querySelector('.err');
              if (e) e.textContent = errs[k];
            }
          });
          banner('err', errs.form || 'Something went wrong. Please check the fields and try again.');
          if (res.d && res.d.errors) {
            var first = FIELDS.find(function (f) { return errs[f]; });
            if (first) fieldOf(first).focus();
          }
          return;
        }
        var ref = res.d.id ? ' Reference #' + String(res.d.id).padStart(4, '0') + '.' : '';
        banner('ok', 'Enquiry received.' + ref + ' Promise will reply to ' + data.email + '.');
        form.reset();
        FIELDS.forEach(function (f) { setInvalid(f, false); });
        if (window.PZ) PZ.track('cta', { section: 'enquiry-submitted' });
        if (window.PZ && PZ.toast) PZ.toast('Enquiry saved', 'Reference #' + String(res.d.id || '').padStart(4, '0'), '✓');
      })
      .catch(function () {
        banner('err', 'Could not reach the server. Please try again, or email promisecaptainzachariah@gmail.com directly.');
      })
      .finally(function () {
        setSubmitState('', false);
        recaptchaToken = '';
      });
  }

  /* optional reCAPTCHA v3 (invisible) if the deployment has a site key */
  var captchaKey = '';
  fetch('/api/config')
    .then(function (r) { return r.json(); })
    .then(function (cfg) {
      if (!cfg || !cfg.recaptchaSiteKey) return;
      captchaKey = cfg.recaptchaSiteKey;
      var script = document.createElement('script');
      script.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(captchaKey);
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    })
    .catch(function () {});

})();
