'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CalendarDays, Crown, Lock, Pencil, Plus, TriangleAlert, Utensils, XCircle, } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatRupiah } from '@/lib/data';
import { isWithinSaleWindow } from '@/lib/product-storage';
import { formatScheduleDate, resolveMenuScheduleStatus, } from '@/lib/menu-schedule';
import { useSellerPlan } from '@/lib/seller-plan';
import { useStoreProducts } from '@/hooks/seller/use-store-products';
import { useSellerStatus } from '@/hooks/seller/use-seller-status';
import type { SellerProduct } from '@/lib/product-storage';
import { SellerShell } from '@/app/components/seller/dashboard-penjual/SellerShell';
import { Card } from '@/app/components/seller/dashboard-penjual/Card';
import { Skeleton } from '@/app/components/ui/skeleton';
import { Badge } from '@/app/components/ui/badge';
import { SmartImage } from '@/app/components/shared/SmartImage';
import { useStoreRouteId } from '@/hooks/use-store-route-id';
import { sellerStorePath } from '@/lib/seller-store-path';
function MenuCard({ product, editHref, }: {
    product: SellerProduct;
    editHref: string;
}) {
    const scheduleStatus = resolveMenuScheduleStatus(product);
    const verificationStatus = product.verificationStatus ?? 'approved';
    const withinHours = product.allDay || isWithinSaleWindow(product.startTime, product.endTime);
    const availability = scheduleStatus === 'scheduled'
        ? { label: 'Dijadwalkan', className: 'bg-caramel/20 text-caramel-dark' }
        : scheduleStatus === 'ended'
            ? { label: 'Jadwal berakhir', className: 'bg-muted text-muted-foreground' }
            : product.stock <= 0
                ? { label: 'Stok habis', className: 'bg-destructive/10 text-destructive' }
                : { label: 'Tayang', className: 'bg-primary/10 text-primary' };
    return (<Card className="flex h-full flex-col p-4 sm:p-5">
      
      <div className="flex items-start gap-3.5">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sage-100">
          <SmartImage src={product.image} alt={`Foto ${product.name}`} sizes="96px"/>
          {product.featured && (<span className="absolute left-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-caramel text-white shadow-sm" title="Unggulan">
              <Crown className="h-3 w-3" aria-hidden/>
            </span>)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-charcoal-900" title={product.name}>
              {product.name}
            </h3>
            <p className="mt-0.5 truncate text-xs text-sage-500">{product.category}</p>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {verificationStatus === 'approved' ? null : verificationStatus === 'rejected' ? (<Badge variant="destructive">Ditunda Admin</Badge>) : (<Badge variant="warning">Menunggu Verifikasi</Badge>)}
            <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]', availability.className)}>
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current"/>
              {availability.label}
            </span>
            {availability.label === 'Tayang' && !withinHours && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                Di luar jam
              </span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-bold text-primary">
              {formatRupiah(product.surplusPrice)}
            </span>
            <span className="text-[11px] text-muted-foreground line-through">
              {formatRupiah(product.originalPrice)}
            </span>
          </div>
        </div>
      </div>

      {scheduleStatus !== 'none' && (<p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <CalendarDays aria-hidden className="mt-0.5 h-3 w-3 shrink-0"/>
          <span>
            {scheduleStatus === 'scheduled'
                ? `Tayang mulai ${formatScheduleDate(product.scheduledStart)}`
                : scheduleStatus === 'ended'
                    ? `Jadwal berakhir ${formatScheduleDate(product.scheduledEnd)}`
                    : product.scheduledStart
                        ? `Tayang ${formatScheduleDate(product.scheduledStart)}${product.scheduledEnd
                            ? ` – ${formatScheduleDate(product.scheduledEnd)}`
                            : ''}`
                        : `Tayang sampai ${formatScheduleDate(product.scheduledEnd)}`}
          </span>
        </p>)}

      
      {verificationStatus === 'rejected' &&
            product.rejectionReason?.trim() ? (<p className="mt-2.5 line-clamp-3 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-red-700">
          <span className="font-bold">Alasan penundaan: </span>
          {product.rejectionReason.trim()}
        </p>) : null}
      {product.isDelivery && product.weightGram == null ? (<div className="mt-2.5 flex items-start gap-2 rounded-lg bg-caramel/15 px-2.5 py-2">
          <TriangleAlert aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-caramel-dark"/>
          <p className="text-[11px] leading-relaxed text-charcoal-700">
            <span className="font-bold text-charcoal-900">Berat belum diisi.</span>{" "}
            <Link href={`${editHref}?fokus=berat`} className="font-semibold text-caramel-dark underline-offset-2 hover:underline">
              Isi berat
            </Link>{" "}
            agar ongkir lebih akurat.
          </p>
        </div>) : null}

      
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/70 pt-3">
        <span className="text-[11px] font-semibold text-muted-foreground">
          {product.stock > 0 ? `${product.stock} porsi tersedia` : 'Stok habis'}
        </span>
        <Link href={editHref} aria-label={`Edit produk ${product.name}`} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white shadow-sm shadow-primary/20 transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30">
          <Pencil aria-hidden className="h-3.5 w-3.5"/>
          Edit Produk
        </Link>
      </div>
    </Card>);
}
export default function MenuSayaPage() {
    const { plan } = useSellerPlan();
    const { storeId, storeSlug } = useSellerStatus();
    const storeKey = storeSlug ?? storeId ?? '';
    const { products, loading: productsLoading, error: productsError, refresh: refreshProducts, } = useStoreProducts(storeKey);
    const routeStoreId = useStoreRouteId();
    const [, setStatusTick] = useState(0);
    useEffect(() => {
        const id = window.setInterval(() => setStatusTick((tick) => tick + 1), 30000);
        return () => window.clearInterval(id);
    }, []);
    const isLimitReached = plan.maxProducts !== null && products.length >= plan.maxProducts;
    return (<SellerShell>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 max-w-2xl">
            <h1 className="mt-1 font-display text-2xl font-semibold leading-tight tracking-tight text-primary">
              Menu Saya
            </h1>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground">
              Kelola stok, jam tayang, dan Flash Sale setiap menu. Menu yang tayang langsung muncul di halaman Detail Toko.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <span aria-live="polite" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-semibold text-muted-foreground shadow-sm">
              <Utensils aria-hidden className="h-3.5 w-3.5 text-primary"/>
              {productsLoading ? "Memuat menu…" : `${products.length} menu`}
            </span>
            {isLimitReached ? (plan.upgradeSlug && (<Link href={`/langganan/pembayaran?plan=${plan.upgradeSlug}&billing=monthly`} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-sm shadow-primary/20 transition-colors hover:bg-primary-dark">
                <Lock className="h-4 w-4" aria-hidden/>
                Naikkan kuota
              </Link>)) : (<Link href={sellerStorePath(routeStoreId, 'tambahMenu')} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-sm shadow-primary/20 transition-colors hover:bg-primary-dark">
              <Plus className="h-4 w-4" aria-hidden/>
              Tambah Menu
            </Link>)}
          </div>
        </header>
      </motion.div>

      {productsLoading ? (<div role="status" aria-label="Memuat daftar menu" className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (<Skeleton key={i} className="h-80 rounded-2xl"/>))}
        </div>) : productsError ? (<div className="mt-6 flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border bg-white p-5 sm:flex-row sm:items-center">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <XCircle aria-hidden className="h-4 w-4"/>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-foreground">
              Daftar menu gagal dimuat
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {productsError} Coba lagi untuk memuat menu tokomu.
            </p>
          </div>
          <button type="button" onClick={refreshProducts} className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white shadow-sm shadow-primary/25 transition-colors hover:bg-primary-dark">
            Coba Lagi
          </button>
        </div>) : products.length === 0 ? (<div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border-2 border-dashed border-border bg-white p-6 sm:flex-row sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary shadow-sm">
            <Utensils aria-hidden className="h-5 w-5"/>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-foreground">Belum ada menu</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Menu yang kamu tambahkan akan tampil di sini dan langsung muncul
              di halaman Detail Toko.
            </p>
          </div>
          {!isLimitReached && (<Link href={sellerStorePath(routeStoreId, 'tambahMenu')} className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white shadow-sm shadow-primary/25 transition-colors hover:bg-primary-dark">
              <Plus aria-hidden className="h-3.5 w-3.5"/>
              Tambah Menu
            </Link>)}
        </div>) : (<div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {products.map((product) => (<MenuCard key={product.id} product={product} editHref={`${sellerStorePath(routeStoreId, 'menu')}/${encodeURIComponent(product.id)}/edit`}/>))}
        </div>)}
    </SellerShell>);
}
