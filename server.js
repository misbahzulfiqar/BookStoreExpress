import "./loadEnv.js";
import express from "express";
import path from "path";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./db/index.js";
import userRouter from "./route/user.routes.js";
import bookRouter from "./route/book.routes.js";

const app = express();
const PORT = process.env.PORT || 8000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());

// Serve uploaded files (PDFs, covers) from public folder so /temp/books/xxx works
app.use("/temp", express.static(path.join(process.cwd(), "public", "temp")));

// API routes
app.use("/api/v1/users", userRouter);
app.use("/api/v1/books", bookRouter);

// Health check
app.get("/api/health", (_, res) => {
  res.json({ ok: true, message: "Server is running" });
});

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err);
    process.exit(1);
  });
