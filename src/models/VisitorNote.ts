import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IVisitorNoteDocument extends Document {
  visitorId?: Types.ObjectId;
  visitorName: string;
  visitorEmail?: string;
  title: string;
  message: string;
  projectOrArea: string;
  status: "new" | "reviewed" | "converted";
  createdAt: Date;
  updatedAt: Date;
}

const VisitorNoteSchema = new Schema<IVisitorNoteDocument>(
  {
    visitorId: { type: Schema.Types.ObjectId, ref: "Visitor" },
    visitorName: { type: String, required: true, trim: true },
    visitorEmail: { type: String, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    projectOrArea: { type: String, default: "General", trim: true },
    status: {
      type: String,
      enum: ["new", "reviewed", "converted"],
      default: "new",
    },
  },
  { timestamps: true }
);

VisitorNoteSchema.index({ createdAt: -1, status: 1 });

export const VisitorNote: Model<IVisitorNoteDocument> =
  mongoose.models.VisitorNote ||
  mongoose.model<IVisitorNoteDocument>("VisitorNote", VisitorNoteSchema);
