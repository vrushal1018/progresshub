import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProjectDocument extends Document {
  title: string;
  slug: string;
  description: string;
  techStack: string[];
  status: "Ongoing" | "Completed" | "On Hold";
  startDate?: Date;
  endDate?: Date;
  liveUrl?: string;
  githubUrl?: string;
  coverImage?: string;
  visibility: "public" | "private";
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProjectDocument>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true },
    techStack: { type: [String], default: [] },
    status: {
      type: String,
      required: true,
      enum: ["Ongoing", "Completed", "On Hold"],
      default: "Ongoing",
    },
    startDate: { type: Date },
    endDate: { type: Date },
    liveUrl: { type: String, trim: true },
    githubUrl: { type: String, trim: true },
    coverImage: { type: String },
    visibility: {
      type: String,
      required: true,
      enum: ["public", "private"],
      default: "public",
    },
  },
  { timestamps: true }
);

ProjectSchema.index({ status: 1, visibility: 1 });

export const Project: Model<IProjectDocument> =
  mongoose.models.Project ||
  mongoose.model<IProjectDocument>("Project", ProjectSchema);
