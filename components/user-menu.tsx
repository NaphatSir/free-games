import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { SignInButton, SignOutButton } from "./auth-buttons";

/** มุมขวาบน: ปุ่ม login หรือชื่อผู้ใช้ (อ่าน cookie → อยู่ใน <Suspense> ของ layout) */
export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return <SignInButton label="เข้าสู่ระบบ" />;

  return (
    <div className="flex items-center gap-3">
      <Link href="/settings" className="flex items-center gap-2 text-sm text-zinc-300 hover:text-zinc-50">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="h-7 w-7 rounded-full" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-700 text-xs">
            {user.name.slice(0, 1)}
          </span>
        )}
        <span className="hidden max-w-[10rem] truncate sm:inline">{user.name}</span>
      </Link>
      <SignOutButton />
    </div>
  );
}
