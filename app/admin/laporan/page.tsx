"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/axios";
import toast from "react-hot-toast";
import { ExternalLink, Check, X, Clock, Eye, Info } from "lucide-react";

/* ================= TYPES ================= */

type Proposal = {
  _id: string;
  title: string;
  category: string;
  schoolName: string;
  npsn: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  targetAmount: number;
  createdAt: string;
};

export default function AdminLaporanPage() {
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [confirmModal, setConfirmModal] = useState<{ show: boolean, id: string, status: string } | null>(null);

  // Guard login
  useEffect(() => {
    const ok = localStorage.getItem("admin_auth") === "true";
    if (!ok) window.location.href = "/admin";
    loadReports();
  }, []);

  async function loadReports() {
    setLoading(true);
    try {
      // Fetch all reports (Admin view)
      const res = await api.get("/reports/admin/all");
      setReports(res.data);
    } catch (error) {
      console.error(error);
      toast.error("Gagal memuat data laporan");
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    try {
      const res = await api.put(`/reports/admin/${id}/status`, { status });
      if (res.data) {
        toast.success(`Laporan berhasil di${status === 'approved' ? 'setujui' : 'tolak'}`);
        // Update local state
        setReports(prev => prev.map(r => r._id === id ? { ...r, status } : r));
        setConfirmModal(null);
        setSelectedReport(null);
      }
    } catch (error) {
      console.error(error);
      toast.error("Gagal memperbarui status laporan");
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter((r) => {
      // Safe access
      const school = r.user?.schoolName || r.proposal?.schoolName || "";
      const title = r.title || "";
      const propTitle = r.proposal?.title || "";

      return (
        school.toLowerCase().includes(q) ||
        title.toLowerCase().includes(q) ||
        propTitle.toLowerCase().includes(q)
      );
    });
  }, [reports, query]);

  return (
    <div className="flex flex-col h-full animate-fade-in">
      {/* HEADER */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-[#B2F5EA]">
        <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="text-xs font-bold text-[#6B8E8B] uppercase tracking-wider">Laporan</div>
            <h1 className="text-2xl font-extrabold text-[#0F2F2E] tracking-tight">
              Laporan Pertanggungjawaban
            </h1>
          </div>

          <div className="flex items-center gap-3 w-full lg:w-auto">
            <div className="relative group w-full lg:w-80">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B8E8B] transition group-focus-within:text-[#40E0D0]">
                <SearchIcon />
              </div>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari sekolah, judul laporan..."
                className="w-full rounded-2xl border border-[#B2F5EA] bg-white/50 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#40E0D0] focus:bg-white focus:ring-4 focus:ring-[#40E0D0]/10 transition-all font-medium text-[#0F2F2E] placeholder:text-[#6B8E8B]/70"
              />
            </div>
            <button
              onClick={loadReports}
              className="p-2.5 rounded-xl border border-[#B2F5EA] bg-white text-[#1E8F86] hover:bg-[#E6FFFA] transition"
            >
              <RefreshIcon />
            </button>
          </div>
        </div>
      </header>

      {/* CONTENT */}
      <main className="p-4 sm:p-6 lg:p-8 flex-1 space-y-6 max-w-[1600px] mx-auto w-full">

        {/* Card Container */}
        <div className="rounded-[2.5rem] bg-white/60 backdrop-blur-xl border border-[#B2F5EA] shadow-xl shadow-[#40E0D0]/5 overflow-hidden flex flex-col min-h-[400px]">
          <div className="px-8 py-6 border-b border-[#B2F5EA]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#0F2F2E]">
                Laporan Masuk
              </h2>
              <p className="text-sm text-[#6B8E8B] font-medium mt-1">
                Rekap penggunaan dana dari sekolah penerima bantuan.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-[#E6FFFA] rounded-lg text-xs font-bold text-[#40E0D0] border border-[#B2F5EA]">
                {filtered.length} Laporan
              </span>
            </div>
          </div>

          <div className="flex-1">
            {loading ? (
              <div className="flex justify-center py-20 text-[#40E0D0]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-current"></div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#E6FFFA] flex items-center justify-center text-[#40E0D0] mb-4">
                  <InboxIcon />
                </div>
                <div className="text-lg font-bold text-[#0F2F2E]">
                  Tidak ada laporan
                </div>
                <p className="mt-2 text-sm text-[#6B8E8B]">
                  Belum ada laporan pertanggungjawaban yang masuk.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#E6FFFA]/50 text-[#0F2F2E] text-xs uppercase tracking-wider font-bold border-b border-[#B2F5EA]">
                      <th className="px-6 py-4 w-16 text-center">No</th>
                      <th className="px-6 py-4">Sekolah / Pengguna</th>
                      <th className="px-6 py-4">Judul Laporan</th>
                      <th className="px-6 py-4">Kampanye Terkait</th>
                      <th className="px-6 py-4 text-right">Nominal</th>
                      <th className="px-6 py-4 text-center">Tanggal</th>
                      <th className="px-6 py-4 text-center">Bukti</th>
                      <th className="px-6 py-4 text-center">Status</th>
                      <th className="px-6 py-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#B2F5EA]/30 text-sm">
                    {filtered.map((r, idx) => (
                      <tr
                        key={r._id}
                        className="hover:bg-[#E6FFFA]/40 transition group"
                      >
                        <td className="px-6 py-4 text-center text-[#6B8E8B] font-medium">{idx + 1}</td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-[#0F2F2E]">{r.user?.schoolName || r.proposal?.schoolName || "Sekolah Tidak Diketahui"}</div>
                          <div className="text-xs text-[#6B8E8B] font-mono">{r.user?.npsn || "-"}</div>
                        </td>
                        <td className="px-6 py-4 font-bold text-[#0F2F2E]">
                          {r.title}
                          <div className="text-[10px] text-[#6B8E8B] font-normal line-clamp-1">{r.description}</div>
                        </td>
                        <td className="px-6 py-4 text-[#4A6F6C] text-xs">
                          {r.proposal?.title || r.proposal?.schoolName || "-"}
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-[#0F2F2E]">
                          {formatRupiah(r.amount || 0)}
                        </td>
                        <td className="px-6 py-4 text-center text-[#6B8E8B] text-xs">
                          {new Date(r.transactionDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {r.evidence ? (
                            <a href={r.evidence} target="_blank" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 text-xs font-bold hover:bg-blue-100 transition">
                              <ExternalLink size={12} /> Lihat
                            </a>
                          ) : (
                            <span className="text-xs text-gray-400 italic">N/A</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <StatusPill status={r.status} />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setSelectedReport(r)}
                              className="p-2 rounded-lg bg-[#E6FFFA] text-[#1E8F86] hover:bg-[#B2F5EA] transition border border-[#B2F5EA]"
                              title="Lihat Detail"
                            >
                              <Eye size={16} />
                            </button>
                            {r.status === 'submitted' && (
                              <>
                                <button
                                  onClick={() => setConfirmModal({ show: true, id: r._id, status: 'approved' })}
                                  className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition border border-green-100"
                                  title="Setujui"
                                >
                                  <Check size={16} />
                                </button>
                                <button
                                  onClick={() => setConfirmModal({ show: true, id: r._id, status: 'rejected' })}
                                  className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition border border-red-100"
                                  title="Tolak"
                                >
                                  <X size={16} />
                                </button>
                              </>
                            )}
                            {r.status === 'approved' && (
                              <button
                                onClick={() => setConfirmModal({ show: true, id: r._id, status: 'submitted' })}
                                className="p-2 rounded-lg bg-slate-50 text-slate-400 hover:bg-slate-100 transition border border-slate-100"
                                title="Kembalikan ke Menunggu"
                              >
                                <Clock size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* DETAIL MODAL */}
      {selectedReport && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-[#0F2F2E]/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden border border-[#B2F5EA] flex flex-col max-h-[90vh]">
            <div className="p-8 border-b border-[#B2F5EA]/30 flex justify-between items-start bg-gradient-to-br from-[#E6FFFA]/50 to-white">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <StatusPill status={selectedReport.status} />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Detail Laporan</span>
                </div>
                <h3 className="text-2xl font-black text-[#0F2F2E]">
                  {selectedReport.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedReport(null)}
                className="p-2 rounded-xl bg-slate-100 text-slate-400 hover:bg-slate-200 transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-8 overflow-y-auto space-y-8">
              {/* School & Info */}
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <div className="text-[10px] font-black text-[#1E8F86] uppercase tracking-widest mb-1.5">Sekolah</div>
                  <div className="font-bold text-[#0F2F2E]">{selectedReport.user?.schoolName || selectedReport.proposal?.schoolName}</div>
                  <div className="text-xs text-[#6B8E8B] font-mono">NPSN: {selectedReport.user?.npsn || "-"}</div>
                </div>
                <div>
                  <div className="text-[10px] font-black text-[#1E8F86] uppercase tracking-widest mb-1.5">Kampanye</div>
                  <div className="font-bold text-[#0F2F2E]">{selectedReport.proposal?.title}</div>
                </div>
              </div>

              {/* Transaction details */}
              <div className="p-6 rounded-3xl bg-slate-50 border border-slate-100 grid grid-cols-2 gap-6">
                <div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Tanggal Transaksi</div>
                  <div className="font-bold text-[#0F2F2E]">{new Date(selectedReport.transactionDate).toLocaleDateString("id-ID", { dateStyle: 'long' })}</div>
                </div>
                <div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Nominal</div>
                  <div className="text-xl font-black text-[#1E8F86]">{formatRupiah(selectedReport.amount)}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Penerima Dana</div>
                  <div className="font-bold text-[#0F2F2E]">{selectedReport.recipient || "-"}</div>
                </div>
              </div>

              {/* Description */}
              <div>
                <div className="text-[10px] font-black text-[#1E8F86] uppercase tracking-widest mb-2 flex items-center gap-2">
                  <Info size={12} /> Penjelasan Pengeluaran
                </div>
                <div className="p-6 rounded-3xl bg-[#F0FDFA] border border-[#B2F5EA] text-sm text-[#0F2F2E] leading-relaxed whitespace-pre-wrap font-medium">
                  {selectedReport.description || "Tidak ada deskripsi."}
                </div>
              </div>

              {/* Evidence */}
              <div>
                <div className="text-[10px] font-black text-[#1E8F86] uppercase tracking-widest mb-3">Bukti Dokumentasi</div>
                {selectedReport.evidence ? (
                  <div className="relative group rounded-3xl overflow-hidden border-2 border-[#B2F5EA] bg-slate-100 aspect-video flex items-center justify-center">
                    <img
                      src={selectedReport.evidence}
                      alt="Evidence"
                      className="w-full h-full object-contain"
                    />
                    <a
                      href={selectedReport.evidence}
                      target="_blank"
                      className="absolute inset-0 bg-[#0F2F2E]/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <button className="px-6 py-2.5 bg-white text-[#0F2F2E] rounded-xl text-xs font-black shadow-xl flex items-center gap-2">
                        <ExternalLink size={14} /> LIHAT UKURAN PENUH
                      </button>
                    </a>
                  </div>
                ) : (
                  <div className="p-8 rounded-3xl border-2 border-dashed border-slate-200 text-center text-slate-400 text-sm font-bold">
                    Tidak ada bukti yang diunggah
                  </div>
                )}
              </div>
            </div>

            <div className="p-8 border-t border-[#B2F5EA]/30 bg-slate-50 flex gap-3">
              {selectedReport.status === 'submitted' && (
                <>
                  <button
                    onClick={() => setConfirmModal({ show: true, id: selectedReport._id, status: 'approved' })}
                    className="flex-1 py-4 bg-[#1E8F86] text-white rounded-2xl font-black text-xs shadow-lg shadow-[#1E8F86]/20 hover:bg-[#0F2F2E] transition active:scale-[0.98]"
                  >
                    SETUJUI LAPORAN
                  </button>
                  <button
                    onClick={() => setConfirmModal({ show: true, id: selectedReport._id, status: 'rejected' })}
                    className="flex-1 py-4 bg-white text-red-500 border-2 border-red-500 rounded-2xl font-black text-xs hover:bg-red-50 transition active:scale-[0.98]"
                  >
                    TOLAK LAPORAN
                  </button>
                </>
              )}
              {selectedReport.status !== 'submitted' && (
                <button
                  onClick={() => setSelectedReport(null)}
                  className="w-full py-4 bg-white text-[#0F2F2E] border-2 border-slate-200 rounded-2xl font-black text-xs hover:bg-slate-50 transition"
                >
                  TUTUP DETAIL
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PREMIUM CONFIRMATION MODAL */}
      {confirmModal && confirmModal.show && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#0F2F2E]/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden border border-[#B2F5EA] flex flex-col p-8 items-center text-center space-y-6">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center ${confirmModal.status === 'approved' ? 'bg-green-50 text-green-500 border-2 border-green-100' :
              confirmModal.status === 'rejected' ? 'bg-red-50 text-red-500 border-2 border-red-100' :
                'bg-blue-50 text-blue-500 border-2 border-blue-100'
              }`}>
              {confirmModal.status === 'approved' ? <Check size={40} strokeWidth={3} /> :
                confirmModal.status === 'rejected' ? <X size={40} strokeWidth={3} /> :
                  <Clock size={40} strokeWidth={3} />}
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-black text-[#0F2F2E]">
                {confirmModal.status === 'approved' ? 'Setujui Laporan?' :
                  confirmModal.status === 'rejected' ? 'Tolak Laporan?' :
                    'Kembalikan Status?'}
              </h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed">
                {confirmModal.status === 'approved' ? 'Tindakan ini akan memotong saldo anggaran sekolah secara resmi.' :
                  confirmModal.status === 'rejected' ? 'Laporan akan ditandai sebagai ditolak dan sekolah perlu merevisinya.' :
                    'Status akan dikembalikan menjadi menunggu moderasi admin.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full pt-2">
              <button
                onClick={() => setConfirmModal(null)}
                className="py-3 bg-slate-100 text-slate-500 rounded-2xl text-[10px] font-black hover:bg-slate-200 transition"
              >
                BATALKAN
              </button>
              <button
                onClick={() => updateStatus(confirmModal.id, confirmModal.status)}
                className={`py-3 text-white rounded-2xl text-[10px] font-black shadow-xl transition active:scale-[0.98] ${confirmModal.status === 'approved' ? 'bg-[#1E8F86] shadow-green-500/20 hover:bg-[#0F2F2E]' :
                  confirmModal.status === 'rejected' ? 'bg-red-500 shadow-red-500/20 hover:bg-red-600' :
                    'bg-blue-500 shadow-blue-500/20 hover:bg-blue-600'
                  }`}
              >
                YA, KONFIRMASI
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const config: any = {
    draft: { bg: 'bg-gray-100', text: 'text-gray-500', label: 'Draft' },
    submitted: { bg: 'bg-blue-100', text: 'text-blue-600', label: 'Menunggu' },
    approved: { bg: 'bg-green-100', text: 'text-green-600', label: 'Disetujui' },
    rejected: { bg: 'bg-red-100', text: 'text-red-500', label: 'Ditolak' }
  };

  const { bg, text, label } = config[status] || config.draft;

  return (
    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${bg} ${text} border border-current opacity-70`}>
      {label}
    </span>
  );
}

function formatRupiah(n: number) {
  if (!n) return "Rp 0";
  return "Rp " + new Intl.NumberFormat("id-ID").format(n);
}

// ICONS
function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
  );
}

function RefreshIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></svg>
  );
}

function InboxIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></svg>
  );
}
