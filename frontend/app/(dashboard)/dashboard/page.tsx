import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListaLaudos } from "@/components/dashboard/ListaLaudos";
import { LimiteBanner } from "@/components/dashboard/LimiteBanner";

export default function DashboardPage() {
  console.log("[dashboard/page] render (server)");
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-navy-900">Meus laudos</h1>
        <Button asChild variant="accent">
          <Link href="/novo-laudo">
            <Plus className="h-4 w-4" />
            Novo laudo
          </Link>
        </Button>
      </div>
      <LimiteBanner />
      <ListaLaudos />
    </div>
  );
}
