import mongoose, { Schema, Document, Model } from "mongoose";

export interface IVisitorDocument extends Document {
  name: string;
  email: string;
  consentAt: Date;
  firstSeenAt: Date;
  lastSeenAt: Date;
  visitCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const VisitorSchema = new Schema<IVisitorDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    consentAt: { type: Date, required: true, default: Date.now },
    firstSeenAt: { type: Date, required: true, default: Date.now },
    lastSeenAt: { type: Date, required: true, default: Date.now },
    visitCount: { type: Number, required: true, default: 1, min: 1 },
  },
  { timestamps: true }
);

VisitorSchema.index({ lastSeenAt: -1 });

export const Visitor: Model<IVisitorDocument> =
  mongoose.models.Visitor ||
  mongoose.model<IVisitorDocument>("Visitor", VisitorSchema);
