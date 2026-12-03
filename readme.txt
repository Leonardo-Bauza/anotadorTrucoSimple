====================================================================
ANOTADOR DE TRUCO - DOCUMENTACIÓN Y PENDIENTES
====================================================================

1. ARCHIVOS DE ESTA CARPETA
--------------------------------------------------------------------
- index.html             -> Estructura principal de la página y metadatos PWA.
- style.css              -> Estilos visuales, colores claro/oscuro y diseño adaptable.
- app.js                 -> Lógica del anotador, fósforos SVG, WhatsApp e instalación PWA.
- manifest.webmanifest   -> Configuración PWA para instalar como app en celular o PC.
- sw.js                  -> Service Worker para que funcione sin conexión (offline).
- icons/                 -> Íconos de la app (icon.svg, icon-192.png, icon-512.png).
- anotadorDeTruco.html   -> Tu archivo original intacto (respaldo). Podés borrarlo si querés.
- readme.txt             -> Este archivo explicativo.


2. EXPLICACIÓN DE LAS SECCIONES
--------------------------------------------------------------------

A) index.html
  1. <head>:
     - Configuración móvil (viewport, theme-color claro y oscuro).
     - Enlaces al manifest.webmanifest, íconos y etiquetas de Apple iOS para
       que se pueda agregar a la pantalla de inicio como acceso directo.
  2. Barra superior (<header class="topbar">):
     - Botón "Deshacer" (#undoBtn).
     - Selector de modalidad 15 / 30 (#targetSeg).
     - Botón "Reiniciar" (#resetBtn), con doble confirmación de 3 segundos.
  3. Fila de partidas y WhatsApp (.wins-row):
     - Contador de partidas ganadas (#winsText).
     - Botón "Enviar por WhatsApp" (#whatsappBtn).
  4. Tablero (<main id="board">):
     - Contenedor vacío donde app.js crea las dos columnas ("Nosotros" y "Ellos").
  5. Pie de página (<footer id="installBar">):
     - Botón exclusivo (#installBtn "Instalar app") para instalar la app en el
       celular o PC.
     - Se oculta automáticamente cuando ya está abierta como app instalada.
  6. Modales:
     - #victoryOverlay: cartel al llegar a 15 o 30 puntos (Nueva partida,
       Enviar por WhatsApp, Deshacer último punto).
     - #whatsappSheet: vista previa del mensaje, campos de teléfono, selector
       de contactos (si el celular lo soporta) y enlaces directos a WhatsApp.

B) style.css
  1. Variables y tema claro/oscuro: paleta verde paño por defecto y adaptación
     automática según la configuración del sistema (prefers-color-scheme).
  2. Reset y base: tipografía del sistema, safe-area-inset para celulares con
     notch y botones táctiles de al menos 44px.
  3. Encabezado y fila de partidas: alineación superior y estilos de botones.
  4. Tablero y fósforos SVG: dos columnas iguales, nombres editables con ícono
     de lápiz semitransparente (.edit-icon), número grande, cartel "Malas" /
     "Buenas", grilla de fósforos y botones +1, +2, +3 y -1 (para corregir).
  5. Pie de página: botón de instalación PWA y mensaje de ayuda.
  6. Modales: fondo oscuro traslúcido y tarjetas centradas.
  7. Pantallas grandes: limita el ancho a 720px en PC o tablet para que no se
     estire demasiado.

C) app.js
  1. Estado y persistencia: guarda puntos, nombres, modalidad y partidas ganadas
     en localStorage ("truco-anotador-v1") e historial temporal en memoria (hasta
     80 pasos).
  2. Tablero y fósforos SVG: dibuja los grupos de hasta 5 líneas por cada equipo.
  3. Acciones del juego: +1, +2, +3, -1 (restar puntos sin bajar de 0),
     deshacer, nueva partida, cambio 15/30 y reinicio en dos toques.
  4. WhatsApp y contactos: arma el texto del resultado, normaliza teléfonos y
     genera enlaces https://wa.me/...
  5. Instalación PWA:
     - Si el navegador ofrece instalación nativa PWA (Chrome/Edge en Android o PC
       sobre HTTPS/localhost), el botón abre el cuadro oficial para instalar la
       app en la pantalla de inicio o escritorio.
     - Si el navegador no expone ese cuadro (iPhone/iPad Safari, Firefox, o si se
       abre sin HTTPS), muestra los pasos exactos para instalarla desde el menú
       del navegador sin descargar ningún archivo HTML.
  6. Service Worker: registra sw.js cuando se visita desde HTTPS o localhost.


3. CÓMO PROBARLO EN TU PC ANTES DE SUBIRLO
--------------------------------------------------------------------
Si abrís index.html con doble clic directo desde la carpeta (protocolo file://),
o desde una IP local sin HTTPS (ej: http://192.168.x.x:8000), el anotador
funciona para sumar puntos, pero los navegadores bloquean el Service Worker y
la instalación PWA por seguridad.

Para probarlo completo en tu PC desde esta carpeta:
  1. Abrí una terminal en esta carpeta.
  2. Ejecutá:  python -m http.server 8000
  3. Entrá en el navegador a:  http://localhost:8000


4. LO QUE TE QUEDA PENDIENTE DE ARREGLAR Y REVISAR
--------------------------------------------------------------------
[ ] 1. Subir la carpeta a un hosting con HTTPS (GitHub Pages, Netlify, Vercel o
       Cloudflare Pages) para que cualquiera pueda visitarlo desde cualquier
       navegador e instalarlo en su celular o PC.

[ ] 2. Revisar el número de "Mi número" en WhatsApp:
       En el archivo original estaba escrito el número "+541168858147" por
       defecto. En app.js (sección 4, variable "contacts") se dejó vacío ("")
       por privacidad para que no quede publicado tu teléfono si lo compartís.
       Si lo querés precargado para uso personal, podés volver a escribirlo ahí.

[ ] 3. Revisar el formato de teléfonos (+54):
       En app.js (función normalizePhone) se agrega "54" delante de números de
       8 a 11 dígitos que no empiecen con "54". Si lo va a usar gente de otro
       país, van a tener que escribir el código de país completo (ej: +598...).

[ ] 4. Confirmación al cambiar entre 15 y 30 puntos:
       Hoy cambiar de 15 a 30 reinicia los puntos de la mano actual directo
       (se puede recuperar con "Deshacer"). Revisar si preferís pedir confirmación
       cuando ya hay puntos anotados.

[ ] 5. Historial de "Deshacer" tras recargar:
       El puntaje actual se guarda en localStorage, pero los pasos de "Deshacer"
       solo viven mientras la pestaña está abierta. Si recargás la página, el
       botón "Deshacer" arranca deshabilitado hasta el próximo punto.

[ ] 6. Requisito HTTPS para instalar en el celular:
       Android (Chrome/Edge) solo habilita la instalación nativa de la app
       cuando la página se abre por HTTPS (como GitHub Pages o Netlify) o en
       localhost en la PC. En iPhone/iPad (Safari) siempre se instala desde
       Compartir -> Agregar a pantalla de inicio.

[ ] 7. Íconos propios:
       Se crearon íconos simples (5 fósforos dorados sobre verde) en icons/.
       Si querés poner otro logo, solo reemplazá icon.svg, icon-192.png e
       icon-512.png respetando esos nombres y tamaños.

[ ] 8. Probar en dispositivos reales una vez subido a HTTPS:
       - Android (Chrome): probar botón "Instalar app".
       - iPhone / iPad (Safari): probar "Compartir -> Agregar a pantalla de inicio".
       - PC (Chrome / Edge): probar instalación desde el botón o barra de URL.
