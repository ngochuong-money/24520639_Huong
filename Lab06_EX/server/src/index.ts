import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { Post } from "./exercises/exercise-1.2/models/Post.js";
import { MediaUpload } from "./exercises/exercise-1.1/models/MediaUpload.js";

const PORT = Number(process.env.PORT ?? 5000);

try {
  await connectDatabase();
  await Promise.all([Post.init(), MediaUpload.init()]);
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
} catch (error) {
  console.error("Server startup failed:", error instanceof Error ? error.name : "UnknownError");
  process.exitCode = 1;
}
