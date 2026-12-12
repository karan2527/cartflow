import React, { useEffect, useState } from "react";
import { Table } from "antd";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { getUsers, setUserBlocked, setUserRole } from "../features/cutomers/customerSlice";
import { getStoredUser } from "../utils/axiosconfig";

const columns = [
  { title: "SNo", dataIndex: "key" },
  { title: "Name", dataIndex: "name", sorter: (a, b) => a.name.localeCompare(b.name) },
  { title: "Email", dataIndex: "email" },
  { title: "Mobile", dataIndex: "mobile" },
  {
    title: "Role",
    dataIndex: "role",
    filters: [
      { text: "Admin", value: "admin" },
      { text: "Customer", value: "user" },
    ],
    onFilter: (value, record) => record.roleValue === value,
  },
  { title: "Status", dataIndex: "status" },
  { title: "Actions", dataIndex: "actions" },
];

// Lists every account (admins too, so roles can be managed).
// The buttons are hidden for your own row, and the server also refuses
// self-changes and removing the last admin, so the store can't be locked out.
const Customers = () => {
  const dispatch = useDispatch();
  const [busyId, setBusyId] = useState(null);
  const myId = getStoredUser()?._id;
  useEffect(() => {
    dispatch(getUsers());
  }, [dispatch]);
  const customerstate = useSelector((state) => state.customer.customers);

  const run = (user, action, question, successMessage) => {
    if (!window.confirm(question)) return;
    setBusyId(user._id);
    dispatch(action)
      .unwrap()
      .then(() => toast.success(successMessage))
      .catch((message) => toast.error(message))
      .finally(() => {
        setBusyId(null);
        dispatch(getUsers());
      });
  };

  const data1 = (customerstate || []).map((user, i) => {
    const name = `${user.firstname} ${user.lastname}`;
    const isMe = user._id === myId;
    const busy = busyId === user._id;
    return {
      key: i + 1,
      name: isMe ? `${name} (you)` : name,
      email: user.email,
      mobile: user.mobile,
      roleValue: user.role,
      role: <span className={`badge ${user.role === "admin" ? "bg-dark" : "bg-light text-dark border"}`}>{user.role === "admin" ? "Admin" : "Customer"}</span>,
      status: user.isBlocked ? <span className="badge bg-danger">Blocked</span> : <span className="badge bg-success">Active</span>,
      actions: isMe ? (
        <span className="text-muted small">-</span>
      ) : (
        <div className="d-flex gap-2">
          <button
            type="button"
            className={`btn btn-sm ${user.isBlocked ? "btn-outline-success" : "btn-outline-danger"}`}
            disabled={busy}
            onClick={() =>
              run(
                user,
                setUserBlocked({ id: user._id, blocked: !user.isBlocked }),
                user.isBlocked ? `Unblock ${name}?` : `Block ${name}? They will be logged out and can't log in.`,
                user.isBlocked ? "User unblocked" : "User blocked"
              )
            }
          >
            {user.isBlocked ? "Unblock" : "Block"}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-dark"
            disabled={busy}
            onClick={() =>
              run(
                user,
                setUserRole({ id: user._id, role: user.role === "admin" ? "user" : "admin" }),
                user.role === "admin"
                  ? `Remove admin access from ${name}?`
                  : `Make ${name} an admin? They will be able to manage products, orders and users.`,
                "Role updated"
              )
            }
          >
            {user.role === "admin" ? "Remove admin" : "Make admin"}
          </button>
        </div>
      ),
    };
  });

  return (
    <div>
      <h3 className="mb-4 title">Customers</h3>
      <div>
        <Table columns={columns} dataSource={data1} />
      </div>
    </div>
  );
};

export default Customers;
