<?php
declare(strict_types=1);

require __DIR__ . '/../includes/scores.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const MAX_SCORE = 1000000;

try {
    switch ($_SERVER['REQUEST_METHOD'] ?? 'GET') {
        case 'GET':
            echo json_encode(['best' => readBestScore()]);
            break;

        case 'POST':
            $body = json_decode((string) file_get_contents('php://input'), true);
            $score = is_array($body) ? ($body['score'] ?? null) : null;

            if (!is_int($score) || $score < 0 || $score > MAX_SCORE) {
                http_response_code(400);
                echo json_encode(['error' => 'Score invalide']);
                break;
            }

            echo json_encode(['best' => saveBestScore($score)]);
            break;

        default:
            http_response_code(405);
            header('Allow: GET, POST');
            echo json_encode(['error' => 'Méthode non autorisée']);
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur serveur']);
}
