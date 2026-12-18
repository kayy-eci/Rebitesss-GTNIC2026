import type { SupabaseClient } from '@supabase/supabase-js';
import { VERIFICATION_MIN_ORDERS, VERIFICATION_MIN_PRODUCTS, VERIFICATION_MIN_RATING, } from '@/lib/verification-requirements';
export interface VerificationEligibility {
    eligible: boolean;
    approvedProducts: number;
    completedOrders: number;
    averageRating: number | null;
    reviewCount: number;
    reasons: string[];
}
export interface AutoVerificationResult {
    isVerified: boolean;
    justVerified: boolean;
    eligibility: VerificationEligibility;
}

/**
 * Verifikasi otomatis: begitu semua syarat terpenuhi, toko langsung
 * ditandai terverifikasi tanpa perlu tindakan admin.
 */
export async function autoVerifyUmkmIfEligible(
    db: SupabaseClient,
    umkmId: string
): Promise<AutoVerificationResult> {
    const { data: current } = await db
        .from('umkm_profiles')
        .select('is_verified')
        .eq('id', umkmId)
        .maybeSingle();
    const alreadyVerified = (current as { is_verified?: boolean } | null)?.is_verified === true;
    const eligibility = await checkUmkmVerificationEligibility(db, umkmId);
    if (alreadyVerified || !eligibility.eligible) {
        return { isVerified: alreadyVerified, justVerified: false, eligibility };
    }
    const { data: updated } = await db
        .from('umkm_profiles')
        .update({ is_verified: true })
        .eq('id', umkmId)
        .eq('is_verified', false)
        .select('is_verified')
        .maybeSingle();
    const isVerified = (updated as { is_verified?: boolean } | null)?.is_verified === true;
    return { isVerified: isVerified || alreadyVerified, justVerified: isVerified, eligibility };
}

export async function checkUmkmVerificationEligibility(
    db: SupabaseClient,
    umkmId: string
): Promise<VerificationEligibility> {
    const [productsRes, ordersRes, reviewsRes] = await Promise.all([
        db
            .from('products')
            .select('id', { count: 'exact', head: true })
            .eq('umkm_id', umkmId)
            .eq('verification_status', 'approved')
            .is('deleted_at', null),
        db
            .from('orders')
            .select('id', { count: 'exact', head: true })
            .eq('umkm_id', umkmId)
            .eq('order_status', 'completed'),
        db
            .from('reviews')
            .select('rating')
            .eq('umkm_id', umkmId),
    ]);
    const approvedProducts = productsRes.count ?? 0;
    const completedOrders = ordersRes.count ?? 0;
    const ratings = ((reviewsRes.data ?? []) as Array<{ rating: number | null }>)
        .map((row) => Number(row.rating ?? 0))
        .filter((value) => value >= 1 && value <= 5);
    const reviewCount = ratings.length;
    const averageRating = reviewCount > 0
        ? Math.round((ratings.reduce((sum, value) => sum + value, 0) / reviewCount) * 10) / 10
        : null;
    const reasons: string[] = [];
    if (approvedProducts < VERIFICATION_MIN_PRODUCTS) {
        reasons.push(`Minimal ${VERIFICATION_MIN_PRODUCTS} menu disetujui (saat ini ${approvedProducts}).`);
    }
    if (completedOrders <= VERIFICATION_MIN_ORDERS) {
        reasons.push(`Harus lebih dari ${VERIFICATION_MIN_ORDERS} pesanan selesai (saat ini ${completedOrders}).`);
    }
    if (reviewCount === 0 || averageRating === null || averageRating < VERIFICATION_MIN_RATING) {
        reasons.push(`Butuh ulasan dengan rata-rata minimal ${VERIFICATION_MIN_RATING} (saat ini ${averageRating === null ? 'belum ada ulasan' : averageRating}).`);
    }
    return {
        eligible: reasons.length === 0,
        approvedProducts,
        completedOrders,
        averageRating,
        reviewCount,
        reasons,
    };
}
