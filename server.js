const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");

const app = express();

// ✅ CORS (allow frontend)
app.use(cors({
    origin: ["http://localhost:3000", "https://anisha-s26.github.io"],
    credentials: true
}));

app.use(express.json());

// ✅ MongoDB connection (handle once)
const mongoURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/expenses";

if (!global.mongoose) {
    global.mongoose = mongoose.connect(mongoURI)
        .then(() => console.log("🚀 MongoDB Connected"))
        .catch(err => console.error("❌ DB Error:", err));
}

// --- SCHEMAS ---

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }
});
const User = mongoose.models.User || mongoose.model("User", UserSchema);

const ExpenseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: String,
  amount: Number,
  category: String,
  date: String,
  createdAt: { type: Date, default: Date.now }
});
const Expense = mongoose.models.Expense || mongoose.model("Expense", ExpenseSchema);

// --- ROUTES (IMPORTANT: add /api prefix) ---

// SIGNUP
app.post("/api/signup", async (req, res) => {
    try {
        const { email, password } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: "User already exists" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ email, password: hashedPassword });
        await newUser.save();

        res.status(201).json({ message: "User created", userId: newUser._id });
    } catch (error) {
        res.status(500).json({ message: "Error creating user" });
    }
});

// LOGIN
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ message: "Invalid email or password" });

        const isMatch = await bcrypt.compare(password, user.password);

        if (isMatch) {
            res.status(200).json({ message: "Login successful", userId: user._id });
        } else {
            res.status(401).json({ message: "Invalid email or password" });
        }
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
});

// ADD EXPENSE
app.post("/api/add", async (req, res) => {
  try {
    const { userId, description, amount, category, date } = req.body;

    if (!userId) return res.status(400).json({ message: "User ID required" });

    const transaction = new Expense({ userId, description, amount, category, date });
    await transaction.save();

    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: "Error saving transaction" });
  }
});

// GET EXPENSES
app.get("/api/all/:userId", async (req, res) => {
  try {
    const data = await Expense.find({ userId: req.params.userId })
      .sort({ date: -1, createdAt: -1 });

    res.json(data);
  } catch (error) {
    res.status(500).json({ message: "Error fetching data" });
  }
});

// DELETE
app.delete("/api/delete/:id", async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.status(200).send("Deleted");
  } catch (error) {
    res.status(500).send("Error deleting item");
  }
});

// ✅ IMPORTANT: export for Vercel (NO app.listen)
module.exports = app;