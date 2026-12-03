import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProgressDocument extends Document {
  title: string;
  description: string;
  date: Date;
  status: "Planned" | "In Progress" | "Completed";
  category: string;
  tags: string[];
  visibility: "public" | "private";
  createdAt: Date;
  updatedAt: Date;
}

const ProgressSchema = new Schema<IProgressDocument>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    date: { type: Date, required: true, default: Date.now },
    status: {
      type: String,
      required: true,
      enum: ["Planned", "In Progress", "Completed"],
      default: "In Progress",
    },
    category: { type: String, required: true, trim: true, default: "Engineering" },
    tags: { type: [String], default: [] },
    visibility: {
      type: String,
      required: true,
      enum: ["public", "private"],
      default: "public",
    },
  },
  { timestamps: true }
);

ProgressSchema.index({ date: -1, visibility: 1 });
ProgressSchema.index({ status: 1 });

export const Progress: Model<IProgressDocument> =
  mongoose.models.Progress ||
  mongoose.model<IProgressDocument>("Progress", ProgressSchema);
