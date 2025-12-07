import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";
import { AuthContext } from "../../context/AuthContext.jsx"; // import context

const Login = () => {
  const navigate = useNavigate();
  const { setUser } = useContext(AuthContext); // access setUser from context

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors([]);
    setMessage("");

    try {
      // Step 1: Login request
      const res = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!data.success) {
        setErrors(data.errors || [data.message]);
        return;
      }

      // Step 2: Fetch logged-in user info
      const meRes = await fetch("http://localhost:5000/api/auth/me", {
        method: "GET",
        credentials: "include",
      });

      const meData = await meRes.json();

      if (!meData.success) {
        setErrors(["Failed to retrieve user details"]);
        return;
      }

      const loggedInUser = meData.user;

      // Step 3: Store user in global context
      setUser(loggedInUser);

      // Step 4: Redirect based on userType
      if (loggedInUser.userType === "admin") {
        navigate("/dashboard");
      } else {
        navigate("/shop");
      }
    } catch (error) {
      setErrors(["An unexpected error occurred"]);
      console.error(error);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-box">
        <h2>Login</h2>

        {message && <p className="success">{message}</p>}
        {errors.length > 0 && (
          <ul className="error-list">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="username"
            placeholder="Username (optional)"
            value={formData.username}
            onChange={handleChange}
          />

          <input
            type="email"
            name="email"
            placeholder="Email (optional)"
            value={formData.email}
            onChange={handleChange}
          />

          <input
            type="password"
            name="password"
            placeholder="Password *"
            required
            value={formData.password}
            onChange={handleChange}
          />

          <button type="submit">Log In</button>
        </form>

        <p className="auth-link">
          Don’t have an account? <Link to="/register">Sign up</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;