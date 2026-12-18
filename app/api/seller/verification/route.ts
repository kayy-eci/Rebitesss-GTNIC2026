import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient, getUserFromBearer, isSupabaseUnavailable, upstreamUnavailableResponse, } from '@/lib/server/supabase';
import { autoVerifyUmkmIfEligible } from '@/lib/server/umkm-verification';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/**
 * Memeriksa syarat verifikasi milik toko penjual yang sedang login dan
 * menandainya terverifikasi otomatis begitu semua syarat terpenuhi.
 * Toko selalu dicari dari user pemilik sesi, bukan dari input klien.
 */
export async function POST(req: NextRequest) {
    try {
        const authHeader = req.headers.get('authorization');
        const user = await getUserFromBearer(authHeader);
        if (!user) {
            return NextResponse.json({ error: 'Sesi berakhir. Silakan masuk kembali.' }, { status: 401 });
        }
        const service = createServiceClient(10000);
        const { data: store, error: storeError } = await service
            .from('umkm_profiles')
            .select('id, is_verified')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
        if (storeError) {
            console.error('[seller/verification] store error', storeError.message);
            return NextResponse.json({ error: 'Gagal memuat data toko.' }, { status: 500 });
        }
        const storeId = (store as { id?: string } | null)?.id;
        if (!storeId) {
            return NextResponse.json({ error: 'Akun ini belum memiliki toko.' }, { status: 404 });
        }
        const result = await autoVerifyUmkmIfEligible(service, storeId);
        return NextResponse.json({
            isVerified: result.isVerified,
            justVerified: result.justVerified,
            eligibility: result.eligibility,
        });
    }
    catch (err) {
        if (isSupabaseUnavailable(err))
            return upstreamUnavailableResponse();
        console.error('[seller/verification] unexpected', err);
        return NextResponse.json({ error: 'Gagal memeriksa verifikasi toko.' }, { status: 500 });
    }
}
