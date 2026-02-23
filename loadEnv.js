/**
 * Load .env before any other app code runs.
 * Must be the first import in server.js so Cloudinary and other modules get env vars.
 */
import dotenv from "dotenv";
dotenv.config();
