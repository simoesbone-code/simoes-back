import express from "express";
import multer from "multer";

import {
  createCategory,
  getAllCategories,
  updateCategory,
  deleteCategory,
} from "../server/category.js";

const router = express.Router();
const storage = multer.memoryStorage();
export const upload = multer({ storage });

// 📤 Criar categoria
router.post("/create-category", upload.single("image"), async (req, res) => {
  try {
    const category = await createCategory(req.file, req.body.category);
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 📥 Listar categorias
router.get("/get-categories", async (req, res) => {
  try {
    const categories = await getAllCategories();
    res.status(200).json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ✏️ Atualizar categoria
router.put("/update-category/:id", upload.single("image"), async (req, res) => {
  try {
    const category = await updateCategory(
      req.params.id,
      req.file,
      req.body.category,
    );
    res.status(200).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 🗑️ Deletar categoria
router.delete("/delete-category/:id", async (req, res) => {
  try {
    const category = await deleteCategory(req.params.id);
    res.status(200).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;