import React, { useEffect, useState } from "react";
import "./CustomerManager.css";

const CustomerManager = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/admin/customers", {
          method: "GET",
          credentials: "include",
        });

        const data = await res.json();

        if (!data.success) {
          setError(data.message || "Failed to fetch customers");
          setLoading(false);
          return;
        }

        setCustomers(data.data);
        setLoading(false);
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred");
        setLoading(false);
      }
    };

    fetchCustomers();
  }, []);

  if (loading) return <p>Loading customers...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="customer-manager">
      <h2>Customer Manager</h2>
      <p>Total Customers: <strong>{customers.length}</strong></p>

      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Username</th>
            <th>Email</th>
            <th>Joined At</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr key={customer._id}>
              <td>{`${customer.firstName} ${customer.middleName || ""} ${customer.lastName}`.trim()}</td>
              <td>{customer.username || "-"}</td>
              <td>{customer.email || "-"}</td>
              <td>{new Date(customer.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default CustomerManager;