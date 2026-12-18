import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

function readProjectFile(relativePath: string): string {
    return readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
}
function pngSize(relativePath: string): { width: number; height: number } {
    const buffer = readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)));
    assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${relativePath} harus berkas PNG`);
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}
function assertWebp(relativePath: string): void {
    const buffer = readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)));
    assert.equal(buffer.subarray(0, 4).toString('ascii'), 'RIFF', `${relativePath} harus WebP (RIFF)`);
    assert.equal(buffer.subarray(8, 12).toString('ascii'), 'WEBP', `${relativePath} harus WebP`);
}

const MANIFEST = readProjectFile('app/manifest.ts');
const SERVICE_WORKER = readProjectFile('app/sw.ts');
const NEXT_CONFIG = readProjectFile('next.config.mjs');
const LAYOUT = readProjectFile('app/layout.tsx');
const GITIGNORE = readProjectFile('.gitignore');
const INSTALL_HOOK = readProjectFile('hooks/use-install-prompt.ts');
const PACKAGE = JSON.parse(readProjectFile('package.json')) as {
    dependencies: Record<string, string>;
};

test('manifest PWA lengkap dan ikon berukuran benar', () => {
    assert.match(MANIFEST, /display: "standalone"/);
    assert.match(MANIFEST, /start_url: "\/home"/);
    assert.match(MANIFEST, /theme_color: "#247A4E"/);
    assert.match(MANIFEST, /purpose: "maskable"/);
    assert.match(MANIFEST, /type: "image\/webp"/);
    assertWebp('public/icons/icon-192.webp');
    assertWebp('public/icons/icon-512.webp');
    assertWebp('public/icons/icon-maskable-512.webp');
    assert.deepEqual(pngSize('public/icon.png'), { width: 192, height: 192 });
    assert.deepEqual(pngSize('public/icons/apple-touch-icon.png'), { width: 180, height: 180 });
});

test('service worker Serwist tidak menyimpan respons API akun', () => {
    assert.match(SERVICE_WORKER, /precacheEntries: self\.__SW_MANIFEST/);
    assert.match(SERVICE_WORKER, /pathname\.startsWith\("\/api\/"\)/);
    assert.match(SERVICE_WORKER, /new NetworkOnly\(\)/);
    assert.match(SERVICE_WORKER, /serwist\.addEventListeners\(\)/);
});

test('Next memakai plugin Serwist dan layout mendaftarkan manifest', () => {
    assert.match(NEXT_CONFIG, /withSerwistInit/);
    assert.match(NEXT_CONFIG, /swSrc: "app\/sw\.ts"/);
    assert.match(NEXT_CONFIG, /swDest: "public\/sw\.js"/);
    assert.match(LAYOUT, /manifest: '\/manifest\.webmanifest'/);
    assert.match(LAYOUT, /appleWebApp/);
    assert.match(LAYOUT, /themeColor: '#247A4E'/);
});

test('tombol Instal memakai event pemasangan bawaan browser', () => {
    assert.match(INSTALL_HOOK, /beforeinstallprompt/);
    assert.match(INSTALL_HOOK, /deferred\.prompt\(\)/);
    assert.match(INSTALL_HOOK, /appinstalled/);
    assert.match(INSTALL_HOOK, /canInstall/);
});

test('dependensi PWA terpasang dan service worker hasil build tidak di-commit', () => {
    assert.ok(PACKAGE.dependencies['@serwist/next']);
    assert.ok(PACKAGE.dependencies.serwist);
    assert.match(GITIGNORE, /\/public\/sw\.js/);
    assert.ok(existsSync(fileURLToPath(new URL('../public/icons/icon-192.webp', import.meta.url))));
});

test('tombol hero landing selalu menawarkan Instal Aplikasi', () => {
    const HERO = readProjectFile('app/components/landing/HeroSection.tsx');
    assert.match(HERO, /useInstallPrompt/);
    assert.match(HERO, /Instal Aplikasi/);
    assert.match(HERO, /void handleInstall\(\)/);
    assert.doesNotMatch(HERO, /href="\/home"/);
    assert.match(HERO, /Temukan Makanan Surplus/);
});

test('event beforeinstallprompt ditangkap sebelum hydration', () => {
    assert.match(LAYOUT, /__rebitesInstallPrompt/);
    assert.match(INSTALL_HOOK, /__rebitesInstallPrompt/);
});

test('header keamanan terpasang dan versi Next tidak dibocorkan', () => {
    assert.match(NEXT_CONFIG, /poweredByHeader: false/);
    for (const header of [
        'X-Content-Type-Options',
        'X-Frame-Options',
        'Referrer-Policy',
        'Permissions-Policy',
        'Strict-Transport-Security',
        'Cross-Origin-Opener-Policy',
    ]) {
        assert.match(NEXT_CONFIG, new RegExp(header));
    }
    assert.match(NEXT_CONFIG, /source: "\/\(\.\*\)"/);
});
