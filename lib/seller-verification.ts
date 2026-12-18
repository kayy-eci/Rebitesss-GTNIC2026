'use client';
import { fetchWithAuth } from './auth-token';
export interface SellerVerificationResult {
    isVerified: boolean;
    justVerified: boolean;
}
/**
 * Meminta server memeriksa syarat toko dan memverifikasi otomatis bila
 * semuanya terpenuhi. Mengembalikan null bila pemeriksaan tidak bisa dilakukan.
 */
export async function requestSellerAutoVerification(): Promise<SellerVerificationResult | null> {
    try {
        const res = await fetchWithAuth('/api/seller/verification', {
            method: 'POST',
            cache: 'no-store',
        });
        if (!res.ok)
            return null;
        const json = (await res.json().catch(() => null)) as {
            isVerified?: unknown;
            justVerified?: unknown;
        } | null;
        if (!json || typeof json.isVerified !== 'boolean')
            return null;
        return { isVerified: json.isVerified, justVerified: json.justVerified === true };
    }
    catch {
        return null;
    }
}
