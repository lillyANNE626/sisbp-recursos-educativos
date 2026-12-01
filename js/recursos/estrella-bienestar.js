// Estrella del Bienestar (/recursos/estrella-bienestar).
// El estado vive solo en los campos de la pagina: no hay almacenamiento local,
// cookies ni peticiones de red. El texto se maneja siempre como texto
// (value/textContent), nunca como HTML.
(function () {
  'use strict';

  var root = document.querySelector('[data-estrella]');
  if (!root) return;

  var tarjetas = Array.prototype.slice.call(root.querySelectorAll('.rec-destello'));
  var destellos = tarjetas.map(function (tarjeta) {
    var n = tarjeta.getAttribute('data-destello');
    var campo = tarjeta.querySelector('textarea');
    return {
      n: n,
      tarjeta: tarjeta,
      campo: campo,
      salida: tarjeta.querySelector('.rec-destello__salida'),
      contador: tarjeta.querySelector('.rec-destello__contador'),
      punta: root.querySelector('.rec-punta[data-punta="' + n + '"]'),
      max: Number(campo.getAttribute('maxlength')) || 0,
    };
  });

  function ajustarAltura(campo) {
    campo.style.height = 'auto';
    campo.style.height = campo.scrollHeight + 'px';
  }

  function actualizar(d) {
    var texto = d.campo.value;
    var escrito = texto.trim().length > 0;
    d.salida.textContent = texto;
    d.tarjeta.classList.toggle('is-escrita', escrito);
    d.tarjeta.classList.toggle('is-vacia', !escrito);
    if (d.punta) d.punta.classList.toggle('is-escrita', escrito);
    d.contador.textContent = texto.length
      ? texto.length + ' de ' + d.max + ' caracteres'
      : 'Hasta ' + d.max + ' caracteres.';
    ajustarAltura(d.campo);
  }

  function activar(d, activa) {
    d.tarjeta.classList.toggle('is-activa', activa);
    if (d.punta) d.punta.classList.toggle('is-activa', activa);
  }

  function hayTexto() {
    return destellos.some(function (d) { return d.campo.value.trim().length > 0; });
  }

  destellos.forEach(function (d) {
    d.campo.addEventListener('input', function () { actualizar(d); });
    d.campo.addEventListener('focus', function () { activar(d, true); });
    d.campo.addEventListener('blur', function () { activar(d, false); });
    if (d.punta) {
      d.punta.addEventListener('click', function () { d.campo.focus(); });
    }
    actualizar(d);
  });

  // El navegador puede restaurar los campos al volver con "Atras".
  window.addEventListener('pageshow', function () { destellos.forEach(actualizar); });
  window.addEventListener('resize', function () {
    destellos.forEach(function (d) { ajustarAltura(d.campo); });
  });

  // ---- Modalidad individual / colectiva ----------------------------------
  function aplicarModo(modo) {
    root.querySelectorAll('[data-texto-' + modo + ']').forEach(function (el) {
      el.textContent = el.getAttribute('data-texto-' + modo);
    });
    root.querySelectorAll('[data-modo]').forEach(function (el) {
      el.hidden = el.getAttribute('data-modo') !== modo;
    });
    destellos.forEach(function (d) {
      d.campo.placeholder = d.campo.getAttribute('data-placeholder-' + modo) || '';
    });
    var titulo = root.querySelector('h1');
    if (titulo) document.title = titulo.textContent.trim() + ' · SIS-BP';
    if (window.history && window.history.replaceState) {
      var url = new URL(window.location.href);
      if (modo === 'colectiva') url.searchParams.set('modo', 'colectiva');
      else url.searchParams.delete('modo');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }

  root.querySelectorAll('input[name="modo"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      if (radio.checked) aplicarModo(radio.value);
    });
  });
  // El servidor ya marca la modalidad de ?modo=colectiva; esto cubre la misma
  // pagina servida como archivo estatico.
  if (/[?&]modo=colectiva(&|$)/.test(window.location.search || '')) {
    var radioColectiva = root.querySelector('input[name="modo"][value="colectiva"]');
    if (radioColectiva) radioColectiva.checked = true;
  }
  var inicial = root.querySelector('input[name="modo"]:checked');
  aplicarModo(inicial ? inicial.value : 'individual');

  // ---- Imprimir / reiniciar ----------------------------------------------
  var botonImprimir = root.querySelector('[data-accion="imprimir"]');
  if (botonImprimir) {
    botonImprimir.addEventListener('click', function () {
      destellos.forEach(actualizar);
      window.print();
    });
  }

  function reiniciar() {
    destellos.forEach(function (d) {
      d.campo.value = '';
      actualizar(d);
    });
    destellos[0].campo.focus();
  }

  var dialogo = document.getElementById('dialogo-reiniciar');
  var botonReiniciar = root.querySelector('[data-accion="reiniciar"]');
  if (botonReiniciar) {
    botonReiniciar.addEventListener('click', function () {
      if (!hayTexto()) { reiniciar(); return; }
      if (dialogo && typeof dialogo.showModal === 'function') {
        dialogo.showModal();
      } else if (window.confirm('¿Reiniciar la actividad? Se borrará lo escrito en los cinco destellos.')) {
        reiniciar();
      }
    });
  }
  if (dialogo) {
    dialogo.addEventListener('click', function (ev) {
      var accion = ev.target.closest('[data-dialogo]');
      if (!accion) return;
      dialogo.close();
      if (accion.getAttribute('data-dialogo') === 'confirmar') reiniciar();
      else if (botonReiniciar) botonReiniciar.focus();
    });
  }

  // Aviso del navegador al salir con texto escrito (no se guarda nada).
  window.addEventListener('beforeunload', function (ev) {
    if (!hayTexto()) return;
    ev.preventDefault();
    ev.returnValue = '';
  });
})();
