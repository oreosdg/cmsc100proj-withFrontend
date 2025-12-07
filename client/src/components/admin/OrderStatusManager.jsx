import React, { useEffect, useState } from "react";
import './OrderStatusManager.css';

const OrderStatusManager = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPendingOrders = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        "http://localhost:5000/api/orders?status=0",
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await res.json();

      if (!data.success) {
        setError(data.message || "Failed to fetch pending orders");
      } else {
        setOrders(data.data);
      }
    } catch (err) {
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingOrders();
  }, []);

  const updateOrderStatus = async (orderId, status) => {
    try {
      const res = await fetch(
        `http://localhost:5000/api/orders/${orderId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ orderStatus: status }),
        }
      );

      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Failed to update order");
      } else {
        fetchPendingOrders(); // Refresh pending orders after update
      }
    } catch (err) {
      alert("Server error");
    }
  };

  if (loading) return <p>Loading pending orders...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (orders.length === 0) return <p>No pending orders.</p>;

  return (
    <div className="order-status-manager">
      <h2>Pending Orders</h2>

      {orders.map((order) => (
        <div
          key={order._id}
          style={{
            border: "1px solid #ccc",
            borderRadius: "8px",
            padding: "10px",
            marginBottom: "10px",
          }}
        >
          <h3>Transaction ID: {order.transactionId}</h3>
          <p>User ID: {order.userId}</p>
          <p>Total Amount: ₱{order.totalAmount}</p>

          <h4>Items:</h4>
          <ul>
            {order.items.map((item) => (
              <li key={item.productId}>
                {item.productName} — {item.orderQuantity} pcs — ₱
                {item.itemTotal}
              </li>
            ))}
          </ul>

          <button
            style={{ marginRight: "10px" }}
            onClick={() => updateOrderStatus(order._id, 2)} // Confirm
          >
            Confirm Order
          </button>

          <button
            style={{ backgroundColor: "red", color: "white" }}
            onClick={() => updateOrderStatus(order._id, 1)} // Cancel
          >
            Cancel Order
          </button>
        </div>
      ))}
    </div>
  );
};

export default OrderStatusManager;