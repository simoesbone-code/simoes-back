import { databaseConnection } from "../utils/database.js";
import cloudinary from "../utils/cloudinary.js";
import Category from "../models/category.js";
import Product from "../models/product.js";

export const createCategory = async (image, category) => {
  console.log("➡️ Iniciando createCategory");

  await databaseConnection();
  console.log("✅ MongoDB conectado");

  if (!image) {
    throw new Error("Imagem da categoria não enviada");
  }

  if (!category || !category.trim()) {
    throw new Error("Nome da categoria não enviado");
  }

  const normalizedCategory = category.trim();

  const categoryExists = await Category.findOne({
    category: normalizedCategory,
  });

  if (categoryExists) {
    throw new Error("Essa categoria já existe");
  }

  try {
    console.log("➡️ Enviando categoria ao Cloudinary");

    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: "categories" }, (error, result) => {
          if (error) {
            console.error("❌ Erro Cloudinary:", error);
            return reject(error);
          }
          resolve(result);
        })
        .end(image.buffer);
    });

    console.log("✅ Upload Cloudinary concluído");

    const newCategory = await Category.create({
      category: normalizedCategory,
      image: {
        url: result.secure_url,
        filename: image.originalname,
        public_id: result.public_id,
      },
    });

    console.log("✅ Categoria salva no MongoDB");

    return newCategory;
  } catch (error) {
    console.error("🔥 ERRO FINAL:", error);
    throw new Error(`Erro interno ao criar categoria: ${error.message}`);
  }
};

export const getAllCategories = async () => {
  await databaseConnection();
  return Category.find().sort({ order: 1, createdAt: -1 });
};

export const updateCategory = async (id, image, category) => {
  console.log("➡️ Iniciando updateCategory");

  await databaseConnection();
  console.log("✅ MongoDB conectado");

  if (!id) {
    throw new Error("ID da categoria não informado");
  }

  if (!category || !category.trim()) {
    throw new Error("Nome da categoria não enviado");
  }

  const normalizedCategory = category.trim();

  const existingCategory = await Category.findById(id);

  if (!existingCategory) {
    throw new Error("Categoria não encontrada");
  }

  const duplicateCategory = await Category.findOne({
    category: normalizedCategory,
    _id: { $ne: id },
  });

  if (duplicateCategory) {
    throw new Error("Já existe uma categoria com esse nome");
  }

  try {
    let updatedImage = existingCategory.image;

    if (image) {
      console.log("➡️ Atualizando imagem da categoria no Cloudinary");

      if (existingCategory.image && existingCategory.image.public_id) {
        await cloudinary.uploader.destroy(existingCategory.image.public_id);
      }

      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader
          .upload_stream({ folder: "categories" }, (error, result) => {
            if (error) {
              console.error("❌ Erro Cloudinary:", error);
              return reject(error);
            }
            resolve(result);
          })
          .end(image.buffer);
      });

      updatedImage = {
        url: result.secure_url,
        filename: image.originalname,
        public_id: result.public_id,
      };
    }

    const updatedCategory = await Category.findByIdAndUpdate(
      id,
      {
        category: normalizedCategory,
        image: updatedImage,
      },
      { new: true },
    );

    console.log("✅ Categoria atualizada com sucesso");

    return updatedCategory;
  } catch (error) {
    console.error("🔥 ERRO FINAL:", error);
    throw new Error(`Erro interno ao atualizar categoria: ${error.message}`);
  }
};

export const deleteCategory = async (id) => {
  console.log("➡️ Iniciando deleteCategory");

  await databaseConnection();
  console.log("✅ MongoDB conectado");

  if (!id) {
    throw new Error("ID da categoria não informado");
  }

  const category = await Category.findById(id);

  if (!category) {
    throw new Error("Categoria não encontrada");
  }

  const hasProducts = await Product.exists({
    category: category.category,
  });

  if (hasProducts) {
    throw new Error(
      "Não é possível excluir a categoria porque existem produtos vinculados a ela",
    );
  }

  try {
    if (category.image && category.image.public_id) {
      await cloudinary.uploader.destroy(category.image.public_id);
    }

    await Category.findByIdAndDelete(id);

    console.log("✅ Categoria excluída com sucesso");

    return {
      message: "Categoria deletada com sucesso",
      category,
    };
  } catch (error) {
    console.error("🔥 ERRO FINAL:", error);
    throw new Error(`Erro interno ao deletar categoria: ${error.message}`);
  }
};