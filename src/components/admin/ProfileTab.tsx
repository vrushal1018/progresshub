"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Save, Loader2, Upload } from "lucide-react";
import type { IProfileData } from "@/types";
import { useToast } from "@/components/Toast";

export default function ProfileTab() {
  const { showToast } = useToast();
  const [profile, setProfile] = useState<IProfileData | null>(null);
  const [skillsInput, setSkillsInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        const json = await res.json();
        if (res.ok && json.profile) {
          setProfile(json.profile);
          setSkillsInput((json.profile.skills || []).join(", "));
        }
      } catch {
        showToast("Failed to load profile", "error");
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    if (file.size > 1_500_000) {
      showToast("Profile image must be under 1.5MB", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProfile({ ...profile, avatarUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const payload = {
        ...profile,
        skills: skillsInput
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Failed to save profile", "error");
        return;
      }
      setProfile(json.profile);
      showToast("Profile & email template saved!", "success");
    } catch {
      showToast("Error saving profile", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !profile) {
    return (
      <div className="py-16 flex items-center justify-center text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Loading profile settings...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      {/* Basic Identity */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">
          Identity & Introduction
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              className="w-20 h-20 rounded-2xl object-cover border border-slate-200"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-2xl font-bold">
              {profile.name.charAt(0)}
            </div>
          )}

          <div className="flex-1 space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Profile Image (URL or Upload)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={profile.avatarUrl || ""}
                onChange={(e) =>
                  setProfile({ ...profile, avatarUrl: e.target.value })
                }
                placeholder="https://... or upload image"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Display Name
            </label>
            <input
              type="text"
              required
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Professional Headline
            </label>
            <input
              type="text"
              value={profile.headline}
              onChange={(e) =>
                setProfile({ ...profile, headline: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Professional Introduction (Hero)
          </label>
          <textarea
            rows={2}
            value={profile.intro}
            onChange={(e) => setProfile({ ...profile, intro: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            About Me
          </label>
          <textarea
            rows={4}
            value={profile.about}
            onChange={(e) => setProfile({ ...profile, about: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Skills & Technologies (comma-separated)
          </label>
          <input
            type="text"
            value={skillsInput}
            onChange={(e) => setSkillsInput(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      {/* Contact & Socials */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">
          Contact & Social Links
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Public Email
            </label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) =>
                setProfile({ ...profile, email: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone (Optional)
            </label>
            <input
              type="text"
              value={profile.phone || ""}
              onChange={(e) =>
                setProfile({ ...profile, phone: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Location
            </label>
            <input
              type="text"
              value={profile.location}
              onChange={(e) =>
                setProfile({ ...profile, location: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(["github", "linkedin", "twitter", "website"] as const).map(
            (key) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1 capitalize">
                  {key} URL
                </label>
                <input
                  type="url"
                  value={profile.socialLinks?.[key] || ""}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      socialLinks: {
                        ...profile.socialLinks,
                        [key]: e.target.value,
                      },
                    })
                  }
                  placeholder={`https://${key}.com/...`}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            )
          )}
        </div>
      </div>

      {/* Experience */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Professional Experience
          </h2>
          <button
            type="button"
            onClick={() =>
              setProfile({
                ...profile,
                experience: [
                  ...(profile.experience || []),
                  {
                    id: `exp-${Date.now()}`,
                    role: "",
                    company: "",
                    period: "",
                    description: "",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Role
          </button>
        </div>

        {(profile.experience || []).map((exp, idx) => (
          <div
            key={exp.id}
            className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
          >
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-500">
                Experience #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() =>
                  setProfile({
                    ...profile,
                    experience: profile.experience.filter(
                      (e) => e.id !== exp.id
                    ),
                  })
                }
                className="text-rose-500 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Role"
                required
                value={exp.role}
                onChange={(e) => {
                  const next = [...profile.experience];
                  next[idx] = { ...exp, role: e.target.value };
                  setProfile({ ...profile, experience: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
              <input
                type="text"
                placeholder="Company"
                required
                value={exp.company}
                onChange={(e) => {
                  const next = [...profile.experience];
                  next[idx] = { ...exp, company: e.target.value };
                  setProfile({ ...profile, experience: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
              <input
                type="text"
                placeholder="Period (e.g. 2024 - Present)"
                required
                value={exp.period}
                onChange={(e) => {
                  const next = [...profile.experience];
                  next[idx] = { ...exp, period: e.target.value };
                  setProfile({ ...profile, experience: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Key responsibilities and impact..."
              value={exp.description}
              onChange={(e) => {
                const next = [...profile.experience];
                next[idx] = { ...exp, description: e.target.value };
                setProfile({ ...profile, experience: next });
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>
        ))}
      </div>

      {/* Achievements */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Professional Achievements
          </h2>
          <button
            type="button"
            onClick={() =>
              setProfile({
                ...profile,
                achievements: [
                  ...(profile.achievements || []),
                  {
                    id: `ach-${Date.now()}`,
                    title: "",
                    issuer: "",
                    date: "",
                    description: "",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Achievement
          </button>
        </div>

        {(profile.achievements || []).map((ach, idx) => (
          <div
            key={ach.id}
            className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
          >
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-500">
                Achievement #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() =>
                  setProfile({
                    ...profile,
                    achievements: profile.achievements.filter(
                      (a) => a.id !== ach.id
                    ),
                  })
                }
                className="text-rose-500 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Achievement Title"
                required
                value={ach.title}
                onChange={(e) => {
                  const next = [...profile.achievements];
                  next[idx] = { ...ach, title: e.target.value };
                  setProfile({ ...profile, achievements: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
              <input
                type="text"
                placeholder="Issuer / Organization"
                value={ach.issuer}
                onChange={(e) => {
                  const next = [...profile.achievements];
                  next[idx] = { ...ach, issuer: e.target.value };
                  setProfile({ ...profile, achievements: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
              <input
                type="text"
                placeholder="Date (e.g. 2026)"
                value={ach.date}
                onChange={(e) => {
                  const next = [...profile.achievements];
                  next[idx] = { ...ach, date: e.target.value };
                  setProfile({ ...profile, achievements: next });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Details..."
              value={ach.description}
              onChange={(e) => {
                const next = [...profile.achievements];
                next[idx] = { ...ach, description: e.target.value };
                setProfile({ ...profile, achievements: next });
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>
        ))}
      </div>

      {/* Email Template */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Automated Thank-You Email Template
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Available placeholders:{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">
              {"{{visitor_name}}"}
            </code>{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">
              {"{{owner_name}}"}
            </code>{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">
              {"{{profile_url}}"}
            </code>
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Subject Line
          </label>
          <input
            type="text"
            value={profile.emailSubjectTemplate}
            onChange={(e) =>
              setProfile({ ...profile, emailSubjectTemplate: e.target.value })
            }
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Email Body
          </label>
          <textarea
            rows={8}
            value={profile.emailBodyTemplate}
            onChange={(e) =>
              setProfile({ ...profile, emailBodyTemplate: e.target.value })
            }
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm disabled:opacity-60 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving Changes..." : "Save Profile & Template"}
        </button>
      </div>
    </form>
  );
}
