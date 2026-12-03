import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const progressSchema = z.object({
  title: z.string().min(2, "Title is required").max(160),
  description: z.string().min(4, "Description is required").max(4000),
  date: z.string().or(z.date()).optional(),
  status: z.enum(["Planned", "In Progress", "Completed"]).default("In Progress"),
  category: z.string().min(1, "Category is required").max(60).default("Engineering"),
  tags: z.array(z.string().max(40)).max(15).default([]),
  visibility: z.enum(["public", "private"]).default("public"),
});

export const projectSchema = z.object({
  title: z.string().min(2, "Title is required").max(160),
  slug: z.string().min(2).max(160).optional(),
  description: z.string().min(4, "Description is required").max(5000),
  techStack: z.array(z.string().max(50)).max(25).default([]),
  status: z.enum(["Ongoing", "Completed", "On Hold"]).default("Ongoing"),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  liveUrl: z
    .string()
    .url("Live URL must be a valid URL")
    .optional()
    .or(z.literal("")),
  githubUrl: z
    .string()
    .url("GitHub URL must be a valid URL")
    .optional()
    .or(z.literal("")),
  coverImage: z.string().optional().or(z.literal("")),
  visibility: z.enum(["public", "private"]).default("public"),
});

export const profileUpdateSchema = z.object({
  name: z.string().min(2).max(100),
  headline: z.string().max(200).default(""),
  intro: z.string().max(1000).default(""),
  about: z.string().max(5000).default(""),
  avatarUrl: z.string().max(2000000).default(""),
  location: z.string().max(120).default(""),
  email: z.string().email().or(z.literal("")),
  phone: z.string().max(40).optional().default(""),
  skills: z.array(z.string().max(50)).max(60).default([]),
  experience: z
    .array(
      z.object({
        id: z.string(),
        role: z.string().min(1).max(120),
        company: z.string().min(1).max(120),
        period: z.string().min(1).max(80),
        description: z.string().max(1500).default(""),
        current: z.boolean().optional(),
      })
    )
    .default([]),
  achievements: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().min(1).max(160),
        issuer: z.string().max(120).default(""),
        date: z.string().max(60).default(""),
        description: z.string().max(1000).default(""),
      })
    )
    .default([]),
  socialLinks: z
    .object({
      github: z.string().optional().default(""),
      linkedin: z.string().optional().default(""),
      twitter: z.string().optional().default(""),
      website: z.string().optional().default(""),
    })
    .default({}),
  emailSubjectTemplate: z.string().min(3).max(200).optional(),
  emailBodyTemplate: z.string().min(10).max(5000).optional(),
});

export const visitorRegisterSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  consent: z.literal(true, {
    errorMap: () => ({
      message: "Consent is required to receive a follow-up email.",
    }),
  }),
  honeypot: z.string().max(0, "Spam detected").optional(),
});

export const sessionActivitySchema = z.object({
  sessionId: z.string().min(1),
  section: z.string().max(60).optional(),
});

export const sessionExitSchema = z.object({
  sessionId: z.string().min(1),
  reason: z.string().max(60).optional(),
});

export const visitorNoteSchema = z.object({
  title: z.string().trim().min(2, "Please enter a task or topic").max(160),
  message: z.string().trim().min(2, "Please enter details").max(2000),
  projectOrArea: z.string().trim().max(80).optional().default("General"),
});
