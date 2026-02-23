// import {v2 as cloudinary} from "cloudinary"
// import fs from "fs"


// cloudinary.config({ 
//   cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
//   api_key: process.env.CLOUDINARY_API_KEY, 
//   api_secret: process.env.CLOUDINARY_API_SECRET 
// });

// const uploadOnCloudinary = async (localFilePath) => {
//     try {
//         if (!localFilePath) {
//             console.log("❌ No file path provided");
//             return null;
//         }

//         // Check if file exists
//         if (!fs.existsSync(localFilePath)) {
//             console.log("❌ File does not exist at path:", localFilePath);
//             return null;
//         }

//         console.log("📤 Uploading file to Cloudinary:", localFilePath);
//         console.log("📊 File size:", fs.statSync(localFilePath).size, "bytes");

//         const response = await cloudinary.uploader.upload(localFilePath, {
//             resource_type: "auto"
//         });

//         console.log("✅ Upload successful! URL:", response.url);
        
//         // Delete local file after successful upload
//         fs.unlinkSync(localFilePath);
//         return response;

//     } catch (error) {
//         console.log("❌ Cloudinary upload error:", error.message);
//         console.log("❌ Error details:", error);
        
//         // Try to delete local file even if upload failed
//         try {
//             if (fs.existsSync(localFilePath)) {
//                 fs.unlinkSync(localFilePath);
//             }
//         } catch (unlinkError) {
//             console.log("❌ Error deleting local file:", unlinkError.message);
//         }
        
//         return null;
//     }
// };


// console.log("Cloudinary Config Values:");
// console.log("- Cloud Name:", process.env.CLOUDINARY_CLOUD_NAME);
// console.log("- API Key:", process.env.CLOUDINARY_API_KEY ? "✓ Present (length: " + process.env.CLOUDINARY_API_KEY.length + ")" : "✗ Missing");
// console.log("- API Secret:", process.env.CLOUDINARY_API_SECRET ? "✓ Present (length: " + process.env.CLOUDINARY_API_SECRET.length + ")" : "✗ Missing");

// export {uploadOnCloudinary}

import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import path from "path";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary = async (localFilePath, folder = "user_profiles") => {
    try {
        if (!localFilePath) {
            console.log("❌ No file path provided");
            return null;
        }

        // Check if file exists
        if (!fs.existsSync(localFilePath)) {
            console.log("❌ File does not exist at path:", localFilePath);
            return null;
        }

        // Get file info
        const stats = fs.statSync(localFilePath);
        console.log("📁 File info:", {
            path: localFilePath,
            size: stats.size + " bytes",
            exists: true
        });

        // Upload to Cloudinary
        console.log("☁️ Uploading to Cloudinary...");
        const response = await cloudinary.uploader.upload(localFilePath, {
            resource_type: "auto",
            folder
        });

        console.log("✅ Cloudinary upload successful!");
        console.log("📎 URL:", response.url);
        console.log("🆔 Public ID:", response.public_id);

        // Delete local file after successful upload
        fs.unlinkSync(localFilePath);
        console.log("🗑️ Local file deleted");
        
        return response;

    } catch (error) {
        console.log("❌ Cloudinary upload failed!");
        console.log("Error name:", error.name);
        console.log("Error message:", error.message);
        console.log("HTTP code:", error.http_code);
        
        // Log full error for debugging
        console.log("Full error:", JSON.stringify(error, null, 2));

        // Don't delete the file here - let's keep it for debugging
        // fs.unlinkSync(localFilePath);
        
        return null;
    }
};

export { uploadOnCloudinary };