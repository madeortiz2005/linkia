<?php
// Cliente SMTP ligero en PHP puro (sin Composer) con fallback a mail().
// Soporta SSL (puerto 465) y STARTTLS (puerto 587) para Hostinger, Gmail, etc.

function linkia_mail_html($titulo, $saludo, $mensaje, $botonTexto, $url, $pie) {
  $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
  $u = $h($url);
  return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"></head>'
    . '<body style="margin:0;padding:24px;background:#f4f2fb;font-family:Segoe UI,Arial,sans-serif;color:#1E2340">'
    . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e7e3f5">'
    . '<tr><td style="background:linear-gradient(135deg,#1E2340,#7E55D9);padding:24px 28px;color:#ffffff;font-size:22px;font-weight:700">Linkia</td></tr>'
    . '<tr><td style="padding:28px">'
    . '<h1 style="margin:0 0 12px;font-size:20px;color:#1E2340">' . $h($titulo) . '</h1>'
    . '<p style="margin:0 0 12px;font-size:15px;line-height:1.5;color:#3d4260">' . $h($saludo) . '</p>'
    . '<p style="margin:0 0 22px;font-size:15px;line-height:1.5;color:#3d4260">' . $h($mensaje) . '</p>'
    . '<p style="margin:0 0 22px;text-align:center"><a href="' . $u . '" style="display:inline-block;background:#7E55D9;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 26px;border-radius:10px;font-size:15px">' . $h($botonTexto) . '</a></p>'
    . '<p style="margin:0 0 8px;font-size:12px;color:#6f7390">Si el botón no funciona, copia y pega este enlace en tu navegador:</p>'
    . '<p style="margin:0 0 18px;font-size:12px;word-break:break-all;color:#7E55D9"><a href="' . $u . '" style="color:#7E55D9">' . $u . '</a></p>'
    . '<p style="margin:0;font-size:12px;color:#8b8fa8;border-top:1px solid #eee;padding-top:14px">' . $h($pie) . '</p>'
    . '</td></tr></table></body></html>';
}

function linkia_smtp_read($fp) {
  $out = '';
  while (($line = fgets($fp, 512)) !== false) {
    $out .= $line;
    if (strlen($line) < 4 || $line[3] === ' ') break;
  }
  return $out;
}

function linkia_smtp_cmd($fp, $cmd, $expectCodes) {
  if ($cmd !== null) fwrite($fp, $cmd . "\r\n");
  $resp = linkia_smtp_read($fp);
  $code = (int)substr($resp, 0, 3);
  if (!in_array($code, (array)$expectCodes, true)) {
    return ['ok' => false, 'err' => trim($resp) ?: 'Sin respuesta SMTP'];
  }
  return ['ok' => true, 'resp' => $resp];
}

function linkia_send_smtp($C, $to, $subject, $text, $html) {
  $host = trim((string)($C['smtp_host'] ?? ''));
  $port = (int)($C['smtp_port'] ?? 465);
  $sec  = strtolower(trim((string)($C['smtp_secure'] ?? ($port === 465 ? 'ssl' : 'tls'))));
  $user = trim((string)($C['smtp_user'] ?? ($C['mail_from'] ?? '')));
  $pass = (string)($C['smtp_pass'] ?? '');
  $from = trim((string)($C['mail_from'] ?? $user));
  $fromName = trim((string)($C['mail_name'] ?? 'Linkia'));

  $remote = ($sec === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
  $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'allow_self_signed' => false]]);
  $fp = @stream_socket_client($remote, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $ctx);
  if (!$fp) return ['ok' => false, 'err' => "Conexión SMTP fallida ($errno): $errstr"];
  stream_set_timeout($fp, 15);

  $ehloHost = preg_replace('/[^a-zA-Z0-9.-]/', '', $_SERVER['HTTP_HOST'] ?? 'linkiaec.com') ?: 'linkiaec.com';
  $steps = [
    [null, 220],
    ["EHLO $ehloHost", 250],
  ];
  foreach ($steps as [$c, $code]) {
    $r = linkia_smtp_cmd($fp, $c, $code);
    if (!$r['ok']) { fclose($fp); return $r; }
  }

  if ($sec === 'tls') {
    $r = linkia_smtp_cmd($fp, 'STARTTLS', 220);
    if (!$r['ok']) { fclose($fp); return $r; }
    $crypto = STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT;
    if (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')) $crypto |= STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT;
    if (!@stream_socket_enable_crypto($fp, true, $crypto)) {
      fclose($fp); return ['ok' => false, 'err' => 'No se pudo iniciar cifrado STARTTLS'];
    }
    $r = linkia_smtp_cmd($fp, "EHLO $ehloHost", 250);
    if (!$r['ok']) { fclose($fp); return $r; }
  }

  $auth = [
    ['AUTH LOGIN', 334],
    [base64_encode($user), 334],
    [base64_encode($pass), 235],
    ["MAIL FROM:<$from>", 250],
    ["RCPT TO:<$to>", [250, 251]],
    ['DATA', 354],
  ];
  foreach ($auth as [$c, $code]) {
    $r = linkia_smtp_cmd($fp, $c, $code);
    if (!$r['ok']) { @fwrite($fp, "QUIT\r\n"); fclose($fp); return $r; }
  }

  $bnd = 'bnd_' . bin2hex(random_bytes(12));
  $encSub = '=?UTF-8?B?' . base64_encode($subject) . '?=';
  $encName = '=?UTF-8?B?' . base64_encode($fromName) . '?=';
  $msgId = '<' . bin2hex(random_bytes(10)) . '@' . $ehloHost . '>';

  $msg  = "Date: " . date('r') . "\r\n"
        . "Message-ID: $msgId\r\n"
        . "From: $encName <$from>\r\n"
        . "Reply-To: $from\r\n"
        . "To: <$to>\r\n"
        . "Subject: $encSub\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: multipart/alternative; boundary=\"$bnd\"\r\n\r\n"
        . "--$bnd\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($text), 76, "\r\n")
        . "--$bnd\r\n"
        . "Content-Type: text/html; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($html), 76, "\r\n")
        . "--$bnd--\r\n";

  // Dot-stuffing segun RFC 5321
  $msg = preg_replace('/^\./m', '..', $msg);
  fwrite($fp, $msg . "\r\n.\r\n");
  $r = linkia_smtp_cmd($fp, null, 250);
  @fwrite($fp, "QUIT\r\n");
  fclose($fp);
  return $r['ok'] ? ['ok' => true] : $r;
}

function linkia_send_mail($C, $to, $subject, $text, $html = null) {
  if ($html === null) $html = '<pre style="font-family:sans-serif">' . htmlspecialchars($text, ENT_QUOTES, 'UTF-8') . '</pre>';
  $hasSmtp = !empty($C['smtp_host']) && !empty($C['smtp_pass']) && $C['smtp_pass'] !== 'PON_AQUI_LA_CLAVE_DEL_CORREO';
  if ($hasSmtp) {
    return linkia_send_smtp($C, $to, $subject, $text, $html);
  }
  // Fallback a PHP mail()
  $from = trim((string)($C['mail_from'] ?? 'no-responder@linkiaec.com'));
  $fromName = trim((string)($C['mail_name'] ?? 'Linkia'));
  $bnd = 'bnd_' . bin2hex(random_bytes(12));
  $encSub = '=?UTF-8?B?' . base64_encode($subject) . '?=';
  $encName = '=?UTF-8?B?' . base64_encode($fromName) . '?=';
  $headers = "From: $encName <$from>\r\n"
    . "Reply-To: $from\r\n"
    . "MIME-Version: 1.0\r\n"
    . "Content-Type: multipart/alternative; boundary=\"$bnd\"\r\n";
  $body = "--$bnd\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
    . chunk_split(base64_encode($text), 76, "\r\n")
    . "--$bnd\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
    . chunk_split(base64_encode($html), 76, "\r\n")
    . "--$bnd--\r\n";
  $ok = @mail($to, $encSub, $body, $headers, "-f$from");
  if (!$ok) $ok = @mail($to, $encSub, $body, $headers);
  return $ok ? ['ok' => true] : ['ok' => false, 'err' => 'PHP mail() no pudo enviar el correo. Configura SMTP en api/config.php.'];
}
