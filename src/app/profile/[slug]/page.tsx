import { notFound } from "next/navigation";
import { connectDB } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { Progress } from "@/models/Progress";
import { Project } from "@/models/Project";
import { ensureAdminAndProfileSeeded } from "@/lib/seed";
import { getVisitorFromCookies } from "@/lib/auth";
import PublicProfileClient from "@/components/public/PublicProfileClient";
import type { IProfileData, IProgressItem, IProjectItem } from "@/types";

export const dynamic = "force-dynamic";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const normalizedSlug = slug.toLowerCase();

  await connectDB();
  await ensureAdminAndProfileSeeded();

  const profileDoc = await Profile.findOne({ slug: normalizedSlug }).lean();
  if (!profileDoc) {
    notFound();
  }

  const [progressDocs, projectDocs, visitorAuth] = await Promise.all([
    Progress.find({ visibility: "public" })
      .sort({ date: -1, createdAt: -1 })
      .lean(),
    Project.find({ visibility: "public" }).sort({ createdAt: -1 }).lean(),
    getVisitorFromCookies(),
  ]);

  const profile: IProfileData = {
    _id: String(profileDoc._id),
    slug: profileDoc.slug,
    name: profileDoc.name,
    headline: profileDoc.headline,
    intro: profileDoc.intro,
    about: profileDoc.about,
    avatarUrl: profileDoc.avatarUrl || "",
    location: profileDoc.location || "",
    email: profileDoc.email || "",
    phone: profileDoc.phone || "",
    skills: [...(profileDoc.skills || [])],
    experience: (profileDoc.experience || []).map((e) => ({
      id: e.id,
      role: e.role,
      company: e.company,
      period: e.period,
      description: e.description,
      current: Boolean(e.current),
    })),
    achievements: (profileDoc.achievements || []).map((a) => ({
      id: a.id,
      title: a.title,
      issuer: a.issuer,
      date: a.date,
      description: a.description,
    })),
    socialLinks: {
      github: profileDoc.socialLinks?.github || "",
      linkedin: profileDoc.socialLinks?.linkedin || "",
      twitter: profileDoc.socialLinks?.twitter || "",
      website: profileDoc.socialLinks?.website || "",
    },
    emailSubjectTemplate: "",
    emailBodyTemplate: "",
    updatedAt: profileDoc.updatedAt
      ? new Date(profileDoc.updatedAt).toISOString()
      : undefined,
  };

  const progressItems: IProgressItem[] = progressDocs.map((p) => ({
    _id: String(p._id),
    title: p.title,
    description: p.description,
    date: new Date(p.date).toISOString(),
    status: p.status,
    category: p.category,
    tags: p.tags || [],
    visibility: p.visibility,
    createdAt: new Date(p.createdAt).toISOString(),
    updatedAt: new Date(p.updatedAt).toISOString(),
  }));

  const projectItems: IProjectItem[] = projectDocs.map((pr) => ({
    _id: String(pr._id),
    title: pr.title,
    slug: pr.slug,
    description: pr.description,
    techStack: pr.techStack || [],
    status: pr.status,
    startDate: pr.startDate ? new Date(pr.startDate).toISOString() : undefined,
    endDate: pr.endDate ? new Date(pr.endDate).toISOString() : undefined,
    liveUrl: pr.liveUrl,
    githubUrl: pr.githubUrl,
    coverImage: pr.coverImage,
    visibility: pr.visibility,
    createdAt: new Date(pr.createdAt).toISOString(),
    updatedAt: new Date(pr.updatedAt).toISOString(),
  }));

  return (
    <PublicProfileClient
      profile={profile}
      progressItems={progressItems}
      projectItems={projectItems}
      initialVisitor={
        visitorAuth
          ? { id: visitorAuth.visitorId, name: visitorAuth.name }
          : null
      }
    />
  );
}
