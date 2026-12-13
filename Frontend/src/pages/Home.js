import React, { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import Marquee from "react-fast-marquee";
import BlogCard from "../components/BlogCard";
import ProductCard from "../components/ProductCard";
import SpecialProduct from "../components/SpecialProduct";
import Container from "../components/Container";
import { BsTruck, BsGift, BsHeadset, BsTag, BsShieldCheck } from "react-icons/bs";
import { useDispatch, useSelector } from "react-redux";
import { getAllBlogs } from "../features/blogs/blogSlice";
import moment from "moment";
import { getAllProducts } from "../features/products/productSlilce";
import { getProductImage, getBlogImage } from "../utils/productImage";
import { ProductGridSkeleton } from "../components/Skeleton";
import CountUp from "../components/CountUp";
import Meta from "../components/Meta";

// Store promises shown under the banners (utils/Data.js, where this list was
// meant to come from, is empty, so the strip used to render nothing).
const SERVICES = [
  { icon: <BsTruck />, title: "Free shipping", tagline: "On orders above Rs. 100" },
  { icon: <BsGift />, title: "Daily offers", tagline: "Save with coupons" },
  { icon: <BsHeadset />, title: "Support", tagline: "Help when you need it" },
  { icon: <BsTag />, title: "Fair prices", tagline: "Factory direct" },
  { icon: <BsShieldCheck />, title: "Secure payments", tagline: "Powered by Razorpay" },
];

const Home = () => {
  const blogState = useSelector((state) => state?.blog?.blog);
  const productState = useSelector((state) => state?.product?.product);
  const isLoading = useSelector((state) => state?.product?.isLoading);
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(getAllBlogs());
    dispatch(getAllProducts());
  }, [dispatch]);

  const byTag = (tag) => (Array.isArray(productState) ? productState : []).filter((p) => p.tags === tag);
  const featuredProducts = useMemo(() => byTag("featured").slice(0, 8), [productState]); // eslint-disable-line react-hooks/exhaustive-deps
  const popularProducts = useMemo(() => byTag("popular").slice(0, 8), [productState]); // eslint-disable-line react-hooks/exhaustive-deps
  const specialProducts = useMemo(() => byTag("special").slice(0, 6), [productState]); // eslint-disable-line react-hooks/exhaustive-deps

  // Hero numbers come from the real catalogue, not made-up marketing figures.
  const stats = useMemo(() => {
    const list = Array.isArray(productState) ? productState : [];
    return {
      products: list.length,
      brands: new Set(list.map((p) => p.brand).filter(Boolean)).size,
      categories: new Set(list.map((p) => p.category).filter(Boolean)).size,
    };
  }, [productState]);

  return (
    <>
      <Meta title="Home" />
      <section className="hero-flow">
        <div className="container-xxl">
          <div className="row align-items-center g-4">
            <div className="col-12 col-lg-6">
              <p className="hero-eyebrow">
                <span className="pulse-dot" aria-hidden="true" /> New season drop · Free shipping over Rs. 100
              </p>
              <h1 className="hero-title">
                Tech that moves <span className="gradient-text">with your flow.</span>
              </h1>
              <p className="hero-sub">
                Watches, laptops, speakers and more. Secure Razorpay checkout and order tracking from cart to
                doorstep.
              </p>
              <div className="d-flex flex-wrap gap-15 mb-4">
                <Link to="/product" className="button button-lg">
                  Shop the store
                </Link>
                <Link to="/blogs" className="button button-ghost button-lg">
                  Read buying guides
                </Link>
              </div>
              <dl className="hero-stats">
                <div>
                  <dt>Products</dt>
                  <dd>
                    <CountUp value={stats.products} />
                  </dd>
                </div>
                <div>
                  <dt>Brands</dt>
                  <dd>
                    <CountUp value={stats.brands} />
                  </dd>
                </div>
                <div>
                  <dt>Categories</dt>
                  <dd>
                    <CountUp value={stats.categories} />
                  </dd>
                </div>
              </dl>
            </div>
            <div className="col-12 col-lg-6">
              <div className="hero-visual" aria-hidden="true">
                <div className="hero-ring" />
                <div className="hero-tile tile-a">
                  <img src="/images/watch.jpg" alt="" />
                </div>
                <div className="hero-tile tile-b">
                  <img src="/images/headphone.jpg" alt="" />
                </div>
                <div className="hero-tile tile-c">
                  <img src="/images/laptop.jpg" alt="" />
                </div>
                <div className="hero-chip chip-a">⚡ Fast delivery</div>
                <div className="hero-chip chip-b">🔒 Secure checkout</div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Container class1="home-wrapper-1 py-5">
        <div className="row">
          <div className="col-12 col-lg-6 mb-3 mb-lg-0">
            <div className="main-banner position-relative ">
              <img
                src="/images/main-banner-1.jpg"
                className="img-fluid rounded-3"
                alt="main banner"
              />
              <div className="main-banner-content position-absolute">
                <h4>SUPERCHARGED FOR PROS.</h4>
                <h5>iPad S13+ Pro.</h5>
                <p>From Rs. 81,900.00 </p>
                <Link to="/product" className="button">Shop now</Link>
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-6 mb-3 mb-lg-0">
            <div className="d-flex flex-wrap gap-10 justify-content-between align-items-center">
              <div className="small-banner position-relative">
                <img
                  src="/images/catbanner-01.jpg"
                  className="img-fluid rounded-3"
                  alt="main banner"
                />
                <div className="small-banner-content position-absolute">
                  <h4>Best Sake</h4>
                  <h5>MacBook Pro.</h5>
                  <p>
                    From Rs. 1,29,900.00 <br />
                  </p>
                </div>
              </div>
              <div className="small-banner position-relative">
                <img
                  src="/images/catbanner-02.jpg"
                  className="img-fluid rounded-3"
                  alt="main banner"
                />
                <div className="small-banner-content position-absolute">
                  <h4>NEW ARRIVAL</h4>
                  <h5>But IPad Air</h5>
                  <p>
                    From Rs. 21,625.00 <br />
                  </p>
                </div>
              </div>
              <div className="small-banner position-relative ">
                <img
                  src="/images/catbanner-03.jpg"
                  className="img-fluid rounded-3"
                  alt="main banner"
                />
                <div className="small-banner-content position-absolute">
                  <h4>NEW ARRIVAL</h4>
                  <h5>But IPad Air</h5>
                  <p>
                    From Rs. 41,900.00 <br />
                  </p>
                </div>
              </div>
              <div className="small-banner position-relative ">
                <img
                  src="/images/catbanner-04.jpg"
                  className="img-fluid rounded-3"
                  alt="main banner"
                />
                <div className="small-banner-content position-absolute">
                  <h4>NEW ARRIVAL</h4>
                  <h5>But Headphone</h5>
                  <p>
                    From Rs. 41,000.00 <br />
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
      <Container class1="home-wrapper-2 py-5">
        <div className="row">
          <div className="col-12">
            <div className="servies d-flex flex-wrap align-items-center justify-content-between">
              {SERVICES.map((i) => {
                return (
                  <div className="d-flex align-items-center gap-15" key={i.title}>
                    <span className="service-icon" aria-hidden="true">
                      {i.icon}
                    </span>
                    <div>
                      <h6>{i.title}</h6>
                      <p className="mb-0">{i.tagline}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Container>
      {/* <Container class1="home-wrapper-2 py-5">
        <div className="row">
          <div className="col-12">
            <div className="categories d-flex justify-content-between flex-wrap align-items-center">
              <div className="d-flex gap align-items-center">
                <div>
                  <h6>Music & Gaming</h6>
                  <p>10 Items</p>
                </div>
                <img src="/images/camera.jpg" alt="camera" />
              </div>
              <div className="d-flex gap align-items-center">
                <div>
                  <h6>Cameras</h6>
                  <p>10 Items</p>
                </div>
                <img src="/images/camera.jpg" alt="camera" />
              </div>
              <div className="d-flex gap align-items-center">
                <div>
                  <h6>Smart Tv</h6>
                  <p>10 Items</p>
                </div>
                <img src="/images/tv.jpg" alt="camera" />
              </div>
              <div className="d-flex gap align-items-center">
                <div>
                  <h6>Smart Watches</h6>
                  <p>10 Items</p>
                </div>
                <img src="/images/headphone.jpg" alt="camera" />
              </div>
              <div className="d-flex gap align-items-center">
                <div>
                  <h6>Music & Gaming</h6>
                  <p>10 Items</p>
                </div>
                <img src="/images/camera.jpg" alt="camera" />
              </div>
              <div className="d-flex gap align-items-center">
                <div>
                  <h6>Cameras</h6>
                  <p>10 Items</p>
                </div>
                <img src="/images/camera.jpg" alt="camera" />
              </div>
              <div className="d-flex gap align-items-center">
                <div>
                  <h6>Smart Tv</h6>
                  <p>10 Items</p>
                </div>
                <img src="/images/tv.jpg" alt="camera" />
              </div>
              <div className="d-flex gap align-items-center">
                <div>
                  <h6>Smart Watches</h6>
                  <p>10 Items</p>
                </div>
                <img src="/images/headphone.jpg" alt="camera" />
              </div>
            </div>
          </div>
        </div>
      </Container> */}
      {(isLoading || featuredProducts.length > 0) && (
      <Container class1="featured-wrapper py-5 home-wrapper-2">
        <div className="row">
          <div className="col-12">
            <h3 className="section-heading">Featured Collection</h3>
          </div>
        </div>
        <div className="row stagger">
          {isLoading && !productState?.length ? (
            <div className="col-12">
              <ProductGridSkeleton count={4} className="product-grid cols-3" />
            </div>
          ) : (
            <ProductCard data={featuredProducts} />
          )}
        </div>
      </Container>
      )}

      <Container class1="famous-wrapper py-5 home-wrapper-2">
        <div className="row">
          <div className="col-6 col-lg-3 mb-3">
            <div className="famous-card position-relative">
              <img
                src="/images/famous-1.webp"
                className="img-fluid"
                alt="famous"
              />
              <div className="famous-content position-absolute">
                <h5>Big Screen</h5>
                <h6>Smart Watch Series 7</h6>
                <p>From Rs. 399</p>
              </div>
            </div>
          </div>
          <div className="col-6 col-lg-3 mb-3">
            <div className="famous-card position-relative">
              <img
                src="/images/famous-2.webp"
                className="img-fluid"
                alt="famous"
              />
              <div className="famous-content position-absolute">
                <h5 className="text-dark">Studio Display</h5>
                <h6 className="text-dark">600 nits of brightness.</h6>
                <p className="text-dark">27-inch 5K Retina display</p>
              </div>
            </div>
          </div>
          <div className="col-6 col-lg-3 mb-3">
            <div className="famous-card position-relative">
              <img
                src="/images/famous-3.webp"
                className="img-fluid"
                alt="famous"
              />
              <div className="famous-content position-absolute">
                <h5 className="text-dark">smartphones</h5>
                <h6 className="text-dark">Iphone 14 Pro.</h6>
                <p className="text-dark">Now in Green. From Rs. 61,000.00</p>
              </div>
            </div>
          </div>
          <div className="col-6 col-lg-3 mb-3">
            <div className="famous-card position-relative">
              <img
                src="/images/famous-3.webp"
                className="img-fluid"
                alt="famous"
              />
              <div className="famous-content position-absolute">
                <h5 className="text-dark">home speakers</h5>
                <h6 className="text-dark">Room-filling sound.</h6>
                <p className="text-dark">From Rs. 699</p>
              </div>
            </div>
          </div>
        </div>
      </Container>

      <Container class1="special-wrapper py-5 home-wrapper-2">
        <div className="row">
          <div className="col-12">
            <h3 className="section-heading">Special Products</h3>
          </div>
        </div>
        <div className="row stagger">
          {specialProducts.map((item) => (
            <SpecialProduct
              key={item?._id}
              id={item?._id}
              title={item?.title}
              brand={item?.brand}
              totalrating={item?.totalrating ?? 0}
              price={item?.price}
              img={getProductImage(item)}
              sold={item?.sold}
              quantity={item?.quantity}
            />
          ))}
        </div>
      </Container>
      <Container class1="popular-wrapper py-5 home-wrapper-2">
        <div className="row">
          <div className="col-12">
            <h3 className="section-heading">Our Popular Products</h3>
          </div>
        </div>
        <div className="row stagger">
          {isLoading && !productState?.length ? (
            <div className="col-12">
              <ProductGridSkeleton count={4} className="product-grid cols-3" />
            </div>
          ) : (
            <ProductCard data={popularProducts} />
          )}
        </div>
      </Container>
      <Container class1="marque-wrapper home-wrapper-2 py-5">
        <div className="row">
          <div className="col-12">
            <div className="marquee-inner-wrapper card-wrapper">
              <Marquee className="d-flex">
                <div className="mx-4 w-25">
                  <img src="/images/brand-01.png" alt="brand" />
                </div>
                <div className="mx-4 w-25">
                  <img src="/images/brand-02.png" alt="brand" />
                </div>
                <div className="mx-4 w-25">
                  <img src="/images/brand-03.png" alt="brand" />
                </div>
                <div className="mx-4 w-25">
                  <img src="/images/brand-04.png" alt="brand" />
                </div>
                <div className="mx-4 w-25">
                  <img src="/images/brand-05.png" alt="brand" />
                </div>
                <div className="mx-4 w-25">
                  <img src="/images/brand-06.png" alt="brand" />
                </div>
                <div className="mx-4 w-25">
                  <img src="/images/brand-07.png" alt="brand" />
                </div>
                <div className="mx-4 w-25">
                  <img src="/images/brand-08.png" alt="brand" />
                </div>
              </Marquee>
            </div>
          </div>
        </div>
      </Container>

      <Container class1="blog-wrapper py-5 home-wrapper-2">
        <div className="row">
          <div className="col-12">
            <h3 className="section-heading">Our Latest Blogs</h3>
          </div>
        </div>
        <div className="row">
          {(blogState || []).slice(0, 4).map((item, index) => (
            <div className="col-12 col-md-6 col-lg-3 mb-4" key={item?._id || index}>
              <BlogCard
                id={item?._id}
                title={item?.title}
                description={item?.description}
                image={getBlogImage(item)}
                date={moment(item?.createdAt).format("MMMM Do YYYY")}
              />
            </div>
          ))}
        </div>
      </Container>
    </>
  );
};

export default Home;
