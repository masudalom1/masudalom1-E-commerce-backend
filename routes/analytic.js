import express from "express";
import { adminRouter, protectRoute } from "../middlewares/authMiddleware.js";
import User from "../models/auth.model.js";
import Product from "../models/product.js";
import Order from "../models/order.js";

const router = express.Router();

router.post("/", protectRoute, adminRouter, async (req, res) => {
	try {
		const totalUsers = await User.countDocuments();
		const totalProducts = await Product.countDocuments();

		const salesData = await Order.aggregate([
			{
				$group: {
					_id: null,
					totalSales: { $sum: 1 }, // counts number of orders
					totalRevenue: { $sum: "$totalAmount" } // sum of all order amounts
				}
			}
		]);

		const { totalSales, totalRevenue } = salesData[0] || { totalSales: 0, totalRevenue: 0 };

		return res.status(200).json({
			users: totalUsers,
			products: totalProducts,
			totalSales,
			totalRevenue
		});
	} catch (error) {
		console.error("Error fetching admin stats:", error);
		return res.status(500).json({ message: "Server error", error: error.message });
	}
});

export default router;
