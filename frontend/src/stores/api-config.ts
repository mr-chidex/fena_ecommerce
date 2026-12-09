import { create } from "zustand";

type ApiConfigState = {
  apiUrl: string;
};

export const useApiConfig = create<ApiConfigState>(() => ({
  apiUrl: import.meta.env.VITE_API_URL ?? "http://localhost:3001",
}));
