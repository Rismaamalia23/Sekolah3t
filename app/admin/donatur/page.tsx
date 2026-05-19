"use client";

import { useEffect, useMemo, useState } from "react";
import api from "@/lib/axios";
import toast from "react-hot-toast";
import { AxiosError } from "axios";
import { User, Mail, TrendingUp, Calendar, Building2, CreditCard } from "lucide-react";

/* ================= TYPES ================= */

type Donor = {
    id: string;
    name: string;
    email: string;
    phone: string;
    city: string;
    totalDonated: number;
    donationCount: number;
    isAnonymous: boolean;
    lastDonation: string | null;
    createdAt: string;
    updatedAt: string;
};

export default function AdminDonaturPage() {
    const [donors, setDonors] = useState<Donor[]>([]);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [editingDonor, setEditingDonor] = useState<Donor | null>(null);
    const [editForm, setEditForm] = useState({
        name: "",
        email: "",
        phone: "",
        city: "",
        totalDonated: 0,
        isAnonymous: false,
    });

    // ✅ Guard login
    useEffect(() => {
        const adminAuth = localStorage.getItem("admin_auth") === "true";
        const token = localStorage.getItem("token");
        if (!adminAuth || !token) {
            window.location.href = "/admin";
            return;
        }

        fetchDonations();
    }, []);

    async function fetchDonations() {
        try {
            setLoading(true);
            const res = await api.get('/donor/donors/all');
            if (res.data.success) {
                setDonors(res.data.data);
            }
        } catch (error) {
            console.error("Failed to fetch donors", error);
            if (error instanceof AxiosError && error.response?.status === 403) {
                toast.error("Sesi admin kadaluarsa. Silakan login kembali.");
                localStorage.removeItem("admin_auth");
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                window.location.href = "/admin";
                return;
            }
            toast.error("Gagal memuat data donor");
        } finally {
            setLoading(false);
        }
    }

    function openEditModal(donor: Donor) {
        setEditingDonor(donor);
        setEditForm({
            name: donor.name,
            email: donor.email,
            phone: donor.phone || "",
            city: donor.city || "",
            totalDonated: donor.totalDonated,
            isAnonymous: donor.isAnonymous,
        });
    }

    async function saveEdit() {
        if (!editingDonor) return;
        try {
            const res = await api.put(`/donor/donors/${editingDonor.id}`, editForm);
            if (res.data.success) {
                toast.success("Data donatur berhasil diperbarui");
                setEditingDonor(null);
                fetchDonations(); // Refresh data
            }
        } catch (error) {
            console.error("Failed to update donor", error);
            toast.error("Gagal memperbarui data donatur");
        }
    }

    // Filter Logic
    const filtered = useMemo(() => {
        return donors.filter(d => {
            const matchQuery = d.name?.toLowerCase().includes(query.toLowerCase()) ||
                d.email?.toLowerCase().includes(query.toLowerCase()) ||
                d.city?.toLowerCase().includes(query.toLowerCase());
            return matchQuery;
        });
    }, [donors, query]);

    // Stats
    const stats = useMemo(() => {
        const totalAmount = donors.reduce((sum, d) => sum + d.totalDonated, 0);
        const totalTransactions = donors.reduce((sum, d) => sum + d.donationCount, 0);
        const totalDonors = donors.length;
        return { totalAmount, totalTransactions, totalDonors };
    }, [donors]);

    return (
        <div className="flex flex-col h-full animate-fade-in bg-gradient-to-br from-[#F0FDFA] via-white to-[#E6FFFA]">
            {/* HEADER */}
            <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-xl border-b border-[#B2F5EA] shadow-sm">
                <div className="px-4 sm:px-6 lg:px-8 py-4 lg:py-6">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-gradient-to-br from-[#40E0D0] to-[#2CB1A6] rounded-2xl shadow-lg shadow-[#40E0D0]/20">
                                <CreditCard className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <div className="text-xs font-bold text-[#6B8E8B] uppercase tracking-wider">Manajemen Donasi</div>
                                <h1 className="text-2xl lg:text-3xl font-black text-[#0F2F2E] tracking-tight">
                                    Data Donatur
                                </h1>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                            {/* Search Bar */}
                            <div className="relative group flex-1 lg:w-80">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6B8E8B] transition group-focus-within:text-[#40E0D0]">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
                                </div>
                                <input
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Cari donatur atau sekolah..."
                                    className="w-full rounded-2xl border-2 border-[#B2F5EA] bg-white pl-11 pr-4 py-3 text-sm outline-none focus:border-[#40E0D0] focus:ring-4 focus:ring-[#40E0D0]/10 transition-all font-medium text-[#0F2F2E] placeholder:text-[#6B8E8B]/60"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            {/* CONTENT */}
            <main className="p-4 sm:p-6 lg:p-8 flex-1 max-w-[1800px] mx-auto w-full space-y-6">

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                    <StatCard
                        title="Total Donasi"
                        value={formatRupiah(stats.totalAmount)}
                        subtitle={`${stats.totalTransactions} transaksi berhasil`}
                        icon={<TrendingUp className="w-6 h-6" />}
                        gradient="from-emerald-500 via-emerald-600 to-teal-600"
                        iconBg="bg-emerald-400/20"
                    />
                    <StatCard
                        title="Total Transaksi"
                        value={stats.totalTransactions.toString()}
                        subtitle="Semua status"
                        icon={<CreditCard className="w-6 h-6" />}
                        gradient="from-blue-500 via-blue-600 to-indigo-600"
                        iconBg="bg-blue-400/20"
                    />
                    <StatCard
                        title="Total Donatur"
                        value={stats.totalDonors.toString()}
                        subtitle="Donatur terdaftar"
                        icon={<User className="w-6 h-6" />}
                        gradient="from-cyan-500 via-cyan-600 to-blue-600"
                        iconBg="bg-cyan-400/20"
                    />
                    <StatCard
                        title="Rata-rata Donasi"
                        value={formatRupiah(stats.totalDonors > 0 ? Math.round(stats.totalAmount / stats.totalDonors) : 0)}
                        subtitle="Per donatur"
                        icon={<svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>}
                        gradient="from-amber-500 via-orange-500 to-orange-600"
                        iconBg="bg-amber-400/20"
                    />
                </div>

                {/* Table Card */}
                <div className="rounded-3xl bg-white/80 backdrop-blur-xl border-2 border-[#B2F5EA] shadow-2xl shadow-[#40E0D0]/10 overflow-hidden">
                    {/* Header */}
                    <div className="px-6 lg:px-8 py-6 border-b-2 border-[#B2F5EA]/50 bg-gradient-to-r from-[#E6FFFA] to-white">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-black text-[#0F2F2E] flex items-center gap-2">
                                    <Building2 className="w-5 h-5 text-[#40E0D0]" />
                                    Daftar Donatur
                                </h2>
                                <p className="text-sm text-[#6B8E8B] font-medium mt-1">
                                    {filtered.length} dari {donors.length} donatur ditampilkan
                                </p>
                            </div>

                            {/* Remove filter tabs since we don't have status filtering */}
                        </div>
                    </div>

                    {/* Table Content */}
                    <div className="overflow-x-auto">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-20">
                                <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#B2F5EA] border-t-[#40E0D0]"></div>
                                <p className="mt-4 text-[#6B8E8B] font-medium">Memuat data...</p>
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#E6FFFA] to-[#B2F5EA] flex items-center justify-center text-[#40E0D0] mb-4 shadow-lg">
                                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></svg>
                                </div>
                                <div className="text-xl font-black text-[#0F2F2E]">
                                    Tidak ada data ditemukan
                                </div>
                                <p className="mt-2 text-sm text-[#6B8E8B] max-w-sm">
                                    Coba ubah kata kunci pencarian atau filter status untuk melihat hasil lainnya.
                                </p>
                            </div>
                        ) : (
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gradient-to-r from-[#E6FFFA] to-[#F0FDFA] text-[#0F2F2E] text-xs uppercase tracking-wider font-black border-b-2 border-[#B2F5EA]">
                                        <th className="px-4 lg:px-6 py-4 text-center">No</th>
                                        <th className="px-4 lg:px-6 py-4">Donatur</th>
                                        <th className="px-4 lg:px-6 py-4">Kontak</th>
                                        <th className="px-4 lg:px-6 py-4">Total Donasi</th>
                                        <th className="px-4 lg:px-6 py-4">Jumlah Transaksi</th>
                                        <th className="px-4 lg:px-6 py-4">Donasi Terakhir</th>
                                        <th className="px-4 lg:px-6 py-4 text-center">Status</th>
                                        <th className="px-4 lg:px-6 py-4 text-center">Aksi</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-[#B2F5EA]/30">
                                    {filtered.map((d: any, idx) => (
                                        <tr
                                            key={d.id}
                                            className="hover:bg-gradient-to-r hover:from-[#E6FFFA]/50 hover:to-transparent transition-all duration-200 group"
                                        >
                                            <td className="px-4 lg:px-6 py-4 text-center">
                                                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#E6FFFA] text-[#0F2F2E] font-bold text-xs group-hover:bg-[#40E0D0] group-hover:text-white transition">
                                                    {idx + 1}
                                                </span>
                                            </td>
                                            <td className="px-4 lg:px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#40E0D0] to-[#2CB1A6] flex items-center justify-center text-white font-bold shadow-md">
                                                        <User className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-[#0F2F2E]">{d.name}</div>
                                                        <div className="text-xs text-[#6B8E8B] flex items-center gap-1">
                                                            <Building2 className="w-3 h-3" />
                                                            {d.city || 'Tidak diketahui'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 lg:px-6 py-4">
                                                <div className="text-sm">
                                                    <div className="flex items-center gap-1 text-[#4A6F6C]">
                                                        <Mail className="w-3 h-3" />
                                                        {d.email}
                                                    </div>
                                                    {d.phone && (
                                                        <div className="text-xs text-[#6B8E8B] mt-1">
                                                            📞 {d.phone}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 lg:px-6 py-4">
                                                <div className="font-black text-transparent bg-clip-text bg-gradient-to-r from-[#0F2F2E] to-[#40E0D0] text-base">
                                                    {formatRupiah(d.totalDonated)}
                                                </div>
                                            </td>
                                            <td className="px-4 lg:px-6 py-4">
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-blue-100 to-blue-50 rounded-xl text-xs font-bold text-blue-700 border border-blue-200 shadow-sm">
                                                    <CreditCard className="w-3 h-3" />
                                                    {d.donationCount} transaksi
                                                </span>
                                            </td>
                                            <td className="px-4 lg:px-6 py-4">
                                                <div className="flex items-center gap-1.5 text-[#6B8E8B] text-xs">
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    {d.lastDonation ? formatDateTime(d.lastDonation) : 'Belum ada'}
                                                </div>
                                            </td>
                                            <td className="px-4 lg:px-6 py-4 text-right">
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-green-100 to-green-50 text-green-700 border border-green-200">
                                                    {d.isAnonymous ? '👤 Anonim' : '✅ Teridentifikasi'}
                                                </span>
                                            </td>
                                            <td className="px-4 lg:px-6 py-4 text-center">
                                                <button
                                                    onClick={() => openEditModal(d)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs font-bold rounded-lg hover:from-blue-600 hover:to-blue-700 transition"
                                                >
                                                    ✏️ Edit
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </main>

            {/* Edit Modal */}
            {editingDonor && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
                        <h3 className="text-xl font-black text-[#0F2F2E] mb-4">Edit Donatur</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-[#0F2F2E] mb-1">Nama</label>
                                <input
                                    type="text"
                                    value={editForm.name}
                                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                    className="w-full rounded-lg border border-[#B2F5EA] px-3 py-2"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-[#0F2F2E] mb-1">Email</label>
                                <input
                                    type="email"
                                    value={editForm.email}
                                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                                    className="w-full rounded-lg border border-[#B2F5EA] px-3 py-2"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-[#0F2F2E] mb-1">Telepon</label>
                                <input
                                    type="text"
                                    value={editForm.phone}
                                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                                    className="w-full rounded-lg border border-[#B2F5EA] px-3 py-2"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-[#0F2F2E] mb-1">Kota</label>
                                <input
                                    type="text"
                                    value={editForm.city}
                                    onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                                    className="w-full rounded-lg border border-[#B2F5EA] px-3 py-2"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-[#0F2F2E] mb-1">Total Donasi (Rp)</label>
                                <input
                                    type="number"
                                    value={editForm.totalDonated}
                                    onChange={(e) => setEditForm({ ...editForm, totalDonated: Number(e.target.value) })}
                                    className="w-full rounded-lg border border-[#B2F5EA] px-3 py-2"
                                />
                            </div>
                            <div>
                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={editForm.isAnonymous}
                                        onChange={(e) => setEditForm({ ...editForm, isAnonymous: e.target.checked })}
                                    />
                                    <span className="text-sm font-bold text-[#0F2F2E]">Anonim</span>
                                </label>
                            </div>
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setEditingDonor(null)}
                                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-bold"
                            >
                                Batal
                            </button>
                            <button
                                onClick={saveEdit}
                                className="flex-1 px-4 py-2 bg-gradient-to-r from-[#40E0D0] to-[#2CB1A6] text-white rounded-lg font-bold"
                            >
                                Simpan
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ===== UI Components ===== */

function StatCard({ title, value, subtitle, icon, gradient, iconBg }: any) {
    return (
        <div className={`group relative overflow-hidden rounded-2xl lg:rounded-3xl p-5 lg:p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 bg-gradient-to-br ${gradient}`}>
            <div className="relative z-10">
                <div className="flex justify-between items-start mb-4">
                    <div className={`p-3 ${iconBg} rounded-xl backdrop-blur-sm group-hover:scale-110 transition-transform duration-300`}>
                        {icon}
                    </div>
                </div>
                <div className="text-white/90 font-bold text-xs lg:text-sm mb-1 uppercase tracking-wide">{title}</div>
                <div className="text-2xl lg:text-3xl font-black tracking-tight mb-1">{value}</div>
                <div className="text-white/70 text-xs font-medium">{subtitle}</div>
            </div>
            {/* Decorative elements */}
            <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
            <div className="absolute -left-4 -top-4 w-24 h-24 bg-white/5 rounded-full blur-xl" />
        </div>
    );
}
function formatRupiah(n: number) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(n);
}

function formatDateTime(iso: string) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(d);
}
