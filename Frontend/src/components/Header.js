import React, { useEffect, useState, useCallback, useRef } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { BsSearch } from "react-icons/bs";
import compare from "../images/compare.svg";
import wishlist from "../images/wishlist.svg";
import user from "../images/user.svg";
import cart from "../images/cart.svg";
import menu from "../images/menu.svg";
import { useDispatch, useSelector } from "react-redux";
import { AsyncTypeahead } from "react-bootstrap-typeahead";
import "react-bootstrap-typeahead/css/Typeahead.css";
import { getAProduct } from "../features/products/productSlilce";
import { getUserCart } from "../features/user/userSlice";
import api, { logout } from "../utils/axiosConfig";

const Header = () => {
  const dispatch = useDispatch();
  const cartState = useSelector((state) => state?.auth?.cartProducts);
  const authState = useSelector((state) => state?.auth);
  const [total, setTotal] = useState(null);
  const navigate = useNavigate();
  const isLoggedIn = Boolean(authState?.user?.token);

  // Only logged-in users have a cart (this used to fire a 401 for every visitor).
  useEffect(() => {
    if (isLoggedIn) dispatch(getUserCart());
  }, [isLoggedIn, dispatch]);

  useEffect(() => {
    const sum = (cartState || []).reduce(
      (total, item) => total + Number(item.quantity) * item.price,
      0
    );
    setTotal(sum);
  }, [cartState]);

  // The categories menu lists real categories (it used to list one entry per
  // product, with duplicates, linking nowhere).
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    api
      .get("category")
      .then((res) => setCategories(res.data.map((c) => c.title)))
      .catch(() => {});
  }, []);

  // Search asks the server (?q=...) instead of filtering whatever product
  // list happened to be loaded in Redux, so it finds every product.
  // AsyncTypeahead waits until typing pauses (delay) before each request.
  const [searchOptions, setSearchOptions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchText, setSearchText] = useState("");
  // useCallback keeps this the same function between renders. The typeahead
  // rebuilds its debounce timer whenever onSearch changes, so a new function
  // on every keystroke would cancel each pending search and none would run.
  const searchProducts = useCallback((query) => {
    setIsSearching(true);
    api
      .get("product", { params: { q: query, limit: 8, fields: "title,price" } })
      .then((res) => setSearchOptions(res.data.map((p) => ({ prod: p._id, name: p.title }))))
      .catch(() => setSearchOptions([]))
      .finally(() => setIsSearching(false));
  }, []);
  // Set when a suggestion is picked; the typeahead selects it before our
  // onKeyDown sees the same Enter press, so Enter then shouldn't also search.
  // (A time, not true/false: a mouse click picks without an Enter, and a flag
  // left set would swallow the next real Enter.)
  const pickedSuggestionAt = useRef(0);
  // Enter (with no suggestion highlighted) or the search icon shows all
  // results on the store page.
  const showAllResults = () => {
    const query = searchText.trim();
    if (query) navigate(`/product?q=${encodeURIComponent(query)}`);
  };

  // Ends the session on the server too, so the refresh cookie stops working.
  const handleLogout = async () => {
    await logout();
    window.location.assign("/");
  };
  return (
    <>
      <header className="header-top-strip py-3">
        <div className="container-xxl">
          <div className="row">
            <div className="col-6">
              <p className="text-white mb-0">Free Shipping Over Rs.100</p>
            </div>
            <div className="col-6">
              <p className="text-end text-white mb-0">
                Hotline:
                <a className="text-white" href="tel:+91 8264954234">
                  +91 8264954234
                </a>
              </p>
            </div>
          </div>
        </div>
      </header>
      <header className="header-upper py-3">
        <div className="container-xxl">
          <div className="row align-items-center">
            <div className="col-2">
              <h2>
                <Link className="text-white" to="/ ">
                  Cart Corner
                </Link>
              </h2>
            </div>
            <div className="col-5">
              <div className="input-group">
                <AsyncTypeahead
                  id="product-search"
                  isLoading={isSearching}
                  minLength={2}
                  delay={300}
                  useCache={false}
                  onSearch={searchProducts}
                  onInputChange={setSearchText}
                  onChange={(selected) => {
                    if (!selected[0]) return;
                    pickedSuggestionAt.current = Date.now();
                    navigate(`/product/${selected[0].prod}`);
                    dispatch(getAProduct(selected[0].prod));
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    if (Date.now() - pickedSuggestionAt.current < 200) return;
                    showAllResults();
                  }}
                  options={searchOptions}
                  labelKey="name"
                  filterBy={() => true}
                  emptyLabel="No products found"
                  placeholder="Search for Products here"
                />
                <span
                  className="input-group-text p-3"
                  id="basic-addon2"
                  role="button"
                  aria-label="Search"
                  onClick={showAllResults}
                >
                  <BsSearch className="fs-6" />
                </span>
              </div>
            </div>
            <div className="col-5">
              <div className="header-upper-links d-flex align-items-center justify-content-between">
                <div>
                  {/* <Link
                    to="/compare-product"
                    className="d-flex align-items-center gap-10 text-white"
                  >
                    <img src={compare} alt="compare" />
                    <p className="mb-0">
                      Compare <br /> Products
                    </p>
                  </Link> */}
                </div>
                <div>
                  <Link
                    to="/wishlist"
                    className="d-flex align-items-center gap-10 text-white"
                  >
                    <img src={wishlist} alt="wishlist" />
                    <p className="mb-0">
                      Favourite <br /> wishlist
                    </p>
                  </Link>
                </div>
                <div>
                  <Link
                    to={authState?.user === null ? "/login" : "my-profile"}
                    className="d-flex align-items-center gap-10 text-white"
                  >
                    <img src={user} alt="user" />
                    {authState?.user === null ? (
                      <p className="mb-0">
                        Log in <br /> My Account
                      </p>
                    ) : (
                      <p className="mb-0">
                        Welcome {authState?.user?.firstname}
                      </p>
                    )}
                  </Link>
                </div>
                <div>
                  <Link
                    to="/cart"
                    className="d-flex align-items-center gap-10 text-white"
                  >
                    <img src={cart} alt="cart" />
                    <div className="d-flex flex-column gap-10">
                      <span className="badge bg-white text-dark">
                        {cartState?.length ? cartState?.length : 0}
                      </span>
                      <p className="mb-0">
                        Rs. {!cartState?.length ? 0 : total ? total : 0}
                      </p>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <header className="header-bottom py-3">
        <div className="container-xxl">
          <div className="row">
            <div className="col-12">
              <div className="menu-bottom d-flex align-items-center gap-30">
                <div>
                  <div className="dropdown">
                    <button
                      className="btn btn-secondary dropdown-toggle bg-transparent border-0 gap-15 d-flex align-items-center"
                      type="button"
                      id="dropdownMenuButton1"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                    >
                      <img src={menu} alt="" />
                      <span className="me-5 d-inline-block">
                        Shop Categories
                      </span>
                    </button>
                    <ul
                      className="dropdown-menu"
                      aria-labelledby="dropdownMenuButton1"
                    >
                      {categories.map((title) => (
                        <li key={title}>
                          <Link
                            className="dropdown-item text-white"
                            to={`/product?category=${encodeURIComponent(title)}`}
                          >
                            {title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="menu-links">
                  <div className="d-flex align-items-center gap-15">
                    <NavLink to="/">Home</NavLink>
                    <NavLink to="/product">Our Store</NavLink>
                    <NavLink to="/my-orders">My Orders</NavLink>
                    <NavLink to="/blogs">Blogs</NavLink>
                    <NavLink to="/contact">Contact</NavLink>
                    {authState?.user !== null ? (
                      <button
                        className="border border-0 bg-trasparent text-white text-uppercase"
                        type="button"
                        style={{ backgroundColor: "#232f3e" }}
                        onClick={handleLogout}
                      >
                        LogOut
                      </button>
                    ) : (
                      ""
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  );
};

export default Header;
