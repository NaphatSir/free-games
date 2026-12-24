import {
  ArrowUpRightIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  GamepadIcon,
} from "@/components/icons";
import { convertWorth, type CurrencyCode, type Rates } from "@/lib/currency";
import { formatRemaining, isEndingSoon } from "@/lib/format";
import { getStore, TYPE_LABELS } from "@/lib/stores";
import type { GiveawayView } from "@/lib/giveaways";

interface Props {
  item: GiveawayView;
  currency: CurrencyCode;
  rates: Rates;
  now: number;
  /** อยู่แถวบนสุดของหน้า → โหลดรูปทันทีแทน lazy */
  priority?: boolean;
  /** ผู้ใช้ติ๊กว่ารับแล้ว (จำในเบราว์เซอร์) */
  claimed?: boolean;
  /** มี = แสดงปุ่มติ๊ก "รับแล้ว" */
  onToggleClaimed?: () => void;
}

export function GiveawayCard({
  item,
  currency,
  rates,
  now,
  priority = false,
  claimed = false,
  onToggleClaimed,
}: Props) {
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
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.04] ${
              claimed ? "opacity-45 saturate-50" : ""
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 text-zinc-600">
            <GamepadIcon className="h-10 w-10" strokeWidth={1.5} />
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
            ) : claimed ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-zinc-950/85 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 backdrop-blur-md">
                <CheckIcon className="h-3 w-3" strokeWidth={3} />
                รับแล้ว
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
          className={`line-clamp-2 min-h-[2.625rem] text-[15px] font-bold leading-snug transition group-hover:text-white ${
            claimed ? "text-zinc-400" : "text-zinc-50"
          }`}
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
                  <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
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
                    <ClockIcon className="h-3.5 w-3.5 shrink-0" />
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
              <ArrowUpRightIcon className="h-4 w-4" />
            </a>
          ) : (
            <div className="flex items-stretch gap-2">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  claimed
                    ? "border-white/[0.1] bg-zinc-800/60 text-zinc-300 hover:border-white/25 hover:text-white"
                    : "border-transparent bg-gradient-to-r from-emerald-500 to-green-400 text-zinc-950 shadow-md shadow-emerald-500/15 hover:brightness-110"
                }`}
              >
                <span>ไปรับเกม</span>
                <ArrowUpRightIcon className="h-4 w-4" strokeWidth={2.2} />
              </a>
              {onToggleClaimed && (
                <button
                  type="button"
                  onClick={onToggleClaimed}
                  aria-pressed={claimed}
                  aria-label={`ทำเครื่องหมายว่ารับ ${item.title} แล้ว`}
                  title={claimed ? "ยกเลิกเครื่องหมายรับแล้ว" : "ทำเครื่องหมายว่ารับแล้ว (จำในเบราว์เซอร์นี้)"}
                  className={`inline-flex w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    claimed
                      ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                      : "border-white/[0.1] bg-zinc-950/50 text-zinc-500 hover:border-emerald-400/40 hover:text-emerald-300"
                  }`}
                >
                  <CheckIcon className="h-5 w-5" strokeWidth={2.4} />
                </button>
              )}
            </div>
          )}

          <details className="group/details w-full text-sm text-zinc-300">
            <summary className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-zinc-950/50 px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-white/15 hover:text-zinc-100">
              <span>วิธีรับเกม</span>
              <ChevronDownIcon className="h-4 w-4 text-zinc-500 transition-transform duration-200 group-open/details:rotate-180 group-open/details:text-emerald-400" />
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
