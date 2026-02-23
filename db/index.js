import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";


const connectDB = async () => {
    try {
        // Always use DB_NAME so all data goes to one database (no split between bookstore / mern-project)
        const raw = (process.env.MONGODB_URI || "").trim();
        if (!raw) throw new Error("MONGODB_URI is missing in .env");
        const hasQuery = raw.includes("?");
        const [pathPart, queryPart] = hasQuery ? raw.split("?") : [raw, ""];
        // Only strip existing db name if URI clearly has host + path (host has a dot, e.g. cluster0.xxx.mongodb.net)
        const afterProtocol = pathPart.match(/^mongodb(\+srv)?:\/\/(.+)$/);
        const authority = afterProtocol ? afterProtocol[2] : "";
        const hasPath = authority.includes("/");
        const hostPart = hasPath ? authority.split("/")[0] : authority;
        const base = (hasPath && hostPart.includes("."))
            ? pathPart.replace(/\/([^/]+)\s*$/, "")
            : pathPart.replace(/\/?\s*$/, "");
        const uri = queryPart ? `${base}/${DB_NAME}?${queryPart}` : `${base}/${DB_NAME}`;
        const connectionInstance = await mongoose.connect(uri);
        console.log(`\n MongoDB connected !! DB HOST: ${connectionInstance.connection.host}`);
        console.log(` Database name: "${DB_NAME}" – look for this in MongoDB Compass/Atlas\n`);
    } catch (error) {
        console.log("MONGODB connection FAILED ", error.message || error);
        const msg = String(error.message || error);
        if ((error.code === "ENOTFOUND" || msg.includes("ENOTFOUND")) && msg.includes("mern-project")) {
            console.log("\n  → Your MONGODB_URI is using 'mern-project' as the server hostname.");
            console.log("  → For Atlas: use your cluster host (e.g. cluster0.xxxxx.mongodb.net), not the database name.");
            console.log("  → In .env use: MONGODB_URI=mongodb+srv://YOUR_CLUSTER.mongodb.net\n");
        }
        process.exit(1);
    }
}

export default connectDB