"use client";

import { useEffect, useRef, useState } from "react";
import { CURRENCIES, CURRENCY_CODES, type CurrencyCode } from "@/lib/currency";
import { setCurrency, useCurrency } from "@/lib/use-currency";

function CountryFlag({ code, className = "h-4 w-6" }: { code: CurrencyCode; className?: string }) {
  const base = `shrink-0 overflow-hidden rounded-[3px] ring-1 ring-white/15 ${className}`;

  switch (code) {
    case "THB":
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="16" fill="#A51931" />
          <rect y="2.67" width="24" height="10.67" fill="#F4F5F8" />
          <rect y="5.33" width="24" height="5.33" fill="#2D2A4A" />
        </svg>
      );
    case "USD":
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="16" fill="#FFFFFF" />
          <path
            d="M0 0h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.47h24V16H0z"
            fill="#B22234"
          />
          <rect width="10.5" height="8.62" fill="#3C3B6E" />
          <g fill="#FFFFFF">
            <circle cx="2" cy="1.8" r="0.55" />
            <circle cx="4.3" cy="1.8" r="0.55" />
            <circle cx="6.6" cy="1.8" r="0.55" />
            <circle cx="8.8" cy="1.8" r="0.55" />
            <circle cx="3.1" cy="3.5" r="0.55" />
            <circle cx="5.4" cy="3.5" r="0.55" />
            <circle cx="7.7" cy="3.5" r="0.55" />
            <circle cx="2" cy="5.2" r="0.55" />
            <circle cx="4.3" cy="5.2" r="0.55" />
            <circle cx="6.6" cy="5.2" r="0.55" />
            <circle cx="8.8" cy="5.2" r="0.55" />
            <circle cx="3.1" cy="6.9" r="0.55" />
            <circle cx="5.4" cy="6.9" r="0.55" />
            <circle cx="7.7" cy="6.9" r="0.55" />
          </g>
        </svg>
      );
    case "EUR":
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="16" fill="#003399" />
          <g fill="#FFCC00">
            <circle cx="12" cy="3.2" r="0.65" />
            <circle cx="14.4" cy="3.85" r="0.65" />
            <circle cx="16.15" cy="5.6" r="0.65" />
            <circle cx="16.8" cy="8" r="0.65" />
            <circle cx="16.15" cy="10.4" r="0.65" />
            <circle cx="14.4" cy="12.15" r="0.65" />
            <circle cx="12" cy="12.8" r="0.65" />
            <circle cx="9.6" cy="12.15" r="0.65" />
            <circle cx="7.85" cy="10.4" r="0.65" />
            <circle cx="7.2" cy="8" r="0.65" />
            <circle cx="7.85" cy="5.6" r="0.65" />
            <circle cx="9.6" cy="3.85" r="0.65" />
          </g>
        </svg>
      );
    case "GBP":
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0l24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
          <path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.4" />
          <path d="M12 0v16M0 8h24" stroke="#FFFFFF" strokeWidth="5" />
          <path d="M12 0v16M0 8h24" stroke="#C8102E" strokeWidth="2.8" />
        </svg>
      );
    case "JPY":
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="16" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="4.5" fill="#BC002D" />
        </svg>
      );
    case "SGD":
      return (
        <svg viewBox="0 0 24 16" className={base} aria-hidden="true">
          <rect width="24" height="8" fill="#EF3340" />
          <rect y="8" width="24" height="8" fill="#FFFFFF" />
          <circle cx="5.2" cy="4" r="2.6" fill="#FFFFFF" />
          <circle cx="6.2" cy="4" r="2.2" fill="#EF3340" />
          <g fill="#FFFFFF">
            <circle cx="7.9" cy="2.3" r="0.45" />
            <circle cx="9.3" cy="3.3" r="0.45" />
            <circle cx="8.8" cy="4.9" r="0.45" />
            <circle cx="7.1" cy="4.9" r="0.45" />
            <circle cx="6.6" cy="3.3" r="0.45" />
          </g>
        </svg>
      );
  }
}

/** ตัวเลือกสกุลเงินของราคาเดิมบนหน้าแรก พร้อมธงชาติ */
export function CurrencyPicker() {
  const currency = useCurrency();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const current = CURRENCIES[currency];

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="เลือกสกุลเงิน"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/[0.1] bg-zinc-900/80 px-3 py-2 text-xs text-zinc-200 shadow-sm backdrop-blur transition hover:border-white/25 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
      >
        <CountryFlag code={currency} />
        <span className="font-semibold text-zinc-50">{currency}</span>
        <span className="hidden text-zinc-400 sm:inline">· {current.name}</span>
        <svg
          className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-150 ${open ? "rotate-180 text-emerald-400" : ""}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="รายการสกุลเงิน"
          className="absolute left-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-white/[0.1] bg-zinc-950/95 p-1.5 shadow-2xl shadow-black/70 backdrop-blur-xl lg:left-auto lg:right-0"
        >
          {CURRENCY_CODES.map((code) => {
            const info = CURRENCIES[code];
            const selected = code === currency;
            return (
              <li key={code} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    setCurrency(code);
                    setOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition ${
                    selected
                      ? "bg-emerald-500/15 text-emerald-200"
                      : "text-zinc-300 hover:bg-white/[0.06] hover:text-zinc-50"
                  }`}
                >
                  <CountryFlag code={code} />
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold">{code}</span>
                    <span className="ml-1.5 text-xs text-zinc-400">{info.name}</span>
                  </span>
                  <span className="text-xs font-medium text-zinc-500">{info.symbol}</span>
                  {selected && (
                    <svg className="h-4 w-4 shrink-0 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
                      <path d="m5 12 5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
