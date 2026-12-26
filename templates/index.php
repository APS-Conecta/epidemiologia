<?php

declare(strict_types=1);

/**
 * Mount point, which holds aps-common's startup screen until the app replaces it.
 * Everything the page shows comes from src/, and its data arrives through
 * IInitialState rather than through $_ — see PageController::index().
 */
?>
<div id="epidemiologia"><?php print_unescaped(\APS\Common\StartupScreen::html('Epidemiología')); ?></div>
