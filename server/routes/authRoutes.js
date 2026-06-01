const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const User = require("../models/User");

const router = express.Router();

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = "public/uploads";
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

router.post("/register", upload.single("profileImage"), async (req, res) => {
    try {
        const { username, password } = req.body;

        const existingUser =
            await User.findOne({ username });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        const hashedPassword =
            await bcrypt.hash(password, 10);

        const profileImage = req.file ? `/uploads/${req.file.filename}` : "";

        const user = await User.create({
            username,
            password: hashedPassword,
            profileImage
        });

        res.status(201).json(user);
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        const user =
            await User.findOne({ username });

        if (!user) {
            return res.status(400).json({
                message: "Invalid credentials"
            });
        }

        const validPassword =
            await bcrypt.compare(
                password,
                user.password
            );

        if (!validPassword) {
            return res.status(400).json({
                message: "Invalid credentials"
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                username: user.username
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "7d"
            }
        );

        res.json({ 
            token, 
            user: { 
                username: user.username, 
                profileImage: user.profileImage 
            } 
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;