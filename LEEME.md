# LINKIA – Sitio web estático

## Probar en tu PC (sin instalar nada)
1. Abre `index.html` con doble clic (Chrome, Edge o Firefox).
2. Pulsa **Iniciar sesión** → "Rellenar datos demo" (`dulce@linkia.test` / `Linkia123!`).
3. Para probar el registro: **Registrarse** → "Activar mi cuenta" (simula el correo) → encuesta → editor.

## Subir a Hostinger
Sube TODO el contenido de esta carpeta a `public_html` (Administrador de archivos). No requiere PHP ni MySQL.

## Estructura
- `index.html` landing · `registro.html` · `verificar.html` · `login.html` · `recuperar.html` · `nueva-clave.html` · `onboarding.html`
- Panel: `inicio.html` · `bio.html` · `catalogo.html` · `estadisticas.html` · `qr.html` · `configuracion.html`
- `perfil.html?u=dulce-encanto` página pública
- `css/styles.css` (paleta oficial en variables) · `js/store.js` (datos) · `js/ui.js` · `js/profile.js` · `js/vendor/qrcode.js`

## Limitación importante
Los datos se guardan en el navegador (localStorage): cada visitante solo ve lo que existe en su propio navegador.
Para un uso real multiusuario hay que reemplazar `js/store.js` por un backend (API + base de datos).
