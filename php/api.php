<?php
declare(strict_types=1);

// The archive contains only public tournament data. The upload key never goes into it.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const ARCHIVE = __DIR__ . '/archiv/turniere.json';
const KEY_FILE = __DIR__ . '/schluessel.php';
const MAX_REQUEST = 2 * 1024 * 1024 + 128;
const ENCODING = JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG;

function respond(int $status, array $response): never
{
    http_response_code($status);
    echo json_encode($response, ENCODING);
    exit;
}

// Read only the SHA-256 digest of a random 192-bit token. Never run the configuration file.
function keyDigest(): ?string
{
    if (!is_file(KEY_FILE)) {
        return null;
    }
    $config = file_get_contents(KEY_FILE, false, null, 0, 256);
    return $config && preg_match('~\A<\?php exit; // ([a-f0-9]{64})\s*\z~', $config, $matches)
        ? $matches[1] : null;
}

function readArchive(): array
{
    if (!is_dir(dirname(ARCHIVE)) || !is_readable(dirname(ARCHIVE))) {
        throw new RuntimeException('Archive directory missing');
    }
    if (!file_exists(ARCHIVE)) {
        return [];
    }
    $rows = json_decode(file_get_contents(ARCHIVE), false, 32, JSON_THROW_ON_ERROR);
    if (!is_array($rows)) {
        throw new RuntimeException('Invalid archive');
    }
    foreach ($rows as $row) {
        if (!is_string($row->data->id ?? null) || !is_int($row->revision ?? null)) {
            throw new RuntimeException('Invalid tournament record');
        }
    }
    return $rows;
}

function saveTournament(stdClass $data, int $revision): int
{
    // Use a separate lock so the archive can be replaced atomically while readers stay online.
    $lock = fopen(dirname(ARCHIVE) . '/write.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) {
        throw new RuntimeException('Cannot lock archive');
    }
    $temp = null;
    try {
        clearstatcache(true, ARCHIVE);
        $rows = readArchive();
        $position = count($rows);
        foreach ($rows as $index => $row) {
            if ($row->data->id === $data->id) {
                $position = $index;
                break;
            }
        }
        if (($rows[$position]->revision ?? 0) !== $revision) {
            return 0;
        }
        $rows[$position] = ['data' => $data, 'revision' => $revision + 1];
        $json = json_encode($rows, ENCODING);
        $temp = dirname(ARCHIVE) . '/neu-' . bin2hex(random_bytes(12)) . '.json';
        if (file_put_contents($temp, $json) !== strlen($json) || !rename($temp, ARCHIVE)) {
            throw new RuntimeException('Cannot write archive');
        }
        $temp = null;
        return $revision + 1;
    } finally {
        if ($temp !== null && is_file($temp)) {
            unlink($temp);
        }
        fclose($lock);
    }
}

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $digest = keyDigest();
    if ($method === 'GET') {
        respond(200, ['enabled' => $digest !== null, 'locked' => $digest !== null, 'tournaments' => readArchive()]);
    }
    if ($method !== 'POST') {
        header('Allow: GET, POST');
        respond(405, ['error' => 'Methode nicht erlaubt.']);
    }
    if ($digest === null || ($_SERVER['HTTP_X_PWP'] ?? '') !== 'archive'
        || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') {
        respond(403, ['error' => 'Upload nicht erlaubt.']);
    }
    $key = $_SERVER['HTTP_X_PWP_KEY'] ?? '';
    if (!hash_equals($digest, hash('sha256', $key))) {
        respond(401, ['error' => 'Ungültiger Upload-Schlüssel.']);
    }
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
        respond(415, ['error' => 'Bitte JSON verwenden.']);
    }
    $raw = file_get_contents('php://input', false, null, 0, MAX_REQUEST + 1);
    if (strlen($raw) > MAX_REQUEST || (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_REQUEST) {
        respond(413, ['error' => 'Maximal 2 MB.']);
    }
    require_once __DIR__ . '/validate.php';
    try {
        $body = json_decode($raw, false, 32, JSON_THROW_ON_ERROR);
        if (!is_int($body->revision ?? null) || $body->revision < 0) {
            throw new InvalidArgumentException();
        }
        $data = validateTournament($body->data ?? null);
    } catch (JsonException | InvalidArgumentException) {
        respond(400, ['error' => 'Ungültige Turnierdaten.']);
    }
    $revision = saveTournament($data, $body->revision);
    if ($revision === 0) {
        respond(409, ['error' => 'Das Turnier wurde inzwischen geändert.']);
    }
    respond(200, ['revision' => $revision]);
} catch (Throwable) {
    respond(507, ['error' => 'Das Turnierarchiv ist nicht verfügbar.']);
}
