import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BreadCrumb from "../components/BreadCrumb";
import Meta from "../components/Meta";
import ProductCard from "../components/ProductCard";
import Container from "../components/Container";
import { useDispatch, useSelector } from "react-redux";
import { getAllProducts } from "../features/products/productSlilce";
import api from "../utils/axiosConfig";

// The same tags the admin can pick when adding a product.
const PRODUCT_TAGS = ["featured", "popular", "special"];
const PAGE_SIZE = 12;
const FILTER_KEYS = ["q", "category", "brand", "tag", "minPrice", "maxPrice"];
const FILTER_LABELS = { q: "Search", category: "Category", brand: "Brand", tag: "Tag", minPrice: "From Rs.", maxPrice: "To Rs." };

const OurStore = () => {
  const dispatch = useDispatch();
  const [grid, setGrid] = useState(4);
  const productState = useSelector((state) => state?.product?.product);
  const pagination = useSelector((state) => state?.product?.pagination);
  const isLoading = useSelector((state) => state?.product?.isLoading);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);

  // Search, filters, sort and page live in the URL (?q=watch&brand=Sony&page=2),
  // so a filtered page can be bookmarked, shared, reloaded, and the browser's
  // Back button returns to the previous filters.
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) || ""]));
  const sort = searchParams.get("sort") || "-createdAt";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  // Changing any filter goes back to page 1 (page 5 of the old results may not exist).
  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === "" || value === null || value === undefined) next.delete(key);
    else next.set(key, value);
    if (key !== "page") next.delete("page");
    setSearchParams(next);
  };
  const clearFilters = () => setSearchParams(sort !== "-createdAt" ? { sort } : {});

  // Price boxes are applied on Enter / leaving the box, not on every keystroke.
  const [priceInput, setPriceInput] = useState({ minPrice: filters.minPrice, maxPrice: filters.maxPrice });
  useEffect(() => {
    setPriceInput({ minPrice: filters.minPrice, maxPrice: filters.maxPrice });
  }, [filters.minPrice, filters.maxPrice]);

  // Filter options come from the brand/category lists, loaded once.
  useEffect(() => {
    const titles = (res) => (res.data || []).map((item) => item.title);
    Promise.all([api.get("brand"), api.get("category")])
      .then(([brandRes, categoryRes]) => {
        setBrands(titles(brandRes));
        setCategories(titles(categoryRes));
      })
      .catch(() => {}); // filters are optional; the products still load
  }, []);

  const queryKey = searchParams.toString();
  useEffect(() => {
    dispatch(
      getAllProducts({
        ...filters,
        tag: filters.tag,
        sort,
        page,
        limit: PAGE_SIZE,
      })
    );
    // queryKey captures every URL value used above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, dispatch]);

  const total = pagination?.total ?? productState?.length ?? 0;
  const pages = pagination?.pages ?? 1;
  const activeFilters = FILTER_KEYS.filter((key) => filters[key]);

  const applyPrice = (key) => setParam(key, priceInput[key]);

  return (
    <>
      <Meta title={filters.q ? `Search: ${filters.q}` : "Our Store"} />
      <BreadCrumb title="Our Store" />
      <Container class1="store-wrapper home-wrapper-2 py-5">
        <div className="row">
          <div className="col-3">
            <div className="filter-card mb-3">
              <h3 className="filter-title">Shop By Categories</h3>
              <ul className="ps-0">
                <li
                  className={!filters.category ? "fw-bold" : ""}
                  onClick={() => setParam("category", "")}
                >
                  All
                </li>
                {categories.map((item) => (
                  <li
                    key={item}
                    className={filters.category === item ? "fw-bold" : ""}
                    onClick={() => setParam("category", item)}
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="filter-card mb-3">
              <h3 className="filter-title">Filter By</h3>
              <div>
                <h5 className="sub-title">Price</h5>
                <div className="d-flex align-items-center gap-10">
                  {["minPrice", "maxPrice"].map((key) => (
                    <div className="form-floating" key={key}>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        id={key}
                        placeholder={key === "minPrice" ? "From" : "To"}
                        value={priceInput[key]}
                        onChange={(e) => setPriceInput({ ...priceInput, [key]: e.target.value })}
                        onBlur={() => applyPrice(key)}
                        onKeyDown={(e) => e.key === "Enter" && applyPrice(key)}
                      />
                      <label htmlFor={key}>{key === "minPrice" ? "From" : "To"}</label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 mb-3">
                <h3 className="sub-title">Product Tags</h3>
                <div className="product-tags d-flex flex-wrap align-items-center gap-10">
                  {PRODUCT_TAGS.map((item) => (
                    <span
                      key={item}
                      onClick={() => setParam("tag", filters.tag === item ? "" : item)}
                      className={`text-capitalize badge rounded-3 py-2 px-3 ${
                        filters.tag === item ? "bg-dark text-white" : "bg-light text-secondary"
                      }`}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4 mb-3">
                <h3 className="sub-title">Product Brands</h3>
                <div className="product-tags d-flex flex-wrap align-items-center gap-10">
                  {brands.map((item) => (
                    <span
                      key={item}
                      onClick={() => setParam("brand", filters.brand === item ? "" : item)}
                      className={`text-capitalize badge rounded-3 py-2 px-3 ${
                        filters.brand === item ? "bg-dark text-white" : "bg-light text-secondary"
                      }`}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="col-9">
            <div className="filter-sort-grid mb-4">
              <div className="d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-10">
                  <p className="mb-0 d-block" style={{ width: "100px" }}>
                    Sort By:
                  </p>
                  <select
                    value={sort}
                    className="form-control form-select"
                    aria-label="Sort products"
                    onChange={(e) => setParam("sort", e.target.value)}
                  >
                    <option value="-createdAt">Date, new to old</option>
                    <option value="createdAt">Date, old to new</option>
                    <option value="title">Alphabetically, A-Z</option>
                    <option value="-title">Alphabetically, Z-A</option>
                    <option value="price">Price, low to high</option>
                    <option value="-price">Price, high to low</option>
                  </select>
                </div>
                <div className="d-flex align-items-center gap-10">
                  <p className="totalproducts mb-0">{total} Products</p>
                  <div className="d-flex gap-10 align-items-center grid">
                    {[
                      [3, "gr4"],
                      [4, "gr3"],
                      [6, "gr2"],
                      [12, "gr"],
                    ].map(([size, icon]) => (
                      <img
                        key={icon}
                        onClick={() => setGrid(size)}
                        src={`/images/${icon}.svg`}
                        className="d-block img-fluid"
                        alt={`${12 / size} per row`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {activeFilters.length > 0 && (
              <div className="d-flex flex-wrap align-items-center gap-10 mb-3">
                {activeFilters.map((key) => (
                  <span key={key} className="badge bg-white text-dark border rounded-3 py-2 px-3">
                    {FILTER_LABELS[key]}: {filters[key]}{" "}
                    <button
                      type="button"
                      className="btn-close ms-1"
                      style={{ fontSize: "8px" }}
                      aria-label={`Remove ${FILTER_LABELS[key]} filter`}
                      onClick={() => setParam(key, "")}
                    ></button>
                  </span>
                ))}
                <button type="button" className="btn btn-link p-0" onClick={clearFilters}>
                  Clear all
                </button>
              </div>
            )}

            <div className="products-list pb-4">
              {isLoading && !productState?.length ? (
                <p className="text-center py-5">Loading products...</p>
              ) : productState?.length ? (
                <div className="d-flex gap-10 flex-wrap">
                  <ProductCard data={productState} grid={grid} />
                </div>
              ) : (
                <div className="text-center py-5">
                  <h5>No products match these filters</h5>
                  {activeFilters.length > 0 && (
                    <button type="button" className="button border-0 mt-2" onClick={clearFilters}>
                      Clear filters
                    </button>
                  )}
                </div>
              )}
            </div>

            {pages > 1 && (
              <nav aria-label="Product pages" className="d-flex justify-content-center gap-10 pb-5">
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  disabled={page <= 1}
                  onClick={() => setParam("page", page - 1)}
                >
                  Previous
                </button>
                {Array.from({ length: pages }, (_, i) => i + 1).map((number) => (
                  <button
                    key={number}
                    type="button"
                    aria-current={number === page ? "page" : undefined}
                    className={`btn ${number === page ? "btn-dark" : "btn-outline-dark"}`}
                    onClick={() => setParam("page", number)}
                  >
                    {number}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  disabled={page >= pages}
                  onClick={() => setParam("page", page + 1)}
                >
                  Next
                </button>
              </nav>
            )}
          </div>
        </div>
      </Container>
    </>
  );
};

export default OurStore;
