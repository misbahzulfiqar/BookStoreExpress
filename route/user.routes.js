// import { Router } from "express";
// import { 
//     loginUser, 
//     logoutUser, 
//     registerUser, 
//     refreshAccessToken, 
//     changeCurrentPassword, 
//     getCurrentUser, 
//     updateUserAvatar, 
//     updateUserCoverImage, 
//     getUserChannelProfile, 
//     getWatchHistory, 
//     updateAccountDetails
// } from "../controllers/user.controller.js";
// import {upload} from "../middlewares/multer.middleware.js"
// import { verifyJWT } from "../middlewares/auth.middleware.js";


// const router = Router()

// router.route("/register").post(registerUser);

// router.route("/register").post(
//     upload.fields([
//         {
//             name: "avatar",
//             maxCount: 1
//         }, 
//         {
//             name: "coverImage",
//             maxCount: 1
//         }
//     ]),
//     registerUser
//     )

// router.route("/login").post(loginUser)

// //secured routes
// router.route("/logout").post(verifyJWT,  logoutUser)
// router.route("/refresh-token").post(refreshAccessToken)
// router.route("/change-password").post(verifyJWT, changeCurrentPassword)
// router.route("/current-user").get(verifyJWT, getCurrentUser)
// router.route("/update-account").patch(verifyJWT, updateAccountDetails)

// router.route("/avatar").patch(verifyJWT, upload.single("avatar"), updateUserAvatar)
// router.route("/cover-image").patch(verifyJWT, upload.single("coverImage"), updateUserCoverImage)

// router.route("/c/:username").get(verifyJWT, getUserChannelProfile)
// router.route("/history").get(verifyJWT, getWatchHistory)

// export default router

import { Router } from "express";
import { registerUser, 
         loginUser, 
         logoutUser, 
         refreshAccessToken, 
         changeCurrentPassword, 
         getCurrentUser, 
         updateUserAvatar, 
         updateUserCoverImage,
         updateAccountDetails,
         requestPasswordReset,
         resetPassword,
         sendVerificationEmail,
         verifyEmail
        } from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";



const router = Router();

router.route("/register-json").post(registerUser);

router.route("/register").post(
    (req, res, next) => {
        console.log("📢 Step 1: Before multer");
        console.log("📥 Incoming Content-Type:", req.headers['content-type'] || "(none)");
        next();
    },
    (req, res, next) => {
        upload.fields([
            { name: "avatar", maxCount: 1 },
            { name: "coverImage", maxCount: 1 }
        ])(req, res, (err) => {
            if (err) {
                console.log("❌ MULTER ERROR:", err.message);
                return res.status(400).json({
                    success: false,
                    message: "File upload error: " + err.message
                });
            }
            console.log("✅ Step 2: Multer success");
            console.log("Files received:", req.files ? Object.keys(req.files) : "None");
            console.log("Form fields (req.body):", req.body);
            next();
        });
    },
    (req, res, next) => {
        console.log("📢 Step 3: Entering controller");
        next();
    },
    registerUser
);

router.route("/login").post(loginUser)

router.route("/forgot-password").post(requestPasswordReset)
router.route("/reset-password").post(resetPassword)
router.route("/verify-email").get(verifyEmail)
router.route("/send-verification-email").post(verifyJWT, sendVerificationEmail)

//secured routes
router.route("/logout").post(verifyJWT,  logoutUser)
router.route("/refresh-token").post(refreshAccessToken)
router.route("/change-password").post(verifyJWT, changeCurrentPassword)
router.route("/current-user").get(verifyJWT, getCurrentUser)
router.route("/update-account").patch(verifyJWT, updateAccountDetails)
router.route("/avatar").patch(verifyJWT, upload.single("avatar"), updateUserAvatar)
router.route("/cover-image").patch(verifyJWT, upload.single("coverImage"), updateUserCoverImage)


export default router;