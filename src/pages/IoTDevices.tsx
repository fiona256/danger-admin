import { useState, useEffect } from "react";
import {
    Box,
    Grid,
    Paper,
    Typography,
    Switch,
    Slider,
    Button,
    Chip,
    LinearProgress,
    List,
    ListItem,
    ListItemText,
    ListItemIcon,
    CircularProgress,
} from "@mui/material";
import SensorsIcon from "@mui/icons-material/Sensors";
import WaterIcon from "@mui/icons-material/Water";
import WarningIcon from "@mui/icons-material/Warning";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PauseIcon from "@mui/icons-material/Pause";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import FlashOnIcon from "@mui/icons-material/FlashOn";

import { API } from "../services/api";
import Layout from "../components/Layout";

interface Device {
    id: string;
    name: string;
    type: string;
    reading: number;
    unit: string;
    threshold: number;
    status: "Online" | "Offline";
    desc: string;
}

interface DeviceLog {
    time: string;
    device: string;
    message: string;
    severity: "info" | "warning" | "error";
}

export default function IoTDevices() {
    const [isSimulating, setIsSimulating] = useState(false);
    const [logs, setLogs] = useState<DeviceLog[]>([
        {
            time: new Date(Date.now() - 300000).toLocaleTimeString(),
            device: "River Level Node RF-90",
            message: "Telemetry connection established. River depth baseline set to 1.2m.",
            severity: "info"
        },
        {
            time: new Date(Date.now() - 150000).toLocaleTimeString(),
            device: "Road Accelerometer Node PAN-04",
            message: "Baseline vibration vibration telemetry calibrated. Nominal shock levels.",
            severity: "info"
        }
    ]);

    // Live Device States
    const [waterLevel, setWaterLevel] = useState(1.4);
    const [vibration, setVibration] = useState(0.18);
    const [cameraStatus, setCameraStatus] = useState("Nominal");

    // Environmental fluctuation
    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (isSimulating) {
            timer = setInterval(() => {
                // Fluctuate water level slightly
                setWaterLevel((prev) => {
                    const delta = (Math.random() * 0.16 - 0.07);
                    const next = Math.max(0.1, Math.min(3.8, prev + delta));
                    const rounded = parseFloat(next.toFixed(2));
                    
                    // Trigger alert if threshold breached
                    if (rounded > 2.5 && prev <= 2.5) {
                        triggerIoTAlert("Flood", "Critical", `River Level Node RF-90: Threshold breached at ${rounded}m`);
                    }
                    return rounded;
                });

                // Fluctuate vibration slightly
                setVibration((prev) => {
                    const delta = (Math.random() * 0.08 - 0.04);
                    const next = Math.max(0.02, Math.min(0.8, prev + delta));
                    return parseFloat(next.toFixed(2));
                });
            }, 2500);
        }
        return () => clearInterval(timer);
    }, [isSimulating]);

    const addLog = (device: string, message: string, severity: "info" | "warning" | "error") => {
        const time = new Date().toLocaleTimeString();
        setLogs((prev) => [{ time, device, message, severity }, ...prev].slice(0, 15));
    };

    const triggerIoTAlert = async (type: string, severity: string, message: string) => {
        addLog(type + " Alert", message, "error");
        
        const postDanger = async (lat: number, lon: number) => {
            try {
                await API.post("dangers/", {
                    type,
                    severity,
                    latitude: lat,
                    longitude: lon,
                    source: "IoT"
                });
                addLog(type + " Alert", `Danger report successfully registered to centralized dashboard.`, "info");
            } catch (err) {
                addLog("System", "Failed to communicate automated alert to primary database.", "warning");
            }
        };

        const offsetLat = type === "Flood" ? 0.0074 : type === "Accident" ? -0.0086 : 0;
        const offsetLon = type === "Flood" ? 0.0095 : type === "Accident" ? -0.0115 : 0;

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    postDanger(position.coords.latitude + offsetLat, position.coords.longitude + offsetLon);
                },
                () => {
                    // Fallback to default coordinates if geolocation is blocked or fails
                    postDanger(0.3476 + offsetLat, 32.5825 + offsetLon);
                }
            );
        } else {
            postDanger(0.3476 + offsetLat, 32.5825 + offsetLon);
        }
    };

    // Manual sensor spikes
    const triggerWaterSpike = () => {
        setWaterLevel(2.8);
        triggerIoTAlert("Flood", "Critical", "Manual Simulator Override: River water level spike to 2.8m (Breached threshold)");
    };

    const triggerVibrationSpike = () => {
        setVibration(3.9);
        triggerIoTAlert("Pothole", "Critical", "Manual Simulator Override: Structural impact shock spike of 3.9G registered.");
        setTimeout(() => setVibration(0.14), 1500);
    };

    const triggerCameraAccident = () => {
        setCameraStatus("Accident Detected");
        triggerIoTAlert("Accident", "Critical", "Computer Vision: Smart camera HTC-12 triggered vehicle collision crash event.");
        setTimeout(() => setCameraStatus("Nominal"), 5000);
    };

    return (
        <Layout>
            <Box sx={{ p: 3, background: "transparent", minHeight: "100vh" }}>
                
                {/* HEADER */}
                <Box sx={{ mb: 4 }}>
                    <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, letterSpacing: "-0.02em" }}>
                        IoT Telemetry Monitor
                    </Typography>
                    <Typography color="text.secondary" sx={{ fontWeight: 500 }}>
                        Live telemetry streams, sensor thresholds, and automated danger notifications.
                    </Typography>
                </Box>

                {/* SENSOR NODES CONTAINER */}
                <Grid container spacing={3}>
                    
                    {/* NODE 1: WATER DEPTH */}
                    <Grid size={{ xs: 12, md: 4 }}>
                        <Paper sx={{ p: 3, borderRadius: 3, height: "100%", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(10px)" }}>
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
                                <Chip label="Node RF-90" color="success" size="small" variant="outlined" />
                                <Chip label="Online" color="success" size="small" />
                            </Box>
                            
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                                <WaterIcon color="primary" fontSize="large" />
                                <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                                    River Water Sensor
                                </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                                Monitors drainage channels and water levels in vulnerable areas.
                            </Typography>

                            <Box sx={{ textAlign: "center", my: 4 }}>
                                <Typography variant="h3" sx={{ fontWeight: "bold", color: waterLevel > 2.5 ? "error.main" : "primary.main" }}>
                                    {waterLevel} m
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    Current Depth level (Threshold: 2.5m)
                                </Typography>
                            </Box>

                            <Box sx={{ mb: 3 }}>
                                <Typography variant="body2" sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                                    <span>Sensor Tolerance</span>
                                    <span>{((waterLevel / 4) * 100).toFixed(0)}%</span>
                                </Typography>
                                <LinearProgress
                                    variant="determinate"
                                    value={Math.min(100, (waterLevel / 4) * 100)}
                                    color={waterLevel > 2.5 ? "error" : "primary"}
                                    sx={{ height: 8, borderRadius: 4 }}
                                />
                            </Box>
                        </Paper>
                    </Grid>

                    {/* NODE 2: ACCELEROMETER */}
                    <Grid size={{ xs: 12, md: 4 }}>
                        <Paper sx={{ p: 3, borderRadius: 3, height: "100%", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(10px)" }}>
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
                                <Chip label="Node PAN-04" color="success" size="small" variant="outlined" />
                                <Chip label="Online" color="success" size="small" />
                            </Box>
                            
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                                <SensorsIcon color="warning" fontSize="large" />
                                <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                                    Vibration Accelerometer
                                </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                                Automatically flags potholes and road impacts in structural environments.
                            </Typography>

                            <Box sx={{ textAlign: "center", my: 4 }}>
                                <Typography variant="h3" sx={{ fontWeight: "bold", color: vibration > 2.5 ? "error.main" : "warning.main" }}>
                                    {vibration} G
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    Shock/Impact Force (Threshold: 2.5G)
                                </Typography>
                            </Box>

                            <Box sx={{ mb: 3 }}>
                                <Typography variant="body2" sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                                    <span>Vibration Amplitude</span>
                                    <span>{Math.min(100, Math.round((vibration / 5) * 100))}%</span>
                                </Typography>
                                <LinearProgress
                                    variant="determinate"
                                    value={Math.min(100, (vibration / 5) * 100)}
                                    color={vibration > 2.5 ? "error" : "warning"}
                                    sx={{ height: 8, borderRadius: 4 }}
                                />
                            </Box>
                        </Paper>
                    </Grid>

                    {/* NODE 3: CAMERA */}
                    <Grid size={{ xs: 12, md: 4 }}>
                        <Paper sx={{ p: 3, borderRadius: 3, height: "100%", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(10px)" }}>
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
                                <Chip label="Node HTC-12" color="success" size="small" variant="outlined" />
                                <Chip label="Online" color="success" size="small" />
                            </Box>
                            
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                                <SensorsIcon color="error" fontSize="large" />
                                <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                                    Smart Traffic Camera
                                </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                                Uses AI video feeds to automatically detect accidents and collisions.
                            </Typography>

                            <Box sx={{ textAlign: "center", my: 5 }}>
                                <Chip
                                    label={cameraStatus}
                                    color={cameraStatus === "Nominal" ? "success" : "error"}
                                    sx={{ fontSize: 20, px: 2, py: 3, fontWeight: "bold", borderRadius: 3 }}
                                />
                                <Box sx={{ mt: 1 }}>
                                    <Typography variant="caption" color="text.secondary">
                                        Computer Vision Alert Status
                                    </Typography>
                                </Box>
                            </Box>
                        </Paper>
                    </Grid>

                </Grid>

                {/* TELEMETRY LOG FEEDS */}
                <Paper sx={{ mt: 4, p: 3, borderRadius: 3, boxShadow: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                        Live Telemetry Event Log
                    </Typography>
                    
                    <Box sx={{ maxHeight: 300, overflowY: "auto", bgcolor: "#0f172a", p: 2, borderRadius: 2 }}>
                        {logs.length === 0 ? (
                            <Typography color="text.secondary" align="center" sx={{ py: 3 }}>
                                No telemetric updates.
                            </Typography>
                        ) : (
                            <List dense sx={{ p: 0 }}>
                                {logs.map((log, index) => (
                                    <ListItem key={index} sx={{ borderBottom: "1px solid #1e293b", py: 1, px: 1, alignItems: "flex-start" }}>
                                        <ListItemIcon sx={{ minWidth: 30, mt: 0.5 }}>
                                            <SensorsIcon
                                                fontSize="small"
                                                color={log.severity === "error" ? "error" : log.severity === "warning" ? "warning" : "primary"}
                                            />
                                        </ListItemIcon>
                                        <ListItemText
                                            primary={
                                                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                                                    <Typography variant="caption" sx={{ color: "#94a3b8", fontWeight: "bold" }}>
                                                        {log.device}
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ color: "#64748b" }}>
                                                        {log.time}
                                                    </Typography>
                                                </Box>
                                            }
                                            secondary={
                                                <Typography variant="body2" sx={{ color: log.severity === "error" ? "#f87171" : log.severity === "warning" ? "#fbbf24" : "#e2e8f0", mt: 0.5 }}>
                                                    {log.message}
                                                </Typography>
                                            }
                                        />
                                    </ListItem>
                                ))}
                            </List>
                        )}
                    </Box>
                </Paper>

            </Box>
        </Layout>
    );
}
