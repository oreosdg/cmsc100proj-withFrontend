import React, { useEffect, useState } from "react";
import './UserProfile.css'

const UserProfile = () => {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loadingUser, setLoadingUser] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchUser = async () => { // Fetch logged-in user details
    try {
      const res = await fetch("http://localhost:5000/api/auth/me", {
        method: "GET",
        credentials: "include",
      });

      const data = await res.json();
      if (data.success) {
        setUser(data.user);
      } else {
        setError(data.message || "Failed to load user");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingUser(false);
    }
  };

  const fetchOrders = async () => { // Fetch user transactions (orders)
    try {
      const res = await fetch("http://localhost:5000/api/orders", {
        method: "GET",
        credentials: "include",
      });

      const data = await res.json();
      if (data.success) {
        setOrders(data.data);
      } else {
        setError(data.message || "Failed to load orders");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleUpdateProfile = async (e) => { // Update user profile
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("http://localhost:5000/api/auth/update", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user),
      });

      const data = await res.json();
      if (!data.success) {
        setError(data.message || "Update failed");
      } else {
        alert("Profile updated successfully!");
        setUser(data.user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetchUser();
    fetchOrders();
  }, []);

  if (loadingUser || loadingOrders) return <p>Loading profile...</p>;

  if (error) return <p style={{ color: "red" }}>{error}</p>;

  return (
    <div className="user-profile">
      <h2>My Profile</h2>

      {/* User Info Section */}
      <form onSubmit={handleUpdateProfile} style={{ marginBottom: "40px" }}>
        <h3>Personal Information</h3>

        <label>
          Username:
          <input
            type="text"
            value={user.username || ""}
            onChange={(e) => setUser({ ...user, username: e.target.value })}
          />
        </label>

        <br />

        <label>
          Email:
          <input
            type="email"
            value={user.email || ""}
            onChange={(e) => setUser({ ...user, email: e.target.value })}
          />
        </label>

        <br />

        <label>
          Full Name:
          <input
            type="text"
            value={user.fullName || ""}
            onChange={(e) => setUser({ ...user, fullName: e.target.value })}
          />
        </label>

        <br />

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>

      {/* Transaction History */}
      <h3>My Transactions</h3>

      {orders.length === 0 ? (
        <p>No transactions yet.</p>
      ) : (
        <ul>
          {orders.map((order) => (
            <li key={order._id} style={{ marginBottom: "10px" }}>
              <strong>Transaction ID:</strong> {order.transactionId} <br />
              <strong>Status:</strong>{" "}
              {order.orderStatus === 0
                ? "Pending"
                : order.orderStatus === 2
                ? "Completed"
                : "Cancelled"}
              <br />
              <strong>Total:</strong> ₱{order.totalAmount} <br />
              <strong>Date:</strong>{" "}
              {new Date(order.dateOrdered).toLocaleString()}
              <br />
              <details style={{ marginTop: "5px" }}>
                <summary>Items</summary>
                <ul>
                  {order.items.map((item) => (
                    <li key={item.productId}>
                      {item.productName} — {item.orderQuantity} × ₱
                      {item.productPrice}
                    </li>
                  ))}
                </ul>
              </details>
              <hr />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default UserProfile;