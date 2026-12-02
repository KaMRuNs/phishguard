import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1",
  timeout: 30000,
});

export const analyzeURL = async (url, signal) =>
  (await api.post("/analyze", { url }, { signal })).data;

export const generateAISummary = async (analysis_id) =>
  (await api.post("/ai-summary", { analysis_id })).data;

export const checkHealth = async () => (await api.get("/health")).data;

export const getDatasetStats = async () => (await api.get("/dataset/stats")).data;

export const getDatasetPreview = async (limit = 10) =>
  (await api.get("/dataset/preview", { params: { limit } })).data;

export const getEvaluation = async () => (await api.get("/evaluation")).data;

export const getUnseenEvaluation = async () => (await api.get("/evaluation/unseen")).data;

export const getHistory = async () => (await api.get("/history")).data;

export const getHistoryItem = async (id) => (await api.get(`/history/${id}`)).data;

export const deleteHistoryItem = async (id) => (await api.delete(`/history/${id}`)).data;

export const isCanceled = (err) =>
  axios.isCancel(err) || err?.code === "ERR_CANCELED" || err?.name === "CanceledError";

export const errorMessage = (err) =>
  (typeof err?.response?.data?.detail === "string" && err.response.data.detail) ||
  err?.response?.data?.detail?.[0]?.msg ||
  "Unable to reach the PhishGuard API.";

export default api;
