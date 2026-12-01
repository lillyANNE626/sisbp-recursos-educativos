# Recursos Educativos SIS-BP (vista previa)

Versión estática del espacio público de **Recursos Educativos** de SIS-BP, de la línea
de investigación *Motivación, compromiso y bienestar psicológico en la escuela*
(Centro EduInclusiva):

- `index.html`: catálogo de recursos.
- `estrella-bienestar.html`: Estrella del Bienestar, una actividad individual o colectiva (`?modo=colectiva`).
- `modelo-ste.html`: explorador del Modelo de Soportes para el Bienestar en las Trayectorias Educativas (`#f1` … `#f5`).

Lo que se escribe en la Estrella se queda en el navegador: no se envía ni se guarda.

## Origen

Las páginas se generan desde la rama `feat/recursos-educativos` de SIS-BP 2.0. El sitio
toma el contenido renderizado por la aplicación y le pone un encabezado y un pie propios:

```
node tools/exportar.js <ruta-al-repo-sis-bp> .
```

`css/sitio.css` (encabezado y pie) es propio de este sitio; el resto de los archivos se
copia del repositorio de SIS-BP.

## Contenido y autoría

- *Soportes para el bienestar en las trayectorias educativas* — Dávila, J., Leal-Soto, F.,
  y Zenteno, S. (2026). Centro de Investigación para la Educación Inclusiva.
  ISBN 978-956-8388-44-7. Se autoriza su reproducción total o parcial citando la fuente.
- Estrella del Bienestar — actividad de la línea de investigación (Escuela de Invierno
  EduInclusiva 2026).

Vista previa pendiente de validación institucional; las páginas llevan
`<meta name="robots" content="noindex">`.
