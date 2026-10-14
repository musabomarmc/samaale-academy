import { Navigate } from "react-router-dom";
import { useApi } from "../../context/api.context.jsx";

// /online → the right starting page: staff see the dashboard, everyone else the available courses
const OnlineHome = () => {
    const { user } = useApi();
    return <Navigate to={["admin", "teacher"].includes(user?.role) ? "/online/dashboard" : "/online/courses"} replace />;
};

export default OnlineHome;
