import Link from "next/link";
import { ArrowRight, BarChart3, QrCode, ShieldCheck, Sparkles } from "lucide-react";

export default function HomePage() {
  const profileSlug = process.env.NEXT_PUBLIC_PROFILE_SLUG || "vrushal";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex flex-col">
      <header className="border-b border-slate-800/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center font-bold text-slate-950">
              P
            </div>
            <span className="font-semibold text-lg tracking-tight">ProgressHub</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={`/profile/${profileSlug}`}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white transition"
            >
              Public Profile
            </Link>
            <Link
              href="/admin"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-white text-slate-950 hover:bg-slate-200 transition"
            >
              Admin Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="max-w-4xl w-full text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/10 border border-sky-400/20 text-sky-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            Personal Progress Tracking & Visitor Engagement
          </div>

          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-tight">
            Showcase What You&apos;re Building,{" "}
            <span className="bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-transparent">
              Every Single Day.
            </span>
          </h1>

          <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            ProgressHub connects Vrushal&apos;s live daily engineering log, project
            portfolio, QR code networking, and automated thank-you email engagement
            into one unified platform.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              href={`/profile/${profileSlug}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold transition shadow-lg shadow-sky-500/20"
            >
              Explore Vrushal&apos;s Profile
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/admin"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold border border-slate-700 transition"
            >
              Open Admin Dashboard
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-10 text-left">
            <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
              <BarChart3 className="w-5 h-5 text-sky-400 mb-3" />
              <h3 className="font-semibold text-white mb-1">Daily Progress Log</h3>
              <p className="text-sm text-slate-400">
                Real-time updates of planned, in-progress, and completed work.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
              <QrCode className="w-5 h-5 text-indigo-400 mb-3" />
              <h3 className="font-semibold text-white mb-1">QR Visitor Flow</h3>
              <p className="text-sm text-slate-400">
                Personal QR code that opens the profile and registers visitors with consent.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
              <ShieldCheck className="w-5 h-5 text-emerald-400 mb-3" />
              <h3 className="font-semibold text-white mb-1">Automated Follow-Ups</h3>
              <p className="text-sm text-slate-400">
                Server-verified session tracking with personalized Resend thank-you emails.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
