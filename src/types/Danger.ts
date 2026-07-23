export interface Danger {
    id: number;
    type: string;
    severity: string;
    latitude: number;
    longitude: number;

    // 🤖 AI Fields
    ai_status?: string;
    ai_confidence?: number;
    ai_comment?: string;
    ai_score?: number;
    
    // 🌐 Metadata & Source Fields
    source?: string;
    created_by?: string;
    created_at?: string;
}