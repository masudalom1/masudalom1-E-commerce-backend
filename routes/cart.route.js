import express from "express"
import { protectRoute } from "../middlewares/authMiddleware.js";

const router=express.Router();

// add to cart 
router.post("/", protectRoute, async (req, res) => {
    try {
        const { productId } = req.body;
        const user = req.user;

        // Find if the product already exists in the cart
        const existingItem = user.cartItems.find(item => item.id.toString() === productId);

        if (existingItem) {
            existingItem.quantity += 1; 
        } else {
            user.cartItems.push({ product: productId, quantity: 1 });
        }

        await user.save();
        res.json(user.cartItems);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// remove items 
router.delete("/", protectRoute, async (req, res) => {
    try {
        const { productId } = req.body;
        const user = req.user;

        if (!productId) {
            // If no productId given, clear the entire cart
            user.cartItems = [];
        } else {
            // Remove the product matching the given productId
            user.cartItems = user.cartItems.filter(
                (item) => item.product.toString() !== productId
            );
        }

        await user.save();
        res.json(user.cartItems);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});


export default router