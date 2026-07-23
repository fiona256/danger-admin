import { useEffect, useState } from "react";
import { API } from "../services/api";
import { Danger } from "../types/Danger";
import Layout from "../components/Layout";
import { io } from "socket.io-client";

import {
    Table,
    TableHead,
    TableRow,
    TableCell,
    TableBody,
    Paper,
    Typography,
    Chip,
    Button,
    Box,
    TextField,
    MenuItem,
    CircularProgress,
    InputAdornment,
} from "@mui/material";

import PsychologyIcon from "@mui/icons-material/Psychology";
import WarningIcon from "@mui/icons-material/Warning";
import DeleteIcon from "@mui/icons-material/Delete";
import SearchIcon from "@mui/icons-material/Search";
import CategoryIcon from "@mui/icons-material/Category";

export default function Dangers() {
    const [dangers, setDangers] = useState<Danger[]>([]);
    const [search, setSearch] = useState("");
    const [severityFilter, setSeverityFilter] = useState("All");
    const [sourceFilter, setSourceFilter] = useState("All");
    const [places, setPlaces] = useState<Record<number, string>>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDangers();
    }, []);

    // WebSocket subscription for real-time dangers list syncing
    useEffect(() => {
        const socketHost = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
        const socket = io(`http://${socketHost}:8000`);

        socket.on("new_danger", (newDanger: Danger) => {
            setDangers((prev) => {
                if (prev.some((d) => d.id === newDanger.id)) return prev;
                return [newDanger, ...prev];
            });
        });

        socket.on("danger_deleted", (deletedId: number) => {
            setDangers((prev) => prev.filter((d) => d.id !== deletedId));
        });

        socket.on("danger_updated", (updatedDanger: Danger) => {
            setDangers((prev) =>
                prev.map((d) => (d.id === updatedDanger.id ? updatedDanger : d))
            );
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    // =========================
    // FETCH DANGERS
    // =========================
    const fetchDangers = async () => {
        try {
            setLoading(true);

            const res = await API.get("dangers/");

            const data = Array.isArray(res.data)
                ? res.data
                : res.data?.results || [];

            setDangers(data);

        } catch (error) {
            console.log("Error fetching dangers:", error);
        } finally {
            setLoading(false);
        }
    };

    // =========================
    // DELETE
    // =========================
    const handleDelete = async (id: number) => {
        const role = localStorage.getItem("role");
        if (role !== "Admin") {
            alert("Forbidden: Only administrator accounts can delete reported hazards.");
            return;
        }

        const confirmDelete = window.confirm(
            "Are you sure you want to delete this danger report?"
        );

        if (!confirmDelete) return;

        try {
            await API.delete(`dangers/${id}/`);
            // The list updates reactively via WebSocket callback!
        } catch (error) {
            console.log("Delete error:", error);
            alert("Delete failed. Verification error.");
        }
    };

    // =========================
    // SEVERITY COLOR
    // =========================
    const getSeverityColor = (severity: string) => {
        if (severity === "Critical") return "error";
        if (severity === "Medium") return "warning";
        return "success";
    };

    // =========================
    // AI STATUS COLOR
    // =========================
    const getAIColor = (status: string) => {
        if (status === "Verified") return "success";
        if (status === "Suspicious") return "warning";
        if (status === "Fake") return "error";

        return "default";
    };

    // =========================
    // GPS → PLACE NAME (LAZY LOADED)
    // =========================
    const getPlaceName = async (
        id: number,
        lat: number,
        lon: number
    ) => {
        // Optimistic loader
        setPlaces((prev) => ({
            ...prev,
            [id]: "Resolving address...",
        }));

        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
                {
                    headers: {
                        "User-Agent": "DangerAlertAdmin/1.0 (contact: admin@disaster.org)"
                    }
                }
            );

            const data = await res.json();

            const name =
                data?.display_name?.split(",").slice(0, 2).join(",") ||
                "Unknown location";

            setPlaces((prev) => ({
                ...prev,
                [id]: name,
            }));

        } catch (err) {
            console.log("Geo error:", err);
            setPlaces((prev) => ({
                ...prev,
                [id]: "Error resolving address",
            }));
        }
    };

    // =========================
    // FILTER LOGIC
    // =========================
    const filteredDangers = dangers.filter((d) => {
        const matchesSearch = d.type
            .toLowerCase()
            .includes(search.toLowerCase());

        const matchesSeverity =
            severityFilter === "All" ||
            d.severity === severityFilter;

        const matchesSource =
            sourceFilter === "All" ||
            (d.source || "User") === sourceFilter;

        return matchesSearch && matchesSeverity && matchesSource;
    });

    const inputSx = {
        minWidth: 220,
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
        "& .MuiSelect-icon": {
            color: "rgba(255, 255, 255, 0.45)",
        },
    };

    return (
        <Layout>
            <Box
                sx={{
                    p: 3,
                    background: "transparent",
                    minHeight: "100vh",
                }}
            >

                {/* HEADER */}
                <Box sx={{ mb: 4 }}>
                    <Typography
                        variant="h4"
                        sx={{
                            fontWeight: 800,
                            mb: 1,
                            letterSpacing: "-0.02em",
                        }}
                    >
                        Danger Management
                    </Typography>

                    <Typography
                        variant="body1"
                        sx={{
                            color: "gray",
                            maxWidth: 700,
                        }}
                    >
                        Monitor disaster reports, manage incidents,
                        analyze AI verification results and track
                        real-time danger locations across the system.
                    </Typography>
                </Box>

                {/* FILTERS */}
                <Paper
                    sx={{
                        p: 3,
                        mb: 3,
                        borderRadius: 3,
                        display: "flex",
                        gap: 2,
                        flexWrap: "wrap",
                        alignItems: "center",
                        background: "rgba(17, 24, 39, 0.6)",
                        backdropFilter: "blur(10px)",
                        border: "1px solid rgba(255, 255, 255, 0.05)",
                    }}
                >

                    <TextField
                        {...({
                            label: "Search danger type",
                            value: search,
                            onChange: (e: any) => setSearch(e.target.value),
                            size: "small",
                            sx: inputSx,
                            InputProps: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon sx={{ color: "rgba(255, 255, 255, 0.4)" }} />
                                    </InputAdornment>
                                ),
                            }
                        } as any)}
                    />

                    <TextField
                        {...({
                            select: true,
                            label: "Severity Filter",
                            value: severityFilter,
                            onChange: (e: any) => setSeverityFilter(e.target.value),
                            size: "small",
                            sx: inputSx,
                            InputProps: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <WarningIcon sx={{ color: "rgba(255, 255, 255, 0.4)", mr: 0.5 }} />
                                    </InputAdornment>
                                ),
                            }
                        } as any)}
                    >
                        <MenuItem value="All">All Severities</MenuItem>
                        <MenuItem value="Critical">Critical</MenuItem>
                        <MenuItem value="Medium">Medium</MenuItem>
                        <MenuItem value="Low">Low</MenuItem>
                    </TextField>

                    <TextField
                        {...({
                            select: true,
                            label: "Source Filter",
                            value: sourceFilter,
                            onChange: (e: any) => setSourceFilter(e.target.value),
                            size: "small",
                            sx: inputSx,
                            InputProps: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <CategoryIcon sx={{ color: "rgba(255, 255, 255, 0.4)", mr: 0.5 }} />
                                    </InputAdornment>
                                ),
                            }
                        } as any)}
                    >
                        <MenuItem value="All">All Sources</MenuItem>
                        <MenuItem value="User">User Reports</MenuItem>
                        <MenuItem value="IoT">IoT Devices</MenuItem>
                    </TextField>

                    <Box sx={{ ml: "auto" }}>
                        <Chip
                            label={`${filteredDangers.length} Records`}
                            color="primary"
                        />
                    </Box>

                </Paper>

                {/* TABLE */}
                <Paper
                    sx={{
                        borderRadius: 3,
                        overflow: "hidden",
                        background: "rgba(17, 24, 39, 0.6)",
                        backdropFilter: "blur(10px)",
                        border: "1px solid rgba(255, 255, 255, 0.05)",
                    }}
                >

                    {/* TABLE HEADER */}
                    <Box
                        sx={{
                            p: 3,
                            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                            background: "transparent",
                        }}
                    >
                        <Typography
                            variant="h6"
                            sx={{ fontWeight: "bold" }}
                        >
                            Incident Records
                        </Typography>

                        <Typography
                            variant="body2"
                            sx={{ color: "gray" }}
                        >
                            AI-assisted monitoring and verification
                            system.
                        </Typography>
                    </Box>

                    {/* LOADING */}
                    {loading ? (
                        <Box
                            sx={{
                                display: "flex",
                                justifyContent: "center",
                                p: 5,
                            }}
                        >
                            <CircularProgress />
                        </Box>
                    ) : (                        <Table>

                            <TableHead
                                sx={{
                                    background: "rgba(255, 255, 255, 0.03)",
                                }}
                            >
                                <TableRow>

                                    <TableCell>
                                        <b>ID</b>
                                    </TableCell>

                                    <TableCell>
                                        <b>Danger Type</b>
                                    </TableCell>

                                    <TableCell>
                                        <b>Severity</b>
                                    </TableCell>

                                    <TableCell>
                                        <b>Source</b>
                                    </TableCell>

                                    <TableCell>
                                        <b>Location</b>
                                    </TableCell>

                                    <TableCell>
                                        <b>AI Verification</b>
                                    </TableCell>

                                    <TableCell>
                                        <b>Actions</b>
                                    </TableCell>

                                </TableRow>
                            </TableHead>

                            <TableBody>

                                {filteredDangers.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={7}
                                            align="center"
                                        >
                                            <Box sx={{ py: 5 }}>
                                                <WarningIcon
                                                    color="disabled"
                                                    sx={{ fontSize: 40 }}
                                                />

                                                <Typography
                                                    sx={{
                                                        mt: 1,
                                                        color: "gray",
                                                    }}
                                                >
                                                    No danger records found
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredDangers.map((d) => (
                                        <TableRow
                                            key={d.id}
                                            hover
                                        >

                                            {/* ID */}
                                            <TableCell>
                                                #{d.id}
                                            </TableCell>

                                            {/* TYPE */}
                                            <TableCell>
                                                <Typography
                                                    sx={{
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    {d.type}
                                                </Typography>
                                            </TableCell>

                                            {/* SEVERITY */}
                                            <TableCell>
                                                <Chip
                                                    label={d.severity}
                                                    color={getSeverityColor(d.severity)}
                                                    size="small"
                                                />
                                            </TableCell>

                                            {/* SOURCE */}
                                            <TableCell>
                                                <Chip
                                                    label={d.source || "User"}
                                                    color={d.source === "IoT" ? "success" : "primary"}
                                                    variant="outlined"
                                                    size="small"
                                                    sx={{ fontWeight: "bold" }}
                                                />
                                            </TableCell>

                                            {/* LOCATION */}
                                            <TableCell>
                                                <Box>
                                                    {places[d.id] ? (
                                                        <Typography
                                                            variant="body2"
                                                            sx={{ fontWeight: 500 }}
                                                        >
                                                            {places[d.id]}
                                                        </Typography>
                                                    ) : (
                                                        <Button
                                                            size="small"
                                                            variant="outlined"
                                                            color="secondary"
                                                            sx={{ textTransform: "none", py: 0, px: 1, fontSize: 11, mb: 0.5 }}
                                                            onClick={() => getPlaceName(d.id, d.latitude, d.longitude)}
                                                        >
                                                            Resolve Address
                                                        </Button>
                                                    )}

                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            display: "block",
                                                            color: "gray",
                                                        }}
                                                    >
                                                        {Number(d.latitude || 0).toFixed(5)}, {Number(d.longitude || 0).toFixed(5)}
                                                    </Typography>

                                                </Box>
                                            </TableCell>

                                            {/* AI */}
                                            <TableCell>
                                                <Box
                                                    sx={{
                                                        display: "flex",
                                                        flexDirection: "column",
                                                        gap: 1,
                                                    }}
                                                >

                                                    <Chip
                                                        icon={<PsychologyIcon />}
                                                        label={
                                                            d.ai_status ||
                                                            "Pending"
                                                        }
                                                        color={getAIColor(
                                                            d.ai_status || ""
                                                        )}
                                                        size="small"
                                                    />

                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            color: "gray",
                                                        }}
                                                    >
                                                        Confidence: {d.ai_score || 0}%
                                                    </Typography>

                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            color:
                                                                d.ai_status ===
                                                                    "Verified"
                                                                    ? "green"
                                                                    : d.ai_status ===
                                                                        "Suspicious"
                                                                        ? "#ff9800"
                                                                        : "red",

                                                            fontWeight: 600,
                                                        }}
                                                    >
                                                        {d.ai_comment ||
                                                            "AI analysis pending"}
                                                    </Typography>

                                                </Box>
                                            </TableCell>
                                            {/* ACTION */}
                                            <TableCell>
                                                <Button
                                                    variant="contained"
                                                    color="error"
                                                    size="small"
                                                    startIcon={<DeleteIcon />}
                                                    onClick={() =>
                                                        handleDelete(d.id)
                                                    }
                                                >
                                                    Delete
                                                </Button>
                                            </TableCell>

                                        </TableRow>
                                    ))
                                )}

                            </TableBody>

                        </Table>
                    )}

                </Paper>

            </Box>
        </Layout>
    );
}