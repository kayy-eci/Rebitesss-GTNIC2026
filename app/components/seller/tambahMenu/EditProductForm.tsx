'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  patchSellerProduct,
  uploadProductImage,
  type SellerProduct,
} from '@/lib/product-storage';
import { getProductPhotos, replaceProductPhotos } from '@/lib/product-photos';
import { sanitizeMenuText, validateMenuInput } from '@/lib/menu-validation';
import { toast } from '@/hooks/use-toast';
import { PhotoPicker } from './PhotoPicker';
import { MENU_CATEGORIES, parseShippingNumber } from './types';
import {
  isScheduleRangeValid,
  scheduleEndToIso,
  scheduleStartToIso,
  toScheduleDateInput,
  todayScheduleDateInput,
} from '@/lib/menu-schedule';
import { NumberField } from './NumberField';
import { ShippingInfoSection } from './ShippingInfoSection';

const labelClass =
  'mb-1 block text-[10px] font-semibold uppercase tracking-wider text-foreground';

const inputClass =
  'w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-semibold text-foreground">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-primary' : 'bg-muted'
        )}
      >
        <span
          className={cn(
            'absolute h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-all',
            checked ? 'left-[1.25rem]' : 'left-0.5'
          )}
        />
      </button>
    </div>
  );
}

export function EditProductForm({
  product,
  onDone,
  onCancel,
  initialShowAdvanced = false,
  extra,
}: {
  product: SellerProduct | null;
  onDone: () => void;
  onCancel: () => void;
  initialShowAdvanced?: boolean;
  extra?: ReactNode;
}) {
  const [name, setName] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [category, setCategory] = useState<string>('');
  const [surplusPrice, setSurplusPrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [description, setDescription] = useState('');
  const [normalPrice, setNormalPrice] = useState(0);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [allDay, setAllDay] = useState(false);
  const [isSurplusToday, setIsSurplusToday] = useState(true);
  const [scheduledStart, setScheduledStart] = useState<string | null>(null);
  const [scheduledEnd, setScheduledEnd] = useState<string | null>(null);
  const [isDelivery, setIsDelivery] = useState(true);
  const [isPickup, setIsPickup] = useState(true);
  const [weightRaw, setWeightRaw] = useState('');
  const [lengthRaw, setLengthRaw] = useState('');
  const [widthRaw, setWidthRaw] = useState('');
  const [heightRaw, setHeightRaw] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!product) return;
    let aktif = true;
    setPhotos([product.image].filter(Boolean));
    void getProductPhotos(product.dbId ?? product.id).then((tambahan) => {
      if (!aktif) return;
      setPhotos(Array.from(new Set([product.image, ...tambahan])).filter(Boolean).slice(0, 4));
    });
    return () => {
      aktif = false;
    };
  }, [product]);

  useEffect(() => {
    if (!product) return;
    setName(product.name);
    setCategory(product.category);
    setSurplusPrice(product.surplusPrice);
    setStock(product.stock);
    setDescription(product.description ?? '');
    setNormalPrice(product.originalPrice);
    setStartTime(product.startTime || '09:00');
    setEndTime(product.endTime || '17:00');
    setAllDay(product.allDay ?? false);
    setIsSurplusToday(product.isSurplusToday);
    setScheduledStart(product.scheduledStart ? toScheduleDateInput(product.scheduledStart) : null);
    setScheduledEnd(product.scheduledEnd ? toScheduleDateInput(product.scheduledEnd) : null);
    setIsDelivery(product.isDelivery ?? true);
    setIsPickup(product.isPickup ?? true);
    setWeightRaw(product.weightGram != null ? String(product.weightGram) : '');
    setLengthRaw(product.lengthCm != null ? String(product.lengthCm) : '');
    setWidthRaw(product.widthCm != null ? String(product.widthCm) : '');
    setHeightRaw(product.heightCm != null ? String(product.heightCm) : '');
    setShowAdvanced(initialShowAdvanced);
    setError('');
  }, [product, initialShowAdvanced]);

  if (!product) return null;

  const handleSave = async () => {
    if (saving) return;
    setError('');
    const galat = validateMenuInput({
      name,
      description,
      normalPrice,
      surplusPrice,
      stock,
      photos,
      isDelivery,
      isPickup,
    });
    if (galat) {
      setError(galat);
      return;
    }
    const trimmedName = sanitizeMenuText(name);
    if (!category) {
      setError('Kategori tidak boleh kosong.');
      return;
    }
    if (typeof surplusPrice !== 'number' || Number.isNaN(surplusPrice) || surplusPrice < 0) {
      setError('Harga jual harus berupa angka dan tidak boleh negatif.');
      return;
    }
    if (!Number.isFinite(normalPrice) || normalPrice < 0) {
      setError('Harga normal tidak boleh negatif.');
      return;
    }
    if (!isDelivery && !isPickup) {
      setError('Pilih minimal satu metode pengambilan: Diantar atau Ambil Sendiri.');
      return;
    }
    const weightParsed = parseShippingNumber(weightRaw);
    const lengthParsed = parseShippingNumber(lengthRaw);
    const widthParsed = parseShippingNumber(widthRaw);
    const heightParsed = parseShippingNumber(heightRaw);
    if (!weightParsed.ok || !lengthParsed.ok || !widthParsed.ok || !heightParsed.ok) {
      setError('Berat dan dimensi harus berupa angka positif. Kosongkan jika belum tahu.');
      return;
    }
    if (!isScheduleRangeValid(scheduledStart, scheduledEnd)) {
      setError('Tanggal selesai tidak boleh mendahului tanggal mulai.');
      return;
    }

    setSaving(true);
    try {
      const uploaded: string[] = [];
      for (const foto of photos) {
        if (!foto.startsWith('data:image')) {
          uploaded.push(foto);
          continue;
        }
        try {
          const res = await fetch(foto);
          const blob = await res.blob();
          const url = await uploadProductImage(blob, `menu-${Date.now()}.jpg`);
          if (!url)
            throw new Error('upload gagal');
          uploaded.push(url);
        } catch {
          setError('Upload foto gagal. Coba lagi atau pilih foto lain.');
          return;
        }
      }

      const nextStock = Math.max(0, Math.floor(stock) || 0);
      const discountPercent =
        normalPrice > 0
          ? Math.max(
              0,
              Math.round((1 - Math.max(0, surplusPrice) / normalPrice) * 100)
            )
          : 0;
      const updated = await patchSellerProduct(product.id, {
        name: trimmedName,
        image: uploaded[0] || '/foods/ikansayur.avif',
        category,
        surplusPrice: Math.max(0, surplusPrice),
        stock: nextStock,
        description: sanitizeMenuText(description),
        originalPrice: normalPrice,
        startTime,
        endTime,
        allDay,
        isSurplusToday,
        scheduledStart: scheduleStartToIso(scheduledStart),
        scheduledEnd: scheduleEndToIso(scheduledEnd),
        discountPercent,
        isDelivery,
        isPickup,
        weightGram: weightParsed.value,
        lengthCm: lengthParsed.value,
        widthCm: widthParsed.value,
        heightCm: heightParsed.value,
      });

      if (!updated) {
        setError(
          'Perubahan gagal disimpan. Pastikan menu ini milik tokomu lalu coba lagi.'
        );
        return;
      }

      await replaceProductPhotos(updated.dbId ?? product.id, uploaded.slice(1));
      toast({
        title: 'Produk berhasil diperbarui',
        description: 'Menu sudah tayang di halaman tokomu.',
        variant: 'success',
      });
      onDone();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="mt-4 space-y-4">
        <div>
          <span className={labelClass}>Foto Produk</span>
          <PhotoPicker
            value={photos}
            onChange={setPhotos}
            onError={setError}
          />
        </div>

        <div>
          <label htmlFor="edit-product-name" className={labelClass}>
            Nama Produk
          </label>
          <input
            id="edit-product-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            placeholder="Nama menu"
          />
        </div>

        <div>
          <label htmlFor="edit-product-category" className={labelClass}>
            Kategori
          </label>
          <div className="relative">
            <select
              id="edit-product-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={cn(inputClass, 'appearance-none pr-8')}
            >
              {MENU_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              {category && !(MENU_CATEGORIES as readonly string[]).includes(category) && (
                <option value={category}>{category} (lama)</option>
              )}
            </select>
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              <ChevronDown className="h-3.5 w-3.5" aria-hidden />
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="edit-product-description" className={labelClass}>
            Deskripsi
          </label>
          <textarea
            id="edit-product-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className={cn(inputClass, 'resize-none')}
            placeholder="Deskripsi menu"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <NumberField
            id="edit-product-normalprice"
            label="Harga Normal"
            value={normalPrice}
            onChange={setNormalPrice}
            step={1000}
          />
          <NumberField
            id="edit-product-price"
            label="Harga Surplus"
            value={surplusPrice}
            onChange={setSurplusPrice}
            step={1000}
          />
        </div>

        <NumberField
          id="edit-product-stock"
          label="Stok"
          value={stock}
          onChange={setStock}
          unitLabel="porsi"
        />

        <div className="space-y-3 rounded-xl bg-secondary p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-900">
            Metode Pengambilan
          </p>
          <ToggleSwitch
            checked={isDelivery}
            onChange={setIsDelivery}
            label="Diantar ke alamat pembeli"
          />
          <ToggleSwitch
            checked={isPickup}
            onChange={setIsPickup}
            label="Ambil sendiri di toko"
          />
          <p className="text-[11px] text-sage-500">
            Minimal satu metode harus aktif.
          </p>
        </div>

        <div className="rounded-xl bg-secondary p-3">
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            aria-expanded={showAdvanced}
            className="flex w-fit items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:text-primary"
          >
            {showAdvanced ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            {showAdvanced ? 'Sembunyikan detail lanjutan' : 'Edit lebih lanjut'}
          </button>

          {showAdvanced && (
            <div className="mt-3 space-y-4 rounded-xl border border-border bg-white p-3">
              <ToggleSwitch
                checked={allDay}
                onChange={setAllDay}
                label="Tersedia sepanjang hari"
              />

              {!allDay && (
                <div>
                  <span className={labelClass}>Jam Jual</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="h-9 flex-1 rounded-xl border border-border bg-white px-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                    <span className="text-xs text-muted-foreground">–</span>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="h-9 flex-1 rounded-xl border border-border bg-white px-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-secondary p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground">Jadwal Ketersediaan</p>
                <p className="text-[10px] text-muted-foreground">Pilih kapan menu tersedia.</p>
                <div className="mt-2 space-y-2">
                  <label className="flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 transition-colors hover:border-primary hover:bg-primary-dark/5 cursor-pointer">
                    <input
                      type="radio"
                      name="edit-schedule"
                      checked={!scheduledStart}
                      onChange={() => {
                        setScheduledStart(null);
                        setScheduledEnd(null);
                        setIsSurplusToday(true);
                      }}
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    <span className="text-xs font-medium text-foreground">Sekarang / Surplus Hari Ini</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 transition-colors hover:border-primary hover:bg-primary-dark/5 cursor-pointer">
                    <input
                      type="radio"
                      name="edit-schedule"
                      checked={!!scheduledStart}
                      onChange={() => {
                        setScheduledStart(todayScheduleDateInput());
                        setScheduledEnd(null);
                        setIsSurplusToday(false);
                      }}
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    <span className="text-xs font-medium text-foreground">Jadwalkan Tanggal Tertentu</span>
                  </label>
                  {!!scheduledStart && (
                    <div className="flex gap-2 pl-5">
                      <input
                        type="date"
                        value={scheduledStart ? scheduledStart.slice(0, 10) : ''}
                        onChange={(e) => setScheduledStart(e.target.value || null)}
                        className="h-7 flex-1 rounded-md border border-border bg-white px-2 text-[10px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                      <input
                        type="date"
                        value={scheduledEnd ? scheduledEnd.slice(0, 10) : ''}
                        onChange={(e) => setScheduledEnd(e.target.value || null)}
                        placeholder="Sampai"
                        className="h-7 flex-1 rounded-md border border-border bg-white px-2 text-[10px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <ShippingInfoSection
                  idPrefix="edit-product"
                  weightRaw={weightRaw}
                  lengthRaw={lengthRaw}
                  widthRaw={widthRaw}
                  heightRaw={heightRaw}
                  onWeightChange={setWeightRaw}
                  onLengthChange={setLengthRaw}
                  onWidthChange={setWidthRaw}
                  onHeightChange={setHeightRaw}
                  isDelivery={isDelivery}
                  variant="edit"
                />
              </div>
            </div>
          )}
        </div>

        {extra}
        {error && (
          <p className="rounded-xl bg-destructive/10 px-2.5 py-1.5 text-[11px] font-medium text-destructive">
            {error}
          </p>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full border border-border bg-white px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-70"
        >
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>
    </div>
  );
}
