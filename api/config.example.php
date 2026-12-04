<?php
// Copia este archivo como api/config.php en el servidor (Administrador de archivos)
// y rellena tus datos. config.php NO se sube a GitHub.
return [
  'db_host' => 'localhost',
  'db_name' => 'u904276677_linkiaecdb',
  'db_user' => 'u904276677_linkia',
  'db_pass' => 'PON_AQUI_TU_CONTRASENA',
  'base_url' => 'https://linkiaec.com',
  // true = el registro/recuperacion devuelven el enlace en pantalla (modo demo/tesis).
  // false = solo se envia por correo (recomendado en produccion).
  'demo_links' => true,
  'mail_from' => 'no-responder@linkiaec.com',
];
