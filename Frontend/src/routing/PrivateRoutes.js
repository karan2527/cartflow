import { Navigate } from "react-router-dom";
import { hasSession } from "../utils/axiosConfig";

// Checks that a usable login is stored, not just that some "token" key exists.
// (Expired tokens are fine here: the api client refreshes them.)
export const PrivateRoutes = ({ children }) =>
  hasSession() ? children : <Navigate to="/login" replace={true} />;
