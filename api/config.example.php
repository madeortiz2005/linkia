<?php
// Copia este archivo como api/config.php en el servidor (Administrador de archivos)
// y rellena tus datos. config.php NO se sube a GitHub.
return [
  'db_host' => 'localhost',
  'db_name' => 'u904276677_linkiaecdb',
  'db_user' => 'u904276677_linkia',
  'db_pass' => 'PON_AQUI_TU_CONTRASENA',
  'base_url' => 'https://linkiaec.com',
  // true = muestra el enlace en pantalla (modo demo/tesis).
  // false = solo envia correo real (produccion).
  'demo_links' => false,

  // Correo remitente y SMTP (Hostinger o Gmail).
  // En Hostinger: crea un correo en hPanel -> Correos (ej. hola@linkiaec.com)
  // y usa smtp_host = 'smtp.hostinger.com', smtp_port = 465, smtp_secure = 'ssl'.
  // En Gmail: usa smtp_host = 'smtp.gmail.com', smtp_port = 465, smtp_secure = 'ssl'
  // y una "Contraseña de aplicación" de Google en smtp_pass.
  'mail_name'   => 'Linkia',
  'mail_from'   => 'hola@linkiaec.com',
  'smtp_host'   => 'smtp.hostinger.com',
  'smtp_port'   => 465,
  'smtp_secure' => 'ssl',
  'smtp_user'   => 'hola@linkiaec.com',
  'smtp_pass'   => 'PON_AQUI_LA_CLAVE_DEL_CORREO',
];
