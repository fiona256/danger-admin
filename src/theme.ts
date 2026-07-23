import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
    palette: {
        mode: "dark",
        primary: {
            main: "#6366f1", // electric indigo
            light: "rgba(99, 102, 241, 0.15)",
            dark: "#4f46e5",
        },
        secondary: {
            main: "#10b981", // emerald green
            light: "rgba(16, 185, 129, 0.15)",
            dark: "#059669",
        },
        error: {
            main: "#f43f5e", // rose red
            light: "rgba(244, 63, 94, 0.15)",
        },
        warning: {
            main: "#f59e0b", // amber
            light: "rgba(245, 158, 11, 0.15)",
        },
        success: {
            main: "#10b981",
            light: "rgba(16, 185, 129, 0.15)",
        },
        background: {
            default: "#090d16", // dark space background
            paper: "#111827",   // slate paper card background
        },
        text: {
            primary: "#f8fafc",
            secondary: "#94a3b8",
        },
    },
    typography: {
        fontFamily: "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif",
        button: {
            textTransform: "none", // remove automatic caps on buttons
            fontWeight: 600,
        },
        h4: {
            fontWeight: 800,
            letterSpacing: "-0.02em",
        },
        h6: {
            fontWeight: 700,
            letterSpacing: "-0.01em",
        },
    },
    shape: {
        borderRadius: 12,
    },
    components: {
        MuiButton: {
            styleOverrides: {
                root: {
                    borderRadius: "10px",
                    padding: "8px 16px",
                    fontWeight: 600,
                    transition: "all 0.2s ease-in-out",
                    "&.MuiButton-containedPrimary": {
                        background: "linear-gradient(to right, #6366f1, #4f46e5)",
                        "&:hover": {
                            background: "linear-gradient(to right, #4f46e5, #4338ca)",
                            boxShadow: "0 0 12px rgba(99, 102, 241, 0.5)",
                        },
                    },
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: "none", // remove standard dark overlay gradient
                    border: "1px solid rgba(255, 255, 255, 0.05)",
                },
            },
        },
        MuiTableCell: {
            styleOverrides: {
                head: {
                    color: "#94a3b8",
                    fontWeight: "bold",
                    borderBottom: "2px solid rgba(255, 255, 255, 0.08)",
                },
                body: {
                    borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
                },
            },
        },
    },
});