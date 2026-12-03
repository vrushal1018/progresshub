"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CheckSquare,
  FolderKanban,
  UserCircle,
  QrCode,
  Users,
  BarChart3,
  Inbox,
  FileText,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";
import type { AdminTokenPayload } from "@/lib/auth";
import { useToast } from "@/components/Toast";
import OverviewTab from "@/components/admin/OverviewTab";
import ProgressTab from "@/components/admin/ProgressTab";
import ProjectsTab from "@/components/admin/ProjectsTab";
import ProfileTab from "@/components/admin/ProfileTab";
import QrCodeTab from "@/components/admin/QrCodeTab";
import VisitorsTab from "@/components/admin/VisitorsTab";
import AnalyticsTab from "@/components/admin/AnalyticsTab";
import InboxTab from "@/components/admin/InboxTab";
import ReportsTab from "@/components/admin/ReportsTab";

type TabId =
  | "overview"
  | "progress"
  | "projects"
  | "inbox"
  | "reports"
  | "profile"
  | "qr"
  | "visitors"
  | "analytics";

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "progress", label: "Daily Progress", icon: CheckSquare },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "inbox", label: "Visitor Inbox", icon: Inbox },
  { id: "reports", label: "Progress Reports", icon: FileText },
  { id: "profile", label: "Profile & Email", icon: UserCircle },
  { id: "qr", label: "QR Code", icon: QrCode },
  { id: "visitors", label: "Visitors & Emails", icon: Users },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

export default function AdminDashboardClient({
  adminUser,
}: {
  adminUser: AdminTokenPayload;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const profileSlug = process.env.NEXT_PUBLIC_PROFILE_SLUG || "vrushal";

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    showToast("Signed out", "info");
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center font-bold text-slate-950">
              P
            </div>
            <div>
              <div className="font-semibold text-white leading-tight">
                ProgressHub
              </div>
              <div className="text-[11px] text-slate-400">Admin Console</div>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? "bg-sky-500/15 text-sky-400 border border-sky-500/20"
                    : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <Link
            href={`/profile/${profileSlug}`}
            target="_blank"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition"
          >
            <span>Public Profile</span>
            <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
          </Link>

          <div className="flex items-center justify-between px-1">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {adminUser.name}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {adminUser.email}
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Manage Vrushal&apos;s live portfolio, daily updates, and visitor engagement
              </p>
            </div>
          </div>

          <Link
            href={`/profile/${profileSlug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
          >
            <span>View Live Profile</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === "overview" && <OverviewTab />}
          {activeTab === "progress" && <ProgressTab />}
          {activeTab === "projects" && <ProjectsTab />}
          {activeTab === "inbox" && <InboxTab />}
          {activeTab === "reports" && <ReportsTab />}
          {activeTab === "profile" && <ProfileTab />}
          {activeTab === "qr" && <QrCodeTab />}
          {activeTab === "visitors" && <VisitorsTab />}
          {activeTab === "analytics" && <AnalyticsTab />}
        </main>
      </div>
    </div>
  );
}
