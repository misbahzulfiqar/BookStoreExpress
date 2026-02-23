import mongoose, { Schema } from "mongoose";

const bookSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["want-to-read", "reading", "finished"],
      default: "want-to-read",
    },
    pagesRead: { type: Number, default: 0 },
    totalPages: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    coverImage: { type: String, default: null },
    pdfFile: { type: String, default: null },
    lastReadPage: { type: Number, default: 0 },
    isPublic: { type: Boolean, default: false },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

bookSchema.index({ owner: 1 });
bookSchema.index({ isPublic: 1 });

export const Book = mongoose.model("Book", bookSchema, "books");
