<?php

declare(strict_types=1);

// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\Epidemiologia\Tests\Unit;

use OCA\Epidemiologia\AppInfo\Application;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use PHPUnit\Framework\TestCase;

/**
 * The page's template with the classes Application::register() makes loadable, as an instance has them: this suite's
 * bootstrap maps no aps-common, so a missing copy or a wrong path fails here and not as an error 500 (#234).
 */
class StartupScreenTest extends TestCase {
	public function testTheMountPointHoldsTheStartupScreenAlone(): void {
		require_once (getenv('NEXTCLOUD_ROOT') ?: '/var/www/html') . '/lib/private/Template/functions.php';
		(new \ReflectionClass(Application::class))->newInstanceWithoutConstructor()
			->register($this->createStub(IRegistrationContext::class));

		ob_start();
		try {
			require dirname(__DIR__, 2) . '/templates/index.php';
		} finally {
			$html = trim((string)ob_get_clean());
		}

		self::assertMatchesRegularExpression('~^<div id="epidemiologia"><div class="aps-startup">.*</div></div>$~s', $html);
		self::assertStringContainsString(
			'<p role="alert">«Epidemiología» no se pudo cargar. Recarga la página y, si sigue igual, avisa al administrador.</p>',
			$html,
		);
	}
}
