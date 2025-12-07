import React, { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import "./Dashboard.css";

const Dashboard = () => {
    const navigate = useNavigate();
    const { user, setUser } = useContext(AuthContext);

    const logout = async () => {
        await fetch("http://localhost:5000/api/auth/logout", {
            method: "POST",
            credentials: "include",
        });
        setUser(null);
        navigate("/login");
    };

    return(
        <>
            <section className="dashboard-nav">
                <h1>Dashboard</h1>
                <ul>
                    <li><Link to={`/dashboard/customer-list`}>Monitor All Customers</Link></li>
                    <li><Link to={`/dashboard/product-list`}>See All Products</Link></li>
                    <li><Link to={`/dashboard/pending`}>See All Pending Orders</Link></li>
                </ul>
                <button onClick={logout}>Logout</button>
            </section>
            <Outlet />
        </>
    )
}

export default Dashboard;