import mongoose from "mongoose";

const CatalogConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "main",
    },
    categoryOrder: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true },
);

export default mongoose.models.CatalogConfig ||
  mongoose.model("CatalogConfig", CatalogConfigSchema);