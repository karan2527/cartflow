import { Navigate } from "react-router-dom";
import { hasAdminSession } from "../utils/axiosconfig";

// The login page: an admin who is already logged in goes to the dashboard.
export const OpenRoutes = ({ children }) =>
  hasAdminSession() ? <Navigate to="/admin" replace={true} /> : children;
