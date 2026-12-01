// Genera la version estatica (GitHub Pages) de los Recursos Educativos de SIS-BP
// a partir del codigo de la rama feat/recursos-educativos.
//
// Uso:  node tools/exportar.js <ruta-al-repo-sis-bp> [carpeta-salida]
//
// Renderiza /recursos, /recursos/estrella-bienestar y /recursos/modelo-ste con la
// app real (BD y sesiones reemplazadas en memoria: no se conecta a nada), toma el
// <main> de cada pagina, lo envuelve en una plantilla simple y reescribe las rutas
// absolutas como relativas para que el sitio funcione bajo cualquier ruta base.
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');

const REPO = path.resolve(process.argv[2] || '');
const OUT = path.resolve(process.argv[3] || path.join(__dirname, '..'));
const PUBLIC = path.join(REPO, 'src', 'public');
const SISBP = 'https://www.sisbp.uta.cl';
if (!fs.existsSync(path.join(REPO, 'src', 'routes', 'common', 'recursos.js'))) {
  console.error('No encuentro src/routes/common/recursos.js en', REPO);
  process.exit(1);
}

// ---- App con BD y store de sesiones en memoria ----------------------------
process.env.NODE_ENV = 'test';
process.env.ENCRYPT_KEY = process.env.ENCRYPT_KEY || '0'.repeat(64);
const dbPath = path.join(REPO, 'src', 'config', 'database.js');
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  let resolved = null;
  try { resolved = Module._resolveFilename(request, parent, isMain); } catch { /* sigue */ }
  if (resolved === dbPath) {
    const query = async () => { throw new Error('BD deshabilitada en la exportacion'); };
    return { query, pool: { query }, database: {} };
  }
  if (request === 'express-mysql-session') {
    return (session) => class extends session.MemoryStore {};
  }
  return origLoad.apply(this, arguments);
};
const app = require(path.join(REPO, 'src', 'app.js'));

const PAGINAS = [
  { ruta: '/recursos', archivo: 'index.html', titulo: 'Recursos Educativos',
    descripcion: 'Herramientas, modelos y materiales desarrollados desde la investigación para acompañar a las comunidades educativas.' },
  { ruta: '/recursos/estrella-bienestar', archivo: 'estrella-bienestar.html', titulo: 'Estrella del Bienestar',
    descripcion: 'Actividad participativa para reflexionar sobre qué significa estar bien en la escuela.',
    script: 'js/recursos/estrella-bienestar.js' },
  { ruta: '/recursos/modelo-ste', archivo: 'modelo-ste.html', titulo: 'Modelo STE',
    descripcion: 'Modelo de Soportes para el Bienestar en las Trayectorias Educativas: explorador interactivo de sus cinco focalizaciones.',
    script: 'js/recursos/modelo-ste.js' },
];

const aCopiar = new Set([
  'css/base/reset.css', 'css/base/tokens.css', 'css/pages/recursos/recursos.css', 'favicon.ico',
  'img/logo_sisbp.png', 'img/logo_inclusiva.png', 'img/logo-linea.png',
]);

function reescribir(url) {
  if (/^(https?:|mailto:|#|data:)/.test(url)) return url;
  const m = url.match(/^([^?#]*)(.*)$/);
  const ruta = m[1];
  const resto = m[2];
  if (ruta === '/recursos' || ruta === '/recursos/') return 'index.html' + resto;
  if (ruta === '/recursos/estrella-bienestar') return 'estrella-bienestar.html' + resto;
  if (ruta === '/recursos/modelo-ste') return 'modelo-ste.html' + resto;
  if (/^\/(img|css|js|docs)\//.test(ruta)) {
    aCopiar.add(decodeURI(ruta.slice(1)));
    return ruta.slice(1) + resto;
  }
  if (ruta === '/') return SISBP + '/';
  if (ruta === '/presentacion' || ruta.startsWith('/presentacion/')) return SISBP + ruta + resto;
  throw new Error('Ruta sin traduccion para el sitio estatico: ' + url);
}

function cabecera(actual) {
  const item = (archivo, texto) =>
    `<a href="${archivo}"${actual === archivo ? ' aria-current="page"' : ''}>${texto}</a>`;
  return `<header class="sitio-cabecera">
  <div class="sitio-cabecera__wrap">
    <a class="sitio-marca" href="index.html"><img src="img/logo_sisbp.png" alt="SIS-BP" width="170" height="54"><span>Recursos Educativos</span></a>
    <nav class="sitio-nav" aria-label="Recursos">
      ${item('index.html', 'Catálogo')}
      ${item('estrella-bienestar.html', 'Estrella del Bienestar')}
      ${item('modelo-ste.html', 'Modelo STE')}
    </nav>
  </div>
</header>`;
}

const PIE = `<footer class="sitio-pie">
  <p>Recursos Educativos SIS-BP · Centro EduInclusiva</p>
  <p><a href="https://www.eduinclusiva.cl" rel="noopener">www.eduinclusiva.cl</a> · <a href="${SISBP}/" rel="noopener">www.sisbp.uta.cl</a></p>
</footer>`;

function pagina(p, main) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${p.archivo === 'index.html' ? 'Recursos Educativos · SIS-BP' : `${p.titulo} · Recursos Educativos SIS-BP`}</title>
<meta name="description" content="${p.descripcion}">
<link rel="icon" href="favicon.ico">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jost:wght@400;500;600;700&family=Roboto+Slab:wght@400;700&display=swap">
<link rel="stylesheet" href="css/base/reset.css">
<link rel="stylesheet" href="css/base/tokens.css">
<link rel="stylesheet" href="css/sitio.css">
<link rel="stylesheet" href="css/pages/recursos/recursos.css">
</head>
<body>
${cabecera(p.archivo)}
${main}
${PIE}
${p.script ? `<script src="${p.script}"></script>` : ''}
</body>
</html>
`;
}

(async () => {
  const request = require(path.join(REPO, 'node_modules', 'supertest'));
  for (const p of PAGINAS) {
    const res = await request(app).get(p.ruta).set('Accept', 'text/html');
    if (res.status !== 200) throw new Error(`${p.ruta} respondio ${res.status}`);
    const m = res.text.match(/<main class="rec"[\s\S]*?<\/main>/);
    if (!m) throw new Error(`${p.ruta}: no encontre <main class="rec">`);
    const main = m[0].replace(/\b(href|src)="([^"]+)"/g, (_, attr, url) => `${attr}="${reescribir(url)}"`);
    if (p.script) aCopiar.add(p.script);
    fs.writeFileSync(path.join(OUT, p.archivo), pagina(p, main));
    console.log('pagina', p.archivo);
  }
  for (const rel of aCopiar) {
    const origen = path.join(PUBLIC, rel);
    if (!fs.existsSync(origen)) throw new Error('No existe ' + origen);
    fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true });
    fs.copyFileSync(origen, path.join(OUT, rel));
  }
  console.log('archivos copiados:', aCopiar.size);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
