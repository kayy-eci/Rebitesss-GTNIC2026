import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATEGORIES } from '../lib/categories.ts';

function readProjectFile(relativePath: string): string {
    return readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
}

const HERO = readProjectFile('app/components/landing/HeroSection.tsx');
const STACK = readProjectFile('app/components/landing/HeroStack.tsx');
const CATEGORY_PAGE = readProjectFile('app/(app)/makanan/[category]/page.tsx');
const FOOD_CARD = readProjectFile('app/components/shared/FoodCard.tsx');
const DISCOVERY = readProjectFile('app/components/landing/FoodDiscoverySection.tsx');
const ROBOTS = readProjectFile('app/robots.ts');
const SITEMAP = readProjectFile('app/sitemap.ts');
const PRELOADER = readProjectFile('app/components/landing/preloader.tsx');

test('judul hero menyebut makanan surplus dan tidak lagi berganti-ganti kata', () => {
    assert.match(HERO, /Temukan Makanan Surplus/);
    assert.match(HERO, /Hemat dan Nikmat/);
    assert.doesNotMatch(HERO, /FOOD_WORDS/);
    assert.doesNotMatch(HERO, /AnimatedFoodText/);
    assert.doesNotMatch(HERO, /MINUMAN\./);
});

test('penjaga bisa gagal: kata lama terdeteksi saat kembali ke hero lama', () => {
    const rusak = `${HERO}\nconst FOOD_WORDS = ['MAKANAN.', 'MINUMAN.'];`;
    assert.notEqual(rusak, HERO);
    assert.match(rusak, /MINUMAN\./);
});

test('hero hanya di-pin pada layar lebar', () => {
    assert.match(STACK, /gsap\.matchMedia/);
    assert.match(STACK, /\(min-width: 1024px\)/);
    assert.match(STACK, /prefers-reduced-motion: no-preference/);
    assert.doesNotMatch(STACK, /window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
});

test('halaman kategori dapat dibuka tanpa memaksa login', () => {
    assert.doesNotMatch(CATEGORY_PAGE, /RequireAuth/);
    assert.match(CATEGORY_PAGE, /<CategoryView /);
});

test('kartu produk membuka pratinjau publik untuk tamu', () => {
    assert.match(FOOD_CARD, /\/preview\/product\?id=/);
    assert.doesNotMatch(FOOD_CARD, /Silakan login terlebih dahulu/);
    assert.match(FOOD_CARD, /\/auth\/login\?redirect=/);
});

test('kartu dan kategori di seksi penemuan tidak mengarah ke halaman login', () => {
    assert.doesNotMatch(DISCOVERY, /href="\/auth\/login"/);
    assert.match(DISCOVERY, /\/preview\/product\?id=/);
    assert.doesNotMatch(DISCOVERY, /\/makanan\/\$\{category\.id\}/);
});

test('robots mengizinkan katalog publik dan menolak area privat', () => {
    assert.match(ROBOTS, /userAgent: '\*'/);
    assert.match(ROBOTS, /allow: '\/'/);
    assert.match(ROBOTS, /rebitess\.netlify\.app/);
    assert.match(ROBOTS, /\$\{SITE_URL\}\/sitemap\.xml/);
    for (const path of ['/api/', '/auth/', '/dashboard/', '/home']) {
        assert.ok(ROBOTS.includes(path), `robots harus menolak ${path}`);
    }
});

test('sitemap memuat halaman publik dan seluruh kategori yang tersedia', () => {
    assert.match(SITEMAP, /rebitess\.netlify\.app/);
    for (const path of ['/', '/fitur', '/tentang-kami', '/dampak', '/blog', '/hubungi-kami', '/privacy']) {
        assert.ok(SITEMAP.includes(path), `sitemap harus memuat ${path}`);
    }
    assert.match(SITEMAP, /CATEGORIES\.map/);
    assert.match(SITEMAP, /\/makanan\/\$\{category\.id\}/);
    assert.equal(CATEGORIES.length, 8);
});

test('berkas metadata route benar-benar ada di pohon', () => {
    assert.equal(existsSync(fileURLToPath(new URL('../app/robots.ts', import.meta.url))), true);
    assert.equal(existsSync(fileURLToPath(new URL('../app/sitemap.ts', import.meta.url))), true);
});
test('preloader mempertahankan latar hijau yang naik ke atas secara halus', () => {
    assert.match(PRELOADER, /const PROGRESS_MS = 900/);
    assert.match(PRELOADER, /const EXIT_MS = 650/);
    assert.match(PRELOADER, /bg-primary/);
    assert.match(PRELOADER, /initial=\{\{ transform: 'translateY\(0vh\) scale\(1\)' \}\}/);
    assert.match(PRELOADER, /animate=\{\{ transform: 'translateY\(0vh\) scale\(1\)' \}\}/);
    assert.match(PRELOADER, /exit=\{\{ transform: 'translateY\(-160vh\) scale\(0\.5\)' \}\}/);
    assert.match(PRELOADER, /ease: EASE_MOVE/);
    assert.match(PRELOADER, /translateY\(110%\)/);
    assert.match(PRELOADER, /useReducedMotion/);
    assert.doesNotMatch(PRELOADER, /body\.style\.overflow/);
    assert.doesNotMatch(PRELOADER, /animate-spin/);
});
