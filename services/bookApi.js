/**
 * Book API – all book operations go to backend (MongoDB + Cloudinary)
 */

const raw = import.meta.env.VITE_API_URL || "http://localhost:8000";
export const API_BASE = raw.startsWith("http") ? raw : raw.startsWith(":") ? `http://localhost${raw}` : `http://${raw}`;

/** Use for PDF/cover URLs: if value is a path (starts with /), prepend API_BASE so the browser can load it. */
export function getFullAssetUrl(url) {
  if (!url) return null;
  if (typeof url !== "string") return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_BASE.replace(/\/$/, "")}${url.startsWith("/") ? url : "/" + url}`;
}

function normalizeBook(b) {
  if (!b) return null;
  const rawPdf = b.pdfUrl || b.pdfFile || b.pdfFileId || null;
  const rawCover = b.coverImageUrl || b.coverImage || b.coverImageId || null;
  const pdfUrlVal = getFullAssetUrl(rawPdf) || rawPdf;
  const coverUrlVal = getFullAssetUrl(rawCover) || rawCover;
  return {
    ...b,
    $id: b.$id || b._id?.toString(),
    coverImageUrl: coverUrlVal,
    pdfUrl: pdfUrlVal,
    coverImageId: coverUrlVal,
    pdfFileId: pdfUrlVal,
    coverImage: coverUrlVal ?? b.coverImage ?? null,
    pdfFile: pdfUrlVal ?? b.pdfFile ?? null,
  };
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    credentials: "include",
    headers: options.headers || {},
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = body?.message || body?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  const data = body.data !== undefined ? body.data : body;
  return data;
}

async function requestJson(endpoint, method, body) {
  return request(endpoint, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function requestMultipart(endpoint, formData, method = "POST") {
  const url = `${API_BASE}${endpoint}`;
  const res = await fetch(url, {
    method,
    body: formData,
    credentials: "include",
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = body?.message || body?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  const data = body.data !== undefined ? body.data : body;
  return data;
}

export const bookApi = {
  async getUserBooks() {
    const data = await request("/api/v1/books");
    const documents = (data?.documents || []).map(normalizeBook);
    return { documents };
  },

  async getPublicBooks() {
    const data = await request("/api/v1/books/public");
    const documents = (data?.documents || []).map(normalizeBook);
    return { documents };
  },

  async getBookById(bookId) {
    const data = await request(`/api/v1/books/${bookId}`);
    return normalizeBook(data);
  },

  async getBookByIdPublic(bookId) {
    const data = await request(`/api/v1/books/${bookId}/view`);
    return normalizeBook(data);
  },

  async createBook(bookData, pdfFile, coverFile = null) {
    const formData = new FormData();
    formData.append("title", bookData.title || "");
    formData.append("author", bookData.author || "");
    formData.append("description", bookData.description || "");
    formData.append("status", bookData.status || "want-to-read");
    formData.append("pagesRead", String(bookData.pagesRead ?? 0));
    formData.append("totalPages", String(bookData.totalPages ?? 0));
    formData.append("rating", String(bookData.rating ?? 0));
    formData.append("isPublic", bookData.isPublic ? "true" : "false");
    if (pdfFile) formData.append("pdf", pdfFile);
    if (coverFile) formData.append("cover", coverFile);

    const data = await requestMultipart("/api/v1/books", formData);
    return normalizeBook(data);
  },

  async updateBook(bookId, updates) {
    const data = await requestJson(`/api/v1/books/${bookId}`, "PATCH", updates);
    return normalizeBook(data);
  },

  async updateCoverImage(bookId, coverFile) {
    const formData = new FormData();
    formData.append("cover", coverFile);
    const data = await requestMultipart(`/api/v1/books/${bookId}/cover`, formData, "PATCH");
    return normalizeBook(data);
  },

  async updateReadingProgress(bookId, lastReadPage) {
    const data = await requestJson(`/api/v1/books/${bookId}/progress`, "PATCH", { lastReadPage });
    return normalizeBook(data);
  },

  async deleteBook(bookId) {
    await request(`/api/v1/books/${bookId}`, { method: "DELETE" });
  },
};

export default bookApi;
