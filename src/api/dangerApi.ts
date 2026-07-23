import axios from "axios";

const API = axios.create({
    baseURL: "http://192.168.30.31:8000/api", // your Django backend
});

export const getDangers = () => API.get("/dangers/");
export const deleteDanger = (id: number) => API.delete(`/dangers/${id}/`);