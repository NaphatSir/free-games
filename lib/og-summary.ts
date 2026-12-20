import "server-only";
import { sumWorth } from "@/lib/currency";
import { hasEnded } from "@/lib/format";
import { getGiveawayListing } from "@/lib/giveaways";
import { STORES, type StoreKey } from "@/lib/stores";

export interface StoreCount {
  key: StoreKey;
  shortName: string;
  color: string;
  count: number;
}

export interface OgSummary {
  activeCount: number;
  worthText: string | null;
  stores: StoreCount[];
  activeStoreText: string | null;
}

const STORE_META: Record<StoreKey, { shortName: string; color: string }> = {
  steam: { shortName: "Steam", color: "#38bdf8" },
  epic: { shortName: "Epic", color: "#e4e4e7" },
  gog: { shortName: "GOG", color: "#c084fc" },
  itch: { shortName: "itch.io", color: "#fb7185" },
  ubisoft: { shortName: "Ubisoft", color: "#60a5fa" },
  ea: { shortName: "EA", color: "#fb923c" },
  battlenet: { shortName: "Battle.net", color: "#22d3ee" },
};

const EMPTY_STORES: readonly StoreCount[] = STORES.map((s) => ({
  key: s.key,
  ...STORE_META[s.key],
  count: 0,
}));

export async function getOgSummary(): Promise<OgSummary> {
  try {
    const listing = await getGiveawayListing();
    const now = Date.now();
    const active = listing.active.filter((g) => !hasEnded(g.endsAt, g.sources, now));

    if (active.length === 0) {
      return { activeCount: 0, worthText: null, stores: [...EMPTY_STORES], activeStoreText: null };
    }

    const counts = new Map<StoreKey, number>();
    for (const g of active) {
      counts.set(g.store, (counts.get(g.store) ?? 0) + 1);
    }

    const stores: StoreCount[] = STORES.map((s) => ({
      key: s.key,
      ...STORE_META[s.key],
      count: counts.get(s.key) ?? 0,
    }));

    const worth = sumWorth(
      active.map((g) => g.worth),
      "THB",
      listing.rates,
    );

    const activeStoreText =
      stores
        .filter((s) => s.count > 0)
        .sort((a, b) => b.count - a.count)
        .map((s) => `${s.shortName} (${s.count})`)
        .join(", ") || null;

    return {
      activeCount: active.length,
      worthText: worth ? `${worth.text}+` : null,
      stores,
      activeStoreText,
    };
  } catch {
    return { activeCount: 0, worthText: null, stores: [...EMPTY_STORES], activeStoreText: null };
  }
}
