export class MediaStorageError extends Error {
  constructor(message: string, public readonly statusCode: number) {
    super(message);
    this.name = "MediaStorageError";
  }
}
