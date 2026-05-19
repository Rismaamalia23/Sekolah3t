'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import Sidebar from '@/components/Sidebar';
import Header from '@/app/components/Header';
import {
  PieChart,
  DollarSign,
  Activity,
  Layers,
  Clock,
  CheckCircle,
  Calendar
} from 'lucide-react';

/* ================= MAIN PAGE COMPONENTS ================= */

function StatCard({ title, value, icon: Icon, gradient, subtext }: any) {
  return (
    <div className={`relative overflow-hidden bg-white p-6 rounded-2xl border border-[#B2F5EA]/50 shadow-sm hover:shadow-lg transition-all duration-300 group`}>
      <div className={`absolute -right-4 -top-4 w-24 h-24 bg-gradient-to-br ${gradient} opacity-[0.08] rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700`} />

      <div className="relative flex justify-between items-start">
        <div>
          <h3 className="text-[#6B8E8B] text-xs font-bold uppercase tracking-wider mb-2">{title}</h3>
          <p className="text-2xl font-bold text-[#0F2F2E] tracking-tight">{value}</p>
        </div>
        <div className={`p-3 rounded-xl bg-gradient-to-br ${gradient} text-white shadow-lg shadow-[#40E0D0]/10`}>
          <Icon size={22} strokeWidth={2} />
        </div>
      </div>
      {subtext && (
        <div className="mt-4 pt-4 border-t border-[#F1F5F9] flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#40E0D0]" />
          <p className="text-xs font-medium text-[#6B8E8B]">{subtext}</p>
        </div>
      )}
    </div>
  );
}

function StatusDistribution({ stats }: any) {
  // Only sum the status counts
  const total = (stats.draft || 0) + (stats.pending || 0) + (stats.approved || 0) + (stats.rejected || 0);

  return (
    <div className="bg-white p-8 rounded-2xl border border-[#B2F5EA]/50 shadow-sm transition-all">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-base font-bold text-[#0F2F2E] flex items-center gap-3">
          <span className="w-1.5 h-6 bg-[#40E0D0] rounded-full"></span>
          Status Pengajuan
        </h3>
        <div className="px-3 py-1 bg-[#F0FDFA] text-[#1E8F86] text-xs font-bold rounded-full border border-[#B2F5EA]">
          Total: {total}
        </div>
      </div>

      {total === 0 ? (
        <div className="h-48 flex flex-col items-center justify-center text-[#6B8E8B] text-sm gap-3">
          <div className="w-12 h-12 rounded-full border-2 border-dashed border-[#B2F5EA] flex items-center justify-center">
            <Activity size={20} className="text-[#40E0D0] opacity-30" />
          </div>
          <span className="italic">Belum ada data</span>
        </div>
      ) : (
        <div className="space-y-5">
          <StatusItem label="Draft" count={stats.draft} total={total} color="bg-gray-400" gradient="from-gray-300 to-gray-500" />
          <StatusItem label="Menunggu" count={stats.pending} total={total} color="bg-yellow-400" gradient="from-yellow-300 to-yellow-500" />
          <StatusItem label="Disetujui" count={stats.approved} total={total} color="bg-green-500" gradient="from-[#40E0D0] to-[#1E8F86]" />
          <StatusItem label="Ditolak" count={stats.rejected} total={total} color="bg-red-500" gradient="from-red-400 to-red-600" />
        </div>
      )}
    </div>
  );
}

function StatusItem({ label, count, total, color, gradient }: any) {
  const percentage = total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <div className="group cursor-default">
      <div className="flex justify-between text-sm mb-2 px-1">
        <span className="text-[#0F2F2E] font-semibold">{label}</span>
        <span className="text-[#6B8E8B] font-bold">{count} <span className="text-xs opacity-60 font-medium">({percentage}%)</span></span>
      </div>
      <div className="w-full bg-[#F1F5F9] rounded-full h-3 overflow-hidden p-0.5">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-1000 ease-out`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function RecentProposals({ proposals }: any) {
  const recent = proposals.slice(0, 5);

  return (
    <div className="bg-white p-8 rounded-2xl border border-[#B2F5EA]/50 shadow-sm transition-all">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-base font-bold text-[#0F2F2E] flex items-center gap-3">
          <span className="w-1.5 h-6 bg-[#40E0D0] rounded-full"></span>
          Aktivitas Terkini
        </h3>
        <Link href="/pengajuan" className="text-xs font-bold text-[#6B8E8B] hover:text-[#40E0D0] flex items-center gap-1 transition-all uppercase tracking-wider">
          Lihat Semua <Activity size={12} />
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="h-48 flex flex-col items-center justify-center text-[#6B8E8B] text-sm gap-3 italic">
          Belum ada aktivitas
        </div>
      ) : (
        <div className="space-y-4">
          {recent.map((p: any) => (
            <div key={p._id} className="group flex items-center gap-4 p-4 bg-[#F8FAFC]/70 hover:bg-[#F0FDFA] rounded-2xl transition-all border border-transparent hover:border-[#B2F5EA]/40">
              <div className={`w-1.5 h-10 rounded-full shrink-0
                                ${p.status === 'approved' ? 'bg-green-500' :
                  p.status === 'rejected' ? 'bg-red-500' :
                    p.status === 'pending' ? 'bg-yellow-400' : 'bg-gray-400'}
                            `} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[#0F2F2E] truncate group-hover:text-[#1E8F86] transition-colors">{p.title || 'Draft Tanpa Judul'}</p>
                <div className="flex items-center gap-3 mt-1.5">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded
                    ${p.status === 'approved' ? 'bg-green-100 text-green-700' :
                      p.status === 'rejected' ? 'bg-red-100 text-red-700' :
                        p.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-700'}
                  `}>
                    {p.status}
                  </span>
                  <span className="text-xs text-[#6B8E8B] flex items-center gap-1">
                    <Calendar size={12} /> {new Date(p.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-[#1E8F86]">
                  {p.targetAmount?.toLocaleString('id-ID') || 0}
                </p>
                <p className="text-[10px] text-[#6B8E8B] font-medium">Target Dana</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RingkasanPage() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [officialSchool, setOfficialSchool] = useState<any>(null);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [openSidebar, setOpenSidebar] = useState(false);

  // Data State
  const [proposals, setProposals] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalProposals: 0,
    totalTarget: 0,
    draft: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) {
      window.location.href = '/login';
      return;
    }

    try {
      const parsed = JSON.parse(stored);
      setUser(parsed);

      // Verification Check
      if (parsed.npsn) {
        fetch(`/api/verifikasi-sekolah?npsn=${parsed.npsn}`)
          .then(res => res.json())
          .then(json => {
            if (json?.data?.satuanPendidikan) {
              setVerified(true);
              setOfficialSchool(json.data.satuanPendidikan);
            } else {
              setVerified(false);
            }
          })
          .catch(() => setVerified(false));
      }

      // Fetch Proposals
      fetchData();
    } catch (e) {
      console.error("Failed to parse user", e);
      window.location.href = '/login';
    }
  }, []);

  const fetchData = async () => {
    try {
      const res = await api.get('/proposals');
      const data = res.data;
      setProposals(data);

      // Calculate Stats
      const newStats = {
        totalProposals: data.length,
        totalTarget: data.reduce((sum: number, item: any) => sum + (Number(item.targetAmount) || 0), 0),
        draft: data.filter((i: any) => i.status === 'draft').length,
        pending: data.filter((i: any) => i.status === 'pending').length,
        approved: data.filter((i: any) => i.status === 'approved').length,
        rejected: data.filter((i: any) => i.status === 'rejected').length
      };
      setStats(newStats);
    } catch (error) {
      console.error("Failed to fetch data", error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen flex bg-[#E6FFFA]">
      <Sidebar
        user={user}
        open={openSidebar}
        setOpen={setOpenSidebar}
        pathname={pathname}
        verified={verified}
        officialName={officialSchool?.nama}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          user={user}
          setOpen={setOpenSidebar}
          officialName={officialSchool?.nama}
          title="Ringkasan & Statistik"
        />

        <main className="p-4 md:p-8 max-w-6xl mx-auto w-full space-y-6">
          {/* Header Section */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0F2F2E]">Ringkasan Eksekutif</h1>
              <p className="text-sm text-[#4A6F6C]">Ikhtisar performa pengajuan dan statistik sekolah.</p>
            </div>
            <button
              onClick={() => router.push('/pengajuan')}
              className="bg-[#40E0D0] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#2CB1A6] transition shadow-lg shadow-[#40E0D0]/20 text-sm"
            >
              + Buat Pengajuan Baru
            </button>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Total Pengajuan"
              value={stats.totalProposals}
              icon={Layers}
              gradient="from-blue-400 to-blue-600"
            />
            <StatCard
              title="Total Dana"
              value={`Rp ${stats.totalTarget?.toLocaleString('id-ID') || 0}`}
              icon={DollarSign}
              gradient="from-[#40E0D0] to-[#1E8F86]"
              subtext="Akumulasi seluruh target"
            />
            <StatCard
              title="Menunggu Review"
              value={stats.pending}
              icon={Clock}
              gradient="from-yellow-400 to-orange-500"
            />
            <StatCard
              title="Disetujui"
              value={stats.approved}
              icon={CheckCircle}
              gradient="from-emerald-400 to-teal-600"
            />
          </div>

          {/* Charts & Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <StatusDistribution stats={stats} />
            <RecentProposals proposals={proposals} />
          </div>
        </main>
      </div>
    </div>
  );
}
