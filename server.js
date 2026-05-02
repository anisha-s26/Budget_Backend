const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");

const app = express();

// --- DEPLOYMENT ADDITIONS ---
// 1. Updated CORS to allow your GitHub Pages site to talk to this server
app.use(cors({
    origin: "https://anisha-s26.github.io" 
}));

app.use(express.json());

// 2. Updated Database Connection for Cloud (MongoDB Atlas)
// When you deploy to Render, you will add your Atlas link in the Environment Variables
const mongoURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/expenses";

mongoose.connect(mongoURI)
  .then(() => console.log("🚀 MongoDB Connected Successfully"))
  .catch(err => console.error("❌ Connection Error:", err));

// --- YOUR ORIGINAL SCHEMAS ---

// User Schema
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true } 
});
const User = mongoose.model("User", UserSchema);

// Expense Schema (Linked to User via userId)
const ExpenseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, 
  description: { type: String, required: true }, 
  amount: { type: Number, required: true },
  category: { type: String, required: true },   
  date: { type: String, required: true },       // Stored as 'YYYY-MM-DD'
  createdAt: { type: Date, default: Date.now }  
});
const Expense = mongoose.model("Expense", ExpenseSchema);

// --- YOUR ORIGINAL AUTH ROUTES ---

// SIGNUP
app.post("/signup", async (req, res) => {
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
app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ message: "Invalid email or password" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (isMatch) {
            res.status(200).json({ 
                message: "Login successful", 
                userId: user._id 
            });
        } else {
            res.status(401).json({ message: "Invalid email or password" });
        }
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
});

// --- YOUR ORIGINAL EXPENSE ROUTES ---

// POST: Add new expense
app.post("/add", async (req, res) => {
  try {
    const { userId, description, amount, category, date } = req.body;
    
    if (!userId) return res.status(400).json({ message: "User ID required" });

    const transaction = new Expense({
      userId,
      description,
      amount,
      category,
      date
    });

    await transaction.save();
    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: "Error saving transaction", error });
  }
});

// GET: Fetch expenses for a SPECIFIC user
app.get("/all/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const data = await Expense.find({ userId }).sort({ date: -1, createdAt: -1 });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: "Error fetching data" });
  }
});

// DELETE: Remove an expense
app.delete("/delete/:id", async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.status(200).send("Deleted");
  } catch (error) {
    res.status(500).send("Error deleting item");
  }
});

// --- DEPLOYMENT ADDITION ---
// Use process.env.PORT so Render can set its own port, otherwise use 5000
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));