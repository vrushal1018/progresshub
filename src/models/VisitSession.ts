import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IVisitSessionDocument extends Document {
  visitorId: Types.ObjectId;
  startedAt: Date;
  lastActivityAt: Date;
  endedAt?: Date;
  status: "active" | "ended";
  endReason?: string;
  thankYouSentAt?: Date;
  viewedSections: string[];
  createdAt: Date;
  updatedAt: Date;
}

const VisitSessionSchema = new Schema<IVisitSessionDocument>(
  {
    visitorId: {
      type: Schema.Types.ObjectId,
      ref: "Visitor",
      required: true,
      index: true,
    },
    startedAt: { type: Date, required: true, default: Date.now },
    lastActivityAt: { type: Date, required: true, default: Date.now },
    endedAt: { type: Date },
    status: {
      type: String,
      required: true,
      enum: ["active", "ended"],
      default: "active",
    },
    endReason: { type: String },
    thankYouSentAt: { type: Date },
    viewedSections: { type: [String], default: [] },
  },
  { timestamps: true }
);

VisitSessionSchema.index({ status: 1, lastActivityAt: 1 });
VisitSessionSchema.index({ startedAt: -1 });

export const VisitSession: Model<IVisitSessionDocument> =
  mongoose.models.VisitSession ||
  mongoose.model<IVisitSessionDocument>("VisitSession", VisitSessionSchema);
