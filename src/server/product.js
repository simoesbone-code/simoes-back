import { databaseConnection } from "../utils/database";
import cloudinary from "../utils/cloudinary";

import Product from "../models/product";
import CatalogConfig from "../models/catalogConfig";

export const createProduct = async (data, image) => {
  console.log("➡️ Iniciando createProduct");

  await databaseConnection();
  console.log("✅ MongoDB conectado");

  try {
    console.log("➡️ Enviando imagem ao Cloudinary");

    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: "products" }, (error, result) => {
          if (error) {
            console.error("❌ Erro Cloudinary:", error);
            return reject(error);
          }
          resolve(result);
        })
        .end(image.buffer);
    });

    console.log("✅ Upload Cloudinary concluído");

    const lastProduct = await Product.findOne().sort({ order: -1 });
    const nextOrder = lastProduct ? Number(lastProduct.order || 0) + 1 : 0;

    const product = await Product.create({
      name: data.name,
      category: data.category,
      priceUnit: Number(data.priceUnit),
      priceWholesale: Number(data.priceWholesale),
      order: nextOrder,
      image: {
        url: result.secure_url,
        filename: image.originalname,
        public_id: result.public_id,
      },
    });

    console.log("✅ Produto salvo no MongoDB");

    return product;
  } catch (error) {
    console.error("🔥 ERRO FINAL:", error);
    throw new Error(`Erro interno ao criar produto: ${error.message}`);
  }
};

export const updateProduct = async (id, data, image) => {
  await databaseConnection();

  const product = await Product.findById(id);
  if (!product) {
    throw new Error("Produto não encontrado");
  }

  if (image) {
    await cloudinary.uploader.destroy(product.image.public_id);

    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: "products" }, (err, result) => {
          if (err) return reject(err);
          resolve(result);
        })
        .end(image.buffer);
    });

    product.image = {
      url: uploadResult.secure_url,
      filename: image.originalname,
      public_id: uploadResult.public_id,
    };
  }

  product.name = data.name;
  product.category = data.category;
  product.priceUnit = Number(data.priceUnit);
  product.priceWholesale = Number(data.priceWholesale);

  await product.save();
  return product;
};

export const deleteProduct = async (id) => {
  await databaseConnection();

  const product = await Product.findById(id);

  if (!product) {
    throw new Error("Produto não encontrado");
  }

  if (product.image && product.image.public_id) {
    await cloudinary.uploader.destroy(product.image.public_id);
  }

  await Product.findByIdAndDelete(id);

  return product;
};

export const getAllProducts = async () => {
  await databaseConnection();

  try {
    const findProduct = await Product.find().sort({
      category: 1,
      order: 1,
      createdAt: 1,
    });

    return findProduct;
  } catch (error) {
    console.log("Error de servidor...", error);
    throw new Error("Erro ao buscar produtos");
  }
};

export const getCatalogConfig = async () => {
  await databaseConnection();

  let config = await CatalogConfig.findOne({ key: "main" });

  if (!config) {
    config = await CatalogConfig.create({
      key: "main",
      categoryOrder: [],
    });
  }

  return config;
};

export const updateCategoryOrder = async (categoryOrder) => {
  await databaseConnection();

  if (!Array.isArray(categoryOrder)) {
    throw new Error("categoryOrder precisa ser um array");
  }

  const config = await CatalogConfig.findOneAndUpdate(
    { key: "main" },
    {
      $set: {
        categoryOrder,
      },
    },
    {
      new: true,
      upsert: true,
    },
  );

  return config;
};

export const updateProductOrder = async (category, productIds) => {
  await databaseConnection();

  if (!category) {
    throw new Error("Categoria é obrigatória");
  }

  if (!Array.isArray(productIds)) {
    throw new Error("productIds precisa ser um array");
  }

  const operations = productIds.map((productId, index) => ({
    updateOne: {
      filter: {
        _id: productId,
        category,
      },
      update: {
        $set: {
          order: index,
        },
      },
    },
  }));

  if (operations.length > 0) {
    await Product.bulkWrite(operations);
  }

  return {
    message: "Ordem dos produtos atualizada com sucesso",
  };
};