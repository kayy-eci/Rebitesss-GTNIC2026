'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, Lock, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/app/components/seller/dashboard-penjual/Card';
import { Reveal } from '@/app/components/shared/reveal';
import {
  PRODUCTS_UPDATED_EVENT,
  getSellerProductCount,
  saveSellerProduct,
  uploadProductImage,
} from '@/lib/product-storage';
import { replaceProductPhotos } from '@/lib/product-photos';
import { sanitizeMenuText, validateMenuInput } from '@/lib/menu-validation';
import { useSellerPlan } from '@/lib/seller-plan';
import { PhotoPicker } from './PhotoPicker';
import { MenuPreviewCard } from './MenuPreviewCard';
import { NumberField } from './NumberField';
import { ShippingInfoSection } from './ShippingInfoSection';
import { DEFAULT_MENU_FORM, MENU_CATEGORIES, parseShippingNumber } from './types';
import type { MenuFormState } from './types';
import {
  isScheduleRangeValid,
  scheduleEndToIso,
  scheduleStartToIso,
  todayScheduleDateInput,
} from '@/lib/menu-schedule';

const inputCls =
  'w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';
const labelCls =
  'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground';

async function uploadDataUrl(dataUrl: string): Promise<string | null> {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return await uploadProductImage(blob, `menu-${Date.now()}.jpg`);
  } catch {
    return null;
  }
}

function SectionTitle({ number, title }: { number: string; title: string }) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-bold text-foreground">
        {number}
      </span>
      <h2 className="text-sm font-bold text-foreground">{title}</h2>
    </div>
  );
}

function FieldError() {
  return (
    <p className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-destructive/10 px-2.5 py-1.5 text-[11px] font-medium text-destructive">
      <Info className="h-3.5 w-3.5 shrink-0 text-destructive" />
      Nama menu wajib diisi sebelum disimpan
    </p>
  );
}

export function AddMenuForm() {
  const [form, setForm] = useState<MenuFormState>(DEFAULT_MENU_FORM);
  const [touched, setTouched] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savedName, setSavedName] = useState('');
  const [saveError, setSaveError] = useState('');
  const [limitReached, setLimitReached] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productCount, setProductCount] = useState(0);
  // input package opsional sebagai teks mentah ('' = kosong = NULL).
  const [weightRaw, setWeightRaw] = useState('');
  const [lengthRaw, setLengthRaw] = useState('');
  const [widthRaw, setWidthRaw] = useState('');
  const [heightRaw, setHeightRaw] = useState('');
  const { plan } = useSellerPlan();

  const refreshCount = useCallback(() => {
    getSellerProductCount().then(setProductCount);
  }, []);

  useEffect(() => {
    refreshCount();
    window.addEventListener(PRODUCTS_UPDATED_EVENT, refreshCount);
    return () => {
      window.removeEventListener(PRODUCTS_UPDATED_EVENT, refreshCount);
    };
  }, [refreshCount]);

  const isQuotaFull =
    plan.maxProducts !== null && productCount >= plan.maxProducts;

  const set = <K extends keyof MenuFormState>(key: K, value: MenuFormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = () => {
    setTouched(true);
    if (savingProduct) return;
    const berat = parseShippingNumber(weightRaw);
    const panjang = parseShippingNumber(lengthRaw);
    const lebar = parseShippingNumber(widthRaw);
    const tinggi = parseShippingNumber(heightRaw);
    if (!berat.ok || !panjang.ok || !lebar.ok || !tinggi.ok) {
      setSaveError('Berat dan dimensi harus berupa angka positif. Kosongkan jika belum tahu.');
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      return;
    }
    if (!isScheduleRangeValid(form.scheduledStart, form.scheduledEnd)) {
      setSaveError('Tanggal selesai tidak boleh mendahului tanggal mulai.');
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      return;
    }
    const galat = validateMenuInput({
      name: form.name,
      description: form.description,
      normalPrice: form.normalPrice,
      surplusPrice: form.surplusPrice,
      stock: form.stock,
      photos: form.photos,
      isDelivery: form.isDelivery,
      isPickup: form.isPickup,
    });
    if (galat) {
      setSaveError(galat);
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      return;
    }
    setSaveError('');

    if (plan.maxProducts !== null && productCount >= plan.maxProducts) {
      setLimitReached(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSavingProduct(true);

    (async () => {
      const uploaded: string[] = [];
      for (const photo of form.photos) {
        const url = photo.startsWith('data:image') ? await uploadDataUrl(photo) : photo;
        if (!url) {
          setSavingProduct(false);
          setSaveError('Upload foto gagal. Coba lagi.');
          return;
        }
        uploaded.push(url);
      }
      const nama = sanitizeMenuText(form.name);
      const deskripsi = sanitizeMenuText(form.description);
      const created = await saveSellerProduct({
        name: nama,
        category: form.category,
        description: deskripsi,
        image: uploaded[0],
        originalPrice: form.normalPrice,
        surplusPrice: form.surplusPrice,
        discountPercent:
          form.normalPrice > 0
            ? Math.max(0, Math.round((1 - form.surplusPrice / form.normalPrice) * 100))
            : 0,
        stock: form.stock,
        startTime: form.startTime,
        endTime: form.endTime,
        isSurplusToday: form.isSurplusToday,
        scheduledStart: scheduleStartToIso(form.scheduledStart),
        scheduledEnd: scheduleEndToIso(form.scheduledEnd),
        featured: false,
        isDelivery: form.isDelivery,
        isPickup: form.isPickup,
        weightGram: berat.value,
        lengthCm: panjang.value,
        widthCm: lebar.value,
        heightCm: tinggi.value,
      });

      setSavingProduct(false);
      if (!created) {
        setSaveError(
          'Menu gagal disimpan. Pastikan toko kamu sudah terdaftar dan koneksi stabil, lalu coba lagi.'
        );
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        return;
      }
      if (created.dbId) await replaceProductPhotos(created.dbId, uploaded.slice(1));
      setSavedName(nama);
      setSaved(true);
      refreshCount();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    })();
  };

  const handleReset = () => {
    setForm(DEFAULT_MENU_FORM);
    setWeightRaw('');
    setLengthRaw('');
    setWidthRaw('');
    setHeightRaw('');
    setTouched(false);
    setSaved(false);
    setSaveError('');
    setLimitReached(false);
  };

  if (limitReached) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="mx-auto mt-10 max-w-md"
      >
        <Card className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Lock className="h-8 w-8" />
          </div>
          <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight text-primary">
            Kuota Produk Penuh
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Paket {plan.label} membatasi{' '}
            <span className="font-bold text-foreground">
              {productCount}/{plan.maxProducts} produk
            </span>
            . Hapus salah satu menu di Menu Saya, atau upgrade ke{' '}
            {plan.tier === 'basic' ? 'ReBites Standar (5 produk)' : 'ReBites Max (15 produk)'}{' '}
            untuk menambah menu lagi.
          </p>
          <div className="mt-6 grid gap-3">
            {plan.upgradeSlug && (
              <Link
                href={`/langganan/pembayaran?plan=${plan.upgradeSlug}&billing=monthly`}
                className="inline-flex w-full items-center justify-center rounded-full bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
              >
                Lihat Paket Upgrade
              </Link>
            )}
            <Link
              href="/dashboard/penjual/menu"
              className="inline-flex w-full items-center justify-center rounded-full border border-border bg-white px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              Kelola Menu Saya
            </Link>
          </div>
        </Card>
      </motion.div>
    );
  }

  if (saved) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="mx-auto mt-10 max-w-md"
      >
        <Card className="text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground"
          >
            <CheckCircle2 className="h-8 w-8" />
          </motion.div>
          <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight text-primary">
            Menu Berhasil Ditambahkan
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {savedName} telah masuk ke daftar menu tokomu dan sudah aktif di
            marketplace.
          </p>
          <div className="mt-6 grid gap-3">
            <Link
              href="/dashboard/penjual/menu"
              className="inline-flex w-full items-center justify-center rounded-full bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
            >
              Lihat Menu Saya
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex w-full items-center justify-center rounded-full border border-border bg-white px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              Tambah Menu Lagi
            </button>
            <Link
              href="/dashboard/penjual"
              className="text-center text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            >
              Kembali ke Dashboard
            </Link>
          </div>
        </Card>
      </motion.div>
    );
  }

  return (
    <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      <Reveal className="lg:col-span-8">
        <Card>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleSave();
            }}
            className="space-y-8"
            noValidate
          >
            <section>
              <SectionTitle number="1" title="Foto Menu" />
              <PhotoPicker
                value={form.photos}
                onChange={(photos) => set('photos', photos)}
                onError={setSaveError}
              />
            </section>

            <section>
              <SectionTitle number="2" title="Detail Menu" />
              <div className="space-y-4">
                <div>
                  <label htmlFor="menu-name" className={labelCls}>
                    Nama Menu
                  </label>
                  <input
                    id="menu-name"
                    type="text"
                    value={form.name}
                    onChange={(event) => set('name', event.target.value)}
                    placeholder="Contoh: Nasi Uduk Komplit"
                    className={inputCls}
                    autoComplete="off"
                  />
                  <AnimatePresence>
                    {touched && !form.name.trim() && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <FieldError />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div>
                  <label htmlFor="menu-category" className={labelCls}>
                    Kategori
                  </label>
                  <div className="relative">
                    <select
                      id="menu-category"
                      value={form.category}
                      onChange={(event) => set('category', event.target.value)}
                      className={cn(inputCls, 'appearance-none pr-10')}
                    >
                      {MENU_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                    <span
                      aria-hidden
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground"
                    >
                      ▾
                    </span>
                  </div>
                </div>

                <div>
                  <label htmlFor="menu-description" className={labelCls}>
                    Deskripsi
                  </label>
                  <textarea
                    id="menu-description"
                    rows={3}
                    value={form.description}
                    onChange={(event) => set('description', event.target.value)}
                    placeholder="Contoh: Nasi uduk hangat dengan ayam suwir, telur balado, dan sambal khas"
                    className={cn(inputCls, 'resize-none')}
                  />
                </div>
              </div>
            </section>

            <section>
              <SectionTitle number="3" title="Harga & Stok" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField
                  id="menu-normal-price"
                  label="Harga Normal"
                  value={form.normalPrice}
                  onChange={(v) => set('normalPrice', v)}
                  step={1000}
                />
                <NumberField
                  id="menu-surplus-price"
                  label="Harga Surplus"
                  value={form.surplusPrice}
                  onChange={(v) => set('surplusPrice', v)}
                  step={1000}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Harga diskon untuk porsi surplus hari ini.
              </p>

              <NumberField
                id="menu-stock"
                label="Porsi Tersedia"
                value={form.stock}
                onChange={(v) => set('stock', v)}
                unitLabel="porsi"
              />
            </section>

            <section>
              <SectionTitle number="4" title="Ketersediaan" />
              <p className="text-[11px] text-muted-foreground mb-3">
                Atur kapan menu ini tersedia untuk pembeli. Pilih “Sekarang” untuk surplus hari ini, atau “Jadwalkan” untuk tanggal tertentu.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="menu-start-time" className={labelCls}>
                    Jam Mulai
                  </label>
                  <input
                    id="menu-start-time"
                    type="time"
                    value={form.startTime}
                    onChange={(event) => set('startTime', event.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="menu-end-time" className={labelCls}>
                    Jam Selesai
                  </label>
                  <input
                    id="menu-end-time"
                    type="time"
                    value={form.endTime}
                    onChange={(event) => set('endTime', event.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Scheduling option — clearly separated from Flash Sale */}
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl bg-secondary p-4">
                  <p className="text-xs font-semibold text-foreground">Jadwal Ketersediaan</p>
                  <p className="text-[11px] text-muted-foreground">Pilih kapan pembeli bisa memesan menu ini.</p>

                  <div className="mt-3 space-y-2">
                    <label className="flex items-start gap-3 rounded-xl border border-border bg-white px-3 py-3 transition-colors hover:border-primary hover:bg-primary-dark/5 cursor-pointer">
                      <input
                        type="radio"
                        name="schedule-mode"
                        checked={!form.scheduledStart}
                        onChange={() => {
                          set('scheduledStart', null);
                          set('scheduledEnd', null);
                          set('isSurplusToday', true);
                        }}
                        className="mt-0.5 h-4 w-4 accent-primary"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">Sekarang / Surplus Hari Ini</p>
                        <p className="text-[10px] text-muted-foreground">Menu langsung tersedia hari ini sesuai jam jual.</p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 rounded-xl border border-border bg-white px-3 py-3 transition-colors hover:border-primary hover:bg-primary-dark/5 cursor-pointer">
                      <input
                        type="radio"
                        name="schedule-mode"
                        checked={!!form.scheduledStart}
                        onChange={() => {
                          set('scheduledStart', todayScheduleDateInput());
                          set('scheduledEnd', null);
                          set('isSurplusToday', false);
                        }}
                        className="mt-0.5 h-4 w-4 accent-primary"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-foreground">Jadwalkan untuk Tanggal Tertentu</p>
                        <p className="text-[10px] text-muted-foreground">Menu akan muncul mulai tanggal yang dipilih.</p>

                        {!!form.scheduledStart && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            <input
                              type="date"
                              value={form.scheduledStart ? form.scheduledStart.slice(0, 10) : ''}
                              onChange={(e) => set('scheduledStart', e.target.value || null)}
                              className="h-7 rounded-md border border-border bg-white px-2 text-[11px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                            />
                            <input
                              type="date"
                              value={form.scheduledEnd ? form.scheduledEnd.slice(0, 10) : ''}
                              onChange={(e) => set('scheduledEnd', e.target.value || null)}
                              placeholder="Sampai (opsional)"
                              className="h-7 rounded-md border border-border bg-white px-2 text-[11px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                            />
                          </div>
                        )}
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <SectionTitle number="5" title="Metode Pengambilan" />
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4 rounded-2xl bg-secondary px-4 py-3.5">
                  <div>
                    <p className="text-xs font-semibold text-charcoal-900">
                      Diantar
                    </p>
                    <p className="mt-0.5 text-[11px] text-sage-500">
                      Pembeli bisa memilih pengiriman ke alamat
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.isDelivery}
                    aria-label="Aktifkan pengiriman diantar"
                    onClick={() => set('isDelivery', !form.isDelivery)}
                    className={cn(
                      'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                      form.isDelivery ? 'bg-primary' : 'bg-sage-100'
                    )}
                  >
                    <motion.span
                      animate={{ x: form.isDelivery ? 20 : 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm"
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-2xl bg-secondary px-4 py-3.5">
                  <div>
                    <p className="text-xs font-semibold text-charcoal-900">
                      Ambil Sendiri
                    </p>
                    <p className="mt-0.5 text-[11px] text-sage-500">
                      Pembeli mengambil langsung di toko
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.isPickup}
                    aria-label="Aktifkan ambil sendiri"
                    onClick={() => set('isPickup', !form.isPickup)}
                    className={cn(
                      'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                      form.isPickup ? 'bg-primary' : 'bg-sage-100'
                    )}
                  >
                    <motion.span
                      animate={{ x: form.isPickup ? 20 : 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm"
                    />
                  </button>
                </div>
                <p className="text-[11px] text-sage-500">
                  Minimal satu metode harus aktif.
                </p>
              </div>
            </section>

            <section>
              <SectionTitle number="6" title="Informasi Pengiriman" />
              <ShippingInfoSection
                idPrefix="menu"
                weightRaw={weightRaw}
                lengthRaw={lengthRaw}
                widthRaw={widthRaw}
                heightRaw={heightRaw}
                onWeightChange={setWeightRaw}
                onLengthChange={setLengthRaw}
                onWidthChange={setWidthRaw}
                onHeightChange={setHeightRaw}
                isDelivery={form.isDelivery}
                variant="add"
              />
            </section>

              {saveError && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-[13px] font-medium text-destructive"
                >
                  {saveError}
                </p>
              )}

            <div className="border-t border-border pt-6">
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/dashboard/penjual"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-border bg-white px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
                >
                  Batalkan
                </Link>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                >
                  <Save className="h-4 w-4" />
                  Simpan Menu
                </button>
              </div>
              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                {plan.maxProducts !== null
                  ? `Kuota terpakai ${productCount}/${plan.maxProducts} produk · paket ${plan.label}`
                  : `Kuota produk tanpa batas · paket ${plan.label}`}
              </p>
            </div>

            <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Info className="h-3.5 w-3.5 shrink-0" />
              Setelah disimpan, menu langsung tampil pada halaman menu tokomu dan berpotensi
              dipesan hari ini.
            </p>
          </form>
        </Card>
      </Reveal>

      <Reveal delay={0.1} className="lg:col-span-4">
        <MenuPreviewCard form={form} />
      </Reveal>
    </div>
  );
}
