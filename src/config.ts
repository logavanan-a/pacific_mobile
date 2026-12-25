import { Platform } from "react-native";

/**
 * Central API configuration for pacific_mobile.
 * Update the backend URL here (or set EXPO_PUBLIC_API_URL in .env).
 */
export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === "android"
    ? "http://10.0.2.2:8000/api"
    : "http://127.0.0.1:8000/api")
).replace(/\/+$/, "");

export const API_ORIGIN = API_BASE_URL.replace(/\/api$/, "");
