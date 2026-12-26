# Epidemiología

Información epidemiológica que publican el MINSAL, el ISP y la OPS/OMS — app Nextcloud 34 para el personal del CESFAM.

[![Estado de CI](https://github.com/APS-Conecta/epidemiologia/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/APS-Conecta/epidemiologia/actions/workflows/ci.yml)
[![Última versión](https://img.shields.io/github/v/release/APS-Conecta/epidemiologia)](https://github.com/APS-Conecta/epidemiologia/releases/latest)
[![Licencia AGPL-3.0-or-later](https://img.shields.io/badge/licencia-AGPL--3.0--or--later-blue)](LICENSE)

![Captura de pantalla de Epidemiología](https://aps-conecta.github.io/documentation/_images/epidemiologia.png)

## Qué hace

- **Inicio** muestra lo más nuevo: la última alerta vigente del MINSAL, lo último del ISP y de la OPS/OMS por fecha, y los informes de Circulación de Virus Respiratorios más recientes.
- **Alertas** reúne en una lista las del MINSAL, del ISP (medicamentos, farmacovigilancia y cosméticos) y de la OPS/OMS, de la más nueva a la más antigua, con filtros por institución, texto, año, mes y tipo.
- **Vigilancia** ofrece los informes del ISP por semana epidemiológica e incrusta el Tablero ETI e IRAG del MINSAL.
- El pie del menú abre EPIVIGILA, sin incrustarlo, y dice cuándo se leyó cada institución o si está sin contacto.
- Sus dos tablas guardan solo metadatos que publican sus fuentes, y su almacenamiento propio, el PDF de los informes de Circulación de Virus Respiratorios que descarga; no toca datos de pacientes.
- Un sondeo diario notifica a los grupos de `notify_groups` (por omisión, `admin`) cuando una fuente lleva 2, 7 o 30 días seguidos sin poder leerse.
- Ofrece a otras aplicaciones una ruta OCS de solo lectura, `GET /ocs/v2.php/apps/epidemiologia/api/v1/sources`, cuyo contrato es `openapi.json`.

## Estructura

```text
.github/                flujos de CI y de publicación de versiones
.githooks/              hook local que bloquea archivos secretos en un commit
appinfo/                manifiesto de la aplicación (info.xml) y rutas
certs/                  certificado intermedio que falta en la cadena del ISP, y cómo reemplazarlo
docs/                   decisiones (ADR), modelo de amenazas y guías para agentes
img/                    íconos de la aplicación
lib/                    servidor en PHP: fuentes, sondeo, trabajos en segundo plano, notificaciones, búsqueda y ruta OCS
scripts/                pruebas en el contenedor, generador de openapi.json, y smoke.sh y layout.sh, que se ejecutan a mano contra una instancia
src/                    interfaz en Vue, con la copia de aps-common en src/aps/
templates/              plantilla PHP de la página
tests/                  pruebas unitarias y de integración de PHP, y pruebas de JavaScript
vendor/                 copia de PHP de aps-common, en vendor/aps/common/src/
AGENTS.md               reglas del repositorio para agentes de IA, en inglés
CHANGELOG.md            registro de cambios, en inglés
CONTEXT.md              vocabulario del dominio, en inglés
Makefile                revisión del estilo de código y copias de aps-common
NOVEDADES.md            novedades de cada versión, en español
THIRD-PARTY-NOTICES.md  avisos de los componentes de terceros
openapi.json            contrato de la ruta OCS, generado desde el controlador
```

## Requisitos

- Nextcloud 34 o 35 y PHP 8.2 a 8.5 con la extensión `intl`; los declara `appinfo/info.xml`.
- Para instalar a mano: `curl`, `signify-openbsd` (en otras distribuciones, `signify`), `sha256sum` y `tar`.
- Para desarrollar: Git, GNU Make, Docker y Node.js 24 y npm 11, desde la 11.3 (`engines` de `package.json`, que también lee `.github/workflows/ci.yml`). Las herramientas de estilo de PHP y de shell corren en las imágenes que fija el `Makefile`, y las pruebas de PHP, en la imagen `nextcloud:34-apache`, como en CI.

## Instalación

**En la suite:** [gestion-aio](https://github.com/APS-Conecta/gestion-aio) instala Epidemiología entre sus aplicaciones por defecto, desde la versión firmada más reciente que admite su Nextcloud.

**En un Nextcloud 34 existente**, desde la última versión firmada:

```bash
base=https://github.com/APS-Conecta/epidemiologia/releases/latest/download
curl -fsSL -O "$base/epidemiologia.tar.gz" -O "$base/info.xml" -O "$base/SHA256SUMS" -O "$base/SHA256SUMS.minisig"
curl -fsSL -O https://raw.githubusercontent.com/APS-Conecta/gestion-aio/main/aps/provisionador/apps.pub
signify-openbsd -V -p apps.pub -m SHA256SUMS -x SHA256SUMS.minisig
sha256sum -c SHA256SUMS
nc=/var/www/nextcloud    # la carpeta de Nextcloud
sudo tar -xzf epidemiologia.tar.gz -C "$nc/apps"
sudo chown -R www-data:www-data "$nc/apps/epidemiologia"
sudo -u www-data php "$nc/occ" app:enable epidemiologia
sudo -u www-data php "$nc/occ" background-job:list | grep -E 'ProbeJob|RefreshJob|WarmJob'    # tres filas
```

## Inicio rápido de desarrollo

1. Clonar este repositorio y `aps-common` en la misma carpeta: `git clone https://github.com/APS-Conecta/epidemiologia.git` y `git clone --depth 1 https://github.com/APS-Conecta/aps-common.git`.
2. Entrar en el clon y activar el hook que bloquea archivos secretos: `cd epidemiologia && git config core.hooksPath .githooks`.
3. Comprobar que las copias de `aps-common` en `src/aps/` y `vendor/aps/common/src/` están al día: `make aps-drift`.
4. Instalar las dependencias de JavaScript: `npm ci`.
5. Revisar el estilo de código de PHP, JavaScript, Vue y shell: `make style`.
6. Ejecutar las pruebas del frontend: `npm test`.
7. Compilar el frontend en `js/` y `css/`: `npm run build`.
8. Descargar PHPUnit 11: `curl -sSLf --create-dirs -o tools/phpunit.phar https://phar.phpunit.de/phpunit-11.phar`.
9. Ejecutar las pruebas unitarias de PHP en la imagen de Nextcloud 34: `docker run --rm --entrypoint "" -e NEXTCLOUD_ROOT=/usr/src/nextcloud -v "$PWD":/app -w /app nextcloud:34-apache php tools/phpunit.phar`.

## Publicación de versiones

1. Fijar la versión nueva, por ejemplo `0.13.0`, en `appinfo/info.xml` y en `package.json`:

   ```bash
   sed -i 's|<version>[^<]*</version>|<version>0.13.0</version>|' appinfo/info.xml
   npm version 0.13.0 --no-git-tag-version
   ```

2. Regenerar `openapi.json`, que toma la versión de `info.xml`, en el contenedor de Nextcloud que sirve el clon (`EPI_CONTAINER`, por omisión `aps-conecta-nextcloud`): `scripts/openapi.sh`. Si no tienes uno, [«Levantar una instancia»](https://aps-conecta.github.io/documentation/desarrollo/epidemiologia.html#levantar-una-instancia) explica cómo crearlo.
3. Pasar las entradas de `[Unreleased]` de `CHANGELOG.md` y las notas de `changelog.d/`, que se borran, a una sección `[0.13.0]` con la fecha, escribir en `NOVEDADES.md` la sección `## 0.13.0 - AAAA-MM-DD` con lo que nota una persona (sin ella, `release.yml` falla), y fusionar el cambio en `main` por pull request.
4. Crear y subir la etiqueta:

   ```bash
   git tag v0.13.0
   git push origin v0.13.0
   ```

5. Aprobar la ejecución que espera en el entorno `release`. El flujo compartido que llama `.github/workflows/release.yml` comprueba que la etiqueta sea `v` más la versión de `info.xml` y que las copias de `aps-common` sean iguales a `aps-common`, firma `SHA256SUMS` y publica `epidemiologia.tar.gz`, `info.xml`, `SHA256SUMS` y `SHA256SUMS.minisig`.

## Documentación

- [Guía de uso](https://aps-conecta.github.io/documentation/usuario/epidemiologia.html): las vistas, la lectura de Inicio y los filtros.
- [Referencia para desarrollo](https://aps-conecta.github.io/documentation/desarrollo/epidemiologia.html): el diseño en breve, y cómo preparar el entorno, cambiar, probar, publicar y corregir una falla.
- [Novedades](https://aps-conecta.github.io/documentation/proyecto/novedades/epidemiologia.html): los cambios que ve quien usa o administra la aplicación.

## Licencia

AGPL-3.0-or-later ([`LICENSE`](LICENSE)); los avisos de la organización están en el [aviso legal](https://aps-conecta.github.io/documentation/aviso.html). Los datos que muestra la aplicación son del MINSAL, del ISP y de la OPS/OMS.
