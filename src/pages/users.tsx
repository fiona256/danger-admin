import { useEffect, useState } from "react";
import { API } from "../services/api";
import {
    Box,
    Paper,
    Typography,
    Button,
    Chip,
    CircularProgress
} from "@mui/material";
import Layout from "../components/Layout";

interface User {
    id: number;
    username: string;
    email: string;
    is_active: boolean;
}

export default function Users() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);

    // 📡 FETCH USERS
    const fetchUsers = async () => {
        try {
            setLoading(true);

            const res = await API.get("users/");

            setUsers(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.log("Users error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    // 🔁 TOGGLE (BLOCK / ACTIVATE)
    const toggleUser = async (id: number) => {
        try {
            await API.patch(`users/${id}/toggle/`);
            fetchUsers();
        } catch (error) {
            console.log("Toggle user error:", error);
        }
    };

    // ❌ DELETE USER
    const deleteUser = async (id: number) => {
        try {
            await API.delete(`users/${id}/delete/`);
            fetchUsers();
        } catch (error) {
            console.log("Delete user error:", error);
        }
    };

    return (
        <Layout>
            <Box sx={{ p: 3 }}>
                <Typography variant="h4" gutterBottom>
                    User Management
                </Typography>

                {loading && <CircularProgress />}

                {!loading &&
                    users.map((user) => (
                        <Paper
                            key={user.id}
                            sx={{
                                p: 3,
                                mb: 2,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                background: "rgba(17, 24, 39, 0.6)",
                                backdropFilter: "blur(10px)",
                                border: "1px solid rgba(255, 255, 255, 0.05)",
                            }}
                        >
                            <Box>
                                <Typography variant="h6">
                                    {user.username}
                                </Typography>

                                <Typography color="text.secondary">
                                    {user.email}
                                </Typography>

                                <Chip
                                    label={user.is_active ? "Active" : "Blocked"}
                                    color={user.is_active ? "success" : "error"}
                                    sx={{ mt: 1 }}
                                />
                            </Box>

                            <Box sx={{ display: "flex", gap: 1 }}>
                                <Button
                                    variant="contained"
                                    color="warning"
                                    onClick={() => toggleUser(user.id)}
                                >
                                    {user.is_active ? "Block" : "Activate"}
                                </Button>

                                <Button
                                    variant="contained"
                                    color="error"
                                    onClick={() => deleteUser(user.id)}
                                >
                                    Delete
                                </Button>
                            </Box>
                        </Paper>
                    ))}
            </Box>
        </Layout>
    );
}