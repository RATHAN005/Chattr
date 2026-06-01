require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");

const { Server } = require("socket.io");

const connectDB = require("./config/db");
const Message = require("./models/Message");

const authRoutes = require("./routes/authRoutes");
const messageRoutes = require("./routes/messageRoutes");

const app = express();

connectDB();

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "public/uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*"
    }
});

const onlineUsers = new Set();

io.on("connection", (socket) => {
    console.log("User connected");

    socket.on("join", (username) => {
        socket.username = username;

        onlineUsers.add(username);

        io.emit(
            "online_users",
            Array.from(onlineUsers)
        );
    });

    socket.on("join_room", (room) => {
        socket.join(room);
    });

    socket.on(
        "send_message",
        async (data) => {
            const savedMessage =
                await Message.create(data);

            io.to(data.room).emit(
                "receive_message",
                savedMessage
            );
        }
    );

    socket.on("typing", (data) => {
        socket.to(data.room).emit("user_typing", data.username);
    });

    socket.on("mark_seen", async (data) => {
        await Message.updateMany(
            { room: data.room, username: { $ne: data.username }, seen: false },
            { $set: { seen: true } }
        );
        io.to(data.room).emit("messages_seen", { room: data.room });
    });

    socket.on("add_reaction", async (data) => {
        try {
            const message = await Message.findById(data.messageId);
            if (!message) return;

            if (!message.reactions) {
                message.reactions = new Map();
            }

            const emojiUsers = message.reactions.get(data.emoji) || [];
            
            if (emojiUsers.includes(data.username)) {
                const updatedUsers = emojiUsers.filter(u => u !== data.username);
                if (updatedUsers.length === 0) {
                    message.reactions.delete(data.emoji);
                } else {
                    message.reactions.set(data.emoji, updatedUsers);
                }
            } else {
                emojiUsers.push(data.username);
                message.reactions.set(data.emoji, emojiUsers);
            }

            await message.save();

            io.to(data.room).emit("update_reaction", {
                messageId: data.messageId,
                reactions: Object.fromEntries(message.reactions)
            });
        } catch (error) {
            console.error("Error adding reaction:", error);
        }
    });

    socket.on("disconnect", () => {
        if (socket.username) {
            onlineUsers.delete(
                socket.username
            );

            io.emit(
                "online_users",
                Array.from(onlineUsers)
            );
        }

        console.log("User disconnected");
    });
});

app.use(express.static(path.join(__dirname, "public/client")));

app.use((req, res, next) => {
    if (!req.url.startsWith("/api") && !req.url.startsWith("/uploads") && !req.url.startsWith("/socket.io")) {
        res.sendFile(path.join(__dirname, "public/client", "index.html"));
    } else {
        res.status(404).send("Not found");
    }
});

server.listen(process.env.PORT, () => {
    console.log(
        `Server running on port ${process.env.PORT}`
    );
});