import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IEmailLogDocument extends Document {
  visitorId: Types.ObjectId;
  sessionId: Types.ObjectId;
  recipientEmail: string;
  subject: string;
  status: "pending" | "sent" | "failed" | "skipped";
  providerMessageId?: string;
  sentAt?: Date;
  errorMessage?: string;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const EmailLogSchema = new Schema<IEmailLogDocument>(
  {
    visitorId: {
      type: Schema.Types.ObjectId,
      ref: "Visitor",
      required: true,
      index: true,
    },
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: "VisitSession",
      required: true,
      unique: true,
    },
    recipientEmail: { type: String, required: true, lowercase: true, trim: true },
    subject: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ["pending", "sent", "failed", "skipped"],
      default: "pending",
    },
    providerMessageId: { type: String },
    sentAt: { type: Date },
    errorMessage: { type: String },
    retryCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

EmailLogSchema.index({ status: 1, createdAt: -1 });

export const EmailLog: Model<IEmailLogDocument> =
  mongoose.models.EmailLog ||
  mongoose.model<IEmailLogDocument>("EmailLog", EmailLogSchema);
