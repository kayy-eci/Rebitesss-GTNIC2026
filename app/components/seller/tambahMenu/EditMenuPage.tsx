'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Crown, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/app/components/ui/dialog';
import { SellerShell } from '@/app/components/seller/dashboard-penjual/SellerShell';
import { FlashSalePanel } from '@/app/components/seller/dashboard-penjual/flash-sale-panel';
import { Skeleton } from '@/app/components/ui/skeleton';
import { EditProductForm } from './EditProductForm';
import {
  deleteSellerProduct,
  getSellerProductById,
  patchSellerProduct,
  type SellerProduct,
} from '@/lib/product-storage';
import { countFlashSaleProducts, getFlashQuota } from '@/lib/flash-sale';
import { useSellerPlan } from '@/lib/seller-plan';
import { sellerStorePath } from '@/lib/seller-store-path';
import { useStoreRouteId } from '@/hooks/use-store-route-id';
import { useSellerStatus } from '@/hooks/seller/use-seller-status';
import { useStoreProducts } from '@/hooks/seller/use-store-products';
import { cn } from '@/lib/utils';

export function EditMenuPage() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const productId = typeof params?.id === 'string' ? params.id : '';
  const routeStoreId = useStoreRouteId();
  const backHref = sellerStorePath(routeStoreId, 'menu');
  const { plan } = useSellerPlan();
  const { storeId, storeSlug } = useSellerStatus();
  const { products } = useStoreProducts(storeSlug ?? storeId ?? '');
  const flashQuota = getFlashQuota(plan);
  const flashUsed = countFlashSaleProducts(products);

  const [product, setProduct] = useState<SellerProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [fokusBerat, setFokusBerat] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const [flashBlocked, setFlashBlocked] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    setFokusBerat(new URLSearchParams(window.location.search).get('fokus') === 'berat');
  }, []);

  useEffect(() => {
    let aktif = true;
    (async () => {
      const found = productId ? await getSellerProductById(productId) : undefined;
      if (!aktif) return;
      setProduct(found ?? null);
      setLoading(false);
    })();
    return () => {
      aktif = false;
    };
  }, [productId]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    if (!flashBlocked) return;
    const timeout = window.setTimeout(() => setFlashBlocked(false), 4000);
    return () => window.clearTimeout(timeout);
  }, [flashBlocked]);

  const pergi = (href: string) => {
    if (dirty) {
      setTarget(href);
      return;
    }
    router.push(href);
  };
  const kembali = useCallback(() => pergi(backHref), [dirty, backHref, router]);

  const handleToggleFeatured = async () => {
    if (!product) return;
    const next = !product.featured;
    setProduct({ ...product, featured: next });
    await patchSellerProduct(product.id, { featured: next });
  };

  const handleDelete = async () => {
    if (!product) return;
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    await deleteSellerProduct(product.id);
    router.push(backHref);
  };

  return (
    <SellerShell>
      <Link
        href={backHref}
        onClick={(event) => {
          if (!dirty) return;
          event.preventDefault();
          setTarget(backHref);
        }}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Menu Saya
      </Link>

      <h1 className="mt-4 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-medium leading-tight tracking-[-0.02em] text-primary">
        Ubah Menu
      </h1>

      {loading ? (
        <div role="status" aria-label="Memuat menu" className="mt-6 space-y-4">
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      ) : !product ? (
        <div className="mt-6 rounded-2xl border-2 border-dashed border-border bg-white p-8 text-center">
          <p className="text-sm font-bold text-foreground">Menu tidak ditemukan</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Menu ini mungkin sudah dihapus.
          </p>
          <Link
            href={backHref}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-dark"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Menu Saya
          </Link>
        </div>
      ) : (
        <div className="mx-auto mt-4 w-full max-w-3xl rounded-2xl border border-border bg-white p-5 sm:p-6" onChangeCapture={() => setDirty(true)}>
          <EditProductForm
            product={product}
            onDone={() => {
              setDirty(false);
              router.push(backHref);
            }}
            onCancel={kembali}
            initialShowAdvanced={fokusBerat}
            extra={
              <div className="space-y-4 border-t border-border pt-4">
                <FlashSalePanel
                  product={product}
                  quota={flashQuota}
                  used={flashUsed}
                  onUpgradeClick={() => router.push(sellerStorePath(routeStoreId, 'langganan'))}
                  onQuotaBlocked={() => setFlashBlocked(true)}
                />
                {flashBlocked && (
                  <p className="inline-flex items-center gap-1.5 rounded-lg bg-primary/15 px-3 py-2 text-[11px] font-medium text-foreground">
                    Kuota Flash Sale paketmu sudah penuh. Lepas produk lain atau upgrade paket.
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {plan.featuredPromo && (
                    <button
                      type="button"
                      onClick={() => void handleToggleFeatured()}
                      className={cn(
                        'inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors',
                        product.featured
                          ? 'bg-primary text-white hover:bg-primary-dark'
                          : 'border border-primary/50 text-primary hover:bg-primary/5'
                      )}
                    >
                      <Crown aria-hidden className="h-3.5 w-3.5" />
                      {product.featured ? 'Lepas dari Unggulan' : 'Jadikan Unggulan'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    onBlur={() => setConfirmingDelete(false)}
                    className={cn(
                      'ml-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors',
                      confirmingDelete
                        ? 'bg-destructive text-white'
                        : 'border border-destructive/30 text-destructive hover:bg-destructive/10'
                    )}
                  >
                    <Trash2 aria-hidden className="h-3.5 w-3.5" />
                    {confirmingDelete ? 'Klik lagi untuk hapus' : 'Hapus Produk'}
                  </button>
                </div>
              </div>
            }
          />
        </div>
      )}

      <Dialog open={target !== null} onOpenChange={(buka) => { if (!buka) setTarget(null); }}>
        <DialogContent className="max-w-[min(24rem,calc(100vw-2rem))]">
          <DialogTitle className="font-display text-lg">Perubahan belum disimpan</DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
            Perubahan pada menu ini belum disimpan. Tinggal di halaman ini atau buang perubahan?
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setTarget(null)} className="inline-flex min-h-[44px] items-center rounded-full border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary">
              Tinggal
            </button>
            <button type="button" onClick={() => { setDirty(false); const tujuan = target ?? backHref; setTarget(null); router.push(tujuan); }} className="inline-flex min-h-[44px] items-center rounded-full bg-destructive px-4 text-xs font-semibold text-white transition-colors hover:bg-destructive/90">
              Buang perubahan
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </SellerShell>
  );
}
