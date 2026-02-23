import { Router } from "express";
import {
  createBook,
  getMyBooks,
  getPublicBooks,
  getBookById,
  getBookByIdPublic,
  getBookPdf,
  getBookCover,
  updateBook,
  updateBookCover,
  updateReadingProgress,
  deleteBook,
} from "../controllers/book.controller.js";
import { verifyJWT, optionalVerifyJWT } from "../middlewares/auth.middleware.js";
import { uploadBookFiles } from "../middlewares/multer.book.middleware.js";

const router = Router();

router.get("/public", getPublicBooks);

router.get("/:bookId/view", optionalVerifyJWT, getBookByIdPublic);
router.get("/:bookId/pdf", optionalVerifyJWT, getBookPdf);
router.get("/:bookId/cover", optionalVerifyJWT, getBookCover);

router.use(verifyJWT);

router.route("/").get(getMyBooks).post(
  uploadBookFiles.fields([
    { name: "pdf", maxCount: 1 },
    { name: "cover", maxCount: 1 },
  ]),
  createBook
);

router.get("/:bookId", getBookById);

router.patch("/:bookId", updateBook);

router.patch(
  "/:bookId/cover",
  uploadBookFiles.single("cover"),
  updateBookCover
);

router.patch("/:bookId/progress", updateReadingProgress);

router.delete("/:bookId", deleteBook);

export default router;
