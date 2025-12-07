import React, { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";

const CustomerRoute = ({ children }) => {
  const { user } = useContext(AuthContext);

  if (!user) {
    // User is not logged in
    return <Navigate to="/login" replace />;
  }

  if (user.userType !== "customer") {
    // User is logged in but is admin
    return <Navigate to="/dashboard" replace />;
  }

  // User is logged in and is a customer
  return children;
};

export default CustomerRoute;