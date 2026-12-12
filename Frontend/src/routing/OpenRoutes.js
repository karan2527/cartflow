import { Navigate } from "react-router-dom";
import { hasSession } from "../utils/axiosConfig";

// Login/signup pages: already logged-in users go to the home page.
export const OpenRoutes = ({ children }) =>
  hasSession() ? <Navigate to="/" replace={true} /> : children;
