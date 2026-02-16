import mongoose, { Schema, Document } from "mongoose";

export interface IPdfRecord extends Document {
  originalPdfId?: string;
  signedUrl?: string;
  coordinates: any;
  originalPdfHash: string;
  signedPdfHash: string;
  signedAt: Date;
  createdAt: Date;
}

const PdfRecordSchema: Schema = new Schema<IPdfRecord>({
  originalPdfId: { type: String },
  signedUrl: { type: String },
  coordinates: { type: Schema.Types.Mixed },
  originalPdfHash: { type: String, required: true },
  signedPdfHash: { type: String, required: true },
  signedAt: { type: Date, required: true },
  createdAt: { type: Date, default: () => new Date() },
});

export const PdfRecord =
  mongoose.models.PdfRecord ||
  mongoose.model<IPdfRecord>("PdfRecord", PdfRecordSchema);
