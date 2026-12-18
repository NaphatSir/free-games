import { getStore, TYPE_LABELS } from "@/lib/stores";
import type { GiveawayView } from "@/lib/giveaways";

export function GiveawayCard({ item }: { item: GiveawayView }) {
  const store = getStore(item.store);
  const upcoming = item.status === "upcoming";

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900">
      <div className="relative aspect-[16/9] bg-zinc-800">
        {item.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
        )}
        <div className="absolute left-2 top-2 flex gap-1">
          <span className={`rounded px-2 py-0.5 text-xs font-medium ${store?.badge ?? "bg-zinc-700"}`}>
            {store?.name ?? item.store}
          </span>
          <span className="rounded bg-black/70 px-2 py-0.5 text-xs text-zinc-200">
            {TYPE_LABELS[item.type]}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-bold leading-snug text-zinc-50">{item.title}</h3>

        <div className="text-sm">
          {item.worth ? (
            <span className="text-zinc-400">
              <s>{item.worth}</s> <b className="text-green-400">ฟรี</b>
            </span>
          ) : (
            <b className="text-green-400">ฟรี</b>
          )}
        </div>

        {upcoming
          ? item.startText && <p className="text-sm text-sky-300">เริ่มแจก {item.startText}</p>
          : item.deadlineText && <p className="text-sm text-amber-300">รับได้ถึง {item.deadlineText}</p>}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
          {!upcoming && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-green-500 px-4 py-2 text-sm font-bold text-green-950 hover:bg-green-400"
            >
              ไปรับเกม
            </a>
          )}
          <details className="w-full text-sm text-zinc-300 [&[open]>summary]:text-zinc-100">
            <summary className="inline-block py-1 text-zinc-400 underline underline-offset-2 hover:text-zinc-100">
              วิธีรับ
            </summary>
            <div className="mt-2 space-y-3 rounded-md bg-zinc-950 p-3">
              {store && (
                <div>
                  <ol className="list-decimal space-y-1 pl-5">
                    {store.claimSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <p className="mt-2 text-zinc-400">{store.installNote}</p>
                </div>
              )}
              {item.instructions && (
                <div>
                  <p className="text-xs text-zinc-500">ขั้นตอนจากหน้าแจก (ภาษาอังกฤษ)</p>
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
