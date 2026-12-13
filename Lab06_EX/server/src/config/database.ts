import mongoose from "mongoose";

export async function connectDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB_NAME ?? "lab06_ex",
    serverSelectionTimeoutMS: 5000,
  });
}
