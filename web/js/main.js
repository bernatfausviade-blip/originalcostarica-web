(function () {
  // Si falta alguna foto, se oculta el icono de imagen rota y queda el fondo de color
  document.querySelectorAll('img:not(.captcha__img)').forEach(function (img) {
    function hide() { img.style.visibility = 'hidden'; }
    if (img.complete && img.naturalWidth === 0) hide();
    img.addEventListener('error', hide);
  });

  var form = document.getElementById('contact-form');
  if (!form) return;
  // Formulario fuera de servicio temporalmente: no se carga la verificación ni se envía
  if (document.getElementById('contact-form').hasAttribute('data-fuera-de-servicio')) return;
  var status = document.getElementById('form-status');
  var button = form.querySelector('button[type="submit"]');
  var api = form.getAttribute('data-api') || '';

  function setStatus(text, type) {
    status.textContent = text;
    status.className = 'form__status' + (type ? ' is-' + type : '');
  }

  // WhatsApp con el mensaje ya escrito
  var wa = document.getElementById('wa-link');
  function updateWa() {
    var n = form.nombre.value.trim(), m = form.mensaje.value.trim();
    var t = 'Hola Original Costa Rica' + (n ? ', soy ' + n : '') + '.' + (m ? ' ' + m : '');
    wa.href = 'https://wa.me/34626289702?text=' + encodeURIComponent(t);
  }
  form.addEventListener('input', updateWa);

  // Captcha: pide al servidor una imagen nueva de letras
  var captchaImg = document.getElementById('captcha-img');
  var captchaInput = document.getElementById('f-captcha');
  var captchaToken = document.getElementById('f-captcha-token');
  function loadCaptcha() {
    captchaInput.value = '';
    fetch(api + 'captcha.php', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { captchaImg.src = j.imagen; captchaToken.value = j.token; })
      .catch(function () { setStatus('No se ha podido cargar la imagen de verificación. Recarga la página.', 'error'); });
  }
  document.getElementById('captcha-new').addEventListener('click', loadCaptcha);
  loadCaptcha();

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var invalid = null;
    form.querySelectorAll('input, select, textarea').forEach(function (el) {
      if (el.name === 'web' || el.type === 'hidden') return;
      var ok = el.checkValidity();
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !invalid) invalid = el;
    });
    if (invalid) {
      setStatus(invalid.type === 'checkbox' ? 'Debes aceptar la política de privacidad.'
        : invalid.name === 'captcha' ? 'Escribe las letras de la imagen.'
        : 'Revisa los campos marcados.', 'error');
      invalid.focus();
      return;
    }
    button.disabled = true;
    setStatus('Enviando…');
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
      .then(function (res) { return res.json().catch(function () { return { ok: false }; }); })
      .then(function (json) {
        if (json.ok) {
          form.reset();
          setStatus('¡Gracias! Hemos recibido tu mensaje y te responderemos muy pronto.', 'ok');
        } else {
          setStatus(json.error || 'No se ha podido enviar. Inténtalo de nuevo o escríbenos por WhatsApp.', 'error');
        }
      })
      .catch(function () { setStatus('No se ha podido enviar. Inténtalo de nuevo o escríbenos por WhatsApp.', 'error'); })
      .finally(function () { button.disabled = false; loadCaptcha(); });
  });
})();
