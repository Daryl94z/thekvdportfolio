<?php
declare(strict_types=1);

require __DIR__ . '/includes/scores.php';

$best = readBestScore();
?>
<!DOCTYPE html>
<html lang="fr">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="X-UA-Compatible" content="ie=edge">

        <title>FlappyBird</title>

        <link href="style.css" rel="stylesheet">
    </head>

    <body data-best="<?= $best ?>">
        <header>
            <h1>Flappy Bird</h1>
            <div class="scores">
                <div id="bestScore">Meilleur : <?= $best ?></div>
                <div id="currentScore">Score : 0</div>
            </div>
        </header>

        <canvas id="canvas" width="431" height="768"></canvas>

        <script src="script.js"></script>

        <a class="back" href="index.php">Retour</a>
    </body>
</html>
