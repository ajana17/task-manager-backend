require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const Task = require("./models/Task");
const User = require("./models/User");
const auth = require("./middleware/auth");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// ================= CONNECT TO MONGODB =================

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ MongoDB Connected");

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.log(err);
    });

// ================= REGISTER =================

app.post("/register", async (req, res) => {

    try {

        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required",
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({
            name,
            email,
            password: hashedPassword,
        });

        await user.save();

        res.status(201).json({
            message: "User registered successfully",
        });

    } catch (err) {

        res.status(500).json({
            message: err.message,
        });

    }

});

// ================= LOGIN =================

app.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required",
            });
        }

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(400).json({
                message: "Invalid email or password",
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid email or password",
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d",
            }
        );

        res.status(200).json({
            message: "Login successful",
            token,
        });

    } catch (err) {

        res.status(500).json({
            message: err.message,
        });

    }

});

// ================= USER PROFILE =================

app.get("/profile", auth, async (req, res) => {

    try {

        const user = await User.findById(req.user.id).select("-password");

        res.status(200).json(user);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

});

// ================= GET TASKS =================

app.get("/tasks", auth, async (req, res) => {

    try {

        const tasks = await Task.find({
            user: req.user.id,
        });

        res.status(200).json(tasks);

    } catch (err) {

        res.status(500).json({
            message: err.message,
        });

    }

});

// ================= ADD TASK =================

app.post("/tasks", auth, async (req, res) => {

    try {

        const { text } = req.body;

        if (!text || text.trim() === "") {
            return res.status(400).json({
                message: "Task cannot be empty",
            });
        }

        const task = new Task({
            text: text.trim(),
            completed: false,
            user: req.user.id,
        });

        await task.save();

        res.status(201).json(task);

    } catch (err) {

        res.status(500).json({
            message: err.message,
        });

    }

});

// ================= UPDATE TASK =================

app.put("/tasks/:id", auth, async (req, res) => {

    try {

        const task = await Task.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id,
            },
            req.body,
            {
                new: true,
                runValidators: true,
            }
        );

        if (!task) {
            return res.status(404).json({
                message: "Task not found",
            });
        }

        res.status(200).json(task);

    } catch (err) {

        res.status(500).json({
            message: err.message,
        });

    }

});

// ================= DELETE TASK =================

app.delete("/tasks/:id", auth, async (req, res) => {

    try {

        const task = await Task.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id,
        });

        if (!task) {
            return res.status(404).json({
                message: "Task not found",
            });
        }

        res.status(200).json({
            message: "Task deleted successfully",
        });

    } catch (err) {

        res.status(500).json({
            message: err.message,
        });

    }

});