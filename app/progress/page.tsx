'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import Sidebar from '@/components/Sidebar';
import Header from '@/app/components/Header';
import toast from 'react-hot-toast';
import {
  TrendingUp,
  Image as ImageIcon,
  Loader2,
  ImageOff,
  Upload,
  X,
  Plus
} from 'lucide-react';

export default function ProgressPage() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [officialSchool, setOfficialSchool] = useState<any>(null);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [openSidebar, setOpenSidebar] = useState(false);

  // Data
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Documentation Data
  const [projectDocs, setProjectDocs] = useState<Record<string, any[]>>({});

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) {
      window.location.href = '/login';
      return;
    }

    try {
      const parsed = JSON.parse(stored);
      setUser(parsed);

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

      fetchProjects();
    } catch (e) {
      console.error("Failed to parse user", e);
      window.location.href = '/login';
    }
  }, []);

  const fetchProjects = async () => {
    try {
      const [propRes, repRes] = await Promise.all([
        api.get('/proposals'),
        api.get('/reports')
      ]);

      const approvedProposals = propRes.data.filter((p: any) => p.status === 'approved');
      const allReports = repRes.data;

      // Map proposals to projects
      const projectList = approvedProposals.map((proposal: any) => {
        // Calculate used funds for this proposal
        const relatedReports = allReports.filter((r: any) => r.proposal && r.proposal._id === proposal._id && r.status === 'submitted');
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
      console.error("Fetch error", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjectDocs = async (projectId: string) => {
    try {
      const res = await api.get(`/progress-docs/${projectId}`);
      setProjectDocs(prev => ({
        ...prev,
        [projectId]: res.data
      }));
    } catch (error) {
      console.error(`Failed to fetch docs for ${projectId}`, error);
    }
  };

  const handleOpenUpload = (project: any) => {
    setSelectedProject(project);
    setUploadFile(null);
    setUploadPreview(null);
    setIsUploadModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      // Validate size (10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Ukuran file maksimal 10MB');
        return;
      }

      // Validate type
      if (!file.type.startsWith('image/')) {
        toast.error('Hanya file gambar yang diperbolehkan');
        return;
      }

      setUploadFile(file);
      setUploadPreview(URL.createObjectURL(file));
    }
  };

  const handleUpload = async () => {
    if (!uploadFile || !selectedProject || !user) return;

    setUploadLoading(true);
    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('proposalId', selectedProject.id);
    formData.append('userId', user.id || user._id); // Adjust based on user object structure
    formData.append('description', 'Dokumentasi progress project');

    try {
      await api.post('/progress-docs/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success('Dokumentasi berhasil diupload');
      fetchProjectDocs(selectedProject.id); // Refresh docs
      setIsUploadModalOpen(false);
    } catch (error) {
      console.error('Upload failed', error);
      toast.error('Gagal mengupload dokumentasi');
    } finally {
      setUploadLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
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
          title="Progress Kegiatan"
        />

        <main className="p-4 md:p-8 max-w-5xl mx-auto w-full space-y-8">

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0F2F2E]">Galeri & Progress</h1>
              <p className="text-sm text-[#6B8E8B]">Pantau perkembangan realisasi dana dan fisik.</p>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center p-12 text-[#6B8E8B]">
              <Loader2 className="animate-spin" size={32} />
            </div>
          ) : projects.length === 0 ? (
            /* EMPTY STATE */
            <div className="bg-white p-12 rounded-2xl shadow-sm border border-[#B2F5EA] text-center flex flex-col items-center">
              <div className="w-20 h-20 bg-[#F1F5F9] rounded-full flex items-center justify-center mb-6">
                <ImageOff size={40} className="text-[#94A3B8]" />
              </div>
              <h2 className="text-xl font-bold text-[#1E8F86] mb-2">Belum Ada Project Berjalan</h2>
              <p className="text-[#6B8E8B] max-w-md mx-auto mb-6">
                Project akan muncul di sini setelah proposal pengajuan Anda disetujui (ACC).
              </p>
              <button
                onClick={() => router.push('/pengajuan')}
                className="bg-[#CCFBF1] text-[#1E8F86] px-6 py-3 rounded-xl font-bold hover:bg-[#bbf0e5] transition"
              >
                Buat Pengajuan
              </button>
            </div>
          ) : (
            /* PROJECT LIST */
            <div className="space-y-6">
              {projects.map((project) => (
                <div key={project.id} className="bg-white rounded-2xl border border-[#B2F5EA] overflow-hidden hover:shadow-md transition-shadow">
                  {/* Header */}
                  <div className="p-6 border-b border-[#F1F5F9] flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <h2 className="text-lg font-bold text-[#0F2F2E]">{project.title}</h2>
                      <p className="text-sm text-[#6B8E8B] line-clamp-1">{project.description}</p>
                    </div>
                    <span className="bg-green-50 text-green-600 px-3 py-1 rounded-full text-xs font-bold border border-green-200">
                      Berjalan
                    </span>
                  </div>

                  {/* Content */}
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">

                    {/* Financial Progress */}
                    <div>
                      <h4 className="text-sm font-bold text-[#0F2F2E] mb-4 flex items-center gap-2">
                        <TrendingUp size={16} /> Realisasi Dana
                      </h4>
                      <div className="bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0]">
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-[#6B8E8B]">Dana Terpakai</span>
                          <span className="font-bold text-[#0F2F2E]">{formatCurrency(project.used)}</span>
                        </div>
                        <div className="w-full bg-[#E2E8F0] h-3 rounded-full overflow-hidden mb-2">
                          <div
                            className="bg-[#40E0D0] h-full rounded-full transition-all duration-500"
                            style={{ width: `${project.percentage}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-[#40E0D0] font-bold">{project.percentage}% Terealisasi</span>
                          <span className="text-[#6B8E8B]">Target: {formatCurrency(project.target)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Gallery Section */}
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="text-sm font-bold text-[#0F2F2E] flex items-center gap-2">
                          <ImageIcon size={16} /> Dokumentasi
                        </h4>
                        <button
                          onClick={() => handleOpenUpload(project)}
                          className="text-xs bg-[#E6FFFA] text-[#1E8F86] px-3 py-1.5 rounded-lg font-bold hover:bg-[#CCFBF1] transition flex items-center gap-1"
                        >
                          <Plus size={14} /> Upload Foto
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {/* Display uploaded images */}
                        {projectDocs[project.id]?.length > 0 ? (
                          <>
                            {projectDocs[project.id].slice(0, 3).map((doc: any, idx: number) => (
                              <div key={doc._id} className="aspect-square bg-[#F1F5F9] rounded-lg border border-[#E2E8F0] overflow-hidden relative group">
                                <img
                                  src={doc.imageUrl}
                                  alt="Dokumentasi"
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <a href={doc.imageUrl} target="_blank" rel="noreferrer" className="text-white text-xs font-bold underline">
                                    Lihat
                                  </a>
                                </div>
                              </div>
                            ))}
                            {projectDocs[project.id].length > 3 && (
                              <div className="aspect-square bg-[#F1F5F9] rounded-lg border border-[#E2E8F0] flex items-center justify-center text-xs font-bold text-[#6B8E8B]">
                                +{projectDocs[project.id].length - 3}
                              </div>
                            )}
                          </>
                        ) : (
                          // Empty Placeholders if no images
                          <>
                            {[1, 2, 3].map((i) => (
                              <div key={i} className="aspect-square bg-[#F1F5F9] rounded-lg flex items-center justify-center border border-[#E2E8F0] border-dashed">
                                <ImageIcon className="text-[#CBD5E1]" size={20} />
                              </div>
                            ))}
                          </>
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-bold text-gray-800">Upload Dokumentasi</h3>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="p-1 hover:bg-gray-100 rounded-full transition"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-4">
                <p className="text-sm text-gray-500 mb-1">Project</p>
                <p className="font-semibold text-[#0F2F2E]">{selectedProject?.title}</p>
              </div>

              <div
                className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${uploadPreview ? 'border-[#40E0D0] bg-[#E6FFFA]' : 'border-gray-200 hover:border-[#40E0D0] hover:bg-gray-50'
                  }`}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileChange}
                />

                {uploadPreview ? (
                  <div className="relative w-full aspect-video rounded-lg overflow-hidden">
                    <img src={uploadPreview} alt="Preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 group hover:bg-black/40 transition">
                      <p className="text-white text-xs font-bold opacity-0 group-hover:opacity-100">Ganti Foto</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 bg-[#E6FFFA] rounded-full flex items-center justify-center mb-3 text-[#1E8F86]">
                      <Upload size={24} />
                    </div>
                    <p className="text-sm font-bold text-gray-700">Klik untuk upload foto</p>
                    <p className="text-xs text-gray-400 mt-1">PNG, JPG (Maks. 10MB)</p>
                  </>
                )}
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setIsUploadModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-50 transition"
                  disabled={uploadLoading}
                >
                  Batal
                </button>
                <button
                  onClick={handleUpload}
                  disabled={!uploadFile || uploadLoading}
                  className="flex-1 px-4 py-2 bg-[#1E8F86] text-white rounded-xl text-sm font-bold hover:bg-[#166E68] transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {uploadLoading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Uploading...
                    </>
                  ) : (
                    'Upload Foto'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
