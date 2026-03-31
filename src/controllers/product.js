import express from "express";
import multer from "multer";

import {
  createProduct,
  updateProduct,
  deleteProduct,
  getAllProducts,
  getCatalogConfig,
  updateCategoryOrder,
  updateProductOrder,
} from "../server/product";

import product from "../models/product";

const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

router.post("/create-product", upload.single("image"), async (req, res) => {
  try {
    const { name, category, priceUnit, priceWholesale } = req.body;
    const file = req.file;

    console.log("🟢 req.file existe?", !!file);

    if (!file) {
      return res.status(400).json({ message: "Imagem não enviada" });
    }

    const results = await createProduct(
      {
        name,
        category,
        priceUnit,
        priceWholesale,
      },
      file,
    );

    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete("/delete-product/:id", async (req, res) => {
  try {
    const id = req.params.id;

    const deletedProduct = await deleteProduct(id);

    return res.status(200).json({
      message: "Produto deletado com sucesso",
      product: deletedProduct,
    });
  } catch (error) {
    return res.status(400).json({
      error: error.message,
    });
  }
});

router.put("/update-product/:id", upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;
    const file = req.file;

    const result = await updateProduct(id, data, file);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/get-product/:id", async (req, res) => {
  try {
    const productId = await product.findById(req.params.id);
    res.status(200).json(productId);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/get-all-product", async (req, res) => {
  try {
    const result = await getAllProducts();
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/catalog-config", async (req, res) => {
  try {
    const result = await getCatalogConfig();
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/update-category-order", async (req, res) => {
  try {
    const { categoryOrder } = req.body;

    const result = await updateCategoryOrder(categoryOrder);

    res.status(200).json({
      message: "Ordem das categorias atualizada com sucesso",
      config: result,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put("/update-product-order", async (req, res) => {
  try {
    const { category, productIds } = req.body;

    const result = await updateProductOrder(category, productIds);

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;