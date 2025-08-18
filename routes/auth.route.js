import express from "express";
import User from "../models/auth.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { protectRoute } from "../middlewares/authMiddleware.js";

const router = express.Router();

// User SignUp
router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;
  try {
    // check the fields
   if (!name || !email || !password) {
  return res.status(400).json({ success: false, message: "All fields are required." });
}
    // check the user are existing or not
    const existingUser = await User.findOne({ email });
   if (existingUser) {
  return res.status(409).json({
    success: false,
    message: "User already registered with this email",
  });

}

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name,
      email,
      password: hashPassword,
    });

    await newUser.save();

    // create token
    const token = jwt.sign({ id: newUser._id }, process.env.SECRET, {
      expiresIn: "365d",
    });
    // json
   res.cookie("token", token, {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production", 
  maxAge: 365 * 24 * 60 * 60 * 1000,
});

    res.status(201).json({
      success: true,
      message: "User registered successfully.",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
      token,
    });
  } catch (error) {
    console.error("Signup error:", error.message);
    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
});

// User login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Check for required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    // 2. Find the user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // 3. Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // 4. Generate token
    const token = jwt.sign({ id: user._id }, process.env.SECRET, {
      expiresIn: "365d",
    });

    // 5. Set cookie
   res.cookie("token", token, {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production", 
  maxAge: 365 * 24 * 60 * 60 * 1000,
});

    // 6. Send response
    res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
});

// Logout Route (clears cookie completely)
router.get("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "none",
  });

  res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
});

// profile
router.get("/profile", protectRoute, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

export default router;

