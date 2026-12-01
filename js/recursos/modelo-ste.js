// Explorador del Modelo STE (/recursos/modelo-ste).
// Sin JS la pagina muestra todos los paneles en secuencia y la figura completa;
// este script los convierte en pestañas (patron WAI-ARIA tabs) y sincroniza la
// figura progresiva con la focalizacion seleccionada.
(function () {
  'use strict';

  var explorador = document.querySelector('[data-explorador]');
  if (!explorador) return;

  var lista = explorador.querySelector('[role="tablist"]');
  var tabs = Array.prototype.slice.call(lista.querySelectorAll('[role="tab"]'));
  var paneles = tabs.map(function (tab) {
    return document.getElementById(tab.getAttribute('aria-controls'));
  });
  var capas = Array.prototype.slice.call(explorador.querySelectorAll('.rec-figura__capa'));
  var figura = explorador.querySelector('[data-figura]');
  var leyenda = explorador.querySelector('[data-figura-leyenda]');
  var estado = explorador.querySelector('[data-estado]');
  var controles = explorador.querySelector('[data-controles]');
  var botonAnterior = explorador.querySelector('[data-nav="anterior"]');
  var botonSiguiente = explorador.querySelector('[data-nav="siguiente"]');
  var botonAmpliar = explorador.querySelector('[data-ampliar]');
  var dialogo = document.getElementById('dialogo-ampliar');
  var imagenAmpliada = dialogo ? dialogo.querySelector('[data-ampliar-img]') : null;
  var actual = 0;

  explorador.classList.add('is-interactivo');
  lista.hidden = false;
  if (controles) controles.hidden = false;

  function pasoDe(panel) { return panel.getAttribute('data-paso'); }

  // Ruta de la figura tomada del HTML (no fija): funciona igual si el sitio se
  // publica bajo otra ruta base.
  function srcDePaso(paso) {
    for (var i = 0; i < capas.length; i++) {
      if (capas[i].getAttribute('data-paso') === paso) return capas[i].getAttribute('src');
    }
    return '';
  }

  function seleccionar(indice, opciones) {
    opciones = opciones || {};
    actual = Math.max(0, Math.min(tabs.length - 1, indice));
    tabs.forEach(function (tab, i) {
      var activa = i === actual;
      tab.setAttribute('aria-selected', activa ? 'true' : 'false');
      tab.tabIndex = activa ? 0 : -1;
      paneles[i].hidden = !activa;
    });

    var panel = paneles[actual];
    var paso = pasoDe(panel);
    capas.forEach(function (capa) {
      capa.classList.toggle('is-visible', capa.getAttribute('data-paso') === paso);
    });
    if (figura) figura.setAttribute('aria-label', panel.getAttribute('data-alt') || '');
    if (leyenda) {
      leyenda.textContent = actual === 0
        ? 'Modelo completo.'
        : 'Construcción del modelo hasta la focalización ' + paso + ' de 5.';
    }
    if (estado) estado.textContent = panel.getAttribute('data-nombre') + ' · ' + (actual + 1) + ' de ' + tabs.length;
    if (botonAnterior) botonAnterior.disabled = actual === 0;
    if (botonSiguiente) botonSiguiente.disabled = actual === tabs.length - 1;
    if (imagenAmpliada) {
      imagenAmpliada.src = srcDePaso(paso);
      imagenAmpliada.alt = panel.getAttribute('data-alt') || '';
    }

    if (opciones.actualizarHash !== false && window.history && window.history.replaceState) {
      var hash = actual === 0 ? '' : '#' + panel.id;
      window.history.replaceState(null, '', window.location.pathname + window.location.search + hash);
    }
    if (opciones.foco === 'tab') tabs[actual].focus();
    if (opciones.foco === 'panel') panel.focus({ preventScroll: true });
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { seleccionar(i); });
    tab.addEventListener('keydown', function (ev) {
      var destino = null;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') destino = (i + 1) % tabs.length;
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') destino = (i - 1 + tabs.length) % tabs.length;
      else if (ev.key === 'Home') destino = 0;
      else if (ev.key === 'End') destino = tabs.length - 1;
      if (destino === null) return;
      ev.preventDefault();
      seleccionar(destino, { foco: 'tab' });
    });
  });

  function mover(delta) {
    seleccionar(actual + delta);
    var lienzo = explorador.querySelector('.rec-explorador__cuerpo');
    if (lienzo && lienzo.getBoundingClientRect().top < 0) {
      lienzo.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }
  if (botonAnterior) botonAnterior.addEventListener('click', function () { mover(-1); });
  if (botonSiguiente) botonSiguiente.addEventListener('click', function () { mover(1); });

  // Enlaces internos a #f1..#f5 (vista general y otras paginas).
  function indicePorId(id) {
    for (var i = 0; i < paneles.length; i++) if (paneles[i].id === id) return i;
    return -1;
  }
  explorador.addEventListener('click', function (ev) {
    var enlace = ev.target.closest('a[data-ir]');
    if (!enlace) return;
    var i = indicePorId(enlace.getAttribute('data-ir'));
    if (i < 0) return;
    ev.preventDefault();
    seleccionar(i, { foco: 'panel' });
    lista.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });

  if (botonAmpliar && dialogo && typeof dialogo.showModal === 'function') {
    botonAmpliar.addEventListener('click', function () { dialogo.showModal(); });
    dialogo.querySelector('[data-cerrar]').addEventListener('click', function () { dialogo.close(); });
    dialogo.addEventListener('click', function (ev) { if (ev.target === dialogo) dialogo.close(); });
  } else if (botonAmpliar) {
    // Navegadores sin <dialog>: abrir la imagen en la misma pestaña.
    botonAmpliar.addEventListener('click', function () {
      window.location.href = srcDePaso(pasoDe(paneles[actual]));
    });
  }

  var inicial = indicePorId(window.location.hash.replace('#', ''));
  seleccionar(inicial > 0 ? inicial : 0, { actualizarHash: false });
  if (inicial > 0) {
    lista.scrollIntoView({ block: 'start' });
  }
})();
