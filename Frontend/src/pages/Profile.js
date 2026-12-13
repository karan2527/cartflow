import React, { useState } from "react";
import BreadCrumb from "../components/BreadCrumb";
import Container from "../components/Container";
import { useFormik } from "formik";
import * as yup from "yup";
import { useDispatch, useSelector } from "react-redux";
import { updateProfile } from "../features/user/userSlice";
import { FiEdit } from "react-icons/fi";
import { Link } from "react-router-dom";
import { BsBoxArrowRight, BsReceipt, BsHeart } from "react-icons/bs";
import Meta from "../components/Meta";
import { logout } from "../utils/axiosConfig";

let profileSchema = yup.object({
  firstname: yup.string().required("First Name is Required"),
  lastname: yup.string().required("Last Name is Required"),
  email: yup
    .string()
    .required("Email is Required")
    .email("Email Should be valid"),
  mobile: yup.number().required().positive().integer("Mobile No is Required"),
});

const Profile = () => {
  const dispatch = useDispatch();
  const userState = useSelector((state) => state.auth.user);
  const [edit, setEdit] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  // Same flow as the header: end the session on the server (so the refresh
  // cookie stops working), clear the local session, then reload at home.
  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    window.location.assign("/");
  };
  const initials = `${userState?.firstname?.[0] || ""}${userState?.lastname?.[0] || ""}`.toUpperCase() || "?";
  const formik = useFormik({
    initialValues: {
      firstname: userState?.firstname,
      lastname: userState?.lastname,
      email: userState?.email,
      mobile: userState?.mobile,
    },
    validationSchema: profileSchema,
    onSubmit: (values) => {
      dispatch(updateProfile({ data: values }));
      setEdit(true);
    },
  });

  return (
    <>
      <Meta title="My Profile" />
      <BreadCrumb title="My Profile" />
      <Container class1="cart-wrapper home-wrapper-2 py-5">
        <div className="row g-4">
          <div className="col-12 col-lg-4">
            <aside className="account-card">
              <div className="avatar-lg" aria-hidden="true">
                {initials}
              </div>
              <h2 className="account-name">
                {userState?.firstname} {userState?.lastname}
              </h2>
              <p className="account-email">{userState?.email}</p>
              <nav className="account-links" aria-label="Account">
                <Link to="/my-orders">
                  <BsReceipt aria-hidden="true" /> My orders
                </Link>
                <Link to="/wishlist">
                  <BsHeart aria-hidden="true" /> Wishlist
                </Link>
              </nav>
              <button
                type="button"
                className="button logout-button w-100"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                <BsBoxArrowRight aria-hidden="true" />
                {loggingOut ? "Logging out..." : "Log out"}
              </button>
            </aside>
          </div>
          <div className="col-12 col-lg-8">
            <div className="order-panel">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h3 className="my-2">Profile details</h3>
              {edit && (
                <button type="button" className="button button-ghost" onClick={() => setEdit(false)}>
                  <FiEdit aria-hidden="true" /> Edit
                </button>
              )}
            </div>
            <form action="" onSubmit={formik.handleSubmit}>
              <div className="mb-3">
                <div className="mb-3">
                  <label htmlFor="example1" className="form-label">
                    First Name
                  </label>
                  <input
                    type="text"
                    name="firstname"
                    className="form-control"
                    id="example1"
                    disabled={edit}
                    value={formik.values.firstname}
                    onChange={formik.handleChange("firstname")}
                    onBlur={formik.handleBlur("firstname")}
                  />
                  <div className="error">
                    {formik.touched.firstname && formik.errors.firstname}
                  </div>
                </div>
                <div className="mb-3">
                  <label htmlFor="example2" className="form-label">
                    Last Name
                  </label>
                  <input
                    type="text"
                    name="lastname"
                    className="form-control"
                    id="example2"
                    disabled={edit}
                    value={formik.values.lastname}
                    onChange={formik.handleChange("lastname")}
                    onBlur={formik.handleBlur("lastname")}
                  />
                  <div className="error">
                    {formik.touched.lastname && formik.errors.lastname}
                  </div>
                </div>
                <label htmlFor="exampleInputEmail1" className="form-label">
                  Email address
                </label>
                <input
                  type="email"
                  name="email"
                  className="form-control"
                  id="exampleInputEmail1"
                  disabled={edit}
                  aria-describedby="emailHelp"
                  value={formik.values.email}
                  onChange={formik.handleChange("email")}
                  onBlur={formik.handleBlur("email")}
                />
                <div className="error mb-3">
                  {formik.touched.email && formik.errors.email}
                </div>
                <div className="mb-3">
                  <label htmlFor="example3" className="form-label">
                    Mobile No
                  </label>
                  <input
                    type="number"
                    name="mobile"
                    className="form-control"
                    id="example3"
                    disabled={edit}
                    value={formik.values.mobile}
                    onChange={formik.handleChange("mobile")}
                    onBlur={formik.handleBlur("mobile")}
                  />
                  <div className="error">
                    {formik.touched.mobile && formik.errors.mobile}
                  </div>
                </div>
              </div>

              {edit === false && (
                <div className="d-flex gap-10">
                  <button type="submit" className="button">
                    Save changes
                  </button>
                  <button
                    type="button"
                    className="button button-ghost"
                    onClick={() => {
                      formik.resetForm();
                      setEdit(true);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </form>
            </div>
          </div>
        </div>
      </Container>
    </>
  );
};

export default Profile;
