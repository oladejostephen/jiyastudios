import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "./sign-out-button";
import {
  Calendar,
  Users,
  Briefcase,
  Camera,
  DoorOpen,
  Receipt,
  Wallet,
  LayoutDashboard,
  ClipboardList,
  UserCog,
} from "lucide-react";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/calendar", label: "Calendar", icon: Calendar },
  { href: "/admin/bookings", label: "Bookings", icon: ClipboardList },
  { href: "/admin/clients", label: "Clients", icon: Users },
  { href: "/admin/services", label: "Services", icon: Briefcase },
  { href: "/admin/rooms", label: "Rooms", icon: DoorOpen },
  { href: "/admin/staff", label: "Staff", icon: UserCog },
  { href: "/admin/equipment", label: "Equipment", icon: Camera },
  { href: "/admin/invoices", label: "Invoices", icon: Receipt },
  { href: "/admin/expenses", label: "Expenses", icon: Wallet },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 border-r bg-secondary/30 md:flex md:flex-col">
        <div className="border-b p-4">
          <div className="text-sm font-semibold">{process.env.NEXT_PUBLIC_STUDIO_NAME || "Jiha Studios"}</div>
          <div className="text-xs text-muted-foreground">Admin</div>
        </div>
        <nav className="flex-1 space-y-0.5 p-2 text-sm">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground"
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="border-t p-3">
          <div className="mb-2 truncate text-xs text-muted-foreground">{user.email}</div>
          <SignOutButton />
        </div>
      </aside>
      <main className="flex-1 overflow-x-hidden">
        <header className="flex items-center justify-between border-b px-6 py-3 md:hidden">
          <Link href="/admin" className="text-sm font-semibold">{process.env.NEXT_PUBLIC_STUDIO_NAME}</Link>
          <SignOutButton />
        </header>
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
