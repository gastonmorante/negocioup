<?php
/**
 * NegocioUp — Server-side contact & audit lead email forwarder.
 * Primary recipient: info@negocioup.com.mx
 * Hidden BCC is resolved strictly server-side and never exposed to client code or responses.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'message' => 'Método no permitido.']);
    exit;
}

$rawBody = file_get_contents('php://input');
$data = [];
if (is_string($rawBody) && $rawBody !== '') {
    $decoded = json_decode($rawBody, true);
    if (is_array($decoded)) {
        $data = $decoded;
    }
}
if (empty($data) && !empty($_POST)) {
    $data = $_POST;
}

// Honeypot check to silently drop automated spam submissions
$honeypot = trim((string)($data['company_fax'] ?? ''));
if ($honeypot !== '') {
    echo json_encode(['ok' => true, 'message' => 'Solicitud recibida correctamente.']);
    exit;
}

$cleanLine = static function ($value, int $maxLen = 200): string {
    $str = trim((string)$value);
    $str = str_replace(["\r", "\n", "\0"], ' ', $str);
    return mb_substr($str, 0, $maxLen, 'UTF-8');
};

$name = $cleanLine($data['name'] ?? '', 120);
$emailRaw = $cleanLine($data['email'] ?? '', 160);
$phone = $cleanLine($data['phone'] ?? '', 40);
$website = $cleanLine($data['website'] ?? '', 255);
$service = $cleanLine($data['service'] ?? 'Auditoría / Contacto General', 160);
$source = $cleanLine($data['source'] ?? 'Sitio Web NegocioUp', 160);
$details = mb_substr(trim(str_replace("\0", '', (string)($data['message'] ?? $data['details'] ?? ''))), 0, 2000, 'UTF-8');

$email = filter_var($emailRaw, FILTER_VALIDATE_EMAIL);
$phoneDigits = preg_replace('/\D+/', '', $phone);
if ($name === '' || ($email === false && strlen($phoneDigits) < 10)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'message' => 'Por favor ingresa tu nombre y un correo electrónico o WhatsApp válido.']);
    exit;
}

$toEmail = 'info@negocioup.com.mx';
$bccEnv = getenv('CONTACT_BCC_EMAIL');
$bccEmail = ($bccEnv !== false && filter_var(trim($bccEnv), FILTER_VALIDATE_EMAIL))
    ? trim($bccEnv)
    : 'gastonmorante@gmail.com';

$safeReplyTo = $email !== false ? str_replace(["\r", "\n"], '', (string)$email) : '';
$safeSubject = '=?UTF-8?B?' . base64_encode("[NegocioUp Web] {$service} - {$name}") . '?=';

$bodyLines = [
    'Nueva solicitud desde https://www.negocioup.com.mx/',
    '--------------------------------------------------',
    "Origen: {$source}",
    "Servicio de interés: {$service}",
    "Nombre / Empresa: {$name}",
    'Correo electrónico: ' . ($safeReplyTo !== '' ? $safeReplyTo : 'No proporcionado'),
    'Teléfono / WhatsApp: ' . ($phone !== '' ? $phone : 'No proporcionado'),
    'Sitio web / Redes: ' . ($website !== '' ? $website : 'No proporcionado'),
    'Fecha (UTC): ' . gmdate('Y-m-d H:i:s'),
    '',
    'Mensaje / Detalles:',
    $details !== '' ? $details : 'Sin comentarios adicionales.',
];
$body = implode("\r\n", $bodyLines);

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: NegocioUp Web <no-reply@negocioup.com.mx>',
];
if ($safeReplyTo !== '') {
    $headers[] = "Reply-To: {$name} <{$safeReplyTo}>";
}
$headers[] = "Bcc: {$bccEmail}";
$headers[] = 'X-Mailer: NegocioUp-PHP';

$sent = @mail($toEmail, $safeSubject, $body, implode("\r\n", $headers));

if (!$sent) {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'message' => 'No pudimos enviar el mensaje por correo en este momento. Por favor contáctanos por WhatsApp al +526626366303.'
    ]);
    exit;
}

echo json_encode([
    'ok' => true,
    'message' => '¡Solicitud enviada! Nuestro equipo en Playa del Carmen se pondrá en contacto contigo.'
]);
