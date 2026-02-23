import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { User } from "../models/user.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const generateAccessAndRefereshTokens = async(userId) => {
    try {
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        user.refreshToken = refreshToken
        await user.save({ validateBeforeSave: false })

        return {accessToken, refreshToken}
    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating referesh and access token")
    }
}

const registerUser = asyncHandler(async (req, res) => {
    const { fullName, email, username, password } = req.body;

    if (
        [fullName, email, username, password].some((field) => field?.trim() === "")
    ) {
        throw new ApiError(400, "All fields are required");
    }

    const existedUser = await User.findOne({
        $or: [{ username }, { email }]
    });

    if (existedUser) {
        throw new ApiError(409, "User with email or username already exists");
    }

    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    
    let coverImageLocalPath;
    if (req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0) {
        coverImageLocalPath = req.files.coverImage[0].path;
    }

    let avatar = null;
    let coverImage = null;

    if (avatarLocalPath) {
        // verify local file exists before attempting upload
        if (!fs.existsSync(avatarLocalPath)) {
            console.error("Avatar file not found on server:", avatarLocalPath);
            throw new ApiError(400, "Uploaded avatar file is missing on server");
        }

        try {
            avatar = await uploadOnCloudinary(avatarLocalPath);
        } catch (err) {
            console.error("Cloudinary upload error (avatar):", err);
            throw new ApiError(500, "Cloudinary upload failed: " + (err.message || "unknown error"));
        }

        if (!avatar) {
            console.warn("uploadOnCloudinary returned null for avatar, attempting local fallback:", avatarLocalPath);
            // Attempt to move temp file to public/uploads so it can be served locally
            try {
                const uploadsDir = path.join(process.cwd(), "public", "uploads");
                if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
                const filename = `${Date.now()}-${path.basename(avatarLocalPath)}`;
                const destPath = path.join(uploadsDir, filename);
                fs.renameSync(avatarLocalPath, destPath);
                avatar = { url: `/uploads/${filename}`, raw: { localPath: destPath } };
                console.log("Local fallback saved avatar to:", destPath);
            } catch (fallbackErr) {
                console.error("Local fallback failed for avatar:", fallbackErr);
                throw new ApiError(500, "Failed to upload avatar. Please check Cloudinary configuration.");
            }
        }
    }

    if (coverImageLocalPath) {
        if (!fs.existsSync(coverImageLocalPath)) {
            console.error("Cover image file not found on server:", coverImageLocalPath);
        } else {
            try {
                coverImage = await uploadOnCloudinary(coverImageLocalPath);
            } catch (err) {
                console.error("Cloudinary upload error (coverImage):", err);
            }
        }
    }

    const user = await User.create({
        fullName,
        avatar: avatar?.url || "https://via.placeholder.com/200",
        coverImage: coverImage?.url || "",
        email,
        password,
        username: username.toLowerCase()
    });

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while registering the user");
    }

    return res.status(201).json(
        new ApiResponse(200, createdUser, "User registered Successfully")
    );
});

const loginUser = asyncHandler(async (req, res) =>{
    // req body -> data
    // username or email
    //find the user
    //password check
    //access and referesh token
    //send cookie

    const {email, username, password} = req.body
    console.log(email);

    if (!username && !email) {
        throw new ApiError(400, "username or email is required")
    }
    
    // Here is an alternative of above code based on logic discussed in video:
    // if (!(username || email)) {
    //     throw new ApiError(400, "username or email is required")
        
    // }

    const user = await User.findOne({
        $or: [{username}, {email}]
    })

    if (!user) {
        throw new ApiError(404, "User does not exist")
    }

   const isPasswordValid = await user.isPasswordCorrect(password)

   if (!isPasswordValid) {
    throw new ApiError(401, "Invalid user credentials")
    }

   const {accessToken, refreshToken} = await generateAccessAndRefereshTokens(user._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production"
    }

    return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
        new ApiResponse(
            200, 
            {
                user: loggedInUser, accessToken, refreshToken
            },
            "User logged In Successfully"
        )
    )

})

const logoutUser = asyncHandler(async(req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshToken: 1 // this removes the field from document
            }
        },
        {
            new: true
        }
    )

    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production"
    }

    return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User logged Out"))
})

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

    if (!incomingRefreshToken) {
        throw new ApiError(401, "unauthorized request")
    }

    try {
        const decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        )
    
        const user = await User.findById(decodedToken?._id)
    
        if (!user) {
            throw new ApiError(401, "Invalid refresh token")
        }
    
        if (incomingRefreshToken !== user?.refreshToken) {
            throw new ApiError(401, "Refresh token is expired or used")
            
        }
    
        const options = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production"
        }
    
        const {accessToken, newRefreshToken} = await generateAccessAndRefereshTokens(user._id)
    
        return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", newRefreshToken, options)
        .json(
            new ApiResponse(
                200, 
                {accessToken, refreshToken: newRefreshToken},
                "Access token refreshed"
            )
        )
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid refresh token")
    }

})

const changeCurrentPassword = asyncHandler(async(req, res) => {
    const {oldPassword, newPassword} = req.body

    

    const user = await User.findById(req.user?._id)
    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)

    if (!isPasswordCorrect) {
        throw new ApiError(400, "Invalid old password")
    }

    user.password = newPassword
    await user.save({validateBeforeSave: false})

    return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password changed successfully"))
})


const getCurrentUser = asyncHandler(async(req, res) => {
    return res
    .status(200)
    .json(new ApiResponse(
        200,
        req.user,
        "User fetched successfully"
    ))
})

const updateAccountDetails = asyncHandler(async(req, res) => {
    const {fullName, email} = req.body

    if (!fullName || !email) {
        throw new ApiError(400, "All fields are required")
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                fullName,
                email: email
            }
        },
        {new: true}
        
    ).select("-password")

    return res
    .status(200)
    .json(new ApiResponse(200, user, "Account details updated successfully"))
});

const updateUserAvatar = asyncHandler(async(req, res) => {
    const avatarLocalPath = req.file?.path

    if (!avatarLocalPath) {
        throw new ApiError(400, "Avatar file is missing")
    }

    //TODO: delete old image - assignment

    const avatar = await uploadOnCloudinary(avatarLocalPath)

    if (!avatar.url) {
        throw new ApiError(400, "Error while uploading on avatar")
        
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                avatar: avatar.url
            }
        },
        {new: true}
    ).select("-password")

    return res
    .status(200)
    .json(
        new ApiResponse(200, user, "Avatar image updated successfully")
    )
})

const updateUserCoverImage = asyncHandler(async(req, res) => {
    const coverImageLocalPath = req.file?.path

    if (!coverImageLocalPath) {
        throw new ApiError(400, "Cover image file is missing")
    }

    //TODO: delete old image - assignment


    const coverImage = await uploadOnCloudinary(coverImageLocalPath)

    if (!coverImage.url) {
        throw new ApiError(400, "Error while uploading on avatar")
        
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                coverImage: coverImage.url
            }
        },
        {new: true}
    ).select("-password")

    return res
    .status(200)
    .json(
        new ApiResponse(200, user, "Cover image updated successfully")
    )
})

const requestPasswordReset = asyncHandler(async (req, res) => {
    const { email } = req.body;
    if (!email?.trim()) throw new ApiError(400, "Email is required");
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
        return res.status(200).json(
            new ApiResponse(200, { message: "If an account exists with this email, you will receive reset instructions." }, "OK")
        );
    }
    const token = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = token;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    const resetUrl = `${process.env.FRONTEND_URL || "http://localhost:5173"}/auth/reset-password?token=${token}&userId=${user._id}`;
    return res.status(200).json(
        new ApiResponse(200, { message: "Password reset link generated.", resetUrl }, "OK")
    );
});

const resetPassword = asyncHandler(async (req, res) => {
    const { token, userId, newPassword } = req.body;
    if (!token || !userId || !newPassword) throw new ApiError(400, "Token, userId and newPassword are required");
    if (newPassword.length < 8) throw new ApiError(400, "Password must be at least 8 characters");
    const user = await User.findOne({
        _id: userId,
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: new Date() }
    });
    if (!user) throw new ApiError(400, "Invalid or expired reset token");
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save({ validateBeforeSave: false });
    return res.status(200).json(new ApiResponse(200, { message: "Password reset successful." }, "OK"));
});

const sendVerificationEmail = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (user.isEmailVerified) throw new ApiError(400, "Email is already verified");
    const token = crypto.randomBytes(32).toString("hex");
    user.emailVerifyToken = token;
    user.emailVerifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    const verifyUrl = `${process.env.FRONTEND_URL || "http://localhost:5173"}/auth/verify?token=${token}&userId=${user._id}`;
    return res.status(200).json(
        new ApiResponse(200, { message: "Verification link generated.", verifyUrl }, "OK")
    );
});

const verifyEmail = asyncHandler(async (req, res) => {
    const { token, userId } = req.query;
    if (!token || !userId) throw new ApiError(400, "Token and userId are required");
    const user = await User.findOne({
        _id: userId,
        emailVerifyToken: token,
        emailVerifyExpires: { $gt: new Date() }
    });
    if (!user) throw new ApiError(400, "Invalid or expired verification link");
    user.isEmailVerified = true;
    user.emailVerifyToken = undefined;
    user.emailVerifyExpires = undefined;
    await user.save({ validateBeforeSave: false });
    return res.status(200).json(new ApiResponse(200, { message: "Email verified successfully." }, "OK"));
});

export { registerUser,  
         loginUser, 
         logoutUser, 
         refreshAccessToken  , 
         changeCurrentPassword, 
         getCurrentUser, 
         updateAccountDetails, 
         updateUserAvatar, 
         updateUserCoverImage,
         requestPasswordReset,
         resetPassword,
         sendVerificationEmail,
         verifyEmail };