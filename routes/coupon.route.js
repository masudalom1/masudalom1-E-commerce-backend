import express from "express";
import { protectRoute } from "../middlewares/authMiddleware.js";
import Coupon from "../models/coupon.js";

const router = express.Router();

// Get active coupon for the logged-in user
router.get("/", protectRoute, async (req, res) => {
  try {
    const coupon = await Coupon.findOne({
      userId: req.user._id,
      isActive: true,
    });
    res.json(coupon || null);
  } catch (error) {
    console.log("Error in get coupon", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Validate coupon for the logged-in user
router.post("/validate", protectRoute, async (req, res) => {
  try {
    const { code } = req.body;

    const coupon = await Coupon.findOne({
      code: code,
      userId: req.user._id,
      isActive: true,
    });

    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found" });
    }

    // Check expiration date
    if (coupon.expirationDate < new Date()) {
      coupon.isActive = false;
      await coupon.save();
      return res.status(400).json({ message: "Coupon expired" });
    }

    res.json({
      message: "Coupon is valid",
      code: coupon.code,
      discountPercentage: coupon.discountPercentage,
    });

  } catch (error) {
    console.error("Error validating coupon", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

export default router;
