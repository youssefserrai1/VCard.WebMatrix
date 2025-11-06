import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { StatsCards } from "./StatsCards";
import { QRList } from "./QRList";
import { CreateQRButton } from "./CreateQRButton";

export function Dashboard() {
  const stats = useQuery(api.scans.getDashboardStats);
  const qrs = useQuery(api.qrs.listQRs, {});

  if (stats === undefined || qrs === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tableau de Bord</h1>
          <p className="text-gray-600">Gérez vos QR codes et analysez leurs performances</p>
        </div>
        <CreateQRButton />
      </div>

      {/* Stats Cards */}
      <StatsCards stats={stats} />

      {/* QR Codes List */}
      <div className="mt-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Mes QR Codes</h2>
          <div className="flex space-x-2">
            <button className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50">
              Tous
            </button>
            <button className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50">
              Actifs
            </button>
            <button className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50">
              En pause
            </button>
          </div>
        </div>
        <QRList qrs={qrs} />
      </div>
    </div>
  );
}
