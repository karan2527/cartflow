import { Navigate } from "react-router-dom";
import { hasAdminSession } from "../utils/axiosconfig";

// Needs a usable login with the admin role. The backend checks the role on
// every admin request too; this only avoids showing pages that would fail.
export const PrivateRoutes = ({ children }) =>
  hasAdminSession() ? children : <Navigate to="/" replace={true} />;
