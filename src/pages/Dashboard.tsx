import { useEffect, useState, useRef } from "react";
import { Box, Typography, Paper, CircularProgress, Button } from "@mui/material";
import WarningIcon from "@mui/icons-material/Warning";
import ReportIcon from "@mui/icons-material/Report";
import SensorsIcon from "@mui/icons-material/Sensors";
import PeopleIcon from "@mui/icons-material/People";
import NavigationIcon from "@mui/icons-material/Navigation";
import { io } from "socket.io-client";

import { API } from "../services/api";
import Layout from "../components/Layout";

interface Danger {
    id: number;
    type: string;
    severity: string;
    latitude: number;
    longitude: number;
    ai_status?: string;
    source?: string;
}

interface User {
    id: number;
    username: string;
    is_active: boolean;
}

export default function Dashboard() {
    const [dangers, setDangers] = useState<Danger[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [heatmapMode, setHeatmapMode] = useState(false);
    const [leafletReady, setLeafletReady] = useState(!!(window as any).L);

    const mapRef = useRef<any>(null);
    const markersRef = useRef<any[]>([]);
    const heatLayerRef = useRef<any>(null);

    useEffect(() => {
        if ((window as any).L) {
            setLeafletReady(true);
            return;
        }
        const interval = setInterval(() => {
            if ((window as any).L) {
                setLeafletReady(true);
                clearInterval(interval);
            }
        }, 100);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) window.location.href = "/";
    }, []);

    // WebSocket subscription for real-time dangers syncing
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

    const fetchDangers = async () => {
        try {
            const res = await API.get("dangers/");
            setDangers(Array.isArray(res.data) ? res.data : res.data?.results || []);
        } catch (err) {
            console.error("Error fetching dangers in Dashboard:", err);
        }
    };

    const fetchUsers = async () => {
        try {
            const res = await API.get("users/");
            setUsers(Array.isArray(res.data) ? res.data : res.data?.results || []);
        } catch (err) {
            console.error("Error fetching users in Dashboard:", err);
        }
    };

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            await fetchDangers();
            await fetchUsers();
            setLoading(false);
        };
        load();
    }, []);

    // Cleanup map on unmount
    useEffect(() => {
        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, []);

    // Initialize and update Map with Leaflet
    useEffect(() => {
        if (loading || !leafletReady) return;

        const L = (window as any).L;

        // Initialize map if not yet done
        if (!mapRef.current) {
            mapRef.current = L.map("live-danger-map", {
                zoomControl: true,
            }).setView([0.3476, 32.5825], 13); // Kampala fallback

            L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
                maxZoom: 20,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            }).addTo(mapRef.current);

            // Try to set dynamic view based on administrator's real geolocation
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition((position) => {
                    if (mapRef.current && (!dangers || dangers.length === 0)) {
                        mapRef.current.setView([position.coords.latitude, position.coords.longitude], 13);
                    }
                }, () => {
                    // Ignore errors, default to Kampala view
                });
            }
        }

        // Clear existing markers and heatmap layers
        markersRef.current.forEach((marker) => marker.remove());
        markersRef.current = [];

        if (heatLayerRef.current) {
            mapRef.current.removeLayer(heatLayerRef.current);
            heatLayerRef.current = null;
        }

        if (heatmapMode) {
            // Plot heatmap (filter out Fake reports)
            const activeDangers = dangers.filter(d => d.ai_status !== "Fake");
            const points = activeDangers.map((d) => [
                d.latitude,
                d.longitude,
                d.severity === "Critical" ? 1.0 : d.severity === "Medium" ? 0.6 : 0.3
            ]);
            heatLayerRef.current = L.heatLayer(points, {
                radius: 25,
                blur: 15,
                maxZoom: 18,
                max: 1.0
            }).addTo(mapRef.current);
        } else {
            // Plot standard markers
            const newMarkers: any[] = [];
            dangers.forEach((d) => {
                if (d.ai_status === "Fake") return;
                const color = d.severity === "Critical" ? "#ef4444" : d.severity === "Medium" ? "#f59e0b" : "#10b981";

                const marker = L.circleMarker([d.latitude, d.longitude], {
                    radius: 8,
                    fillColor: color,
                    color: "#ffffff",
                    weight: 1.5,
                    opacity: 1,
                    fillOpacity: 0.85,
                }).addTo(mapRef.current);

                marker.bindPopup(`
                    <div style="color: #0f172a; font-family: 'Outfit', 'Inter', sans-serif; font-size: 13px; line-height: 1.4; padding: 2px;">
                        <h4 style="margin: 0 0 6px 0; font-size: 15px; font-weight: 700; color: #1e293b;">${d.type}</h4>
                        <div style="margin-bottom: 4px;">
                            <span style="font-weight: 600;">Severity:</span> 
                            <span style="color: ${color}; font-weight: bold;">${d.severity}</span>
                        </div>
                        <div style="margin-bottom: 4px;">
                            <span style="font-weight: 600;">Source:</span> ${d.source || "User"}
                        </div>
                        <div style="margin-bottom: 4px;">
                            <span style="font-weight: 600;">AI Status:</span> 
                            <span style="color: ${d.ai_status === 'Verified' ? '#10b981' : d.ai_status === 'Suspicious' ? '#f59e0b' : '#ef4444'}; font-weight: 600;">
                                 ${d.ai_status || "Pending"}
                            </span>
                        </div>
                        <div style="font-size: 11px; color: #64748b; margin-top: 6px; border-top: 1px solid #e2e8f0; padding-top: 4px;">
                            Coordinates: ${Number(d.latitude || 0).toFixed(5)}, ${Number(d.longitude || 0).toFixed(5)}
                        </div>
                    </div>
                `);

                newMarkers.push(marker);
            });

            markersRef.current = newMarkers;
        }

        // Auto-fit bounds to display all dangers if markers or heat points exist
        if (dangers.length > 0) {
            const points = dangers.map((d) => [d.latitude, d.longitude]);
            const bounds = L.latLngBounds(points);
            mapRef.current.fitBounds(bounds, { padding: [50, 50] });
        }
    }, [loading, leafletReady, dangers, heatmapMode]);

    const total = dangers.length;
    const critical = dangers.filter(d => d.severity === "Critical").length;
    const iotAlertsCount = dangers.filter(d => d.source === "IoT").length;
    const usersCount = users.length;

    return (
        <Layout>
            <Box sx={{ p: 3, background: "transparent", minHeight: "100vh" }}>

                {/* HEADER FIX */}
                <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, letterSpacing: "-0.02em" }}>
                    Command Dashboard
                </Typography>

                <Typography sx={{ mb: 4, color: "text.secondary", fontWeight: 500 }}>
                    Live monitoring system for dangers, users, and automated IoT verification.
                </Typography>

                {/* CARDS */}
                {loading ? (
                    <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
                        <CircularProgress />
                    </Box>
                ) : (
                    <Box sx={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                        gap: 3,
                    }}>

                        <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 1, display: "flex", alignItems: "center", gap: 2 }}>
                            <Box sx={{ bgcolor: "primary.light", color: "primary.main", p: 1.5, borderRadius: 2 }}>
                                <WarningIcon fontSize="large" />
                            </Box>
                            <Box>
                                <Typography color="textSecondary" variant="subtitle2">Total Dangers</Typography>
                                <Typography variant="h4" sx={{ fontWeight: "bold" }}>{total}</Typography>
                            </Box>
                        </Paper>

                        <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 1, display: "flex", alignItems: "center", gap: 2 }}>
                            <Box sx={{ bgcolor: "error.light", color: "error.main", p: 1.5, borderRadius: 2 }}>
                                <ReportIcon fontSize="large" />
                            </Box>
                            <Box>
                                <Typography color="textSecondary" variant="subtitle2">Critical Alerts</Typography>
                                <Typography variant="h4" sx={{ fontWeight: "bold" }}>{critical}</Typography>
                            </Box>
                        </Paper>

                        <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 1, display: "flex", alignItems: "center", gap: 2 }}>
                            <Box sx={{ bgcolor: "success.light", color: "success.main", p: 1.5, borderRadius: 2 }}>
                                <SensorsIcon fontSize="large" />
                            </Box>
                            <Box>
                                <Typography color="textSecondary" variant="subtitle2">IoT Device Alerts</Typography>
                                <Typography variant="h4" sx={{ fontWeight: "bold" }}>{iotAlertsCount}</Typography>
                            </Box>
                        </Paper>

                        <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 1, display: "flex", alignItems: "center", gap: 2 }}>
                            <Box sx={{ bgcolor: "warning.light", color: "warning.main", p: 1.5, borderRadius: 2 }}>
                                <PeopleIcon fontSize="large" />
                            </Box>
                            <Box>
                                <Typography color="textSecondary" variant="subtitle2">Active Users</Typography>
                                <Typography variant="h4" sx={{ fontWeight: "bold" }}>{usersCount}</Typography>
                            </Box>
                        </Paper>
                    </Box>
                )}

                {/* MAP */}
                {!loading && (
                    <Paper sx={{ mt: 4, borderRadius: 3, overflow: "hidden", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(10px)" }}>
                        <Box sx={{ p: 2.5, borderBottom: "1px solid rgba(255, 255, 255, 0.08)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <Typography sx={{ fontWeight: 700 }}>
                                Live Danger Map
                            </Typography>
                            <Button 
                                variant={heatmapMode ? "contained" : "outlined"}
                                color="warning"
                                size="small"
                                onClick={() => setHeatmapMode(!heatmapMode)}
                                sx={{ textTransform: "none", fontWeight: "bold" }}
                            >
                                {heatmapMode ? "📊 Show Markers" : "🔥 Toggle Heatmap Mode"}
                            </Button>
                        </Box>

                        <div
                            id="live-danger-map"
                            style={{ width: "100%", height: "500px", opacity: 0.9 }}
                        />
                    </Paper>
                )}

                {/* RECENT ALERTS */}
                {!loading && (
                    <Paper sx={{ mt: 4, p: 3, borderRadius: 3, background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(10px)" }}>
                        <Typography sx={{ fontWeight: 700, mb: 2 }}>
                            Recent Alerts
                        </Typography>

                        {dangers.slice(0, 5).map((d) => (
                            <Box key={d.id} sx={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                py: 1.5,
                                borderBottom: "1px solid rgba(255, 255, 255, 0.08)"
                            }}>
                                <Typography sx={{ fontWeight: 600, minWidth: 100 }}>{d.type}</Typography>
                                <Typography color={d.severity === "Critical" ? "error.main" : "text.secondary"} sx={{ minWidth: 80 }}>{d.severity}</Typography>
                                <Box sx={{ minWidth: 80 }}>
                                    <Typography variant="caption" sx={{
                                        bgcolor: d.source === "IoT" ? "rgba(16, 185, 129, 0.15)" : "rgba(37, 99, 235, 0.15)",
                                        color: d.source === "IoT" ? "#10b981" : "#2563eb",
                                        px: 1, py: 0.5, borderRadius: 1, fontWeight: "bold"
                                    }}>
                                        {d.source || "User"}
                                    </Typography>
                                </Box>
                                <Typography variant="body2" color="text.secondary">{d.ai_status || "Pending"}</Typography>
                            </Box>
                        ))}
                    </Paper>
                )}

            </Box>
        </Layout>
    );
}