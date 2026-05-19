"use client";

import { useEffect, useState } from "react";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    Home,
    ClipboardList,
    BarChart2,
    FileText,
    Clock,
    TrendingUp,
    User,
    LogOut,
    CheckCircle,
    XCircle,
    Building2,
    LayoutDashboard
} from 'lucide-react';

export default function Sidebar({ user, open, setOpen, verified, officialName, isAdmin = false }: any) {
    const pathname = usePathname();

    // Menu definitions
    const userMenus = [
        { href: '/dashboard', icon: <Home size={20} />, label: 'Dashboard' },
        { href: '/pengajuan', icon: <ClipboardList size={20} />, label: 'Pengajuan' },
        { href: '/ringkasan', icon: <BarChart2 size={20} />, label: 'Ringkasan' },
        { href: '/laporan', icon: <FileText size={20} />, label: 'Laporan' },
        { href: '/timeline', icon: <Clock size={20} />, label: 'Timeline' },
        { href: '/progress', icon: <TrendingUp size={20} />, label: 'Progress' },
        { href: '/profil', icon: <User size={20} />, label: 'Profil' },
    ];

    const adminMenus = [
        { href: '/admin/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
        { href: '/admin/verifikasi', icon: <CheckCircle size={20} />, label: 'Verifikasi' },
        { href: '/admin/laporan', icon: <FileText size={20} />, label: 'Laporan' },
        { href: '/admin/donatur', icon: <TrendingUp size={20} />, label: 'Donatur' },
        { href: '/admin/profil-sekolah', icon: <Building2 size={20} />, label: 'Profil Sekolah' },
    ];

    const menus = isAdmin ? adminMenus : userMenus;
    const activeBgClass = isAdmin ? 'bg-[#40E0D0] text-[#0F2F2E]' : 'bg-[#E6FFFA] text-[#40E0D0]';
    const inactiveClass = isAdmin ? 'text-white/60 hover:bg-white/10 hover:text-white' : 'text-[#4A6F6C] hover:bg-[#F8FAFC] hover:text-[#40E0D0]';
    const sidebarBgClass = isAdmin ? 'bg-[#0F2F2E] text-white border-r border-[#1E8F86]' : 'bg-white border-r border-[#B2F5EA] text-[#0F2F2E]';

    // Header Info
    const displayName = isAdmin ? 'Admin Portal' : (officialName || user?.schoolName || 'Portal Sekolah');
    const subLabel = isAdmin ? 'Sahabat3T Dashboard' : null;

    return (
        <>
            {/* Mobile Overlay */}
            {open && (
                <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen && setOpen(false)} />
            )}

            <aside className={`fixed inset-y-0 left-0 z-50 w-64 ${sidebarBgClass} flex flex-col transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'} shadow-xl`}>

                {/* Header */}
                <div className="p-6 border-b border-white/5">
                    <div className="flex items-center gap-3">
                        {isAdmin ? (
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#40E0D0] to-[#2CB1A6] flex items-center justify-center shadow-lg shadow-[#40E0D0]/20">
                                <Building2 className="text-white" size={20} />
                            </div>
                        ) : null}
                        <div>
                            <h1 className="text-lg font-bold line-clamp-2 tracking-tight leading-tight">
                                {displayName}
                            </h1>
                            {subLabel && <p className="text-xs opacity-60 font-medium">{subLabel}</p>}

                            {!isAdmin && verified === true && (
                                <p className="mt-1 text-xs text-[#22C55E] flex items-center gap-1 font-medium bg-green-50 px-2 py-0.5 rounded-md w-fit">
                                    <CheckCircle size={12} /> Terverifikasi
                                </p>
                            )}
                            {!isAdmin && verified === false && (
                                <p className="mt-1 text-xs text-[#EF4444] flex items-center gap-1 font-medium bg-red-50 px-2 py-0.5 rounded-md w-fit">
                                    <XCircle size={12} /> Unverified
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Nav Links */}
                <nav className="flex-1 px-4 space-y-2 overflow-y-auto mt-4 custom-scrollbar">
                    {menus.map((menu) => {
                        const isActive = pathname === menu.href;
                        return (
                            <Link
                                key={menu.href}
                                href={menu.href}
                                onClick={() => setOpen && setOpen(false)}
                                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm ${isActive ? activeBgClass : inactiveClass}`}
                            >
                                {menu.icon}
                                {menu.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Footer / Logout */}
                <div className="p-4 border-t border-white/5">
                    <button
                        onClick={() => {
                            if (isAdmin) {
                                localStorage.removeItem("admin_auth");
                                window.location.href = "/admin";
                            } else {
                                localStorage.clear();
                                window.location.href = '/login';
                            }
                        }}
                        className={`flex items-center gap-3 px-4 py-3 w-full rounded-xl transition-colors font-medium text-sm ${isAdmin ? 'text-white/60 hover:text-white hover:bg-white/10' : 'text-[#6B8E8B] hover:text-[#EF4444] hover:bg-red-50'}`}
                    >
                        <LogOut size={20} />
                        Logout
                    </button>
                </div>
            </aside>
        </>
    );
}
