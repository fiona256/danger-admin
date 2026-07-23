import { useState } from "react";
import {
    Box,
    TextField,
    Button,
    Typography,
    Paper,
    InputAdornment,
} from "@mui/material";

import PersonIcon from "@mui/icons-material/Person";
import LockIcon from "@mui/icons-material/Lock";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";

import { API } from "../services/api";
import { useNavigate } from "react-router-dom";

export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const loginInputSx = {
        "& .MuiOutlinedInput-root": {
            color: "#ffffff",
            borderRadius: "10px",
            background: "rgba(255, 255, 255, 0.03)",
            "& fieldset": {
                borderColor: "rgba(255, 255, 255, 0.12)",
            },
            "&:hover fieldset": {
                borderColor: "rgba(255, 255, 255, 0.25)",
            },
            "&.Mui-focused fieldset": {
                borderColor: "#6366f1",
            },
        },
        "& .MuiInputLabel-root": {
            color: "rgba(255, 255, 255, 0.45)",
            "&.Mui-focused": {
                color: "#818cf8",
            },
        },
    };

    const handleLogin = async () => {
        if (!username || !password) {
            alert("Please enter username and password");
            return;
        }

        try {
            setLoading(true);

            const res = await API.post("login/", {
                username,
                password,
            });

            // SAVE TOKEN
            localStorage.setItem("token", res.data.access);

            // SAVE USER
            localStorage.setItem("user", username);
            
            // SAVE ROLE
            localStorage.setItem("role", res.data.role || "User");

            navigate("/dashboard");

        } catch (error) {
            console.log(error);
            alert("Invalid username or password");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box
            sx={{
                height: "100vh",
                display: "flex",
                background: "linear-gradient(135deg, #0f172a, #1e293b)",
                overflow: "hidden",
            }}
        >
            {/* LEFT SIDE */}
            <Box
                sx={{
                    flex: 1,
                    display: { xs: "none", md: "flex" },
                    flexDirection: "column",
                    justifyContent: "center",
                    alignItems: "center",
                    color: "white",
                    p: 6,
                }}
            >
                <WarningAmberIcon
                    sx={{
                        fontSize: 90,
                        color: "#facc15",
                        mb: 2,
                    }}
                />

                <Typography
                    variant="h3"
                    sx={{
                        fontWeight: "bold",
                        mb: 2,
                    }}
                >
                    Danger Alert System
                </Typography>

                <Typography
                    variant="h6"
                    sx={{
                        maxWidth: 500,
                        textAlign: "center",
                        opacity: 0.8,
                        lineHeight: 1.8,
                    }}
                >
                    Monitor road dangers, manage incidents,
                    track high-risk locations, and improve
                    public safety in real-time.
                </Typography>
            </Box>

            {/* RIGHT SIDE */}
            <Box
                sx={{
                    flex: 1,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    p: 3,
                }}
            >
                <Paper
                    elevation={15}
                    sx={{
                        width: 400,
                        p: 5,
                        borderRadius: 4,
                        background: "rgba(17, 24, 39, 0.65)",
                        backdropFilter: "blur(20px)",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        boxShadow: "0 20px 40px rgba(0, 0, 0, 0.5)",
                    }}
                >
                    <Typography
                        variant="h4"
                        sx={{
                            fontWeight: 800,
                            textAlign: "center",
                            mb: 1,
                            background: "linear-gradient(45deg, #6366f1, #a5b4fc)",
                            WebkitBackgroundClip: "text",
                            WebkitTextFillColor: "transparent",
                        }}
                    >
                        Admin Login
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{
                            textAlign: "center",
                            mb: 4,
                            color: "text.secondary",
                            fontWeight: 500,
                        }}
                    >
                        Sign in to the Danger Control Dashboard
                    </Typography>

                    {/* USERNAME */}
                    <TextField
                        {...({
                            label: "Username",
                            variant: "outlined",
                            fullWidth: true,
                            margin: "normal",
                            value: username,
                            onChange: (e: any) => setUsername(e.target.value),
                            sx: loginInputSx,
                            InputProps: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <PersonIcon sx={{ color: "rgba(255, 255, 255, 0.4)" }} />
                                    </InputAdornment>
                                ),
                            }
                        } as any)}
                    />

                    {/* PASSWORD */}
                    <TextField
                        {...({
                            label: "Password",
                            type: "password",
                            variant: "outlined",
                            fullWidth: true,
                            margin: "normal",
                            value: password,
                            onChange: (e: any) => setPassword(e.target.value),
                            sx: loginInputSx,
                            InputProps: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <LockIcon sx={{ color: "rgba(255, 255, 255, 0.4)" }} />
                                    </InputAdornment>
                                ),
                            }
                        } as any)}
                    />

                    {/* BUTTON */}
                    <Button
                        variant="contained"
                        fullWidth
                        sx={{
                            mt: 4,
                            py: 1.6,
                            borderRadius: 2.5,
                            fontWeight: "bold",
                            fontSize: 16,
                            background: "linear-gradient(to right, #6366f1, #4f46e5)",
                            boxShadow: "0 4px 15px rgba(99, 102, 241, 0.3)",
                            "&:hover": {
                                background: "linear-gradient(to right, #4f46e5, #4338ca)",
                                boxShadow: "0 4px 20px rgba(99, 102, 241, 0.5)",
                            },
                        }}
                        onClick={handleLogin}
                        disabled={loading}
                    >
                        {loading ? "Signing In..." : "Login"}
                    </Button>

                    {/* FOOTER */}
                    <Typography
                        sx={{
                            mt: 4,
                            textAlign: "center",
                            color: "text.secondary",
                            fontSize: 13,
                            fontWeight: 500,
                        }}
                    >
                        Authorized Personnel Only
                    </Typography>
                </Paper>
            </Box>
        </Box>
    );
}