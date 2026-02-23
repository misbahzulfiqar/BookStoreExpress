import path from "path";
import fs from "fs";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Book } from "../models/book.model.js";
import { uploadOnCloudinary, getSignedDeliveryUrl } from "../utils/cloudinary.js";

// Base URL for local file paths (so frontend can build full URL)
const getLocalFileUrl = (filePath) => {
  if (!filePath) return null;
  const name = path.basename(filePath);
  return `/temp/books/${name}`;
};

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
    try {
      const uploaded = await uploadOnCloudinary(pdfPath, "books");
      const url = (uploaded && (uploaded.secure_url || uploaded.url)) || null;
      pdfFile = url || getLocalFileUrl(pdfPath);
    } catch (_) {
      pdfFile = getLocalFileUrl(pdfPath);
    }
    if (!pdfFile) pdfFile = getLocalFileUrl(pdfPath);
  }

  if (coverPath) {
    try {
      const uploaded = await uploadOnCloudinary(coverPath, "books");
      const url = (uploaded && (uploaded.secure_url || uploaded.url)) || null;
      coverImage = url || getLocalFileUrl(coverPath);
    } catch (_) {
      coverImage = getLocalFileUrl(coverPath);
    }
    if (!coverImage) coverImage = getLocalFileUrl(coverPath);
  }

  const bookPayload = {
    title: (title && String(title).trim()) || "Untitled",
    author: (author && String(author).trim()) || "Unknown",
    description: (description && String(description).trim()) || "",
    status: status || "want-to-read",
    pagesRead: Number(pagesRead) || 0,
    totalPages: Number(totalPages) || 0,
    rating: Math.min(5, Math.max(0, Number(rating) || 0)),
    pdfFile,
    coverImage,
    isPublic: isPublic === "true" || isPublic === true,
    owner: userId,
  };

  const book = await Book.create(bookPayload);
  const created = await Book.findById(book._id);
  if (!created) throw new ApiError(500, "Book created but could not be read back");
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

export const getBookPdf = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  const book = await Book.findById(bookId);
  if (!book) throw new ApiError(404, "Book not found");
  const isOwner = req.user && book.owner.toString() === req.user._id.toString();
  if (!book.isPublic && !isOwner) throw new ApiError(403, "Forbidden");
  const pdfFile = book.pdfFile;
  if (!pdfFile) throw new ApiError(404, "No PDF file");
  if (pdfFile.startsWith("http://") || pdfFile.startsWith("https://")) {
    const fetchOpts = { headers: { "User-Agent": "BookStore-Server/1.0", Accept: "application/pdf" } };
    let proxyRes = await fetch(pdfFile, fetchOpts);
    if (proxyRes.status === 401) {
      const trySigned = async (preferType) => {
        const signedUrl = getSignedDeliveryUrl(pdfFile, preferType);
        return signedUrl ? fetch(signedUrl, fetchOpts) : null;
      };
      proxyRes = (await trySigned("image")) || (await trySigned("raw")) || proxyRes;
    }
    if (!proxyRes.ok) throw new ApiError(404, "PDF not found at source");
    const buffer = Buffer.from(await proxyRes.arrayBuffer());
    res.setHeader("Content-Type", "application/pdf");
    return res.send(buffer);
  }
  const pathParts = pdfFile.replace(/^\//, "").split("/").filter(Boolean);
  const localPath = path.join(process.cwd(), "public", ...pathParts);
  if (!fs.existsSync(localPath)) throw new ApiError(404, "PDF file not found");
  res.setHeader("Content-Type", "application/pdf");
  res.sendFile(localPath);
});

export const getBookCover = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  const book = await Book.findById(bookId);
  if (!book) throw new ApiError(404, "Book not found");
  const isOwner = req.user && book.owner.toString() === req.user._id.toString();
  if (!book.isPublic && !isOwner) throw new ApiError(403, "Forbidden");
  const coverImage = book.coverImage;
  if (!coverImage) throw new ApiError(404, "No cover image");
  if (coverImage.startsWith("http://") || coverImage.startsWith("https://")) {
    return res.redirect(302, coverImage);
  }
  const pathParts = coverImage.replace(/^\//, "").split("/").filter(Boolean);
  const localPath = path.join(process.cwd(), "public", ...pathParts);
  if (!fs.existsSync(localPath)) throw new ApiError(404, "Cover image not found");
  const ext = path.extname(localPath).toLowerCase();
  const contentType = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp" }[ext] || "image/jpeg";
  res.setHeader("Content-Type", contentType);
  res.sendFile(localPath);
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
    { returnDocument: 'after' }
  );
  if (!book) throw new ApiError(404, "Book not found");
  return res.status(200).json(new ApiResponse(200, toBookDoc(book), "Book updated"));
});

export const updateBookCover = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  const coverPath = req.file?.path;
  if (!coverPath) throw new ApiError(400, "Cover image file is required");

  const uploaded = await uploadOnCloudinary(coverPath, "books");
  let coverImage = uploaded?.secure_url || uploaded?.url || null;
  if (!coverImage) coverImage = getLocalFileUrl(coverPath);

  const book = await Book.findOneAndUpdate(
    { _id: bookId, owner: req.user._id },
    { $set: { coverImage } },
    { returnDocument: 'after' }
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
    { returnDocument: 'after' }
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
