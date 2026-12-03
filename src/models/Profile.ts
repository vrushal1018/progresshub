import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProfileDocument extends Document {
  slug: string;
  name: string;
  headline: string;
  intro: string;
  about: string;
  avatarUrl: string;
  location: string;
  email: string;
  phone?: string;
  skills: string[];
  experience: Array<{
    id: string;
    role: string;
    company: string;
    period: string;
    description: string;
    current?: boolean;
  }>;
  achievements: Array<{
    id: string;
    title: string;
    issuer: string;
    date: string;
    description: string;
  }>;
  socialLinks: {
    github?: string;
    linkedin?: string;
    twitter?: string;
    website?: string;
  };
  emailSubjectTemplate: string;
  emailBodyTemplate: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProfileSchema = new Schema<IProfileDocument>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, default: "Vrushal" },
    headline: {
      type: String,
      default: "AI Fullstack Developer",
    },
    intro: {
      type: String,
      default:
        "Building modern web applications, sharing daily engineering progress, and shipping meaningful products.",
    },
    about: {
      type: String,
      default:
        "I am Vrushal, a passionate software engineer focused on full-stack web development, scalable architectures, and clean user experiences. ProgressHub is my live digital workspace where you can explore what I am currently building and what I have accomplished.",
    },
    avatarUrl: { type: String, default: "" },
    location: { type: String, default: "India" },
    email: { type: String, default: "vrushal@progresshub.dev" },
    phone: { type: String, default: "" },
    skills: {
      type: [String],
      default: [
        "TypeScript",
        "Next.js",
        "React",
        "Node.js",
        "MongoDB",
        "Tailwind CSS",
        "REST APIs",
        "System Design",
      ],
    },
    experience: {
      type: [
        {
          id: String,
          role: String,
          company: String,
          period: String,
          description: String,
          current: Boolean,
        },
      ],
      default: [],
    },
    achievements: {
      type: [
        {
          id: String,
          title: String,
          issuer: String,
          date: String,
          description: String,
        },
      ],
      default: [],
    },
    socialLinks: {
      github: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      twitter: { type: String, default: "" },
      website: { type: String, default: "" },
    },
    emailSubjectTemplate: {
      type: String,
      default: "Thank You for Visiting My Profile!",
    },
    emailBodyTemplate: {
      type: String,
      default: `Hi {{visitor_name}},

Thank you for taking the time to explore my professional profile and daily progress.

I truly appreciate your valuable time and interest in my work.

It was a pleasure having you visit.

Looking forward to staying connected!

Regards,
Vrushal`,
    },
  },
  { timestamps: true }
);

export const Profile: Model<IProfileDocument> =
  mongoose.models.Profile ||
  mongoose.model<IProfileDocument>("Profile", ProfileSchema);
