import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

function baca(path: string): string {
    return readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
}

const KOMPONEN = baca('app/components/ui/how-it-works.tsx');
const KARTU = baca('app/components/seller/dashboard-penjual/SellerActionCard.tsx');

test('komponen how-it-works ada di app/components/ui dengan tahapan bernomor', () => {
    assert.match(KOMPONEN, /export const HowItWorks/);
    assert.match(KOMPONEN, /export interface HowItWorksStep/);
    assert.match(KOMPONEN, /absolute left-\[16\.6667%\]/);
    assert.match(KOMPONEN, /grid grid-cols-3/);
    assert.match(KOMPONEN, /md:grid-cols-3/);
    assert.match(KOMPONEN, /bg-primary\/20/);
    assert.match(KOMPONEN, /motion-reduce:transform-none/);
});

test('kartu syarat verifikasi memakai how-it-works dengan tiga syarat bahasa Indonesia', () => {
    assert.match(KARTU, /<HowItWorks/);
    assert.match(KARTU, /Menu disetujui/);
    assert.match(KARTU, /Pesanan selesai/);
    assert.match(KARTU, /Rating ulasan/);
    assert.match(KOMPONEN, /done\?: boolean/);
    assert.match(KARTU, /done: stepDone\[0\]/);
    assert.doesNotMatch(KARTU, /HowItWorksDemo/);
    assert.doesNotMatch(KARTU, /Enter your query|Choose the best offer/);
});
