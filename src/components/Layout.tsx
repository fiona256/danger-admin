import { ReactNode, useState, useEffect } from "react";
import {
    Box,
    Drawer,
    List,
    ListItemButton,
    ListItemText,
    AppBar,
    Toolbar,
    Typography,
    Avatar,
    Snackbar,
    Alert,
} from "@mui/material";
import { Link, useLocation, useNavigate } from "react-router-dom";
import LogoutIcon from "@mui/icons-material/Logout";
import { io } from "socket.io-client";

const drawerWidth = 240;

export default function Layout({ children }: { children: ReactNode }) {
    const location = useLocation(); // 🔥 get current path
    const navigate = useNavigate();

    const [openAlert, setOpenAlert] = useState(false);
    const [alertMsg, setAlertMsg] = useState("");
    const [alertSeverity, setAlertSeverity] = useState<"error" | "warning" | "info">("info");

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("user");
        navigate("/");
    };

    // Web Audio API Synthesizer Chime
    const playChime = (severity: string) => {
        try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioContextClass) return;
            const ctx = new AudioContextClass();
            
            if (severity === "Critical") {
                // Urgent tri-tone alarm
                const now = ctx.currentTime;
                const playTone = (time: number, freq: number) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    
                    osc.type = "sawtooth";
                    osc.frequency.setValueAtTime(freq, time);
                    
                    gain.gain.setValueAtTime(0.15, time);
                    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
                    
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    
                    osc.start(time);
                    osc.stop(time + 0.3);
                };
                
                playTone(now, 880);      // A5
                playTone(now + 0.15, 987.77); // B5
                playTone(now + 0.3, 1174.66); // D6
            } else if (severity === "Medium") {
                // Moderate two-tone chime
                const now = ctx.currentTime;
                const playTone = (time: number, freq: number) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    
                    osc.type = "triangle";
                    osc.frequency.setValueAtTime(freq, time);
                    
                    gain.gain.setValueAtTime(0.2, time);
                    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
                    
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    
                    osc.start(time);
                    osc.stop(time + 0.4);
                };
                
                playTone(now, 523.25); // C5
                playTone(now + 0.2, 659.25); // E5
            } else {
                // Soft single tone chime
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc.type = "sine";
                osc.frequency.setValueAtTime(440, ctx.currentTime); // A4
                
                gain.gain.setValueAtTime(0.2, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
                
                osc.connect(gain);
                gain.connect(ctx.destination);
                
                osc.start();
                osc.stop(ctx.currentTime + 0.5);
            }
        } catch (e) {
            console.error("Failed to play audio chime:", e);
        }
    };

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) return;

        const socketHost = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
        const socket = io(`http://${socketHost}:8000`);

        socket.on("new_danger", (newDanger: any) => {
            let muiSev: "error" | "warning" | "info" = "info";
            let prefix = "Low Risk Alert";

            if (newDanger.severity === "Critical") {
                muiSev = "error";
                prefix = "🚨 CRITICAL RISK ALERT";
            } else if (newDanger.severity === "Medium") {
                muiSev = "warning";
                prefix = "⚠️ MEDIUM RISK ALERT";
            }

            const confidence = newDanger.ai_score || 0;
            const message = `${prefix}: New ${newDanger.type} reported by ${newDanger.source || "User"} (${confidence}% AI Confidence).`;
            
            setAlertMsg(message);
            setAlertSeverity(muiSev);
            setOpenAlert(true);
            playChime(newDanger.severity);
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    const menuItems = [
        { text: "Dashboard", path: "/dashboard" },
        { text: "Dangers", path: "/dangers" },
        { text: "IoT Devices", path: "/iot-devices" },
        { text: "Users", path: "/users" },
    ];

    return (
        <Box sx={{ display: "flex", background: "background.default", minHeight: "100vh" }}>
            {/* HEADER */}
            <AppBar 
                position="fixed" 
                elevation={0}
                sx={{
                    background: "rgba(9, 13, 22, 0.6)",
                    backdropFilter: "blur(12px)",
                    borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
                    color: "text.primary",
                    zIndex: (theme) => theme.zIndex.drawer + 1,
                }}
            >
                <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <Typography variant="h6" sx={{ fontWeight: 800, background: "linear-gradient(45deg, #6366f1, #a5b4fc)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                            🚨 DANGER ALERT CONTROL
                        </Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <Typography variant="body2" color="textSecondary" sx={{ mr: 1, fontWeight: 500 }}>
                            Admin Console
                        </Typography>
                        <Avatar sx={{ bgcolor: "primary.main", fontWeight: "bold", boxShadow: "0 0 10px rgba(99, 102, 241, 0.4)" }}>
                            AD
                        </Avatar>
                    </Box>
                </Toolbar>
            </AppBar>

            {/* SIDEBAR */}
            <Drawer
                variant="permanent"
                sx={{
                    width: drawerWidth,
                    flexShrink: 0,
                    [`& .MuiDrawer-paper`]: {
                        width: drawerWidth,
                        boxSizing: "border-box",
                        background: "rgba(17, 24, 39, 0.7) !important",
                        backdropFilter: "blur(20px)",
                        borderRight: "1px solid rgba(255, 255, 255, 0.06)",
                        color: "text.primary",
                    },
                }}
            >
                <Toolbar />

                <List sx={{ px: 1.5, py: 2 }}>
                    {menuItems.map((item) => {
                        const isActive = location.pathname === item.path;

                        return (
                            <ListItemButton
                                key={item.path}
                                component={Link}
                                to={item.path}
                                sx={{
                                    borderRadius: "10px",
                                    mb: 1,
                                    backgroundColor: isActive ? "rgba(99, 102, 241, 0.15)" : "transparent",
                                    borderLeft: isActive ? "4px solid #6366f1" : "4px solid transparent",
                                    color: isActive ? "#f8fafc" : "#94a3b8",
                                    transition: "all 0.2s ease-in-out",
                                    "&:hover": {
                                        backgroundColor: "rgba(255, 255, 255, 0.05)",
                                        color: "#f8fafc",
                                    },
                                }}
                            >
                                <ListItemText
                                    primary={
                                        <Typography
                                            sx={{
                                                fontWeight: isActive ? 700 : 500,
                                                fontSize: "14px",
                                            }}
                                        >
                                            {item.text}
                                        </Typography>
                                    }
                                />
                            </ListItemButton>
                        );
                    })}

                    <ListItemButton
                        onClick={handleLogout}
                        sx={{
                            borderRadius: "10px",
                            mt: 4,
                            backgroundColor: "rgba(239, 68, 68, 0.08)",
                            color: "#ef4444",
                            transition: "all 0.2s ease-in-out",
                            "&:hover": {
                                backgroundColor: "rgba(239, 68, 68, 0.2)",
                                color: "#f87171",
                            },
                        }}
                    >
                        <LogoutIcon sx={{ mr: 1.5, fontSize: "20px" }} />
                        <ListItemText
                            primary={
                                <Typography sx={{ fontWeight: 600, fontSize: "14px" }}>
                                    Logout
                                </Typography>
                            }
                        />
                    </ListItemButton>
                </List>
            </Drawer>

            {/* CONTENT */}
            <Box sx={{ flexGrow: 1, p: 3 }}>
                <Toolbar />
                {children}
            </Box>

            {/* FLOATING REAL-TIME SYSTEM ALERTS */}
            <Snackbar
                open={openAlert}
                autoHideDuration={8000}
                onClose={() => setOpenAlert(false)}
                anchorOrigin={{ vertical: "top", horizontal: "right" }}
                sx={{ mt: 8 }}
            >
                <Alert 
                    onClose={() => setOpenAlert(false)} 
                    severity={alertSeverity} 
                    variant="filled"
                    sx={{ 
                        width: "100%", 
                        fontSize: "13.5px", 
                        fontWeight: 700, 
                        borderRadius: "10px",
                        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.45)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                        "& .MuiAlert-icon": { fontSize: "20px" }
                    }}
                >
                    {alertMsg}
                </Alert>
            </Snackbar>
        </Box>
    );
}