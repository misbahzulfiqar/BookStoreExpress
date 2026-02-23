/**
 * Book service – uses backend (MongoDB + Cloudinary).
 * All data is persisted.
 */

import bookApi, { getFullAssetUrl } from "../../services/bookApi.js";

function addUrlsToBook(book) {
  if (!book) return book;
  const rawPdf = book.pdfUrl || book.pdfFile || book.pdfFileId || null;
  const rawCover = book.coverImageUrl || book.coverImage || book.coverImageId || null;
  return {
    ...book,
    coverImageUrl: getFullAssetUrl(rawCover) || rawCover,
    pdfUrl: getFullAssetUrl(rawPdf) || rawPdf,
    coverImageId: getFullAssetUrl(rawCover) || rawCover,
    pdfFileId: getFullAssetUrl(rawPdf) || rawPdf,
    coverImage: getFullAssetUrl(rawCover) || rawCover,
    pdfFile: getFullAssetUrl(rawPdf) || rawPdf,
  };
}

async function getUserBooks() {
  return bookApi.getUserBooks();
}

async function getPublicBooks() {
  return bookApi.getPublicBooks();
}

async function createBook(bookData, pdfFile, coverFile = null) {
  const data = await bookApi.createBook(bookData, pdfFile, coverFile);
  return addUrlsToBook(data);
}

async function updateBook(bookId, updates) {
  const data = await bookApi.updateBook(bookId, updates);
  return addUrlsToBook(data);
}

async function updateCoverImage(bookId, coverFile) {
  const data = await bookApi.updateCoverImage(bookId, coverFile);
  return addUrlsToBook(data);
}

async function deleteBook(bookId) {
  await bookApi.deleteBook(bookId);
}

async function getBookById(bookId) {
  try {
    const data = await bookApi.getBookById(bookId);
    return data ? addUrlsToBook(data) : null;
  } catch {
    const data = await bookApi.getBookByIdPublic(bookId);
    return data ? addUrlsToBook(data) : null;
  }
}

function getPdfUrl(fileId) {
  return fileId || null;
}

function getCoverImageUrl(fileId) {
  return fileId || null;
}

async function updateReadingProgress(bookId, lastReadPage) {
  const data = await bookApi.updateReadingProgress(bookId, lastReadPage);
  return addUrlsToBook(data);
}

export default {
  getUserBooks,
  getPublicBooks,
  createBook,
  updateBook,
  updateCoverImage,
  deleteBook,
  getBookById,
  getPdfUrl,
  getCoverImageUrl,
  addUrlsToBook,
  updateReadingProgress,
};
