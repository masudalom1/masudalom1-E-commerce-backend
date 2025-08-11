import express, { json } from "express";
import Product from "../models/product.js";
import { adminRouter, protectRoute } from "../middlewares/authMiddleware.js";
import cloudinary from "../config/cloudinary.js";

const router = express.Router();

//use protectRouter and admin only : get all the products in admin panel
router.get("/", protectRoute, adminRouter, async (req, res) => {
  try {
    const products = await Product.find({}); // get all the product
    res.json({ products });
  } catch (error) {
    console.log("Error getting products", error.message);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
});

// Get featured products (enabled from admin)
router.get("/featured", async (req, res) => {
  try {
    const products = await Product.find({ isFeatured: true });

    if (!products || products.length === 0) {
      return res.status(404).json({ message: "No featured products found" });
    }

    res.status(200).json(products);
  } catch (error) {
    console.error("Error fetching the products:", error);
    res.status(500).json({ message: "Server error while fetching products" });
  }
});

// create product
router.post("/", protectRoute, adminRouter, async (req, res) => {
  try {
    const { name, description, price, image, category } = req.body;

    let cloudinaryResponse = null;
    if (image) {
      cloudinaryResponse = await cloudinary.uploader.upload(image, {
        folder: "products",
      });
    }

    const product = await Product.create({
      name,
      description,
      price,
      image: cloudinaryResponse?.secure_url || "",
      category,
    });

    res.json(product);
  } catch (error) {
    console.log("Error in create controller:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// delete products
router.delete("/:id", protectRoute, adminRouter, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "product not found" });
    }

    if (product.image) {
      const publicId = product.image.split("/").pop().split(".")[0];
      try {
        await cloudinary.uploader.destroy(`products/${publicId}`);
        console.log("deleted image from cloudinary");
      } catch (error) {
        console.log("error deleting image", error);
      }
    }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: "product deleted succesfully" });
  } catch (error) {
    console.log("Error in deleteproduct controller", error.message);
    res.status(500).json({ message: "server error", error: error.message });
  }
});

// category product
router.get("/category/:category", protectRoute, async (req, res) => {
  const { category } = req.params;
  try {
    const products = await Product.find({ category });
    res.json(products);
  } catch (error) {
    console.log("Error getting category products:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// toggle product featured
router.patch("/:id", protectRoute, adminRouter, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (product) {
      product.isFeatured = !product.isFeatured;
    }
    const updated = await product.save();
    res.json(updated);
  } catch (error) {
    console.log("error updated featured product", error.message);
    res.status(500).json({ message: "server error", error: error.message });
  }
});

// update quantity
router.put("/:id", protectRoute, adminRouter, async (req, res) => {
  try {
    const { id: productId } = req.params;
    const { quantity } = req.body;
    const user = req.user;

    const existingItem = user.cartItems.find(
      (item) => item.product.toString() === productId
    );

    if (existingItem) {
      // If quantity is 0, remove the product
      if (quantity === 0) {
        user.cartItems = user.cartItems.filter(
          (item) => item.product.toString() !== productId
        );
        await user.save();
        return res.json(user.cartItems);
      }

      // Otherwise update quantity
      existingItem.quantity = quantity;
      await user.save();
      res.json(user.cartItems);
    } else {
      res.status(404).json({ message: "Product not found" });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// get card item
router.get("/", protectRoute, async (req, res) => {
  try {
    // Extract only product IDs from the user's cart
    const productIds = req.user.cartItems.map((item) => item.product);

    // Find all products in the cart
    const products = await Product.find({ _id: { $in: productIds } });

    // Add quantity for each product
    const cartItems = products.map((product) => {
      const item = req.user.cartItems.find(
        (cartItem) => cartItem.product.toString() === product._id.toString()
      );
      return {
        ...product.toJSON(),
        quantity: item.quantity,
      };
    });

    res.json(cartItems);
  } catch (error) {
    console.log("Error in getCartProducts controller", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

export default router;
