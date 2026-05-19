"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/axios";
import {
  School, User, MapPin, FileText, ChevronRight,
  Search, Menu, ArrowLeft, Building2, CheckCircle2, Calendar
} from "lucide-react";

/* ================= TYPES ================= */

type SchoolSubmission = {
  _id: string;
  npsn: string;
  schoolName: string;
  category: string; // Kategori Kebutuhan
  region: string;
  schoolAddress: string;
  principalName: string;
  principalAddress?: string;
  contactPhone: string;
  status: string;

  // Campaign Details
  title?: string;
  description?: string;
  targetAmount?: number;
  startDate?: string;
  endDate?: string;

  files?: {
    schoolCertificate?: string;
    proposalDoc?: string;
    budgetPlan?: string;
    schoolPhoto?: string[];
  };

  // Additional fields from SchoolProfile
  proposalId?: string;
  adminNotes?: string;
  createdAt?: string;
  updatedAt?: string;
};

type CampaignDetails = {
  _id: string;
  collectedAmount: number;
  targetAmount: number;
  donorsCount: number;
  realizedAmount?: number;
  status: string;
  startDate?: string;
  endDate?: string;
  timelineEvents?: any[];
  updates?: any[];
  reports?: any[];
  fullDescription?: string;
  fundAllocation?: any[];
};

/* ================= PAGE ================= */

export default function AdminProfilSekolahPage() {
  const router = useRouter();
  const sp = useSearchParams();
  const npsnFromUrl = (sp.get("npsn") || "").trim();

  // State
  // Sidebar state removed as it is handled by layout
  const [loading, setLoading] = useState(true);
  const [submissions, setSubmissions] = useState<SchoolSubmission[]>([]);
  const [query, setQuery] = useState("");
  const [campaign, setCampaign] = useState<CampaignDetails | null>(null);
  const [loadingCampaign, setLoadingCampaign] = useState(false);
  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(null);

  // Guard login
  useEffect(() => {
    const ok = localStorage.getItem("admin_auth") === "true";
    if (!ok) {
      window.location.href = "/admin";
      return;
    }
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      // Fetch school profiles from database
      const profileRes = await api.get('/school-profiles/profiles');
      if (profileRes.data.success) {
        setSubmissions(profileRes.data.data);
      } else {
        // Fallback to proposals if profiles not available
        const res = await api.get('/proposals/admin/all');
        if (Array.isArray(res.data)) {
          setSubmissions(res.data);
        }
      }
    } catch (error) {
      console.error("Failed to fetch data", error);
      // Try fallback
      try {
        const res = await api.get('/proposals/admin/all');
        if (Array.isArray(res.data)) {
          setSubmissions(res.data);
        }
      } catch (fallbackError) {
        console.error("Fallback also failed", fallbackError);
      }
    } finally {
      setLoading(false);
    }
  }

  // Filter & Logic
  const filteredList = useMemo(() => {
    const q = query.toLowerCase();
    const unique = new Map();
    submissions.forEach(s => {
      if (!unique.has(s.npsn)) unique.set(s.npsn, s);
    });
    const list = Array.from(unique.values());
    if (!q) return list;
    return list.filter(s =>
      s.schoolName.toLowerCase().includes(q) ||
      s.npsn.includes(q)
    );
  }, [submissions, query]);

  const schoolSubmissions = useMemo(() => {
    if (!npsnFromUrl) return [];
    return submissions.filter(s => s.npsn === npsnFromUrl);
  }, [submissions, npsnFromUrl]);

  const activeSubmission = useMemo(() => {
    if (!npsnFromUrl) return null;
    if (selectedProposalId) return submissions.find(s => s._id === selectedProposalId) || null;
    return schoolSubmissions[0] || null;
  }, [submissions, npsnFromUrl, selectedProposalId, schoolSubmissions]);

  // Fetch Campaign details when activeSubmission changes
  useEffect(() => {
    if (activeSubmission && activeSubmission.status === 'approved') {
      fetchCampaign(activeSubmission.proposalId);
    } else {
      setCampaign(null);
    }
  }, [activeSubmission]);

  // Reset selection when school changes
  useEffect(() => {
    setSelectedProposalId(null);
  }, [npsnFromUrl]);

  async function fetchCampaign(proposalId: string | undefined) {
    if (!proposalId) return;
    setLoadingCampaign(true);
    try {
      // Find campaign by schoolId (proposalId)
      const res = await api.get('/donor/campaigns');
      if (res.data.success) {
        const found = res.data.data.find((c: any) => c.proposalId === proposalId);
        if (found) {
          // Fetch full detail for realizedAmount
          const detailRes = await api.get(`/donor/campaigns/${found._id}`);
          if (detailRes.data.success) {
            setCampaign(detailRes.data.data);
          }
        }
      }
    } catch (error) {
      console.error("Failed to fetch campaign details", error);
    } finally {
      setLoadingCampaign(false);
    }
  }

  return (
    <div className="min-h-screen flex font-sans text-slate-800 w-full">
      {/* Note: Sidebar is now provided by Layout wrapper */}

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col min-h-screen w-full relative overflow-hidden">
        {/* Mobile Header removed to rely on Layout's header if present, or if this page needs its own... 
            Actually, Layout usually provides the mobile header toggle. 
            However, this page has its own full width container.
            Let's keep the content cleaner.
        */}

        <div className="flex-1 p-4 sm:p-8 lg:p-10 max-w-7xl mx-auto w-full">

          {/* VIEW SWITCHER */}
          {!activeSubmission ? (
            // LIST VIEW
            <div className="space-y-8 animate-fade-in-up">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Data Sekolah</h2>
                  <p className="text-slate-500 font-medium">Direktori sekolah mitra Sahabat3T.</p>
                </div>

                <div className="relative group w-full md:w-96">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0F2F2E] transition-colors">
                    <Search size={18} />
                  </div>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari sekolah, NPSN, atau kota..."
                    className="w-full bg-white border border-slate-200 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-semibold outline-none focus:border-[#40E0D0] focus:ring-4 focus:ring-[#40E0D0]/10 shadow-sm transition-all"
                  />
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map(i => <div key={i} className="h-48 bg-white rounded-3xl animate-pulse shadow-sm border border-slate-100" />)}
                </div>
              ) : filteredList.length === 0 ? (
                <div className="py-20 text-center">
                  <div className="w-20 h-20 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
                    <School size={32} />
                  </div>
                  <h3 className="font-bold text-slate-800 text-lg">Tidak ada data ditemukan</h3>
                  <p className="text-sm text-slate-500">Coba kata kunci pencarian lain.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredList.map((school) => (
                    <div
                      key={school._id}
                      onClick={() => router.push(`/admin/profil-sekolah?npsn=${school.npsn}`)}
                      className="group bg-white rounded-[2rem] p-6 border border-slate-100 shadow-xl shadow-slate-200/40 hover:shadow-2xl hover:shadow-[#40E0D0]/10 hover:-translate-y-1 transition-all duration-300 cursor-pointer relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-500">
                        <School size={120} />
                      </div>

                      <div className="relative z-10">
                        <span className="inline-block px-3 py-1 rounded-full bg-[#E6FFFA] text-[#0F2F2E] text-xs font-bold mb-4 border border-[#40E0D0]/20">
                          {school.category || "Sekolah Umum"}
                        </span>

                        <h3 className="text-xl font-bold text-slate-900 mb-1 line-clamp-1 group-hover:text-[#1E8F86] transition-colors">{school.schoolName}</h3>
                        <div className="text-sm font-mono text-slate-500 mb-6 flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                          {school.npsn}
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center gap-3 text-sm text-slate-600">
                            <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-[#E6FFFA] group-hover:text-[#1E8F86] transition-colors">
                              <MapPin size={14} />
                            </div>
                            <span className="truncate flex-1">{school.region || "Lokasi tidak tersedia"}</span>
                          </div>
                          <div className="flex items-center gap-3 text-sm text-slate-600">
                            <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-[#E6FFFA] group-hover:text-[#1E8F86] transition-colors">
                              <User size={14} />
                            </div>
                            <span className="truncate flex-1">{school.principalName || "-"}</span>
                          </div>
                        </div>

                        <div className="mt-6 pt-6 border-t border-slate-100 flex items-center justify-between">
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tap for Details</div>
                          <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg shadow-slate-900/20">
                            <ChevronRight size={16} />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            // DETAIL VIEW
            <div className="animate-fade-in-up max-w-5xl mx-auto">
              <button
                onClick={() => router.push('/admin/profil-sekolah')}
                className="group inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[#0F2F2E] transition mb-6"
              >
                <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center group-hover:border-[#0F2F2E] transition-colors">
                  <ArrowLeft size={16} />
                </div>
                Kembali ke Daftar
              </button>

              <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
                {/* Hero Header */}
                <div className="bg-[#0F2F2E] text-white p-8 sm:p-12 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-[#40E0D0] rounded-full blur-[100px] opacity-20 -translate-y-1/2 translate-x-1/3" />
                  <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#F59E0B] rounded-full blur-[80px] opacity-10 translate-y-1/2 -translate-x-1/3" />

                  <div className="relative z-10">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <span className="px-3 py-1 rounded-lg bg-white/10 backdrop-blur text-xs font-bold border border-white/20">
                            NPSN: {activeSubmission.npsn}
                          </span>
                          <span className={`${activeSubmission.status === 'approved' ? 'bg-[#22C55E]/20 text-[#4ADE80] border-[#22C55E]/30' : 'bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]/30'} px-3 py-1 rounded-lg backdrop-blur text-xs font-bold border flex items-center gap-1`}>
                            <CheckCircle2 size={12} />
                            {activeSubmission.status.toUpperCase()}
                          </span>
                        </div>
                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight mb-4 leading-tight">
                          {activeSubmission.schoolName}
                        </h1>
                        <div className="flex items-center gap-2 text-white/70 font-medium">
                          <MapPin size={18} />
                          {activeSubmission.schoolAddress || activeSubmission.region || "Alamat belum lengkap"}
                        </div>
                      </div>

                      <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center border border-white/20">
                        <School size={32} className="text-[#40E0D0]" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-8 sm:p-10 grid grid-cols-1 md:grid-cols-2 gap-10">

                  {/* Program Switcher for this school */}
                  {schoolSubmissions.length > 1 && (
                    <div className="md:col-span-2 p-1.5 rounded-2xl bg-slate-100 border border-slate-200 flex flex-wrap gap-2">
                      {schoolSubmissions.map((s) => (
                        <button
                          key={s._id}
                          onClick={() => setSelectedProposalId(s._id)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeSubmission?._id === s._id
                            ? 'bg-[#0F2F2E] text-white shadow-lg'
                            : 'text-slate-500 hover:text-[#0F2F2E] hover:bg-white'
                            }`}
                        >
                          {s.category} ({new Date(parseInt(s._id.substring(0, 8), 16) * 1000).getFullYear() < 2020 ? "Program" : "ID: " + s._id.substring(0, 5)})
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Section: Identity */}
                  <div className="space-y-6">
                    <SectionHeader title="Informasi & Kontak" icon={<Building2 size={18} />} />
                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-4">
                      <DataRow label="Nama Kepala Sekolah" value={activeSubmission.principalName} />
                      <DataRow label="Alamat Kepala Sekolah" value={activeSubmission.principalAddress} />
                      <DataRow label="Nomor Telepon" value={activeSubmission.contactPhone} />
                      <div className="pt-2 border-t border-slate-200 mt-2" />
                      <DataRow label="Judul Kampanye" value={activeSubmission.title} />
                      <DataRow label="Kategori Kebutuhan" value={activeSubmission.category} />
                      <DataRow label="Target Dana" value={activeSubmission.targetAmount ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(activeSubmission.targetAmount) : "-"} />
                    </div>
                  </div>

                  {/* Section: Docs and Status */}
                  <div className="space-y-6">
                    <SectionHeader title="Dokumen & Lampiran" icon={<FileText size={18} />} />
                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-3">

                      <DocLink label="Keterangan Sekolah" url={activeSubmission.files?.schoolCertificate} />
                      <DocLink label="Proposal Pengajuan" url={activeSubmission.files?.proposalDoc} />
                      <DocLink label="RAB" url={activeSubmission.files?.budgetPlan} />

                      {activeSubmission.files?.schoolPhoto && Array.isArray(activeSubmission.files.schoolPhoto) && activeSubmission.files.schoolPhoto.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-slate-200">
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Foto Sekolah</div>
                          <div className="grid grid-cols-3 gap-2">
                            {activeSubmission.files.schoolPhoto.map((url, idx) => (
                              <a key={idx} href={url} target="_blank" className="block aspect-square rounded-lg bg-slate-200 overflow-hidden hover:opacity-80 transition">
                                <img src={url} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {!activeSubmission.files?.schoolCertificate && !activeSubmission.files?.proposalDoc && !activeSubmission.files?.budgetPlan && (
                        <div className="p-4 bg-slate-100 rounded-xl text-sm text-slate-500 italic text-center">
                          Tidak ada dokumen yang dilampirkan.
                        </div>
                      )}

                    </div>
                  </div>

                  {/* Section: Active Campaign Progress */}
                  {campaign && (
                    <div className="md:col-span-2 space-y-8">
                      {/* STATS */}
                      <div className="space-y-6">
                        <SectionHeader title="Status Pelaksanaan Kampanye" icon={<CheckCircle2 size={18} />} />
                        <div className="bg-[#F0FDFA] rounded-2xl p-8 border border-[#B2F5EA] shadow-inner grid grid-cols-1 md:grid-cols-2 gap-10">
                          {/* Progress Dana */}
                          <div>
                            <div className="flex justify-between items-end mb-3">
                              <div>
                                <div className="text-[10px] font-black text-[#1E8F86] uppercase tracking-widest">Progress Donasi</div>
                                <div className="text-2xl font-black text-[#0F2F2E]">
                                  {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(campaign.collectedAmount)}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-[10px] font-bold text-slate-400">Target</div>
                                <div className="text-sm font-bold text-slate-600">
                                  {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(campaign.targetAmount)}
                                </div>
                              </div>
                            </div>
                            <div className="w-full bg-white h-4 rounded-full overflow-hidden border border-[#B2F5EA] shadow-sm">
                              <div
                                className="bg-gradient-to-r from-[#40E0D0] to-[#1E8F86] h-full rounded-full transition-all duration-1000"
                                style={{ width: `${Math.min(100, (campaign.collectedAmount / campaign.targetAmount) * 100)}%` }}
                              />
                            </div>
                            <div className="mt-3 flex justify-between items-center text-[10px] font-bold text-[#1E8F86]">
                              <span>{Math.round((campaign.collectedAmount / campaign.targetAmount) * 100)}% Terkumpul</span>
                              <span>{campaign.donorsCount} Donatur</span>
                            </div>
                          </div>

                          {/* Progress Implementasi */}
                          <div>
                            <div className="flex justify-between items-end mb-3">
                              <div>
                                <div className="text-[10px] font-black text-[#1E8F86] uppercase tracking-widest">Realisasi Program</div>
                                <div className="text-2xl font-black text-[#0F2F2E]">
                                  {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(campaign.realizedAmount || 0)}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-[10px] font-bold text-slate-400">Implementasi</div>
                                <div className="text-sm font-bold text-slate-600">
                                  {Math.round(((campaign.realizedAmount || 0) / campaign.targetAmount) * 100)}% Selesai
                                </div>
                              </div>
                            </div>
                            <div className="w-full bg-white h-4 rounded-full overflow-hidden border border-[#B2F5EA] shadow-sm">
                              <div
                                className="bg-[#0F2F2E] h-full rounded-full transition-all duration-1000"
                                style={{ width: `${Math.min(100, ((campaign.realizedAmount || 0) / campaign.targetAmount) * 100)}%` }}
                              />
                            </div>
                            <p className="mt-3 text-[10px] text-slate-500 leading-relaxed italic">
                              * Persentase realisasi dihitung berdasarkan laporan (RAB) yang telah diserap dan dibuktikan dengan dokumentasi foto/nota.
                            </p>
                          </div>

                          <div className="md:col-span-2 pt-6 border-t border-[#B2F5EA]/50 flex flex-wrap gap-4">
                            <button
                              onClick={() => window.open(`/donor/campaigns/${campaign._id}`, '_blank')}
                              className="px-6 py-2.5 bg-[#0F2F2E] text-white rounded-xl text-xs font-black hover:bg-black transition shadow-lg shadow-[#0F2F2E]/20 flex items-center gap-2"
                            >
                              <ChevronRight size={14} className="rotate-45" /> LIHAT HALAMAN DONATUR
                            </button>
                            <div className="px-4 py-2.5 bg-white border border-[#B2F5EA] rounded-xl text-[10px] font-bold text-[#1E8F86] flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
                              STATUS KAMPANYE: {campaign.status?.toUpperCase() || "ACTIVE"}
                            </div>
                            {campaign.startDate && (
                              <div className="px-4 py-2.5 bg-white border border-[#B2F5EA] rounded-xl text-[10px] font-bold text-slate-500 flex items-center gap-2">
                                <Calendar size={12} className="text-[#1E8F86]" />
                                WAKTU PELAKSANAAN: {formatDateTime(campaign.startDate)} - {campaign.endDate ? formatDateTime(campaign.endDate) : 'Selesai'}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* TIMELINE & UPDATES */}
                      {campaign.timelineEvents && campaign.timelineEvents.length > 0 && (
                        <div className="space-y-6">
                          <SectionHeader title="Timeline Kegiatan" icon={<Calendar size={18} />} />
                          <div className="relative border-l-2 border-slate-200 ml-4 space-y-8 py-2">
                            {campaign.timelineEvents.map((event, idx) => (
                              <div key={idx} className="relative pl-8">
                                <div className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 border-white ${event.status === 'completed' ? 'bg-[#22C55E]' : event.status === 'ongoing' ? 'bg-[#F59E0B]' : 'bg-slate-300'}`} />
                                <div className="text-xs font-bold text-slate-400 mb-1">{event.date}</div>
                                <h4 className="text-base font-bold text-slate-800">{event.title}</h4>
                                <p className="text-sm text-slate-600 mt-1">{event.description}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* REPORTS */}
                      {campaign.reports && campaign.reports.length > 0 && (
                        <div className="space-y-6">
                          <SectionHeader title="Laporan & Bukti Keuangan" icon={<FileText size={18} />} />
                          <div className="grid grid-cols-1 gap-4">
                            {campaign.reports.map((report, idx) => (
                              <div key={idx} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col sm:flex-row gap-4">
                                <div className="flex-1">
                                  <div className="flex justify-between items-start mb-1">
                                    <h4 className="font-bold text-slate-800">{report.title}</h4>
                                    <span className="text-xs font-bold text-[#1E8F86] bg-[#E6FFFA] px-2 py-1 rounded">
                                      {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR" }).format(report.amount)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-400 mb-2">{formatDateTime(report.date || report.transactionDate)}</p>
                                  <p className="text-sm text-slate-600">{report.description}</p>
                                </div>
                                {report.evidence && (
                                  <a href={report.evidence} target="_blank" className="shrink-0 w-24 h-24 bg-slate-100 rounded-lg overflow-hidden block relative group">
                                    <img src={report.evidence} alt="Bukti" className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-black/40 hidden group-hover:flex items-center justify-center text-white text-[10px] font-bold">BUKA</div>
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Full Width Desc */}
                  <div className="md:col-span-2 space-y-6">
                    <SectionHeader title="Ringkasan Kampanye" icon={<FileText size={18} />} />
                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {activeSubmission.description || "Tidak ada deskripsi."}
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ================= COMPONENTS ================= */

function SectionHeader({ title, icon }: any) {
  return (
    <div className="flex items-center gap-3 text-[#0F2F2E] mb-2">
      <div className="p-2 rounded-lg bg-[#E6FFFA] text-[#1E8F86]">{icon}</div>
      <h3 className="font-bold text-lg">{title}</h3>
    </div>
  )
}

function DataRow({ label, value }: { label: string, value?: string }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
      <span className="text-sm font-medium text-slate-500">{label}</span>
      <span className="text-sm font-bold text-slate-800 text-right">{value || "-"}</span>
    </div>
  )
}

function DocLink({ label, url }: { label: string, url?: string }) {
  if (!url) return null;
  return (
    <a href={url} target="_blank" className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl hover:border-[#40E0D0] transition group">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <div className="text-xs text-[#1E8F86] font-bold group-hover:underline">Buka</div>
    </a>
  )
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(d);
}
