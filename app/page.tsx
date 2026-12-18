import { connection } from "next/server";
import { Suspense } from "react";
import { GiveawayBrowser } from "@/components/giveaway-browser";
import { getGiveawayListing } from "@/lib/giveaways";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-zinc-50">เกมแจกฟรีตอนนี้</h1>
        <p className="max-w-2xl text-zinc-400">
          รวมเกม PC และ DLC ที่แจกให้เก็บถาวรจาก Steam, Epic, GOG, itch.io, Ubisoft, EA และ Battle.net
          เข้าสู่ระบบด้วย Gmail เพื่อรับอีเมลทันทีเมื่อมีของใหม่ในร้านที่คุณเลือก
        </p>
      </section>

      <Suspense fallback={<ListingSkeleton />}>
        <Listing />
      </Suspense>
    </main>
  );
}

async function Listing() {
  await connection(); // อ่าน DB ตอนมีคนเปิดหน้า (ไม่ต้องต่อ DB ตอน build)
  const listing = await getGiveawayListing();
  if (listing.active.length === 0 && listing.upcoming.length === 0 && !listing.updatedText) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-800 p-8 text-center text-zinc-400">
        ยังไม่มีข้อมูล — ระบบจะดึงรายการเกมฟรีรอบแรกภายในหนึ่งชั่วโมง
      </p>
    );
  }
  return <GiveawayBrowser listing={listing} />;
}

function ListingSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-80 animate-pulse rounded-lg bg-zinc-900" />
      ))}
    </div>
  );
}
