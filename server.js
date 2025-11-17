require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5000;

// ====== MIDDLEWARE ======
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads"))); // доступ к файлам
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");

    if (req.method === "OPTIONS") {
        return res.sendStatus(200);
    }

    next();
});

// ====== CONNECT MONGO ======
mongoose
    .connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB connected"))
    .catch(err => console.log("Mongo error:", err));

// ====== FILE UPLOAD (multer) ======
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = "./uploads";
        if (!fs.existsSync(dir)) fs.mkdirSync(dir);
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + "-" + file.originalname);
    }
});

const upload = multer({ storage });

// ====== MONGOOSE MODEL ======
const UserSchema = new mongoose.Schema({
    firstName: String,
    lastName: String,
    phone: String,
    age: Number,
    position: String,
    about: String,
    resumePath: String,
    createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model("User", UserSchema);

// ====== ROUTES ======

// POST — создать заявку
app.post("/api/users", upload.single("resume"), async (req, res) => {
    try {
        const user = new User({
            firstName: req.body.firstName,
            lastName: req.body.lastName,
            phone: req.body.phone,
            age: req.body.age,
            position: req.body.position,
            about: req.body.about,
            resumePath: req.file ? `/uploads/${req.file.filename}` : null,
        });

        await user.save();
        res.json({ success: true, user });
    } catch (error) {
        console.error("Error saving user:", error);
        res.status(500).json({ error: "Ошибка сохранения" });
    }
});

// GET — получить все заявки
app.get("/api/users", async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 });
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: "Ошибка чтения базы" });
    }
});

// ====== START SERVER ======
app.listen(PORT, () => {
    console.log("Server running on port", PORT);
});
