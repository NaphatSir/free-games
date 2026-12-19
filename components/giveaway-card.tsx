import { convertWorth, type CurrencyCode, type Rates } from "@/lib/currency";
import { formatRemaining, isEndingSoon } from "@/lib/format";
import { getStore, TYPE_LABELS } from "@/lib/stores";
import type { GiveawayView } from "@/lib/giveaways";

interface Props {
  item: GiveawayView;
  currency: CurrencyCode;
  rates: Rates;
  now: number;
}

export function GiveawayCard({ item, currency, rates, now }: Props) {
  const store = getStore(item.store);
  const upcoming = item.status === "upcoming";
  const price = convertWorth(item.worth, currency, rates);
  const remaining = formatRemaining(item.endsAt, item.sources, now);
  const endingSoon = !upcoming && isEndingSoon(item.endsAt, item.sources, now);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-zinc-900/75 ring-1 ring-white/[0.08] transition duration-300 hover:-translate-y-0.5 hover:bg-zinc-900 hover:ring-emerald-400/35 hover:shadow-[0_18px_40px_-16px_rgba(34,197,94,0.22)]">
      <div className="relative aspect-[16/9] overflow-hidden bg-zinc-800/90">
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 text-zinc-600">
            <svg className="h-10 w-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
              <rect x="2" y="6" width="20" height="12" rx="4" />
              <path d="M6 12h4M8 10v4M15 11h.01M18 13h.01" strokeLinecap="round" />
            </svg>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-zinc-950/85 via-zinc-950/25 to-transparent"
        />

        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-xs font-medium backdrop-blur-md ${
                store?.badge ?? "border border-white/15 bg-zinc-900/85 text-zinc-100"
              }`}
            >
              {store && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${store.dot}`} />}
              {store?.name ?? item.store}
            </span>
            <span className="rounded-lg border border-white/10 bg-zinc-950/75 px-2 py-0.5 text-xs text-zinc-200 backdrop-blur-md">
              {TYPE_LABELS[item.type]}
            </span>
          </div>

          <div className="shrink-0">
            {upcoming ? (
              <span className="inline-block rounded-lg border border-sky-400/35 bg-sky-950/85 px-2 py-0.5 text-[11px] font-semibold text-sky-200 backdrop-blur-md">
                เร็ว ๆ นี้
              </span>
            ) : (
              <span className="inline-block rounded-lg bg-emerald-500 px-2 py-0.5 text-[11px] font-bold tracking-wide text-zinc-950 shadow-sm shadow-emerald-500/30">
                -100%
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3
          title={item.title}
          className="line-clamp-2 min-h-[2.625rem] text-[15px] font-bold leading-snug text-zinc-50 transition group-hover:text-white"
        >
          {item.title}
        </h3>

        <div className="flex min-h-[1.75rem] flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm">
            {price && (
              <span className="text-zinc-400 tabular-nums">
                {price.approx && "≈"}
                <s>{price.text}</s>
              </span>
            )}
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/25">
              ฟรี
            </span>
          </div>

          {upcoming
            ? item.startText && (
                <p className="inline-flex items-center gap-1.5 rounded-md bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-300 ring-1 ring-sky-400/20">
                  <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="3" />
                    <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
                  </svg>
                  เริ่ม {item.startText}
                </p>
              )
            : remaining && (
                <p
                  title={`รับได้ถึง ${item.deadlineText}`}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium tabular-nums ring-1 ${
                    endingSoon
                      ? "bg-rose-500/15 text-rose-300 ring-rose-400/35"
                      : "bg-amber-500/10 text-amber-300 ring-amber-400/20"
                  }`}
                >
                  {endingSoon ? (
                    <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-rose-400" />
                  ) : (
                    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                  {remaining}
                </p>
              )}
        </div>

        <div className="mt-auto space-y-2.5 pt-1">
          {upcoming ? (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-2.5 text-sm font-semibold text-sky-200 transition hover:border-sky-400/50 hover:bg-sky-500/20 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <span>ดูหน้าเกมบน {store?.name ?? "Epic"}</span>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          ) : (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-green-400 px-4 py-2.5 text-sm font-bold text-zinc-950 shadow-md shadow-emerald-500/15 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <span>ไปรับเกม</span>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          )}

          <details className="group/details w-full text-sm text-zinc-300">
            <summary className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-zinc-950/50 px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-white/15 hover:text-zinc-100">
              <span>วิธีรับเกม</span>
              <svg
                className="h-4 w-4 text-zinc-500 transition-transform duration-200 group-open/details:rotate-180 group-open/details:text-emerald-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </summary>
            <div className="mt-2 space-y-3 rounded-xl border border-white/[0.06] bg-zinc-950/85 p-3.5 text-xs leading-relaxed">
              {store && (
                <div className="space-y-2">
                  <ol className="space-y-1.5">
                    {store.claimSteps.map((step, idx) => (
                      <li key={step} className="flex items-start gap-2 text-zinc-200">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[10px] font-bold text-emerald-300">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="rounded-lg bg-white/[0.03] p-2.5 text-zinc-400">{store.installNote}</p>
                </div>
              )}
              {item.instructions && (
                <div className="border-t border-white/[0.06] pt-2.5">
                  <p className="mb-1 text-[11px] font-medium text-zinc-500">ขั้นตอนจากหน้าแจก (ภาษาอังกฤษ)</p>
                  <p className="whitespace-pre-line text-zinc-400">{item.instructions}</p>
                </div>
              )}
            </div>
          </details>
        </div>
      </div>
    </article>
  );
}
