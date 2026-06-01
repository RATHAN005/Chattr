import { useEffect, useState, useRef } from "react";
import axios from "axios";
import CryptoJS from "crypto-js";
import { Check, CheckCheck, Send, User as UserIcon, Smile } from "lucide-react";
import socket from "../socket";

const SECRET_KEY = "my-super-secret-key"; 

function encryptMessage(message) {
    return CryptoJS.AES.encrypt(message, SECRET_KEY).toString();
}

function decryptMessage(ciphertext) {
    try {
        const bytes = CryptoJS.AES.decrypt(ciphertext, SECRET_KEY);
        const dec = bytes.toString(CryptoJS.enc.Utf8);
        return dec || ciphertext;
    } catch {
        return ciphertext;
    }
}

const QUICK_EMOJIS = ["👍", "❤️", "😂", "😲", "🎉", "🔥"];

function Chat({ user }) {
    const room = "General"; // Fixed room for direct chat
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [typingUser, setTypingUser] = useState("");
    
    // UI states for reactions
    const [hoverMessageId, setHoverMessageId] = useState(null);
    const [reactionPopupId, setReactionPopupId] = useState(null);
    
    const messagesEndRef = useRef(null);
    let typingTimeout = useRef(null);

    // Reconnection and global socket handlers
    useEffect(() => {
        const onConnect = () => {
            socket.emit("join", user.username);
            socket.emit("join_room", room);
        };
        
        if (socket.connected) {
            onConnect();
        }

        socket.on("connect", onConnect);
        socket.on("online_users", (users) => {
            setOnlineUsers(users);
        });

        return () => {
            socket.off("connect", onConnect);
            socket.off("online_users");
        };
    }, [room, user.username]);

    // Room-specific logic and messages
    useEffect(() => {
        socket.emit("join_room", room);

        axios.get(`http://localhost:5000/api/messages/${room}`)
            .then((res) => {
                const decMessages = res.data.map(m => ({
                    ...m,
                    message: decryptMessage(m.message),
                    reactions: m.reactions || {}
                }));
                setMessages(decMessages);
                socket.emit("mark_seen", { room, username: user.username });
            });

        const handleReceiveMessage = (messageData) => {
            setMessages((prev) => {
                const dec = { ...messageData, message: decryptMessage(messageData.message), reactions: messageData.reactions || {} };
                const isOptimistic = prev.some(m => m.optimistic && m.message === dec.message && m.username === dec.username);
                
                if (isOptimistic) {
                    return prev.map(m => (m.optimistic && m.message === dec.message && m.username === dec.username) ? dec : m);
                }
                return [...prev, dec];
            });
            
            if (messageData.username !== user.username) {
                socket.emit("mark_seen", { room, username: user.username });
            }
        };

        const handleTyping = (typingUsername) => {
            setTypingUser(typingUsername);
            clearTimeout(typingTimeout.current);
            typingTimeout.current = setTimeout(() => {
                setTypingUser("");
            }, 2000);
        };

        const handleMessagesSeen = (data) => {
            if (data.room === room) {
                setMessages((prev) => prev.map(m => 
                    m.username === user.username ? { ...m, seen: true } : m
                ));
            }
        };

        const handleUpdateReaction = ({ messageId, reactions }) => {
            setMessages((prev) => prev.map(m => 
                m._id === messageId ? { ...m, reactions } : m
            ));
        };

        socket.on("receive_message", handleReceiveMessage);
        socket.on("user_typing", handleTyping);
        socket.on("messages_seen", handleMessagesSeen);
        socket.on("update_reaction", handleUpdateReaction);

        return () => {
            socket.off("receive_message", handleReceiveMessage);
            socket.off("user_typing", handleTyping);
            socket.off("messages_seen", handleMessagesSeen);
            socket.off("update_reaction", handleUpdateReaction);
        };
    }, [room, user.username]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, typingUser]);

    const handleTypingChange = (e) => {
        setMessage(e.target.value);
        socket.emit("typing", { room, username: user.username });
    };

    const sendMessage = (e) => {
        e.preventDefault();
        if (!message.trim()) return;

        const plaintext = message;
        const encrypted = encryptMessage(plaintext);

        socket.emit("send_message", {
            username: user.username,
            room,
            message: encrypted,
            seen: false
        });

        setMessages(prev => [...prev, {
            _id: "temp-" + Date.now(),
            username: user.username,
            room,
            message: plaintext,
            createdAt: new Date().toISOString(),
            seen: false,
            optimistic: true,
            reactions: {}
        }]);

        setMessage("");
    };

    const toggleReaction = (msg, emoji) => {
        if(msg.optimistic) return;
        socket.emit("add_reaction", {
            messageId: msg._id,
            emoji,
            username: user.username,
            room
        });
        setReactionPopupId(null);
    };

    const getProfileUrl = (url) => url ? `http://localhost:5000${url}` : null;

    return (
        <div className="flex h-screen w-full items-center justify-center p-4 md:p-8 font-sans selection:bg-brand-black selection:text-brand-white dark:selection:bg-brand-white dark:selection:text-brand-black bg-gradient-to-br from-brand-gray-200 to-brand-gray-300 dark:from-brand-gray-900 dark:to-brand-black">
            
            {/* Main Chat Container - Glassmorphism */}
            <div className="w-full max-w-4xl h-full flex flex-col relative bg-white/40 dark:bg-black/40 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.1)] dark:shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] border border-white/40 dark:border-white/10 rounded-3xl overflow-hidden">
                
                {/* Chat Header */}
                <div className="h-24 border-b border-white/20 dark:border-white/10 flex items-center justify-between px-8 bg-white/20 dark:bg-black/20 backdrop-blur-md z-10">
                    <div className="flex items-center gap-4">
                        {user.profileImage ? (
                            <img src={getProfileUrl(user.profileImage)} alt="profile" className="w-12 h-12 object-cover rounded-full shadow-md" />
                        ) : (
                            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-white/50 dark:bg-black/50 shadow-md">
                                <UserIcon size={24} className="text-brand-black dark:text-brand-white" />
                            </div>
                        )}
                        <div>
                            <h2 className="font-bold text-xl tracking-tight text-brand-black dark:text-brand-white">Global Chat</h2>
                            <div className="text-xs font-semibold tracking-widest uppercase text-brand-gray-800 dark:text-brand-gray-300 mt-1">
                                {onlineUsers.length} Active Participants
                            </div>
                        </div>
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-8 space-y-6">
                    {messages.map((msg, idx) => {
                        const isMe = msg.username === user.username;
                        const timeString = msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "NOW";
                        
                        return (
                            <div 
                                key={msg._id || idx} 
                                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} relative group`}
                                onMouseEnter={() => setHoverMessageId(msg._id)}
                                onMouseLeave={() => {
                                    setHoverMessageId(null);
                                    setReactionPopupId(null);
                                }}
                            >
                                {!isMe && (
                                    <div className="text-[10px] font-bold tracking-widest uppercase mb-1 ml-2 text-brand-gray-800 dark:text-brand-gray-300">
                                        {msg.username}
                                    </div>
                                )}

                                {/* Reaction Button trigger & Popup */}
                                {hoverMessageId === msg._id && !msg.optimistic && (
                                    <div className={`absolute -top-4 ${isMe ? 'right-4' : 'left-4'} z-30`}>
                                        <button 
                                            onClick={() => setReactionPopupId(reactionPopupId === msg._id ? null : msg._id)}
                                            className="p-1.5 bg-white/80 dark:bg-black/80 backdrop-blur-md rounded-full shadow-md hover:bg-white dark:hover:bg-black transition-colors border border-white/40 dark:border-white/10 opacity-0 group-hover:opacity-100"
                                        >
                                            <Smile size={16} className="text-brand-gray-800 dark:text-brand-gray-300" />
                                        </button>
                                        
                                        {/* Reaction Popup Menu */}
                                        {reactionPopupId === msg._id && (
                                            <div className={`absolute bottom-full ${isMe ? 'right-0' : 'left-0'} pb-1 z-40`}>
                                                <div className="flex gap-1 p-1.5 bg-white/90 dark:bg-black/90 backdrop-blur-xl rounded-full shadow-lg border border-white/40 dark:border-white/10 animate-in fade-in zoom-in duration-100">
                                                    {QUICK_EMOJIS.map(emoji => (
                                                        <button
                                                            key={emoji}
                                                            onClick={() => toggleReaction(msg, emoji)}
                                                            className="hover:scale-125 transition-transform p-1 text-xl"
                                                        >
                                                            {emoji}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className={`max-w-[75%] px-6 py-4 text-[15px] leading-relaxed relative rounded-2xl backdrop-blur-md shadow-sm border ${isMe ? 'bg-black/80 text-white dark:bg-white/90 dark:text-black border-transparent rounded-tr-sm' : 'bg-white/60 text-black dark:bg-black/50 dark:text-white border-white/40 dark:border-white/10 rounded-tl-sm'} ${msg.optimistic ? 'opacity-70' : 'opacity-100'}`}>
                                    <div className="whitespace-pre-wrap break-words">{msg.message}</div>
                                </div>

                                {/* Reactions display */}
                                {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                                    <div className={`flex flex-wrap gap-1.5 mt-2 ${isMe ? 'justify-end mr-1' : 'justify-start ml-1'} z-10`}>
                                        {Object.entries(msg.reactions).map(([emoji, usersArr]) => {
                                            if (usersArr.length === 0) return null;
                                            const hasMyReaction = usersArr.includes(user.username);
                                            return (
                                                <button
                                                    key={emoji}
                                                    onClick={() => toggleReaction(msg, emoji)}
                                                    className={`px-2.5 py-1 rounded-full text-sm flex items-center gap-1.5 backdrop-blur-md shadow-sm border transition-colors ${hasMyReaction ? 'bg-brand-black/20 dark:bg-brand-white/20 border-brand-black/30 dark:border-brand-white/30' : 'bg-white/60 dark:bg-black/60 border-white/30 dark:border-white/10 hover:bg-white/80 dark:hover:bg-black/80'}`}
                                                >
                                                    <span>{emoji}</span>
                                                    <span className="font-semibold text-brand-black dark:text-brand-white">{usersArr.length}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}

                                <div className={`text-[10px] font-bold tracking-widest uppercase mt-2 flex items-center gap-2 ${isMe ? 'mr-2' : 'ml-2'} text-brand-gray-800 dark:text-brand-gray-300`}>
                                    <span>{timeString}</span>
                                    {isMe && (
                                        msg.seen ? <CheckCheck size={14} className="text-brand-black dark:text-brand-white" /> : <Check size={14} />
                                    )}
                                </div>
                            </div>
                        );
                    })}
                    {typingUser && (
                        <div className="flex justify-start">
                            <div className="text-xs font-semibold tracking-widest uppercase text-brand-gray-800 dark:text-brand-gray-300 bg-white/40 dark:bg-black/40 backdrop-blur-md border border-white/30 dark:border-white/10 px-6 py-3 rounded-2xl rounded-tl-sm shadow-sm">
                                {typingUser} is typing...
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} className="h-4" />
                </div>

                {/* Input Area */}
                <div className="p-6 border-t border-white/20 dark:border-white/10 bg-white/20 dark:bg-black/20 backdrop-blur-md">
                    <form onSubmit={sendMessage} className="flex gap-4 items-center">
                        <input
                            type="text"
                            placeholder="Message..."
                            className="flex-1 bg-white/50 dark:bg-black/50 backdrop-blur-md border border-white/40 dark:border-white/10 rounded-full px-6 py-4 focus:outline-none focus:ring-2 focus:ring-brand-black dark:focus:ring-brand-white text-sm font-medium transition-all text-brand-black dark:text-brand-white placeholder-brand-gray-800 dark:placeholder-brand-gray-300 shadow-sm"
                            value={message}
                            onChange={handleTypingChange}
                        />
                        <button 
                            type="submit" 
                            className="bg-brand-black hover:bg-brand-gray-800 text-brand-white dark:bg-brand-white dark:hover:bg-brand-gray-200 dark:text-brand-black rounded-full p-4 transition-all disabled:opacity-30 disabled:cursor-not-allowed shadow-md"
                            disabled={!message.trim()}
                        >
                            <Send size={20} className="ml-0.5" />
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default Chat;