import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
function baca(path: string): string {
    return readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
}
const SYARAT = baca('lib/verification-requirements.ts');
const PEMERIKSA = baca('lib/server/umkm-verification.ts');
const API = baca('app/api/admin/umkm/[id]/verify/route.ts');
const CHAT_AKSI = baca('app/api/chat/actions/route.ts');
const PANEL = baca('app/components/admin/umkm-detail-view.tsx');
const DASHBOARD = baca('app/components/seller/dashboard-penjual/SellerDashboardView.tsx');
const KARTU = baca('app/components/seller/dashboard-penjual/SellerActionCard.tsx');
const PERFORMA = baca('app/(app)/dashboard/penjual/[storeId]/performa/page.tsx');
const CHAT = baca('app/components/chat/store-chat.tsx');
const TOMBOL = baca('app/components/buyer/detail-product/chat-toko-button.tsx');
const SIDEBAR = baca('app/components/seller/dashboard-penjual/Sidebar.tsx');
test('syarat verifikasi memakai data nyata dan ambang yang jelas', () => {
    assert.match(SYARAT, /VERIFICATION_MIN_PRODUCTS = 5/);
    assert.match(SYARAT, /VERIFICATION_MIN_ORDERS = 5/);
    assert.match(SYARAT, /VERIFICATION_MIN_RATING = 4/);
    assert.match(PEMERIKSA, /verification_status', 'approved'/);
    assert.match(PEMERIKSA, /order_status', 'completed'/);
    assert.match(PEMERIKSA, /reviews/);
    assert.match(PEMERIKSA, /averageRating/);
});
test('verifikasi ditolak bila syarat tidak terpenuhi', () => {
    assert.match(API, /checkUmkmVerificationEligibility/);
    assert.match(API, /eligibility\.eligible/);
    assert.match(API, /status: 409/);
    assert.match(API, /reasons: eligibility\.reasons/);
});
test('super admin hanya memantau, termasuk lewat aksi asisten', () => {
    assert.match(API, /actor\.isSuperAdmin/);
    assert.match(API, /hanya memantau/);
    assert.match(CHAT_AKSI, /verifyUmkm\(req, params\)/);
    assert.match(API, /getAdminActor/);
    assert.match(PANEL, /useAdminMe/);
    assert.match(PANEL, /readOnlyVerification/);
    assert.match(PANEL, /Hanya memantau/);
});
test('badge terverifikasi di dashboard berasal dari data toko, bukan paket', () => {
    assert.match(DASHBOARD, /useSellerStatus/);
    assert.match(DASHBOARD, /isVerified &&/);
    assert.doesNotMatch(DASHBOARD, /plan\.verifiedBadge/);
});
test('performa menampilkan kerja nyata dan progres verifikasi, bukan statistik penjualan', () => {
    assert.match(KARTU, /Yang Perlu Dilakukan/);
    assert.match(KARTU, /Pesanan perlu diproses/);
    assert.match(KARTU, /Menu menunggu verifikasi/);
    assert.match(KARTU, /Menu kehabisan stok/);
    assert.match(KARTU, /Chat belum dibalas/);
    assert.match(KARTU, /Syarat Toko Terverifikasi/);
    assert.match(PERFORMA, /SellerActionCard/);
    assert.match(PERFORMA, /VerificationProgressCard/);
    assert.doesNotMatch(PERFORMA, /SalesActivityChartCard/);
});
test('semua label menu dan tombolmemakai Chat, bukan Chat Toko', () => {
    assert.match(CHAT, />Chat</);
    assert.match(TOMBOL, /\n        Chat\n/);
    assert.match(SIDEBAR, /label: 'Chat'/);
    assert.doesNotMatch(CHAT, /Chat Toko/);
    assert.doesNotMatch(TOMBOL, /Chat Toko/);
    assert.doesNotMatch(SIDEBAR, /Chat Toko/);
});
test('peran chat dibaca dari mode rute, bukan kepemilikan toko', () => {
    const API_CHAT = baca('app/api/store-chat/threads/route.ts');
    assert.match(API_CHAT, /searchParams\.get\('mode'\)/);
    assert.match(API_CHAT, /sellerMode/);
    assert.match(API_CHAT, /query\.eq\('buyer_id', user\.id\)/);
    assert.match(CHAT, /threads\?mode=\$\{mode\}/);
});
test('syarat terpenuhi langsung memverifikasi toko otomatis tanpa admin', () => {
    const RUTE = baca('app/api/seller/verification/route.ts');
    const KLIEN = baca('lib/seller-verification.ts');
    assert.match(PEMERIKSA, /autoVerifyUmkmIfEligible/);
    assert.match(PEMERIKSA, /update\(\{ is_verified: true \}\)/);
    assert.match(RUTE, /autoVerifyUmkmIfEligible/);
    assert.match(RUTE, /eq\('user_id', user\.id\)/);
    assert.match(KLIEN, /requestSellerAutoVerification/);
    assert.match(KARTU, /requestSellerAutoVerification/);
    assert.match(KARTU, /Toko Anda sudah terverifikasi/);
});
