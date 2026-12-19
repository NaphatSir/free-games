import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { SignInButton, SignOutButton } from "./auth-buttons";

/** มุมขวาบน: ปุ่ม login หรือชื่อผู้ใช้ (อ่าน cookie → อยู่ใน <Suspense> ของ layout) */
export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return <SignInButton label="เข้าสู่ระบบ" />;

  return (
    <div className="flex items-center gap-1.5">
      <Link
        href="/settings"
        className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-zinc-900/80 py-1 pl-1 pr-3 text-sm text-zinc-200 transition hover:border-emerald-400/40 hover:text-white"
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.image}
            alt=""
            className="h-7 w-7 rounded-full ring-1 ring-white/15"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
            {user.name.slice(0, 1)}
          </span>
        )}
        <span className="hidden max-w-[9rem] truncate text-xs font-medium sm:inline">{user.name}</span>
      </Link>
      <SignOutButton />
    </div>
  );
}
