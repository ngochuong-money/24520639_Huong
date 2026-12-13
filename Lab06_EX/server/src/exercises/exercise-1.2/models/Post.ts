import {
  Schema,
  model,
} from "mongoose";

export interface IPost {
  authorUid: string;
  authorName: string;
  caption: string;
  mediaUrl: string | null;
  mediaUploadId?: string;
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new Schema<IPost>(
  {
    authorUid: {
      type: String,
      required: true,
    },

    authorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    caption: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },

    mediaUrl: {
      type: String,
      default: null,
    },

    mediaUploadId: {
      type: String,
    },

    verified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

postSchema.index({
  authorUid: 1,
  createdAt: -1,
});

postSchema.index({
  createdAt: -1,
  _id: -1,
});

postSchema.index(
  {
    mediaUploadId: 1,
  },
  {
    unique: true,
    sparse: true,
  }
);

export const Post = model<IPost>(
  "Post",
  postSchema
);
