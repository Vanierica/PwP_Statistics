<?php
declare(strict_types=1);

// Keep the public fields and limits in sync with src/schema.js. Decode JSON as
// objects so that an empty object cannot be mistaken for an empty list.
function validateTournament(mixed $value): stdClass
{
    $check = static function (bool $ok): void {
        if (!$ok) {
            throw new InvalidArgumentException('Ungültige Turnierdaten. Bitte mit der Vorlage vergleichen.');
        }
    };

    $object = static function (array $required, array $optional = []) use ($check): Closure {
        $fields = $required + $optional;
        return static function (mixed $input) use ($check, $required, $fields): stdClass {
            $check($input instanceof stdClass);
            $values = get_object_vars($input);
            $check(!array_diff_key($required, $values) && !array_diff_key($values, $fields));
            $result = new stdClass();
            foreach ($values as $key => $field) {
                $result->{$key} = $fields[$key]($field);
            }
            return $result;
        };
    };
    $list = static function (Closure $item, int $max = PHP_INT_MAX, int $min = 0) use ($check): Closure {
        return static function (mixed $items) use ($check, $item, $max, $min): array {
            $check(is_array($items) && array_is_list($items) && count($items) >= $min && count($items) <= $max);
            return array_map($item, $items);
        };
    };
    $text = static function (int $max, bool $allowEmpty = false) use ($check): Closure {
        return static function (mixed $input) use ($check, $max, $allowEmpty): string {
            $check(is_string($input));
            $s = preg_replace('/\A[\s\x{FEFF}]+|[\s\x{FEFF}]+\z/u', '', $input);
            $check($s !== null && ($allowEmpty || $s !== '') && strlen($s) <= 3 * $max);
            // JavaScript measures string length in UTF-16 code units.
            $check(preg_match_all('/./us', $s) + preg_match_all('/[\x{10000}-\x{10FFFF}]/u', $s) <= $max);
            return $s;
        };
    };
    $pattern = static function (string $regex) use ($check): Closure {
        return static function (mixed $s) use ($check, $regex): string {
            $check(is_string($s) && preg_match($regex, $s) === 1);
            return $s;
        };
    };
    $number = static function (int $min, int $max, bool $integer = false) use ($check): Closure {
        return static function (mixed $n) use ($check, $min, $max, $integer): int|float {
            $check((is_int($n) || is_float($n)) && $n >= $min && $n <= $max);
            $check(!$integer || floor($n) == $n);
            return $integer ? (int) $n : $n;
        };
    };
    $boolean = static function (mixed $v) use ($check): bool {
        $check(is_bool($v));
        return $v;
    };
    $link = static function (mixed $url) use ($check): string {
        $check(is_string($url) && preg_match('~^https?://~i', $url) === 1 && !str_contains($url, '\\'));
        $ascii = preg_replace_callback('/[\x80-\xFF]+/', static fn ($m) => rawurlencode($m[0]), $url);
        $check(filter_var($ascii, FILTER_VALIDATE_URL) !== false);
        $host = parse_url($url, PHP_URL_HOST);
        $check(is_string($host) && $host !== '');
        // Browsers interpret a numeric final label as an IPv4 address.
        if (preg_match('/(?:^|\.)(?:\d+|0x[0-9a-f]*)\.?$/iD', $host)) {
            $check(filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false);
        }
        return $url;
    };
    $logo = static function (mixed $url) use ($check, $link): string {
        if (in_array($url, ['/drk.svg', '/raum-58.svg', '/awo-essen.svg', '/fairsorger.svg'], true)) {
            return $url;
        }
        $check(strtolower(parse_url($link($url), PHP_URL_SCHEME)) === 'https');
        return $url;
    };

    $label = $text(140);
    $count = $number(0, 10000000, true);
    $positive = $number(1, 10000000, true);
    $percentage = $number(0, 100);
    $location = $object([
        'city' => $label, 'country' => $pattern('/^[A-Z]{2}$/D'), 'n' => $positive,
        'lat' => $number(-85, 85), 'lon' => $number(-180, 180),
    ]);
    $standing = $object(['name' => $label], [
        'deck' => $label, 'rank' => $pattern('/^[1-9][0-9]{0,6}(?:[–-][1-9][0-9]{0,6})?$/Du'),
        'deckUrl' => $link, 'mainboard' => $text(10000), 'sideboard' => $text(5000, true),
        'wins' => $count, 'losses' => $count, 'draws' => $count,
        'gameWins' => $count, 'gameLosses' => $count, 'gameDraws' => $count,
        'omw' => $percentage, 'gw' => $percentage, 'ogw' => $percentage,
        'dropped' => $boolean, 'bye' => $boolean,
    ]);
    $donation = $object(['recipient' => $label, 'allocation' => $label], [
        'purpose' => $label, 'website' => $link, 'logo' => $logo,
    ]);
    $tournament = $object([
        'id' => $pattern('/^[a-z0-9][a-z0-9-]{0,89}$/D'),
        'name' => $label,
        'date' => $pattern('/^\d{4}-\d{2}-\d{2}$/D'),
        'participants' => static fn (mixed $n): ?int => $n === null ? null : $count($n),
    ], [
        'location' => $label, 'venue' => $label, 'rel' => $label,
        'report' => $list($text(1500), 12),
        'sources' => $list($object(['title' => $label, 'url' => $link]), 30),
        'sourceNote' => $text(1000), 'genderEstimateNote' => $text(1000),
        'men' => $count, 'women' => $count, 'rounds' => $count, 'playoffs' => $count,
        'donation' => $number(0, 100000000), 'donationPlan' => $list($donation, 30, 1),
        'recipient' => $label, 'website' => $link, 'logo' => $logo,
        'matches' => $count, 'games' => $count,
        'originBasis' => $pattern('/^(players|entries)$/D'), 'origins' => $list($location),
        'standings' => $list($standing),
        'decks' => $list($object(['name' => $label, 'count' => $positive])),
    ]);

    $t = $tournament($value);
    $check($t->id !== 'demo');
    [$year, $month, $day] = array_map('intval', explode('-', $t->date));
    // ISO year 0000 is a leap year, outside checkdate()'s supported range.
    $check(checkdate($month, $day, $year ?: 400));
    $t->origins ??= [];
    $t->standings ??= [];
    $limit = $t->participants ?? INF;
    $check(!isset($t->genderEstimateNote) || isset($t->men) || isset($t->women));
    $check(($t->men ?? 0) + ($t->women ?? 0) <= $limit);
    $check(($t->originBasis ?? 'players') === 'entries' || array_sum(array_column($t->origins, 'n')) <= $limit);
    $check(count($t->standings) <= $limit);
    foreach ($t->standings as $player) {
        $hasList = isset($player->mainboard) || isset($player->deckUrl) || ($player->sideboard ?? '') !== '';
        $check(!$hasList || isset($player->deck));
    }
    $check(array_sum(array_column($t->decks ?? [], 'count')) <= $limit);
    $check(!isset($t->games, $t->matches) || $t->games >= $t->matches);
    $check(empty($t->playoffs) || !empty($t->rounds));
    return $t;
}
