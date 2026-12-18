'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Download, MapPin, Store } from 'lucide-react';
import { Reveal } from '@/app/components/shared/reveal';
import { useInstallPrompt } from '@/hooks/use-install-prompt';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background';

export function HeroSection() {
  const { canInstall, install } = useInstallPrompt();
  const [showInstallHint, setShowInstallHint] = useState(false);

  const handleInstall = async () => {
    if (!canInstall) {
      setShowInstallHint(true);
      return;
    }
    setShowInstallHint(false);
    await install();
  };

  return (
    <section id="top" className="bg-white">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-28 sm:px-6 sm:pb-20 sm:pt-32 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:pb-24 lg:pt-36">
        <div className="flex min-w-0 max-w-2xl flex-col items-center text-center lg:items-start lg:text-left">
          <Reveal delay={0.05}>
            <p className="inline-flex max-w-full items-center justify-center gap-1.5 text-sm font-medium text-primary lg:justify-start">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Makanan surplus se-Kota Depok</span>
            </p>
          </Reveal>

          <Reveal delay={0.12}>
            <h1 className="mt-5 w-full text-balance font-display text-[clamp(2rem,5vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.035em] text-foreground">
              Temukan Makanan Surplus,{' '}
              <span className="text-primary">Hemat dan Nikmat</span>
            </h1>
          </Reveal>

          <Reveal delay={0.18}>
            <p className="mt-5 w-full max-w-[34rem] text-sm leading-[1.75] text-muted-foreground sm:text-base">
              Temukan dan beli makanan surplus yang masih layak
              konsumsi dari UMKM di sekitarmu dengan harga lebih
              hemat. Bantu kurangi makanan terbuang sekaligus
              dukung usaha kuliner lokal.
            </p>
          </Reveal>

          <Reveal delay={0.24} className="w-full">
            <div className="mt-8 grid w-full grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-4">
              <button
                type="button"
                onClick={() => void handleInstall()}
                aria-describedby={showInstallHint ? 'install-hint' : undefined}
                className={`group inline-flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3.5 font-secondary text-sm font-semibold text-white transition-colors duration-300 hover:bg-primary-dark min-[480px]:px-3 sm:w-auto sm:px-8 ${FOCUS_RING}`}
              >
                <span>Instal Aplikasi</span>
                <Download
                  className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </button>

              <Link
                href="/auth/register/penjual"
                className={`inline-flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3.5 font-secondary text-sm font-semibold text-primary transition-colors duration-200 hover:border-primary hover:bg-secondary min-[480px]:px-3 sm:w-auto sm:px-8 ${FOCUS_RING}`}
              >
                <Store
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>Gabung sebagai UMKM</span>
              </Link>
            </div>
            {showInstallHint ? (<p id="install-hint" role="status" className="mt-3 max-w-[34rem] text-xs leading-relaxed text-sage-500">
              Buka menu browser, lalu pilih “Instal aplikasi ReBites” atau “Tambahkan ke Layar Utama”.
            </p>) : null}
          </Reveal>
        </div>

        <Reveal delay={0.16} className="w-full min-w-0">
          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-muted sm:aspect-[5/4] lg:aspect-square">
              <Image
                src="/hero-makanan.avif"
                alt="Aneka hidangan dari pelaku UMKM yang dijual melalui ReBites"
                fill
                priority
                sizes="(min-width: 1024px) 34rem, calc(100vw - 2rem)"
                className="object-cover"
              />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
