"use client";

import React, { useEffect, useState } from "react";
import {
  Download,
  Copy,
  ExternalLink,
  Loader2,
  Maximize2,
  X,
  RefreshCw,
  PictureInPicture2,
} from "lucide-react";
import { useToast } from "@/components/Toast";

export default function QrCodeTab() {
  const { showToast } = useToast();
  const [dataUrl, setDataUrl] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [displayMode, setDisplayMode] = useState(false);

  async function loadQr(overrideUrl?: string) {
    setLoading(true);
    try {
      const endpoint = overrideUrl
        ? `/api/qr?url=${encodeURIComponent(overrideUrl)}`
        : "/api/qr";
      const res = await fetch(endpoint, { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        setDataUrl(json.dataUrl);
        setTargetUrl(json.targetUrl);
        if (!overrideUrl) setCustomUrl(json.targetUrl);
      }
    } catch {
      showToast("Failed to generate QR code", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQr();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function copyUrl() {
    if (!targetUrl) return;
    await navigator.clipboard.writeText(targetUrl);
    showToast("Public profile URL copied!", "success");
  }

  function handleApplyCustomUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!/^https?:\/\//i.test(customUrl.trim())) {
      showToast("URL must start with http:// or https://", "error");
      return;
    }
    loadQr(customUrl.trim());
    showToast("QR code updated!", "success");
  }

  const downloadHref = `/api/qr?format=png&url=${encodeURIComponent(targetUrl)}`;

  function openCornerPopup() {
    if (!dataUrl) return;
    const w = window.open(
      "",
      "ProgressHubQR",
      "popup=yes,width=270,height=320,left=20,top=20"
    );
    if (!w) {
      showToast("Allow pop-ups for this site to open the corner window", "info");
      return;
    }
    w.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>ProgressHub QR</title>
  <style>
    body { margin:0; font-family: system-ui, sans-serif; background:#0f172a; color:#fff; display:flex; align-items:center; justify-content:center; height:100vh; text-align:center; }
    .card { background:#fff; color:#0f172a; padding:14px; border-radius:16px; box-shadow:0 10px 25px rgba(0,0,0,0.3); }
    img { width:200px; height:200px; display:block; margin:0 auto; }
    .label { font-size:12px; font-weight:700; margin-top:8px; }
  </style>
</head>
<body>
  <div class="card">
    <img src="${dataUrl}" alt="ProgressHub QR" />
    <div class="label">Scan for Live Progress</div>
  </div>
</body>
</html>`);
    w.document.close();
  }

  return (
    <>
      <div className="max-w-3xl bg-white rounded-2xl border border-slate-200 p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Live Progress QR Display
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Place this QR code on your screen, desk, or slides so visitors can
              scan it and view your live progress dashboard.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={openCornerPopup}
              disabled={loading || !dataUrl}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <PictureInPicture2 className="w-4 h-4" />
              Corner Pop-out
            </button>
            <button
              onClick={() => setDisplayMode(true)}
              disabled={loading || !dataUrl}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <Maximize2 className="w-4 h-4" />
              Full-Screen Display
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            Generating QR code...
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-8">
            <div className="p-4 bg-white rounded-2xl border-2 border-slate-200 shadow-sm shrink-0">
              {dataUrl && (
                <img
                  src={dataUrl}
                  alt="ProgressHub Public Profile QR Code"
                  className="w-56 h-56"
                />
              )}
            </div>

            <div className="flex-1 space-y-4 w-full">
              <form onSubmit={handleApplyCustomUrl} className="space-y-2">
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Target URL (Use LAN IP for local Wi-Fi or Vercel URL)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-mono"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                    title="Regenerate QR"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Update
                  </button>
                  <button
                    type="button"
                    onClick={copyUrl}
                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                    title="Copy URL"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={downloadHref}
                  download
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
                >
                  <Download className="w-4 h-4" />
                  Download PNG
                </a>
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
                >
                  Open Profile
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Full-Screen Kiosk / Screen Display Mode */}
      {displayMode && (
        <div className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col items-center justify-center p-6">
          <button
            onClick={() => setDisplayMode(false)}
            className="absolute top-6 right-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
          >
            <X className="w-4 h-4" />
            Exit Display
          </button>

          <div className="max-w-md w-full bg-white text-slate-900 rounded-3xl p-8 text-center shadow-2xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              ProgressHub Live
            </div>

            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Scan to View My Progress
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                See what I&apos;m building today, past work &amp; upcoming goals
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 inline-block">
              <img
                src={dataUrl}
                alt="Scan to view Vrushal's ProgressHub"
                className="w-64 h-64 mx-auto"
              />
            </div>

            <div className="text-xs font-mono text-slate-500 break-all bg-slate-100 px-3 py-2 rounded-xl">
              {targetUrl}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
