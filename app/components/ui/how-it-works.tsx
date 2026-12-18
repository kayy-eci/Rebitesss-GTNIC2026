"use client";

import { cn } from "@/lib/utils";
import type React from "react";

export interface HowItWorksStep {
  icon: React.ReactNode;
  title: string;
  description: string;
  benefits: string[];
  /** Langkah sudah selesai: ikon, nomor, dan garis progres jadi hijau. */
  done?: boolean;
}

interface HowItWorksProps extends React.HTMLAttributes<HTMLElement> {
  steps: HowItWorksStep[];
  title?: string;
  description?: string;
}

/**
 * Satu langkah: ikon, judul, penjelasan singkat, dan daftar hasil.
 * Warna memakai token tema ReBites, bukan palet bawaan shadcn.
 */
const StepCard: React.FC<HowItWorksStep> = ({ icon, title, description, benefits, done }) => (
  <div
    className={cn(
      "relative rounded-2xl border bg-card p-5 text-card-foreground transition-all duration-300 ease-in-out",
      "hover:scale-105 hover:bg-muted hover:shadow-lg motion-reduce:transform-none motion-reduce:transition-none",
      done ? "border-primary/60" : "border-border hover:border-primary/50"
    )}
  >
    <div
      className={cn(
        "mb-4 flex h-12 w-12 items-center justify-center rounded-lg",
        done ? "bg-primary text-primary-foreground" : "bg-muted text-primary"
      )}
    >
      {icon}
    </div>
    <h3 className="mb-2 text-lg font-semibold sm:text-xl">{title}</h3>
    <p className="mb-5 text-sm leading-relaxed text-muted-foreground">{description}</p>
    <ul className="space-y-3">
      {benefits.map((benefit, index) => (
        <li key={index} className="flex items-start gap-3">
          <div className="mt-1.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-primary/20">
            <div className="h-2 w-2 rounded-full bg-primary" />
          </div>
          <span className="text-sm leading-snug text-muted-foreground">{benefit}</span>
        </li>
      ))}
    </ul>
  </div>
);

/**
 * Bagian "Cara Kerja" responsif dengan indikator langkah bernomor.
 * Bisa dipakai penuh sebagai section atau ringkas di dalam kartu dashboard
 * dengan mengoper `className`.
 */
export const HowItWorks: React.FC<HowItWorksProps> = ({
  steps,
  title,
  description,
  className,
  ...props
}) => {
  return (
    <section
      id="how-it-works"
      className={cn("w-full bg-background py-16 sm:py-24", className)}
      {...props}
    >
      <div className="mx-auto w-full max-w-4xl">
        {(title || description) && (
          <div className="mx-auto mb-10 max-w-2xl text-center">
            {title && (
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {description}
              </p>
            )}
          </div>
        )}

        <div className="relative mx-auto mb-6 hidden w-full md:block">
          <div
            aria-hidden="true"
            className="absolute left-[16.6667%] top-1/2 h-0.5 w-[66.6667%] -translate-y-1/2 bg-border"
          />
          {steps.slice(0, -1).map((step, index) => (
            <div
              key={index}
              aria-hidden="true"
              className={cn(
                "absolute top-1/2 h-0.5 -translate-y-1/2 transition-colors duration-300",
                step.done ? "bg-primary" : "bg-transparent"
              )}
              style={{
                left: `${((index + 0.5) / steps.length) * 100}%`,
                width: `${100 / steps.length}%`,
              }}
            />
          ))}
          <div className="relative grid grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={index}
                className={cn(
                  "flex h-8 w-8 items-center justify-center justify-self-center rounded-full text-sm font-semibold ring-4 ring-background transition-colors duration-300",
                  step.done ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                )}
              >
                {index + 1}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <StepCard key={index} {...step} />
          ))}
        </div>
      </div>
    </section>
  );
};
