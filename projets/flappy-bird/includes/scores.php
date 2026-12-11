<?php
declare(strict_types=1);

/**
 * Stockage du meilleur score dans data/best.json.
 */

const SCORE_FILE = __DIR__ . '/../data/best.json';

/** Retourne le meilleur score enregistré (0 si aucun). */
function readBestScore(): int
{
    if (!is_file(SCORE_FILE)) {
        return 0;
    }

    $data = json_decode((string) file_get_contents(SCORE_FILE), true);

    return is_array($data) && isset($data['best']) && is_int($data['best'])
        ? max(0, $data['best'])
        : 0;
}

/**
 * Enregistre le score s'il bat le record actuel.
 * Retourne le meilleur score après l'opération.
 */
function saveBestScore(int $score): int
{
    $dir = dirname(SCORE_FILE);
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        throw new RuntimeException('Impossible de créer le dossier data/');
    }

    $fp = fopen(SCORE_FILE, 'c+');
    if ($fp === false) {
        throw new RuntimeException('Impossible d\'ouvrir le fichier de scores');
    }

    try {
        flock($fp, LOCK_EX);

        $data = json_decode((string) stream_get_contents($fp), true);
        $best = is_array($data) && isset($data['best']) && is_int($data['best'])
            ? max(0, $data['best'])
            : 0;

        if ($score > $best) {
            $best = $score;
            ftruncate($fp, 0);
            rewind($fp);
            fwrite($fp, json_encode(['best' => $best]));
            fflush($fp);
        }

        flock($fp, LOCK_UN);
    } finally {
        fclose($fp);
    }

    return $best;
}
