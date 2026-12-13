import React, { useEffect, useState, useCallback, useRef } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import {
  BsSearch,
  BsHeart,
  BsHeartFill,
  BsPerson,
  BsBag,
  BsGrid,
  BsList,
  BsX,
  BsTelephone,
  BsReceipt,
} from "react-icons/bs";
import { useDispatch, useSelector } from "react-redux";
import { AsyncTypeahead } from "react-bootstrap-typeahead";
import "react-bootstrap-typeahead/css/Typeahead.css";
import { getAProduct } from "../features/products/productSlilce";
import { getUserCart, getuserProductWishlist } from "../features/user/userSlice";
import api from "../utils/axiosConfig";
import ThemeToggle from "./ThemeToggle";

const Header = () => {
  const dispatch = useDispatch();
  const cartState = useSelector((state) => state?.auth?.cartProducts);
  const authState = useSelector((state) => state?.auth);
  const [total, setTotal] = useState(null);
  const navigate = useNavigate();
  const isLoggedIn = Boolean(authState?.user?.token);
  const location = useLocation();

  // Mobile menu: open/closed, and closed again after navigating.
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  // The cart badge "pops" when the number of items changes.
  const cartCount = cartState?.length || 0;
  const [bump, setBump] = useState(false);
  const previousCount = useRef(cartCount);
  useEffect(() => {
    if (previousCount.current !== cartCount) {
      previousCount.current = cartCount;
      setBump(true);
      const timer = setTimeout(() => setBump(false), 400);
      return () => clearTimeout(timer);
    }
  }, [cartCount]);

  // Only logged-in users have a cart (this used to fire a 401 for every visitor).
  useEffect(() => {
    if (isLoggedIn) {
      dispatch(getUserCart());
      dispatch(getuserProductWishlist());
    }
  }, [isLoggedIn, dispatch]);

  const wishlistCount = useSelector((state) => state?.auth?.wishlist?.wishlist?.length) || 0;

  // The sticky header gets a stronger glass + shadow once the page scrolls.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <div className="header-top-strip py-2">
        <div className="container-xxl d-flex align-items-center justify-content-between gap-15">
          <p className="mb-0 promo">Free shipping on orders over Rs. 100</p>
          <div className="d-flex align-items-center gap-15 ms-auto">
            <a href="tel:+918264954234" className="d-inline-flex align-items-center gap-10">
              <BsTelephone aria-hidden="true" />
              <span>+91 8264954234</span>
            </a>
            <ThemeToggle />
          </div>
        </div>
      </div>
      <header className={`header-upper py-3 ${scrolled ? "is-scrolled" : ""}`}>
        <div className="container-xxl">
          <div className="header-main d-flex align-items-center gap-15">
            <Link className="brand-logo" to="/" aria-label="CartFlow home">
              Cart<span>Flow</span>
            </Link>
            <form
              className="header-search"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                showAllResults();
              }}
            >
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
                placeholder="Search products..."
                inputProps={{ "aria-label": "Search products" }}
              />
              <button type="submit" className="search-btn" aria-label="Search">
                <BsSearch aria-hidden="true" />
              </button>
            </form>
            <nav className="header-actions d-flex align-items-center gap-10" aria-label="Account">
              <Link
                to="/wishlist"
                className={`header-icon-link wish-link ${wishlistCount ? "has-items" : ""}`}
                aria-label={`Wishlist, ${wishlistCount} items`}
              >
                {wishlistCount ? <BsHeartFill aria-hidden="true" /> : <BsHeart aria-hidden="true" />}
                {wishlistCount > 0 && (
                  <span key={wishlistCount} className="wish-count">
                    {wishlistCount}
                  </span>
                )}
                <span className="label d-none d-xl-inline">Wishlist</span>
              </Link>
              {isLoggedIn ? (
                <div className="dropdown account-menu">
                  <button
                    type="button"
                    className="header-icon-link dropdown-toggle"
                    id="accountMenuButton"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                    aria-label="My account"
                  >
                    <span className="avatar-sm" aria-hidden="true">
                      {(authState?.user?.firstname || "?").charAt(0).toUpperCase()}
                    </span>
                    <span className="label d-none d-lg-inline text-start">
                      <small>Hello,</small>
                      {authState?.user?.firstname}
                    </span>
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="accountMenuButton">
                    <li>
                      <Link className="dropdown-item" to="/my-profile">
                        <BsPerson aria-hidden="true" /> My profile
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/my-orders">
                        <BsReceipt aria-hidden="true" /> My orders
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/wishlist">
                        <BsHeart aria-hidden="true" /> Wishlist
                      </Link>
                    </li>
                  </ul>
                </div>
              ) : (
                <Link to="/login" className="header-icon-link" aria-label="Log in">
                  <BsPerson aria-hidden="true" />
                  <span className="label d-none d-lg-inline">
                    <small>Account</small>
                    Log in
                  </span>
                </Link>
              )}
              <Link to="/cart" className="header-icon-link" aria-label={`Cart, ${cartCount} items`}>
                <BsBag aria-hidden="true" data-cart-target />
                <span className={`cart-count ${bump ? "bump" : ""}`}>{cartCount}</span>
                <span className="label d-none d-lg-inline">
                  <small>Cart</small>
                  Rs. {!cartCount ? 0 : total || 0}
                </span>
              </Link>
              <button
                type="button"
                className="nav-burger"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                aria-controls="main-menu"
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? <BsX aria-hidden="true" /> : <BsList aria-hidden="true" />}
              </button>
            </nav>
          </div>
        </div>
      </header>
      <div className={`header-bottom py-2 ${menuOpen ? "is-open" : ""}`}>
        <div className="container-xxl">
          <div id="main-menu" className={`menu-collapse ${menuOpen ? "show" : ""}`}>
            <div className="menu-bottom d-flex align-items-center gap-30">
              <div className="dropdown">
                <button
                  className="category-toggle dropdown-toggle"
                  type="button"
                  id="dropdownMenuButton1"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <BsGrid aria-hidden="true" />
                  Shop categories
                </button>
                <ul className="dropdown-menu" aria-labelledby="dropdownMenuButton1">
                  <li>
                    <Link className="dropdown-item" to="/product">
                      All products
                    </Link>
                  </li>
                  {categories.map((title) => (
                    <li key={title}>
                      <Link className="dropdown-item" to={`/product?category=${encodeURIComponent(title)}`}>
                        {title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <nav className="menu-links" aria-label="Main">
                <div className="d-flex align-items-center gap-30">
                  <NavLink to="/" end>
                    Home
                  </NavLink>
                  <NavLink to="/product">Store</NavLink>
                  <NavLink to="/my-orders">My Orders</NavLink>
                  <NavLink to="/blogs">Blogs</NavLink>
                  <NavLink to="/contact">Contact</NavLink>
                </div>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Header;
