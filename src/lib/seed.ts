import { Admin } from "@/models/Admin";
import { Profile } from "@/models/Profile";
import { hashPassword } from "@/lib/auth";

export async function ensureAdminAndProfileSeeded(): Promise<void> {
  const adminCount = await Admin.countDocuments();
  if (adminCount === 0) {
    const email = (
      process.env.ADMIN_EMAIL || "admin@progresshub.dev"
    ).toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";
    const name = process.env.ADMIN_NAME || "Vrushal";
    const passwordHash = await hashPassword(password);

    await Admin.create({
      name,
      email,
      passwordHash,
      role: "owner",
    });
  }

  const slug = (process.env.NEXT_PUBLIC_PROFILE_SLUG || "vrushal").toLowerCase();
  const existingProfile = await Profile.findOne({ slug });
  if (!existingProfile) {
    await Profile.create({
      slug,
      name: process.env.ADMIN_NAME || "Vrushal",
      headline: "AI Fullstack Developer",
      intro:
        "Building modern web applications, sharing daily engineering progress, and shipping meaningful products.",
      about:
        "I am Vrushal, a dedicated full-stack developer focused on crafting clean, scalable, and user-centric software. ProgressHub is my live digital workspace where you can explore what I am currently building, my daily engineering log, and completed milestones.",
      location: "India",
      email: process.env.ADMIN_EMAIL || "vrushal@progresshub.dev",
      skills: [
        "TypeScript",
        "Next.js",
        "React",
        "Node.js",
        "MongoDB",
        "Tailwind CSS",
        "REST APIs",
        "System Architecture",
      ],
      experience: [
        {
          id: "exp-1",
          role: "Full-Stack Software Engineer",
          company: "Independent / Product Engineering",
          period: "2024 – Present",
          description:
            "Designing and shipping full-stack Next.js and Node.js applications with MongoDB, automated workflows, and modern UI/UX.",
          current: true,
        },
      ],
      achievements: [
        {
          id: "ach-1",
          title: "Launched ProgressHub",
          issuer: "Personal Milestone",
          date: "2026",
          description:
            "Built a full-stack personal progress tracking and automated visitor engagement platform.",
        },
      ],
      socialLinks: {
        github: "https://github.com",
        linkedin: "https://linkedin.com",
        twitter: "",
        website: "",
      },
    });
  }
}
