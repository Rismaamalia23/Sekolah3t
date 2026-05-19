'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { usePathname, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import Sidebar from '@/components/Sidebar';
import Header from '@/app/components/Header';
import {
    ClipboardList,
    BarChart2,
    Clock,
    TrendingUp,
    Image as ImageIcon,
    ChevronRight,
    AlertCircle,
    CheckCircle,
    XCircle,
    FileText,
    Heart
} from 'lucide-react';
import Link from 'next/link';

/* === TYPES === */
interface UserData {
    schoolName: string;
    email: string;
    npsn?: string;
}

/* === COMPONENTS (LOCAL) === */

function StatCard({ title, value, icon, type = 'info', description }: any) {
    return (
        <div className="bg-white p-6 rounded-2xl border border-[#B2F5EA] hover:shadow-sm transition-shadow relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-xl ${type === 'primary' ? 'bg-[#E6FFFA] text-[#1E8F86]' :
                    type === 'warning' ? 'bg-orange-50 text-orange-500' :
                        type === 'success' ? 'bg-emerald-50 text-emerald-500' :
                            'bg-gray-50 text-[#6B8E8B]'
                    }`}>
                    {icon}
                </div>
            </div>
            <p className="text-sm text-[#6B8E8B] font-medium mb-1">{title}</p>
            <h3 className="text-2xl font-bold text-[#0F2F2E]">{value}</h3>
            {description && (
                <div className="mt-3 pt-3 border-t border-dashed border-[#B2F5EA]">
                    <p className="text-[10px] text-[#6B8E8B] leading-relaxed italic">
                        {description}
                    </p>
                </div>
            )}
        </div>
    );
}

function SectionCard({ title, children, actionLabel, onAction }: any) {
    return (
        <div className="bg-white rounded-2xl border border-[#B2F5EA] overflow-hidden flex flex-col h-full">
            <div className="p-5 border-b border-[#F1F5F9] flex justify-between items-center">
                <h3 className="font-bold text-[#0F2F2E]">{title}</h3>
                {actionLabel && (
                    <button
                        onClick={onAction}
                        className="text-xs font-semibold text-[#40E0D0] hover:text-[#1E8F86] transition flex items-center gap-1"
                    >
                        {actionLabel} <ChevronRight size={14} />
                    </button>
                )}
            </div>
            <div className="p-5 flex-1">
                {children}
            </div>
        </div>
    );
}

function EmptyState({ icon, title, description, action, onAction }: any) {
    return (
        <div className="flex flex-col items-center justify-center text-center py-8 h-full min-h-[200px]">
            <div className="p-4 bg-[#F8FAFC] rounded-full mb-4 text-[#6B8E8B] border border-dashed border-[#B2F5EA]">
                {icon}
            </div>
            <h4 className="text-sm font-bold text-[#0F2F2E] mb-1">{title}</h4>
            <p className="text-xs text-[#6B8E8B] max-w-[200px] mb-4 leading-relaxed">{description}</p>
            {action && (
                <button
                    onClick={onAction}
                    className="px-4 py-2 bg-[#E6FFFA] text-[#1E8F86] text-xs font-bold rounded-lg hover:bg-[#CCFBF1] transition"
                >
                    {action}
                </button>
            )}
        </div>
    );
}

/* === MAIN DASHBOARD PAGE === */

export default function DashboardPage() {
    const pathname = usePathname();
    const router = useRouter();
    const [openSidebar, setOpenSidebar] = useState(false);

    // State
    const [user, setUser] = useState<UserData | null>(null);
    const [officialSchool, setOfficialSchool] = useState<any>(null);
    const [verified, setVerified] = useState<boolean | null>(null);

    // Financial Stats
    const [stats, setStats] = useState({
        totalBudget: 0,
        usedBudget: 0,
        remainingBudget: 0,
        collectedAmount: 0
    });

    // Projects Data
    const [projects, setProjects] = useState<any[]>([]);
    const [loadingProjects, setLoadingProjects] = useState(true);
    const [projectDocs, setProjectDocs] = useState<Record<string, any[]>>({});
    const [timelineItems, setTimelineItems] = useState<any[]>([]);
    const [notifications, setNotifications] = useState<any[]>([]);

    // Fetch Notifications
    const fetchNotifications = async () => {
        try {
            const res = await api.get('/dashboard/notifications');
            setNotifications(res.data || []);
        } catch (error) {
            console.error("Failed to fetch notifications", error);
        }
    };

    // Fetch latest timeline activities for the widget (Global for user)
    const fetchUserTimeline = async () => {
        try {
            const res = await api.get('/timeline');
            const data = res.data || [];

            if (Array.isArray(data)) {
                // Sort by date desc (newest first)
                data.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
                setTimelineItems(data.slice(0, 5));
            }
        } catch (error) {
            console.error("Failed to fetch user timeline", error);
        }
    };

    // Initial Load & Verification
    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser || storedUser === "undefined") {
            window.location.href = '/login';
            return;
        }

        let parsed;
        try {
            parsed = JSON.parse(storedUser);
        } catch (e) {
            console.error("Failed to parse user data", e);
            localStorage.removeItem('user');
            window.location.href = '/login';
            return;
        }

        setUser(parsed);

        // ✅ Redirect Admin to Admin Dashboard
        if (parsed.role === 'admin') {
            localStorage.setItem("admin_auth", "true"); // Ensure auth is set
            window.location.href = '/admin/dashboard';
            return;
        }

        // Fetch Kemendikbud Data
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
                .catch((err) => {
                    console.error("Verification Error:", err);
                    setVerified(false);
                });
        }

        // Fetch Data
        fetchFinancialData();
        fetchUserTimeline();
        fetchNotifications();

    }, []);

    const fetchFinancialData = async () => {
        try {
            const [proposalsRes, reportsRes] = await Promise.all([
                api.get('/proposals'),
                api.get('/reports')
            ]);

            // Calculate Total Budget (Target Amount of Approved Proposals)
            const approvedProposals = (proposalsRes.data || []).filter((p: any) => p.status === 'approved');
            const totalBudget = approvedProposals.reduce((sum: number, p: any) => sum + (Number(p.targetAmount) || 0), 0);

            // Fetch Campaigns to get collected amount
            let collectedAmount = 0;
            try {
                const campaignRes = await api.get('/donor/campaigns');
                if (campaignRes.data.success) {
                    const allCampaigns = campaignRes.data.data;
                    collectedAmount = allCampaigns
                        .filter((c: any) => approvedProposals.some((p: any) => p._id === c.proposalId))
                        .reduce((sum: number, c: any) => sum + (Number(c.collectedAmount) || 0), 0);
                }
            } catch (err) {
                console.warn("Failed to fetch campaign stats for dashboard", err);
            }

            // Calculate Used Budget (Sum of Report Amounts - Approved by Admin)
            const approvedReports = (reportsRes.data || []).filter((r: any) => r.status === 'approved');
            const usedBudget = approvedReports.reduce((sum: number, r: any) => sum + (Number(r.amount) || 0), 0);

            setStats({
                totalBudget,
                usedBudget,
                remainingBudget: totalBudget - usedBudget,
                collectedAmount
            });

            // Map proposals to projects with progress (also based on approved reports)
            const allReports = reportsRes.data || [];
            const projectList = approvedProposals.map((proposal: any) => {
                // Calculate used funds for this proposal (only approved)
                const relatedReports = allReports.filter((r: any) => r.proposal && r.proposal._id === proposal._id && r.status === 'approved');
                const used = relatedReports.reduce((sum: number, r: any) => sum + (Number(r.amount) || 0), 0);
                const target = Number(proposal.targetAmount) || 0;
                const percentage = target > 0 ? Math.min(100, Math.round((used / target) * 100)) : 0;

                return {
                    id: proposal._id,
                    title: proposal.title,
                    description: proposal.description,
                    target,
                    used,
                    percentage
                };
            });

            setProjects(projectList);

            // Fetch documentation for each project
            projectList.forEach((project: any) => {
                fetchProjectDocs(project.id);
            });

        } catch (error) {
            console.error("Failed to fetch financial stats", error);
        } finally {
            setLoadingProjects(false);
        }
    };

    const fetchProjectDocs = async (projectId: string) => {
        try {
            // 1. Fetch Progress Documentation
            let progressDocs: any[] = [];
            try {
                const res = await api.get(`/progress-docs/${projectId}`);
                progressDocs = res.data || [];
            } catch (err) {
                console.error(`Failed to fetch progress docs for ${projectId}`, err);
            }

            // 2. Fetch Timeline Documentation (for Gallery merging only)
            let timelineDocs: any[] = [];
            try {
                const res = await api.get(`/timeline?proposalId=${projectId}`);
                const rawTimeline = res.data || [];

                // Extract images
                timelineDocs = rawTimeline.reduce((acc: any[], item: any) => {
                    if (item.images && item.images.length > 0) {
                        item.images.forEach((imgUrl: string) => {
                            acc.push({
                                _id: item._id + imgUrl, // unique key based on item+url
                                imageUrl: imgUrl,
                                title: item.title,
                                type: 'Timeline'
                            });
                        });
                    }
                    return acc;
                }, []);
            } catch (err) {
                console.warn(`Failed to fetch timeline for project ${projectId}`, err);
            }

            // Combine and Sort
            const allDocs = [...progressDocs, ...timelineDocs];

            setProjectDocs(prev => ({
                ...prev,
                [projectId]: allDocs
            }));
        } catch (error) {
            console.error(`Error in fetchProjectDocs for ${projectId}`, error);
        }
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
    };

    const formatDate = (dateString: string) => {
        return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(dateString));
    };

    if (!user) return null;

    return (
        <div className="min-h-screen flex bg-[#E6FFFA]">
            {/* 1. SIDEBAR */}
            <Sidebar
                user={user}
                open={openSidebar}
                setOpen={setOpenSidebar}
                pathname={pathname}
                verified={verified}
                officialName={officialSchool?.nama}
            />

            <div className="flex-1 flex flex-col min-w-0">
                {/* 2. HEADER */}
                <Header
                    user={user}
                    setOpen={setOpenSidebar}
                    officialName={officialSchool?.nama}
                    title="Dashboard Sekolah"
                />

                <main className="flex-1 p-4 md:p-8 max-w-[1600px] mx-auto w-full space-y-8">

                    {/* 3. SUMMARY CARDS */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        <StatCard
                            title="Total Anggaran Disetujui"
                            value={formatCurrency(stats.totalBudget)}
                            icon={<ClipboardList size={24} />}
                            type="primary"
                        />
                        <StatCard
                            title="Dana Terkumpul"
                            value={formatCurrency(stats.collectedAmount)}
                            icon={<Heart size={24} />}
                            type="success"
                            description="Platform hanya sebagai media informasi; donasi dilakukan langsung ke rekening sekolah (di luar sistem)"
                        />
                        <StatCard
                            title="Dana Digunakan (Laporan)"
                            value={formatCurrency(stats.usedBudget)}
                            icon={<TrendingUp size={24} />}
                            type="warning"
                        />
                        <StatCard
                            title="Sisa Anggaran"
                            value={formatCurrency(stats.remainingBudget)}
                            icon={<BarChart2 size={24} />}
                            type="primary"
                        />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-8 items-start">

                        {/* 4. MAIN CONTENT (LEFT COL) */}
                        <div className="space-y-8">
                            {/* A. GALERI */}
                            <div className="min-h-[320px]">
                                <SectionCard
                                    title="Galeri Dokumentasi"
                                    actionLabel="Lihat Semua"
                                    onAction={() => router.push('/progress')}
                                >
                                    {loadingProjects ? (
                                        <div className="flex justify-center items-center h-[250px]">
                                            <div className="text-[#6B8E8B] text-sm">Memuat data...</div>
                                        </div>
                                    ) : projects.length === 0 ? (
                                        <EmptyState
                                            icon={<ImageIcon size={32} />}
                                            title="Belum ada dokumentasi"
                                            description="Upload foto perkembangan sekolah untuk transparansi."
                                            action="Upload Foto"
                                            onAction={() => router.push('/progress')}
                                        />
                                    ) : (
                                        <div className="space-y-4 max-h-[250px] overflow-y-auto">
                                            {projects.slice(0, 2).map((project) => (
                                                <div key={project.id} className="bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0] hover:border-[#B2F5EA] transition-colors">
                                                    <div className="flex justify-between items-start mb-3">
                                                        <div className="flex-1">
                                                            <h4 className="text-sm font-bold text-[#0F2F2E] mb-1">{project.title}</h4>
                                                            <p className="text-xs text-[#6B8E8B] line-clamp-1">{project.description}</p>
                                                        </div>
                                                        <span className="bg-green-50 text-green-600 px-2 py-1 rounded-full text-[10px] font-bold border border-green-200 ml-2 whitespace-nowrap">
                                                            Berjalan
                                                        </span>
                                                    </div>

                                                    {/* Progress Bar */}
                                                    <div className="mb-3">
                                                        <div className="flex justify-between text-xs mb-1">
                                                            <span className="text-[#6B8E8B]">Progress Dana</span>
                                                            <span className="font-bold text-[#40E0D0]">{project.percentage}%</span>
                                                        </div>
                                                        <div className="w-full bg-[#E2E8F0] h-2 rounded-full overflow-hidden">
                                                            <div
                                                                className="bg-[#40E0D0] h-full rounded-full transition-all duration-500"
                                                                style={{ width: `${project.percentage}%` }}
                                                            />
                                                        </div>
                                                        <div className="flex justify-between text-[10px] mt-1">
                                                            <span className="text-[#6B8E8B]">{formatCurrency(project.used)}</span>
                                                            <span className="text-[#6B8E8B]">Target: {formatCurrency(project.target)}</span>
                                                        </div>
                                                    </div>

                                                    {/* Documentation Preview */}
                                                    <div className="grid grid-cols-4 gap-2">
                                                        {projectDocs[project.id]?.length > 0 ? (
                                                            <>
                                                                {projectDocs[project.id].slice(0, 4).map((doc: any) => (
                                                                    <div key={doc._id} className="aspect-square bg-[#F1F5F9] rounded-lg border border-[#E2E8F0] overflow-hidden relative group">
                                                                        <img
                                                                            src={doc.imageUrl}
                                                                            alt="Dokumentasi"
                                                                            className="w-full h-full object-cover"
                                                                        />
                                                                    </div>
                                                                ))}
                                                                {/* Fill remaining slots with placeholders if less than 4 images but more than 0 */}
                                                                {Array.from({ length: Math.max(0, 4 - projectDocs[project.id].length) }).map((_, i) => (
                                                                    <div key={`placeholder-${i}`} className="aspect-square bg-white rounded-lg flex items-center justify-center border border-[#E2E8F0] border-dashed">
                                                                        <ImageIcon className="text-[#E2E8F0]" size={16} />
                                                                    </div>
                                                                ))}
                                                            </>
                                                        ) : (
                                                            // Empty Placeholders
                                                            [1, 2, 3, 4].map((i) => (
                                                                <div key={i} className="aspect-square bg-white rounded-lg flex items-center justify-center border border-[#E2E8F0]">
                                                                    <ImageIcon className="text-[#94A3B8]" size={16} />
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                            {projects.length > 2 && (
                                                <button
                                                    onClick={() => router.push('/progress')}
                                                    className="w-full text-center text-xs text-[#40E0D0] hover:text-[#1E8F86] font-semibold py-2"
                                                >
                                                    Lihat {projects.length - 2} project lainnya
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </SectionCard>
                            </div>

                            {/* B. TIMELINE KEGIATAN */}
                            <div className="h-[320px]">
                                <SectionCard
                                    title="Timeline Kegiatan"
                                    actionLabel="Lihat Timeline"
                                    onAction={() => router.push('/timeline')}
                                >
                                    <div className="flex justify-between items-center mb-2 px-1">
                                        <p className="text-xs text-[#6B8E8B]">Aktifitas Sekolah</p>
                                        <button
                                            onClick={() => fetchUserTimeline()}
                                            className="text-[10px] text-[#40E0D0] hover:text-[#1E8F86] underline"
                                        >
                                            Refresh
                                        </button>
                                    </div>
                                    {timelineItems.length > 0 ? (
                                        <div className="space-y-4 max-h-[250px] overflow-y-auto pr-2">
                                            {timelineItems.map((item, idx) => (
                                                <div key={idx} className="flex gap-3">
                                                    <div className="flex flex-col items-center">
                                                        <div className="w-2 h-2 rounded-full bg-[#40E0D0] mt-1.5" />
                                                        {idx !== timelineItems.length - 1 && (
                                                            <div className="w-0.5 flex-1 bg-[#E2E8F0] my-1" />
                                                        )}
                                                    </div>
                                                    <div className="flex-1 pb-1">
                                                        <p className="text-xs text-[#6B8E8B] font-medium">{formatDate(item.date)}</p>
                                                        <h4 className="text-sm font-bold text-[#0F2F2E]">{item.title}</h4>
                                                        <p className="text-xs text-[#4A6F6C] line-clamp-1">{item.description}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyState
                                            icon={<Clock size={32} />}
                                            title="Belum ada kegiatan"
                                            description="Jadwal kegiatan yang akan datang akan muncul di sini."
                                            action="Buat Kegiatan"
                                            onAction={() => router.push('/timeline')}
                                        />
                                    )}
                                </SectionCard>
                            </div>
                        </div>

                        {/* 5. RIGHT PANEL */}
                        <div className="space-y-8">
                            {/* INFO SEKOLAH */}
                            <SectionCard
                                title="Informasi Sekolah"
                                actionLabel="Edit"
                                onAction={() => router.push('/profil')}
                            >
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-xs text-[#6B8E8B] mb-1">Nama Sekolah</p>
                                        <p className="font-semibold text-[#0F2F2E]">
                                            {officialSchool?.nama || user.schoolName || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-[#6B8E8B] mb-1">NPSN</p>
                                        <p className="font-semibold text-[#0F2F2E]">{user.npsn || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-[#6B8E8B] mb-1">Lokasi</p>
                                        <p className="text-sm font-medium text-[#4A6F6C] italic">{officialSchool?.alamat_jalan || 'Belum diisi'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-[#6B8E8B] mb-1">Penanggung Jawab</p>
                                        <p className="text-sm font-medium text-[#4A6F6C] italic">Belum diisi</p>
                                    </div>
                                </div>
                            </SectionCard>

                            {/* NOTIFIKASI */}
                            <SectionCard title="Notifikasi Baru">
                                {notifications.length === 0 ? (
                                    <EmptyState
                                        icon={<AlertCircle size={28} />}
                                        title="Tidak ada notifikasi"
                                        description="Anda akan mendapat pemberitahuan penting di sini."
                                    />
                                ) : (
                                    <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                                        {notifications.map((notif: any) => (
                                            <div key={notif.id} className={`flex gap-3 p-3 rounded-xl border transition-all hover:bg-white
                                                ${notif.isHighlight ? 'bg-green-50 border-green-200' : 'bg-[#F8FAFC] border-[#E2E8F0]'}
                                            `}>
                                                <div className={`
                                                    w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
                                                    ${notif.type === 'proposal' ? 'bg-blue-100 text-blue-600' :
                                                        notif.type === 'report' ? 'bg-orange-100 text-orange-600' :
                                                            'bg-teal-100 text-teal-600'}
                                                `}>
                                                    {notif.type === 'proposal' && <FileText size={14} />}
                                                    {notif.type === 'report' && <ClipboardList size={14} />}
                                                    {notif.type === 'timeline' && <Clock size={14} />}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-start mb-0.5">
                                                        <h4 className={`text-xs font-bold leading-tight ${notif.isHighlight ? 'text-green-800' : 'text-[#0F2F2E]'}`}>
                                                            {notif.title}
                                                        </h4>
                                                        <span className="text-[10px] text-[#94A3B8] whitespace-nowrap ml-2">{formatDate(notif.date)}</span>
                                                    </div>
                                                    <p className={`text-xs line-clamp-2 leading-relaxed ${notif.isHighlight ? 'text-green-700' : 'text-[#6B8E8B]'}`}>
                                                        {notif.message}
                                                    </p>
                                                    {notif.link && (
                                                        <button
                                                            onClick={() => router.push(notif.link)}
                                                            className="text-[10px] font-bold text-[#40E0D0] hover:text-[#1E8F86] mt-1 flex items-center gap-1"
                                                        >
                                                            Lihat Detail <ChevronRight size={10} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </SectionCard>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
