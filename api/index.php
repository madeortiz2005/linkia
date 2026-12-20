<?php
// LINKIA - API (PHP + MySQL). Uso: api/index.php?a=accion  (JSON in / JSON out)
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$cfgFile = __DIR__ . '/config.php';
if (!file_exists($cfgFile)) out(['err' => 'Falta api/config.php en el servidor.'], 500);
$C = require $cfgFile;

try {
  $db = new PDO("mysql:host={$C['db_host']};dbname={$C['db_name']};charset=utf8mb4", $C['db_user'], $C['db_pass'],
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
} catch (Throwable $e) { out(['err' => 'No se pudo conectar a la base de datos.'], 500); }

session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 14, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Lax']);
session_start();

function out($d, $code = 200) { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function body() {
  $r = json_decode(file_get_contents('php://input'), true);
  return is_array($r) ? $r : [];
}
function uid() { if (empty($_SESSION['uid'])) out(['err' => 'auth'], 401); return (int)$_SESSION['uid']; }
function tok() { return bin2hex(random_bytes(16)); }
function slugify($s) {
  $s = strtolower(iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', (string)$s));
  $s = trim(preg_replace('/[^a-z0-9]+/', '-', $s), '-');
  return $s !== '' ? substr($s, 0, 70) : 'mi-negocio';
}
function js($v) { return json_encode($v, JSON_UNESCAPED_UNICODE); }
function un($s, $def = null) { $r = $s ? json_decode($s, true) : null; return $r === null ? $def : $r; }
function validPass($p) { return strlen($p) >= 8 && preg_match('/[A-Z]/', $p) && preg_match('/\d/', $p) && preg_match('/[^A-Za-z0-9]/', $p); }
require_once __DIR__ . '/mailer.php';
function sendVerifyMail($to, $nombre, $token) {
  global $C;
  $url = rtrim($C['base_url'], '/') . '/verificar?t=' . $token;
  $txt = "Hola $nombre,\n\nGracias por registrarte en Linkia.\nActiva tu cuenta abriendo este enlace:\n$url\n\nSi no creaste esta cuenta, puedes ignorar este mensaje.";
  $html = linkia_mail_html(
    'Activa tu cuenta de Linkia',
    "Hola $nombre,",
    'Gracias por registrarte en Linkia. Para empezar a crear tu página Link in Bio y tu catálogo, confirma tu correo electrónico haciendo clic en el botón:',
    'Activar mi cuenta',
    $url,
    'Si no creaste esta cuenta en Linkia, puedes ignorar este mensaje.'
  );
  return linkia_send_mail($C, $to, 'Activa tu cuenta Linkia', $txt, $html);
}
function sendResetMail($to, $nombre, $token) {
  global $C;
  $url = rtrim($C['base_url'], '/') . '/nueva-clave?t=' . $token;
  $txt = "Hola $nombre,\n\nRecibimos una solicitud para restablecer tu contraseña de Linkia.\nCrea una nueva contraseña aquí (válido por 1 hora):\n$url\n\nSi no fuiste tú, ignora este correo.";
  $html = linkia_mail_html(
    'Restablecer contraseña',
    "Hola $nombre,",
    'Recibimos una solicitud para cambiar la contraseña de tu cuenta en Linkia. Este enlace es válido durante 1 hora:',
    'Crear nueva contraseña',
    $url,
    'Si no solicitaste cambiar tu contraseña, puedes ignorar este mensaje.'
  );
  return linkia_send_mail($C, $to, 'Restablecer tu contraseña de Linkia', $txt, $html);
}

function defaultContent($name) {
  $b = [['banner',1],['links',1],['socials',1],['products',1],['contact',1],['gallery',0],['video',0],['spacer',0]];
  return [
    'name' => $name, 'tagline' => 'Emprendimiento del suroeste de Guayaquil',
    'about' => 'Cuéntales a tus clientes quién eres y qué haces.', 'whatsapp' => '', 'email' => '',
    'address' => 'Guayaquil, Ecuador', 'logo' => '', 'banner' => '',
    'theme' => ['template' => 'clasica', 'color' => '#7E55D9', 'font' => 'Moderna', 'radius' => 'round', 'shadow' => 'on', 'bgImage' => ''],
    'blocks' => array_map(fn($x) => ['type' => $x[0], 'visible' => (bool)$x[1]], $b),
    'links' => [], 'socials' => [], 'gallery' => [], 'videos' => [], 'spacerH' => 30,
  ];
}

function userRow($id) {
  global $db; $s = $db->prepare('SELECT * FROM usuarios WHERE id=?'); $s->execute([$id]); return $s->fetch();
}
function userOut($r) {
  return [
    'id' => (string)$r['id'], 'nombres' => $r['nombres'], 'apellidos' => $r['apellidos'], 'email' => $r['email'],
    'status' => $r['estado'], 'rol' => $r['rol'] ?? 'user', 'avatar' => $r['avatar'] ?: '', 'theme' => $r['tema'],
    'notif' => un($r['notif'], ['resumen' => true, 'pedidos' => true, 'novedades' => false]),
    'onboarded' => (bool)$r['onboarded'], 'prefs' => un($r['prefs'], ['cats' => [], 'other' => '']),
  ];
}
function requireAdmin() {
  global $db;
  $id = uid();
  $r = userRow($id);
  if (!$r || (($r['rol'] ?? 'user') !== 'admin' && strtolower($r['email']) !== 'madeortiz2005@gmail.com')) {
    out(['err' => 'Acceso denegado: se requiere rol de administrador.'], 403);
  }
  if (!array_key_exists('pago_estado', $r)) {
    try {
      $db->exec("ALTER TABLE usuarios MODIFY COLUMN estado ENUM('pendiente','activo','suspendido') NOT NULL DEFAULT 'pendiente', ADD COLUMN rol ENUM('user','admin') NOT NULL DEFAULT 'user' AFTER estado, ADD COLUMN plan VARCHAR(30) NOT NULL DEFAULT 'gratis' AFTER rol, ADD COLUMN pago_estado ENUM('gratis','pendiente','pagado') NOT NULL DEFAULT 'gratis' AFTER plan, ADD COLUMN pago_monto DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER pago_estado, ADD COLUMN motivo_suspension VARCHAR(255) NULL AFTER pago_monto");
      $db->exec("UPDATE usuarios SET rol='admin', estado='activo' WHERE email='madeortiz2005@gmail.com'");
      $db->exec("CREATE TABLE IF NOT EXISTS sitio_config (clave VARCHAR(50) PRIMARY KEY, valor LONGTEXT NOT NULL, actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    } catch (Throwable $e) {}
  }
  return $id;
}
function state($id) {
  global $db;
  $u = userRow($id);
  $p = $db->prepare('SELECT * FROM perfiles WHERE usuario_id=?'); $p->execute([$id]); $p = $p->fetch();
  $pr = $db->prepare('SELECT * FROM productos WHERE usuario_id=? ORDER BY orden'); $pr->execute([$id]);
  $products = array_map(fn($x) => ['id' => $x['id'], 'uid' => (string)$id, 'name' => $x['nombre'], 'price' => (float)$x['precio'],
    'desc' => $x['descripcion'] ?? '', 'img' => $x['img'] ?? '', 'active' => (bool)$x['activo']], $pr->fetchAll());
  $ev = $db->prepare('SELECT tipo,dispositivo,referencia,UNIX_TIMESTAMP(fecha)*1000 AS t FROM eventos WHERE usuario_id=? AND fecha > (NOW() - INTERVAL 120 DAY) ORDER BY fecha DESC LIMIT 20000');
  $ev->execute([$id]);
  $events = array_map(fn($x) => ['t' => (int)$x['t'], 'type' => $x['tipo'], 'dev' => $x['dispositivo'], 'ref' => $x['referencia'] ?? ''], $ev->fetchAll());
  return [
    'user' => userOut($u),
    'page' => ['uid' => (string)$id, 'slug' => $p['slug'], 'draft' => un($p['borrador'], new stdClass), 'published' => un($p['publicado'])],
    'products' => $products,
    'qr' => un($p['qr'], ['color' => '#1E2340', 'style' => 'rounded', 'size' => 320]),
    'events' => $events,
  ];
}
function uniqueSlug($base, $exceptUid = 0) {
  global $db; $slug = $base; $i = 1;
  while (true) {
    $s = $db->prepare('SELECT usuario_id FROM perfiles WHERE slug=? AND usuario_id<>?'); $s->execute([$slug, $exceptUid]);
    if (!$s->fetch()) return $slug;
    $slug = $base . '-' . (++$i);
  }
}

$a = $_GET['a'] ?? '';
$B = $_SERVER['REQUEST_METHOD'] === 'POST' ? body() : [];

switch ($a) {

  case 'register': {
    $n = trim($B['nombres'] ?? ''); $ap = trim($B['apellidos'] ?? ''); $em = strtolower(trim($B['email'] ?? '')); $pw = (string)($B['pass'] ?? '');
    if ($n === '' || $ap === '' || !filter_var($em, FILTER_VALIDATE_EMAIL)) out(['err' => 'Datos inválidos.']);
    if (!validPass($pw)) out(['err' => 'La contraseña no cumple los requisitos de seguridad.']);
    $s = $db->prepare('SELECT id,estado FROM usuarios WHERE email=?'); $s->execute([$em]); $ex = $s->fetch();
    if ($ex && $ex['estado'] === 'activo') out(['err' => 'Ya existe una cuenta con ese correo.']);
    $t = tok();
    $db->beginTransaction();
    $c = defaultContent(trim("$n $ap"));
    if ($ex) {
      $id = (int)$ex['id'];
      $db->prepare('UPDATE usuarios SET nombres=?,apellidos=?,clave_hash=?,token_verif=? WHERE id=?')
         ->execute([$n, $ap, password_hash($pw, PASSWORD_DEFAULT), $t, $id]);
      $db->prepare('UPDATE perfiles SET slug=?,borrador=?,publicado=? WHERE usuario_id=?')
         ->execute([uniqueSlug(slugify("$n $ap"), $id), js($c), js($c), $id]);
    } else {
      $db->prepare('INSERT INTO usuarios (nombres,apellidos,email,clave_hash,token_verif,notif,prefs) VALUES (?,?,?,?,?,?,?)')
         ->execute([$n, $ap, $em, password_hash($pw, PASSWORD_DEFAULT), $t, js(['resumen' => true, 'pedidos' => true, 'novedades' => false]), js(['cats' => [], 'other' => ''])]);
      $id = (int)$db->lastInsertId();
      $db->prepare('INSERT INTO perfiles (usuario_id,slug,borrador,publicado,qr) VALUES (?,?,?,?,?)')
         ->execute([$id, uniqueSlug(slugify("$n $ap")), js($c), js($c), js(['color' => '#1E2340', 'style' => 'rounded', 'size' => 320])]);
    }
    $mail = sendVerifyMail($em, $n, $t);
    if (!$mail['ok'] && empty($C['demo_links'])) {
      $db->rollBack();
      out(['err' => 'No se pudo enviar el correo de verificación (' . ($mail['err'] ?? 'error SMTP') . ').']);
    }
    $db->commit();
    out(!empty($C['demo_links']) ? ['token' => $t] : ['ok' => true]);
  }

  case 'resend': {
    $em = strtolower(trim($B['email'] ?? ''));
    if (!filter_var($em, FILTER_VALIDATE_EMAIL)) out(['err' => 'Ingresa un correo válido.']);
    $s = $db->prepare('SELECT id,nombres,estado FROM usuarios WHERE email=?'); $s->execute([$em]); $r = $s->fetch();
    if ($r && $r['estado'] === 'pendiente') {
      $t = tok();
      $db->prepare('UPDATE usuarios SET token_verif=? WHERE id=?')->execute([$t, $r['id']]);
      $mail = sendVerifyMail($em, $r['nombres'], $t);
      if (!$mail['ok'] && empty($C['demo_links'])) {
        out(['err' => 'No se pudo reenviar el correo (' . ($mail['err'] ?? 'error SMTP') . ').']);
      }
      if (!empty($C['demo_links'])) out(['token' => $t]);
    }
    out(['ok' => true]);
  }

  case 'activate': {
    $t = (string)($B['token'] ?? '');
    if ($t === '') out(['ok' => false]);
    $s = $db->prepare("SELECT id FROM usuarios WHERE token_verif=?"); $s->execute([$t]); $r = $s->fetch();
    if (!$r) out(['ok' => false]);
    $db->prepare("UPDATE usuarios SET estado='activo', token_verif=NULL WHERE id=?")->execute([$r['id']]);
    session_regenerate_id(true); $_SESSION['uid'] = (int)$r['id'];
    out(['ok' => true, 'state' => state((int)$r['id'])]);
  }

  case 'login': {
    $em = strtolower(trim($B['email'] ?? '')); $pw = (string)($B['pass'] ?? '');
    $s = $db->prepare('SELECT * FROM usuarios WHERE email=?'); $s->execute([$em]); $r = $s->fetch();
    if (!$r || !password_verify($pw, $r['clave_hash'])) { usleep(400000); out(['err' => 'Correo o contraseña incorrectos.']); }
    if ($r['estado'] === 'suspendido') out(['err' => 'Tu cuenta ha sido suspendida. Motivo: ' . ($r['motivo_suspension'] ?: 'Incumplimiento de normas.')]);
    if ($r['estado'] !== 'activo') out(['err' => 'Tu cuenta aún no está activada. Revisa tu correo de verificación.', 'unverified' => true]);
    session_regenerate_id(true); $_SESSION['uid'] = (int)$r['id'];
    out(['state' => state((int)$r['id'])]);
  }

  case 'google': {
    $cred = trim((string)($B['credential'] ?? ''));
    if ($cred === '') out(['err' => 'Token de Google vacío.']);
    $gid = $C['google_client_id'] ?? '754521705371-gh2uk0f22600s3s6opo6cjjopet607eg.apps.googleusercontent.com';
    $url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($cred);
    $raw = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 10]]));
    if ($raw === false && function_exists('curl_init')) {
      $ch = curl_init($url); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10]);
      $raw = curl_exec($ch); curl_close($ch);
    }
    $g = $raw ? json_decode($raw, true) : null;
    if (!is_array($g) || ($g['aud'] ?? '') !== $gid || empty($g['email']) || ($g['email_verified'] ?? '') === false || ($g['email_verified'] ?? '') === 'false') {
      out(['err' => 'No se pudo verificar tu cuenta de Google.']);
    }
    $em = strtolower(trim($g['email']));
    $s = $db->prepare('SELECT * FROM usuarios WHERE email=?'); $s->execute([$em]); $r = $s->fetch();
    if ($r) {
      $id = (int)$r['id'];
      if ($r['estado'] === 'suspendido') out(['err' => 'Tu cuenta ha sido suspendida. Motivo: ' . ($r['motivo_suspension'] ?: 'Incumplimiento de normas.')]);
      if ($r['estado'] !== 'activo') $db->prepare("UPDATE usuarios SET estado='activo', token_verif=NULL WHERE id=?")->execute([$id]);
    } else {
      $n = trim((string)($g['given_name'] ?? 'Usuario'));
      $ap = trim((string)($g['family_name'] ?? 'Linkia'));
      $db->beginTransaction();
      $db->prepare("INSERT INTO usuarios (nombres,apellidos,email,clave_hash,estado,avatar,notif,prefs) VALUES (?,?,?,?,'activo',?,?,?)")
         ->execute([$n, $ap, $em, password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT), (string)($g['picture'] ?? ''), js(['resumen' => true, 'pedidos' => true, 'novedades' => false]), js(['cats' => [], 'other' => ''])]);
      $id = (int)$db->lastInsertId();
      $c = defaultContent(trim("$n $ap"));
      $db->prepare('INSERT INTO perfiles (usuario_id,slug,borrador,publicado,qr) VALUES (?,?,?,?,?)')
         ->execute([$id, uniqueSlug(slugify("$n $ap")), js($c), js($c), js(['color' => '#1E2340', 'style' => 'rounded', 'size' => 320])]);
      $db->commit();
    }
    session_regenerate_id(true); $_SESSION['uid'] = $id;
    out(['state' => state($id)]);
  }

  case 'logout': { $_SESSION = []; session_destroy(); out(['ok' => true]); }

  case 'me': { out(['state' => state(uid())]); }

  case 'sync': {
    $id = uid();
    if (isset($B['user']) && is_array($B['user'])) {
      $u = $B['user'];
      $em = strtolower(trim((string)($u['email'] ?? ''))); if (filter_var($em, FILTER_VALIDATE_EMAIL)) { $q = $db->prepare('SELECT id FROM usuarios WHERE email=? AND id<>?'); $q->execute([$em, $id]); if ($q->fetch()) out(['err' => 'Ese correo ya está en uso.'], 409); $db->prepare('UPDATE usuarios SET email=? WHERE id=?')->execute([$em, $id]); }
      $db->prepare('UPDATE usuarios SET nombres=?, apellidos=?, avatar=?, tema=?, notif=?, onboarded=?, prefs=? WHERE id=?')->execute([
        mb_substr((string)($u['nombres'] ?? ''), 0, 100), mb_substr((string)($u['apellidos'] ?? ''), 0, 100), (string)($u['avatar'] ?? ''),
        in_array($u['theme'] ?? 'claro', ['claro', 'oscuro']) ? $u['theme'] : 'claro',
        js($u['notif'] ?? []), !empty($u['onboarded']) ? 1 : 0, js($u['prefs'] ?? []), $id]);
    }
    if (isset($B['page']) && is_array($B['page'])) {
      $p = $B['page'];
      $slug = slugify($p['slug'] ?? '');
      $s = $db->prepare('SELECT usuario_id FROM perfiles WHERE slug=? AND usuario_id<>?'); $s->execute([$slug, $id]);
      if ($s->fetch()) out(['err' => 'Ese enlace ya está en uso.'], 409);
      $db->prepare('UPDATE perfiles SET slug=?, borrador=?, publicado=?, qr=? WHERE usuario_id=?')->execute([
        $slug, js($p['draft'] ?? new stdClass), isset($p['published']) ? js($p['published']) : null, js($B['qr'] ?? []), $id]);
    }
    if (isset($B['products']) && is_array($B['products'])) {
      $db->beginTransaction();
      $db->prepare('DELETE FROM productos WHERE usuario_id=?')->execute([$id]);
      $ins = $db->prepare('INSERT INTO productos (usuario_id,id,nombre,precio,descripcion,img,activo,orden) VALUES (?,?,?,?,?,?,?,?)');
      foreach (array_values($B['products']) as $i => $x) {
        $ins->execute([$id, substr((string)($x['id'] ?? tok()), 0, 30), mb_substr((string)($x['name'] ?? ''), 0, 150),
          (float)($x['price'] ?? 0), (string)($x['desc'] ?? ''), (string)($x['img'] ?? ''), !empty($x['active']) ? 1 : 0, $i]);
      }
      $db->commit();
    }
    out(['ok' => true]);
  }

  case 'changepass': {
    $id = uid(); $r = userRow($id);
    if (!password_verify((string)($B['actual'] ?? ''), $r['clave_hash'])) out(['err' => 'La contraseña actual es incorrecta.']);
    if (!validPass((string)($B['nueva'] ?? ''))) out(['err' => 'La nueva contraseña no cumple los requisitos.']);
    $db->prepare('UPDATE usuarios SET clave_hash=? WHERE id=?')->execute([password_hash($B['nueva'], PASSWORD_DEFAULT), $id]);
    out(['ok' => true]);
  }

  case 'reset_request': {
    $em = strtolower(trim($B['email'] ?? ''));
    $s = $db->prepare('SELECT id,nombres FROM usuarios WHERE email=?'); $s->execute([$em]); $r = $s->fetch();
    $t = tok();
    if ($r) {
      $db->prepare('INSERT INTO resets (usuario_id,token,expira) VALUES (?,?,NOW() + INTERVAL 1 HOUR)')->execute([$r['id'], $t]);
      $mail = sendResetMail($em, $r['nombres'], $t);
      if (!$mail['ok'] && empty($C['demo_links'])) {
        out(['err' => 'No se pudo enviar el correo de recuperación (' . ($mail['err'] ?? 'error SMTP') . ').']);
      }
    }
    out(!empty($C['demo_links']) ? ['token' => $t] : ['ok' => true]);
  }

  case 'reset_valid': {
    $s = $db->prepare('SELECT id FROM resets WHERE token=? AND expira > NOW()'); $s->execute([(string)($B['token'] ?? '')]);
    out(['ok' => (bool)$s->fetch()]);
  }

  case 'reset_do': {
    $s = $db->prepare('SELECT id,usuario_id FROM resets WHERE token=? AND expira > NOW()'); $s->execute([(string)($B['token'] ?? '')]); $r = $s->fetch();
    if (!$r || !validPass((string)($B['pass'] ?? ''))) out(['ok' => false]);
    $db->prepare('UPDATE usuarios SET clave_hash=? WHERE id=?')->execute([password_hash($B['pass'], PASSWORD_DEFAULT), $r['usuario_id']]);
    $db->prepare('DELETE FROM resets WHERE usuario_id=?')->execute([$r['usuario_id']]);
    out(['ok' => true]);
  }

  case 'public': {
    $slug = slugify($_GET['u'] ?? '');
    $s = $db->prepare("SELECT p.usuario_id,p.slug,p.publicado FROM perfiles p JOIN usuarios u ON u.id=p.usuario_id WHERE p.slug=? AND u.estado='activo'"); $s->execute([$slug]); $p = $s->fetch();
    if (!$p || !$p['publicado']) out(['page' => null]);
    $pr = $db->prepare('SELECT * FROM productos WHERE usuario_id=? AND activo=1 ORDER BY orden'); $pr->execute([$p['usuario_id']]);
    $products = array_map(fn($x) => ['id' => $x['id'], 'uid' => (string)$p['usuario_id'], 'name' => $x['nombre'], 'price' => (float)$x['precio'],
      'desc' => $x['descripcion'] ?? '', 'img' => $x['img'] ?? '', 'active' => true], $pr->fetchAll());
    out(['page' => ['uid' => (string)$p['usuario_id'], 'slug' => $p['slug'], 'published' => un($p['publicado'])], 'products' => $products]);
  }

  case 'track': {
    $slug = slugify($B['slug'] ?? '');
    $tipo = $B['type'] ?? '';
    if (!in_array($tipo, ['visita', 'clic', 'qr', 'whatsapp', 'seguidor'], true)) out(['ok' => false]);
    $dev = in_array($B['dev'] ?? '', ['movil', 'tablet', 'escritorio'], true) ? $B['dev'] : 'movil';
    $s = $db->prepare('SELECT usuario_id FROM perfiles WHERE slug=?'); $s->execute([$slug]); $p = $s->fetch();
    if ($p) $db->prepare('INSERT INTO eventos (usuario_id,tipo,dispositivo,referencia) VALUES (?,?,?,?)')
                ->execute([$p['usuario_id'], $tipo, $dev, mb_substr((string)($B['ref'] ?? ''), 0, 190)]);
    out(['ok' => true]);
  }

  case 'ai_improve': {
    uid();
    $groq = trim((string)($C['groq_api_key'] ?? ''));
    $key  = trim((string)($C['gemini_api_key'] ?? ''));
    if ($groq === '' && $key === '') out(['err' => 'Falta gemini_api_key o groq_api_key en api/config.php.']);
    $type = $B['type'] ?? 'tagline';
    $text = trim((string)($B['text'] ?? ''));
    $ctx  = trim((string)($B['ctx'] ?? ''));
    $prompt = $type === 'product'
      ? "Redacta una descripción breve, atractiva y persuasiva en español para vender este producto de un emprendimiento local. Producto: \"$ctx\". Texto actual: \"$text\". Máximo 170 caracteres. Devuelve SOLO el texto final sin comillas ni explicaciones."
      : "Redacta un eslogan corto, atractivo y profesional en español para la página Link in Bio de este emprendimiento: \"$ctx\". Eslogan actual: \"$text\". Máximo 85 caracteres. Devuelve SOLO el eslogan final sin comillas ni explicaciones.";
    $post = function($url, $body, $hdrs = []) {
      $hdrs[] = 'Content-Type: application/json';
      if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => $hdrs, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15]);
        $r = curl_exec($ch); curl_close($ch); return $r;
      }
      return @file_get_contents($url, false, stream_context_create(['http' => ['method' => 'POST', 'header' => implode("\r\n", $hdrs) . "\r\n", 'content' => $body, 'timeout' => 15]]));
    };
    $res = ''; $msg = '';
    if ($groq !== '') {
      $raw = $post('https://api.groq.com/openai/v1/chat/completions', json_encode(['model' => 'llama-3.1-8b-instant', 'messages' => [['role' => 'user', 'content' => $prompt]], 'temperature' => 0.7, 'max_tokens' => 140]), ["Authorization: Bearer $groq"]);
      $j = $raw ? json_decode($raw, true) : null;
      $res = trim((string)($j['choices'][0]['message']['content'] ?? ''), " \t\n\r\"'“”");
      if ($res === '') $msg = $j['error']['message'] ?? 'Error con Groq API.';
    }
    if ($res === '' && $key !== '') {
      $payload = json_encode(['contents' => [['parts' => [['text' => $prompt]]]], 'generationConfig' => ['temperature' => 0.7, 'maxOutputTokens' => 500]]);
      foreach (['gemini-3.5-flash-lite', 'gemini-3.5-flash'] as $mod) {
        $raw = $post("https://generativelanguage.googleapis.com/v1beta/models/{$mod}:generateContent?key=" . urlencode($key), $payload);
        $j = $raw ? json_decode($raw, true) : null;
        $res = trim((string)($j['candidates'][0]['content']['parts'][0]['text'] ?? ''), " \t\n\r\"'“”");
        if ($res !== '') break;
        $msg = $j['error']['message'] ?? ('Respuesta vacía (' . substr((string)$raw, 0, 120) . ')');
      }
    }
    if ($res === '') out(['err' => $msg]);
    out(['text' => $res]);
  }

  case 'landing_config': {
    $def = ['font' => 'Moderna', 'theme' => 'normal', 'bannerText' => '', 'showBanner' => false];
    try {
      $s = $db->query("SELECT valor FROM sitio_config WHERE clave='landing'");
      $r = $s ? $s->fetch() : null;
      out(['config' => $r ? (un($r['valor'], $def)) : $def]);
    } catch (Throwable $e) { out(['config' => $def]); }
  }

  case 'admin_stats': {
    requireAdmin();
    $users = $db->query("SELECT u.id,u.nombres,u.apellidos,u.email,u.estado,u.rol,u.plan,u.pago_estado,u.pago_monto,u.motivo_suspension,u.creado_en,p.slug FROM usuarios u LEFT JOIN perfiles p ON p.usuario_id=u.id ORDER BY u.creado_en DESC")->fetchAll();
    $kpis = $db->query("SELECT COUNT(*) AS total, SUM(creado_en >= NOW() - INTERVAL 7 DAY) AS new7, COALESCE(SUM(CASE WHEN pago_estado='pagado' THEN pago_monto ELSE 0 END),0) AS revenue, SUM(pago_estado='pendiente') AS pend_cnt, COALESCE(SUM(CASE WHEN pago_estado='pendiente' THEN pago_monto ELSE 0 END),0) AS pend_amt FROM usuarios")->fetch();
    $def = ['font' => 'Moderna', 'theme' => 'normal', 'bannerText' => '', 'showBanner' => false];
    $s = $db->query("SELECT valor FROM sitio_config WHERE clave='landing'"); $r = $s ? $s->fetch() : null;
    out(['kpis' => $kpis, 'users' => $users, 'landing' => $r ? un($r['valor'], $def) : $def]);
  }

  case 'admin_pay': {
    requireAdmin();
    $tid = (int)($B['id'] ?? 0);
    $pe = in_array($B['pago_estado'] ?? '', ['gratis', 'pendiente', 'pagado'], true) ? $B['pago_estado'] : 'pagado';
    $plan = mb_substr(trim((string)($B['plan'] ?? 'pro')), 0, 30);
    $monto = max(0, (float)($B['pago_monto'] ?? 0));
    $db->prepare('UPDATE usuarios SET pago_estado=?, plan=?, pago_monto=? WHERE id=?')->execute([$pe, $plan, $monto, $tid]);
    out(['ok' => true]);
  }

  case 'admin_reset_pass': {
    requireAdmin();
    $tid = (int)($B['id'] ?? 0);
    $pw = (string)($B['pass'] ?? '');
    if (strlen($pw) < 6) out(['err' => 'La contraseña temporal debe tener al menos 6 caracteres.']);
    $db->prepare('UPDATE usuarios SET clave_hash=? WHERE id=?')->execute([password_hash($pw, PASSWORD_DEFAULT), $tid]);
    out(['ok' => true]);
  }

  case 'admin_moderate': {
    $aid = requireAdmin();
    $tid = (int)($B['id'] ?? 0);
    $act = $B['action'] ?? '';
    $motivo = mb_substr(trim((string)($B['motivo'] ?? '')), 0, 255);
    $target = userRow($tid);
    if (!$target) out(['err' => 'Usuario no encontrado.'], 404);
    if (($target['rol'] ?? 'user') === 'admin' || $tid === $aid) out(['err' => 'No se puede suspender ni eliminar una cuenta administradora.'], 403);
    if ($act === 'suspend') {
      $db->prepare("UPDATE usuarios SET estado='suspendido', motivo_suspension=? WHERE id=?")->execute([$motivo ?: 'Uso indebido de la plataforma', $tid]);
    } elseif ($act === 'activate') {
      $db->prepare("UPDATE usuarios SET estado='activo', motivo_suspension=NULL WHERE id=?")->execute([$tid]);
    } elseif ($act === 'delete') {
      $db->prepare('DELETE FROM usuarios WHERE id=?')->execute([$tid]);
    } else {
      out(['err' => 'Acción no válida.']);
    }
    out(['ok' => true]);
  }

  case 'admin_landing_save': {
    requireAdmin();
    $cfg = [
      'font' => mb_substr((string)($B['font'] ?? 'Moderna'), 0, 30),
      'theme' => in_array($B['theme'] ?? 'normal', ['normal', 'navidad', 'valentin', 'promo'], true) ? $B['theme'] : 'normal',
      'bannerText' => mb_substr(trim((string)($B['bannerText'] ?? '')), 0, 180),
      'showBanner' => !empty($B['showBanner']),
    ];
    $db->prepare("INSERT INTO sitio_config (clave,valor) VALUES ('landing',?) ON DUPLICATE KEY UPDATE valor=VALUES(valor)")->execute([js($cfg)]);
    out(['ok' => true, 'config' => $cfg]);
  }

  default: out(['err' => 'Acción no válida.'], 404);
}
