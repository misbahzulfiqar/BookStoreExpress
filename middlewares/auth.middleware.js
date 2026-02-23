import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken"
import { User } from "../models/user.model.js";

export const verifyJWT = asyncHandler(async(req, _, next) => {
    try {
        const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "")
        
        console.log("🔐 Token verification - Cookie:", !!req.cookies?.accessToken);
        console.log("🔐 Token verification - Header:", !!req.header("Authorization"));
        console.log("🔐 Token value:", token ? token.substring(0, 20) + "..." : "NO TOKEN");
        
        if (!token) {
            throw new ApiError(401, "Unauthorized request - No token provided")
        }
    
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)
    
        const user = await User.findById(decodedToken?._id).select("-password -refreshToken")
    
        if (!user) {
            throw new ApiError(401, "Invalid Access Token - User not found")
        }
    
        req.user = user;
        next()
    } catch (error) {
        console.error("🔐 Token verification error:", error.message);
        throw new ApiError(401, error?.message || "Invalid access token")
    }
});

export const optionalVerifyJWT = asyncHandler(async (req, _, next) => {
    try {
        const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "");
        if (!token) {
            req.user = null;
            return next();
        }
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const user = await User.findById(decodedToken?._id).select("-password -refreshToken");
        req.user = user || null;
        next();
    } catch {
        req.user = null;
        next();
    }
});