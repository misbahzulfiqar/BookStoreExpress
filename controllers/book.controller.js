import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Book } from "../models/book.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";

const toBookDoc = (doc) => {
  if (!doc) return null;
  const o = doc.toObject ? doc.toObject() : doc;
  return {
    ...o,
    $id: o._id?.toString(),
    coverImageUrl: o.coverImage || null,
    pdfUrl: o.pdfFile || null,
    coverImageId: o.coverImage || null,
    pdfFileId: o.pdfFile || null,
    pagesRead: String(o.pagesRead ?? 0),
    totalPages: String(o.totalPages ?? 0),
  };
};

export const createBook = asyncHandler(async (req, res) => {
  const { title, author, description, status, pagesRead, totalPages, rating, isPublic } = req.body;
  const userId = req.user._id;

  if (!title?.trim() || !author?.trim()) {
    throw new ApiError(400, "Title and author are required");
  }

  const pdfPath = req.files?.pdf?.[0]?.path;
  const coverPath = req.files?.cover?.[0]?.path;

  let pdfFile = null;
  let coverImage = null;

  if (pdfPath) {
    pdfFile = await uploadOnCloudinary(pdfPath, "books");
    if (pdfFile?.secure_url) pdfFile = pdfFile.secure_url;
    else if (pdfFile?.url) pdfFile = pdfFile.url;
    else pdfFile = null;
  }

  if (coverPath) {
    coverImage = await uploadOnCloudinary(coverPath, "books");
    if (coverImage?.secure_url) coverImage = coverImage.secure_url;
    else if (coverImage?.url) coverImage = coverImage.url;
    else coverImage = null;
  }

  const book = await Book.create({
    title: title.trim(),
    author: author.trim(),
    description: (description || "").trim(),
    status: status || "want-to-read",
    pagesRead: Number(pagesRead) || 0,
    totalPages: Number(totalPages) || 0,
    rating: Math.min(5, Math.max(0, Number(rating) || 0)),
    pdfFile,
    coverImage,
    isPublic: isPublic === "true" || isPublic === true,
    owner: userId,
  });

  const created = await Book.findById(book._id);
  return res.status(201).json(new ApiResponse(201, toBookDoc(created), "Book created"));
});

export const getMyBooks = asyncHandler(async (req, res) => {
  const books = await Book.find({ owner: req.user._id }).sort({ createdAt: -1 });
  const documents = books.map((b) => toBookDoc(b));
  return res.status(200).json(new ApiResponse(200, { documents }, "Books fetched"));
});

export const getPublicBooks = asyncHandler(async (_req, res) => {
  const books = await Book.find({ isPublic: true }).sort({ createdAt: -1 });
  const documents = books.map((b) => toBookDoc(b));
  return res.status(200).json(new ApiResponse(200, { documents }, "Public books fetched"));
});

export const getBookById = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  const book = await Book.findOne({ _id: bookId, owner: req.user._id });
  if (!book) {
    const publicBook = await Book.findOne({ _id: bookId, isPublic: true });
    if (!publicBook) throw new ApiError(404, "Book not found");
    return res.status(200).json(new ApiResponse(200, toBookDoc(publicBook), "Book fetched"));
  }
  return res.status(200).json(new ApiResponse(200, toBookDoc(book), "Book fetched"));
});

export const getBookByIdPublic = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  const book = await Book.findById(bookId);
  if (!book) throw new ApiError(404, "Book not found");
  const isOwner = req.user && book.owner.toString() === req.user._id.toString();
  if (!book.isPublic && !isOwner) throw new ApiError(403, "Book is not public");
  return res.status(200).json(new ApiResponse(200, toBookDoc(book), "Book fetched"));
});

export const updateBook = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  const updates = req.body;
  const book = await Book.findOneAndUpdate(
    { _id: bookId, owner: req.user._id },
    {
      $set: {
        ...(updates.title !== undefined && { title: String(updates.title).trim() }),
        ...(updates.author !== undefined && { author: String(updates.author).trim() }),
        ...(updates.description !== undefined && { description: String(updates.description).trim() }),
        ...(updates.status !== undefined && { status: updates.status }),
        ...(updates.pagesRead !== undefined && { pagesRead: Number(updates.pagesRead) || 0 }),
        ...(updates.totalPages !== undefined && { totalPages: Number(updates.totalPages) || 0 }),
        ...(updates.rating !== undefined && { rating: Math.min(5, Math.max(0, Number(updates.rating))) }),
        ...(updates.isPublic !== undefined && { isPublic: updates.isPublic === true || updates.isPublic === "true" }),
        ...(updates.lastReadPage !== undefined && { lastReadPage: Number(updates.lastReadPage) || 0 }),
      },
    },
    { new: true }
  );
  if (!book) throw new ApiError(404, "Book not found");
  return res.status(200).json(new ApiResponse(200, toBookDoc(book), "Book updated"));
});

export const updateBookCover = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  const coverPath = req.file?.path;
  if (!coverPath) throw new ApiError(400, "Cover image file is required");

  const uploaded = await uploadOnCloudinary(coverPath, "books");
  const coverImage = uploaded?.secure_url || uploaded?.url || null;
  if (!coverImage) throw new ApiError(500, "Failed to upload cover image");

  const book = await Book.findOneAndUpdate(
    { _id: bookId, owner: req.user._id },
    { $set: { coverImage } },
    { new: true }
  );
  if (!book) throw new ApiError(404, "Book not found");
  return res.status(200).json(new ApiResponse(200, toBookDoc(book), "Cover updated"));
});

export const updateReadingProgress = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  const { lastReadPage } = req.body;
  const book = await Book.findOneAndUpdate(
    { _id: bookId, owner: req.user._id },
    { $set: { lastReadPage: Number(lastReadPage) || 0 } },
    { new: true }
  );
  if (!book) throw new ApiError(404, "Book not found");
  return res.status(200).json(new ApiResponse(200, toBookDoc(book), "Progress updated"));
});

export const deleteBook = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  const book = await Book.findOneAndDelete({ _id: bookId, owner: req.user._id });
  if (!book) throw new ApiError(404, "Book not found");
  return res.status(200).json(new ApiResponse(200, { id: bookId }, "Book deleted"));
});
