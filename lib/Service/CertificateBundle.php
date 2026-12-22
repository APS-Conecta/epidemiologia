<?php

declare(strict_types=1);

// SPDX-FileCopyrightText: 2026 Daniel Espinoza Charrier
// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\Epidemiologia\Service;

use OCP\AppFramework\Services\IAppConfig;
use OCP\Http\Client\IClient;
use OCP\Http\Client\IResponse;
use OCP\ICertificateManager;
use OCP\ITempManager;
use Throwable;

/**
 * The CA bundle this app's ISP requests verify against.
 *
 * `www.ispch.gob.cl` sends only its leaf certificate. A browser recovers by
 * chasing the AIA extension; PHP, curl and Guzzle do not, so the chain cannot be
 * built and every request dies `cURL error 60` — reported, until now, as a
 * generic outage. Importing the intermediate by hand fixes one instance and
 * pins one issuer; the publisher rotates on its own schedule (2026-09-15,
 * 2026-11-12). Carrying the intermediate here is what makes a fresh install on
 * ANY machine work with no provisioning step, and get() replaces it when the
 * publisher rotates (ADR-0018).
 *
 * This is NOT a way around verification. A certificate placed in a CAfile is
 * trusted by OpenSSL as an additional anchor, not merely as chain-completion
 * material — the merged bundle keeps every anchor the instance already trusts
 * and adds this one, so it is trusted as an additional anchor for these two
 * requests specifically, and verification still runs. `verify => false`
 * remains forbidden.
 */
class CertificateBundle {
	private const SHIPPED = __DIR__ . '/../../certs/gsgccr46alphasslca2025.crt';
	private const HOST = 'www.ispch.gob.cl';
	/** An intermediate is under 2 KB. */
	private const MAX_BYTES = 65536;
	/** App config: the intermediate renew() fetched, PEM. Survives app updates, unlike the temp dir. */
	private const RENEWED = 'isp_intermediate';
	/** App config: the last ISP request failed verification, renewal included. */
	private const UNVERIFIED = 'isp_unverified';

	public function __construct(
		private ICertificateManager $certificates,
		private ITempManager $temp,
		private IAppConfig $config,
	) {
	}

	/**
	 * A GET, verified against path(). When the ISP's certificate fails
	 * verification, the intermediate is renewed and the request repeated once
	 * (ADR-0018). Another host's certificate is not the ISP's to renew: an
	 * informe's document address is whatever the feed names.
	 *
	 * @param array<string, mixed> $options
	 */
	public function get(IClient $client, string $url, array $options): IResponse {
		if (parse_url($url, PHP_URL_HOST) !== self::HOST) {
			return $this->verified($client, $url, $options);
		}

		try {
			try {
				$response = $this->verified($client, $url, $options);
			} catch (Throwable $e) {
				if (!self::isUnverified($e) || !$this->renew($client)) {
					throw $e;
				}
				$response = $this->verified($client, $url, $options);
			}
			$this->config->setAppValueBool(self::UNVERIFIED, false);

			return $response;
		} catch (Throwable $e) {
			$this->config->setAppValueBool(self::UNVERIFIED, self::isUnverified($e));

			throw $e;
		}
	}

	/** Whether the ISP's certificate is what stops its fuentes from being read. */
	public function unverified(): bool {
		return $this->config->getAppValueBool(self::UNVERIFIED);
	}

	/** @param array<string, mixed> $options */
	private function verified(IClient $client, string $url, array $options): IResponse {
		return $client->get($url, ['verify' => $this->path()] + $options);
	}

	private static function isUnverified(Throwable $e): bool {
		return str_contains($e->getMessage(), 'cURL error 60:');
	}

	/** Fetch the intermediate the live leaf names and keep it, only if it is a CA the instance's own roots vouch for. */
	public function renew(IClient $client): bool {
		$access = @openssl_x509_parse($this->leaf() ?? '')['extensions']['authorityInfoAccess'] ?? '';
		if (preg_match('/CA Issuers - URI:(\S+)/', $access, $found) !== 1) {
			return false;
		}

		try {
			$body = (string)$client->get($found[1], [
				'timeout' => 15,
				// Bounded on the wire and never inflated: nobody has vouched for this address yet.
				'headers' => ['Accept-Encoding' => 'identity'],
				'decode_content' => false,
				'progress' => static function (int $total, int $received): void {
					if ($received > self::MAX_BYTES) {
						throw new \RuntimeException('Too large for a certificate');
					}
				},
			])->getBody();
		} catch (Throwable) {
			return false;
		}

		$pem = str_contains($body, 'BEGIN CERTIFICATE')
			? $body
			: "-----BEGIN CERTIFICATE-----\n" . chunk_split(base64_encode($body), 64, "\n") . "-----END CERTIFICATE-----\n";
		$certificate = @openssl_x509_read($pem);
		if ($certificate === false
			|| !str_contains(openssl_x509_parse($certificate)['extensions']['basicConstraints'] ?? '', 'CA:TRUE')
			|| openssl_x509_checkpurpose($certificate, X509_PURPOSE_ANY, [$this->certificates->getAbsoluteBundlePath()]) !== true
			|| !openssl_x509_export($certificate, $renewed)) {
			return false;
		}
		$this->config->setAppValueString(self::RENEWED, $renewed);

		return true;
	}

	/**
	 * The ISP's live leaf, read unverified only for the address of its issuer:
	 * no data is requested over this connection.
	 *
	 * shortcut: connects directly, so an install behind a proxy cannot renew; go through the proxy when one needs it.
	 */
	protected function leaf(): ?\OpenSSLCertificate {
		$context = stream_context_create(['ssl' => ['capture_peer_cert' => true, 'verify_peer' => false, 'verify_peer_name' => false]]);
		$socket = @stream_socket_client('ssl://' . self::HOST . ':443', $errno, $error, 15, STREAM_CLIENT_CONNECT, $context);

		return $socket === false ? null : stream_context_get_params($socket)['options']['ssl']['peer_certificate'];
	}

	/**
	 * Absolute path to a bundle of the instance's anchors plus the shipped
	 * intermediate and the renewed one, if any. Named after the exact bytes that went into it, so a stale or
	 * foreign file at the same path is structurally impossible — it would simply
	 * be a miss, never something read and mistaken for fresh.
	 *
	 * Both the anchor bundle's location and the scratch directory come from the
	 * instance, never from a constant: hard-coding either is what makes an app
	 * work on one machine and not the next.
	 *
	 * Degrades to the instance bundle rather than throwing. A hardened deployment
	 * with no writable scratch directory, or a merge that cannot be written for
	 * any other reason, then produces exactly today's behaviour — the ISP fails
	 * its TLS handshake and the fuente degrades — instead of a fatal inside a
	 * page render, which is a worse outcome than the problem being fixed.
	 */
	public function path(): string {
		$instance = $this->certificates->getAbsoluteBundlePath();

		try {
			$base = rtrim($this->temp->getTempBaseDir(), '/');
		} catch (\Throwable $e) {
			// getTempBaseDir() is documented to throw UnexpectedValueException when a
			// hardened deployment has no writable candidate directory at all — the
			// lookup itself can fail, not only the write. Same degrade as below.
			return $instance;
		}

		$instanceStat = @stat($instance);
		$shipped = @file_get_contents(self::SHIPPED);
		if ($instanceStat === false || $shipped === false) {
			return $instance;
		}
		$shipped .= $this->config->getAppValueString(self::RENEWED);

		// Which user is asking. `posix_geteuid()` or nothing: the old fallback,
		// getmyuid(), reports the owner of THIS FILE rather than of the process, and
		// this file is root-owned in a normal checkout — so on an instance without
		// ext-posix the ownership check below compared root against root and trusted
		// exactly the squatted file it exists to reject. A value no real owner can
		// ever hold makes that check fail closed instead: the file is simply rebuilt.
		$euid = function_exists('posix_geteuid') ? posix_geteuid() : -1;

		// Identity, not a constant filename: the instance bundle's own PATH (not
		// only its mtime — getAbsoluteBundlePath() switches between two different
		// files depending on whether any CA is imported, and an admin removing
		// their last imported CA flips it to the packaged default, whose mtime is
		// its release date and can be OLDER than an existing merge; an mtime-only
		// check would never rebuild, and the removed CA would stay trusted
		// forever), its mtime and size, the intermediates' bytes, and the euid of the
		// process that would write it. Different inputs can never collide on a
		// filename, so two instances sharing a host, or an instance whose trust
		// anchors changed, can never be confused with each other's cache.
		//
		// The euid is in there because ownership is checked but not repairable: a
		// root-run `occ` command arriving first writes the merge root-owned, after
		// which www-data can neither trust it (wrong owner) nor overwrite it (no
		// write permission, and a sticky temp directory forbids unlinking someone
		// else's file). Without the euid that is permanent — both ISP fuentes degrade
		// forever behind a filename nobody can guess. With it, each user gets its own
		// cache file and each one self-heals.
		$identity = hash('sha256', $instance . '|' . $instanceStat['mtime'] . '|' . $instanceStat['size'] . '|' . $shipped . '|' . $euid);
		$merged = $base . '/epidemiologia-isp-ca-bundle-' . $identity . '.pem';

		// The right identity is still not proof this process wrote the file: it may
		// have been left by someone else. Measured in production — a root-owned
		// leftover at this app's (then-constant) filename that the web server's
		// user could neither read past nor repair, so ISP requests silently
		// verified against a stray fixture instead of the instance's real anchors.
		// A file this process does not own is treated as though it does not exist.
		if (is_file($merged) && @fileowner($merged) === $euid) {
			return $merged;
		}

		$anchors = @file_get_contents($instance);
		if ($anchors === false) {
			return $instance;
		}

		// Written beside the destination and renamed onto it, never straight to it.
		// rename() within one directory is atomic, so the identity path only ever
		// holds a whole bundle: a reader arriving mid-rebuild sees the previous file
		// or the new one, and the check above can go on treating "the file is there
		// and mine" as "the file is good".
		//
		// Straight to $merged was the one failure mode here that did not heal. A
		// truncated write left a partial CA file at a correct identity name with a
		// correct owner, and the byte count below only steers THIS call to the
		// instance bundle — the file stayed, so every later call took the early
		// return above and trusted it, and nothing ever rebuilt it. Both ISP fuentes
		// then fail `cURL error 60` until the identity changes on its own.
		//
		// The pid suffix is what LOCK_EX was reaching for and could not deliver:
		// file_put_contents() truncates at open, BEFORE the lock is taken, and no
		// reader takes one — so two SAPIs arriving together could expose an empty
		// file to curl. Separate scratch names cannot collide, and the loser of a
		// rename race simply overwrites with identical bytes.
		//
		// Success is still the WHOLE payload landing, not merely "not false": the
		// byte count is what file_put_contents() documents itself to return. A short
		// write now costs a scratch file that is unlinked, and nothing is published.
		$payload = $anchors . "\n" . $shipped;
		$scratch = $merged . '.' . getmypid();
		$written = @file_put_contents($scratch, $payload);
		if ($written !== strlen($payload) || !@rename($scratch, $merged)) {
			@unlink($scratch);

			return $instance;
		}

		return $merged;
	}
}
