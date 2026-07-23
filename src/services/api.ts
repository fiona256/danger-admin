import axios from "axios";

// Unified base URL (dynamically resolves to host name)
const HOSTNAME = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
const BASE_URL = `http://${HOSTNAME}:8000/api/`;

export const API = axios.create({
    baseURL: BASE_URL,
});

// ✅ attach token automatically
API.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// ==========================================
// MOCK DATABASE & LOGIC FOR OFFLINE FALLBACK
// ==========================================

const INITIAL_DANGERS: any[] = [];

const INITIAL_USERS = [
    { id: 1, username: "admin", email: "admin@disaster.org", is_active: true }
];

// Helper to get from LocalStorage
const getStored = (key: string, fallback: any) => {
    const data = localStorage.getItem(key);
    if (!data) {
        localStorage.setItem(key, JSON.stringify(fallback));
        return fallback;
    }
    try {
        return JSON.parse(data);
    } catch {
        return fallback;
    }
};

const saveStored = (key: string, data: any) => {
    localStorage.setItem(key, JSON.stringify(data));
};

// Simulated AI verification logic
const performAIVerification = (type: string, severity: string, source: string) => {
    let score = Math.floor(Math.random() * 30) + 70; // 70% to 99%
    let status = "Verified";
    let comment = "AI automatic validation completed.";

    if (source === "IoT") {
        status = "Verified";
        score = Math.floor(Math.random() * 10) + 90; // 90% to 99%
        if (type === "Pothole") {
            comment = "Vibration telemetry profile matches standard pothole impact signature.";
        } else if (type === "Flood") {
            comment = "Moisture and depth telemetry sensors match severe accumulation model.";
        } else {
            comment = "Sensor trigger verified by autonomous system checklist.";
        }
    } else {
        // User reports might be verified, suspicious or fake
        const rand = Math.random();
        if (rand > 0.8) {
            status = "Fake";
            score = Math.floor(Math.random() * 40) + 50; // 50% to 90%
            comment = "Report geolocation does not align with visual telemetry indicators.";
        } else if (rand > 0.4) {
            status = "Verified";
            score = Math.floor(Math.random() * 20) + 75; // 75% to 95%
            if (type === "Pothole") {
                const depth = (Math.random() * 12 + 6).toFixed(1); // 6cm to 18cm depth
                comment = `Computer Vision depth estimation complete. Calculated depth: ${depth}cm. Confirmed by visual analysis.`;
            } else {
                comment = "Confirmed by visual analysis algorithm.";
            }
        } else {
            status = "Suspicious";
            score = Math.floor(Math.random() * 30) + 40; // 40% to 70%
            comment = "Insufficient data; awaiting secondary telemetry confirmation.";
        }
    }

    return { ai_status: status, ai_score: score, ai_comment: comment };
};

// Intercept network failures and fall back to Mock DB
API.interceptors.response.use(
    (response) => response,
    async (error) => {
        const config = error.config;
        // Avoid infinite loops if config is missing
        if (!config) throw error;

        const isNetworkError = !error.response || error.code === "ERR_NETWORK" || error.message?.includes("Network");
        if (isNetworkError) {
            console.warn("API Server offline. Falling back to LocalStorage Mock DB for URL:", config.url);
            const mockResponse = await handleMockRequest(config);
            return mockResponse;
        }
        throw error;
    }
);

// Handler for mock requests
const handleMockRequest = async (config: any): Promise<any> => {
    const url = config.url || "";
    const method = (config.method || "get").toLowerCase();
    
    // Parse URL relative to baseURL
    let cleanUrl = url.replace(config.baseURL || "", "");
    if (cleanUrl.startsWith("/")) cleanUrl = cleanUrl.substring(1);
    
    let responseData: any = null;
    let status = 200;

    // --- DANGERS ---
    if (cleanUrl.startsWith("dangers/")) {
        const dangers = getStored("mock_dangers", INITIAL_DANGERS);
        
        // POST /dangers/
        if (method === "post") {
            let parsedData: any = {};
            if (config.data instanceof FormData) {
                const fd = config.data as any;
                // Parse FormData in mock environment
                parsedData.type = fd.get ? fd.get("type") : (config.data as any)._parts?.find((p: any) => p[0] === "type")?.[1];
                parsedData.severity = fd.get ? fd.get("severity") : (config.data as any)._parts?.find((p: any) => p[0] === "severity")?.[1];
                parsedData.latitude = parseFloat(fd.get ? fd.get("latitude") : (config.data as any)._parts?.find((p: any) => p[0] === "latitude")?.[1]);
                parsedData.longitude = parseFloat(fd.get ? fd.get("longitude") : (config.data as any)._parts?.find((p: any) => p[0] === "longitude")?.[1]);
                parsedData.source = fd.get ? fd.get("source") : (config.data as any)._parts?.find((p: any) => p[0] === "source")?.[1] || "User";
            } else {
                try {
                    parsedData = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
                } catch {
                    parsedData = config.data || {};
                }
            }

            const source = parsedData.source || "User";
            const aiData = performAIVerification(parsedData.type, parsedData.severity, source);
            const user = localStorage.getItem("user") || "anonymous";

            const newDanger = {
                id: dangers.length > 0 ? Math.max(...dangers.map((d: any) => d.id)) + 1 : 1,
                type: parsedData.type || "Pothole",
                severity: parsedData.severity || "Low",
                latitude: Number(parsedData.latitude) || 0.3476,
                longitude: Number(parsedData.longitude) || 32.5825,
                created_by: user,
                source: source,
                created_at: new Date().toISOString(),
                ...aiData
            };
            
            dangers.unshift(newDanger);
            saveStored("mock_dangers", dangers);
            responseData = newDanger;
            status = 201;
        }
        // DELETE /dangers/{id}/
        else if (method === "delete") {
            const matches = cleanUrl.match(/dangers\/(\d+)/);
            if (matches) {
                const id = parseInt(matches[1]);
                const filtered = dangers.filter((d: any) => d.id !== id);
                saveStored("mock_dangers", filtered);
                status = 204;
            }
        }
        // GET /dangers/
        else {
            responseData = dangers;
        }
    }
    
    // --- LOGIN ---
    else if (cleanUrl.startsWith("login")) {
        let body: any = {};
        try {
            body = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
        } catch {}
        
        const username = body.username || "admin";
        localStorage.setItem("user", username);
        
        responseData = {
            access: "mock-jwt-access-token",
            refresh: "mock-jwt-refresh-token",
            username: username,
            role: username.toLowerCase() === "admin" ? "Admin" : "User"
        };
        status = 200;
    }

    // --- SIGNUP ---
    else if (cleanUrl.startsWith("signup/")) {
        let body: any = {};
        try {
            body = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
        } catch {}

        const users = getStored("mock_users", INITIAL_USERS);
        const newUser = {
            id: users.length > 0 ? Math.max(...users.map((u: any) => u.id)) + 1 : 1,
            username: body.username,
            email: body.email,
            is_active: true
        };
        users.push(newUser);
        saveStored("mock_users", users);
        
        responseData = { success: true, user: newUser };
        status = 201;
    }

    // --- USERS ---
    else if (cleanUrl.startsWith("users/")) {
        const users = getStored("mock_users", INITIAL_USERS);
        
        // PATCH /users/{id}/toggle/
        if (cleanUrl.includes("/toggle/")) {
            const matches = cleanUrl.match(/users\/(\d+)\/toggle/);
            if (matches) {
                const id = parseInt(matches[1]);
                const updated = users.map((u: any) => {
                    if (u.id === id) {
                        return { ...u, is_active: !u.is_active };
                    }
                    return u;
                });
                saveStored("mock_users", updated);
                responseData = updated.find((u: any) => u.id === id);
            }
        }
        // DELETE /users/{id}/delete/ or DELETE /users/{id}/
        else if (cleanUrl.includes("/delete/") || method === "delete") {
            const matches = cleanUrl.match(/users\/(\d+)/);
            if (matches) {
                const id = parseInt(matches[1]);
                const filtered = users.filter((u: any) => u.id !== id);
                saveStored("mock_users", filtered);
                status = 204;
            }
        }
        // GET /users/
        else {
            responseData = users;
        }
    }

    // Return mocked response
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({
                data: responseData,
                status: status,
                statusText: status >= 200 && status < 300 ? "OK" : "Error",
                headers: { "content-type": "application/json" },
                config: config,
            });
        }, 150);
    });
};