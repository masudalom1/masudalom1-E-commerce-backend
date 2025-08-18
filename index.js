import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import authRouter from "./routes/auth.route.js";
import productRouter from "./routes/product.router.js"
import cartRouter from "./routes/cart.route.js"
import paymentRouter from "./routes/payment.js"
import analyticRouter from "./routes/analytic.js"
import cookieParser from "cookie-parser";
import cors from "cors"

dotenv.config();
const app = express();

app.use(cors({
  origin: "http://localhost:5173",   // frontend URL
  credentials: true                  // allow cookies/auth headers
}));

//connect DB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO);
    console.log("Database is connected.");
  } catch (error) {}
};

// middleware
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());

// api
app.use("/api/auth", authRouter);
app.use("/api/products",productRouter);
app.use("/api/cart",cartRouter);
app.use("/api/payment",paymentRouter);
app.use("/api/analytics",analyticRouter)

// port listing
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  connectDB();
});
