import { Header } from "@/components/shared/Header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-navy-100">
      <Header />
      <main className="container flex-1 py-8">{children}</main>
    </div>
  );
}
