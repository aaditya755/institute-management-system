import MobileSidebar from "@/components/layout/MobileSidebar";
import Sidebar from "@/components/layout/Sidebar";
import { requireSession } from "@/lib/auth-helpers";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const role = session.user.role;
  const user = { name: session.user.name, email: session.user.email };

  return (
    <div className="relative z-10 flex min-h-screen bg-transparent">
      <div className="hidden md:flex print:hidden">
        <Sidebar role={role} user={user} />
      </div>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <MobileSidebar role={role} user={user} />

        <div className="px-4 py-6 md:px-6">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </div>
      </div>
    </div>
  );
}
