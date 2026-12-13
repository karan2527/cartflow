import React from "react";
import { Link } from "react-router-dom";
import { BsLinkedin, BsGithub, BsYoutube, BsInstagram, BsEnvelope, BsTelephone, BsGeoAlt } from "react-icons/bs";

// Quick links go to the store filtered by category (they used to be links
// without a destination).
const QUICK_LINKS = ["Laptop", "Watch", "Speaker", "Camera"];

const Footer = () => {
  return (
    <footer className="site-footer">
      <div className="container-xxl py-5">
        <div className="footer-newsletter d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-15 mb-5">
          <div>
            <h2 className="mb-1">Get deals in your inbox</h2>
            <p className="mb-0">New arrivals and offers, about once a week.</p>
          </div>
          {/* No newsletter API yet, so this form only stops the page reload. */}
          <form className="d-flex gap-10 flex-grow-1" style={{ maxWidth: 480 }} onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="newsletter-email" className="visually-hidden">
              Your email address
            </label>
            <input id="newsletter-email" type="email" className="form-control" placeholder="Your email address" />
            <button type="submit" className="button">
              Subscribe
            </button>
          </form>
        </div>
        <div className="row g-4">
          <div className="col-12 col-md-6 col-lg-4">
            <Link to="/" className="brand-logo mb-3">
              Cart<span>Flow</span>
            </Link>
            <address className="d-flex gap-10 mb-2">
              <BsGeoAlt className="mt-1 flex-shrink-0" aria-hidden="true" />
              <span>
                Hno: Daiict college, Reliance Cross Rd,
                <br />
                Gandhinagar, Gujarat 382007
              </span>
            </address>
            <a href="tel:+918264954234" className="d-flex align-items-center gap-10 mb-2">
              <BsTelephone aria-hidden="true" /> +91 8264954234
            </a>
            <a href="mailto:karanjain252727@gmail.com" className="d-flex align-items-center gap-10">
              <BsEnvelope aria-hidden="true" /> karanjain252727@gmail.com
            </a>
          </div>
          <div className="col-6 col-md-3 col-lg-2">
            <h4>Information</h4>
            <div className="d-flex flex-column gap-10">
              <Link to="/privacy-policy">Privacy Policy</Link>
              <Link to="/refund-policy">Refund Policy</Link>
              <Link to="/shipping-policy">Shipping Policy</Link>
              <Link to="/term-conditions">Terms &amp; Conditions</Link>
            </div>
          </div>
          <div className="col-6 col-md-3 col-lg-2">
            <h4>Account</h4>
            <div className="d-flex flex-column gap-10">
              <Link to="/my-profile">My Profile</Link>
              <Link to="/my-orders">My Orders</Link>
              <Link to="/wishlist">Wishlist</Link>
              <Link to="/contact">Contact</Link>
            </div>
          </div>
          <div className="col-6 col-md-6 col-lg-2">
            <h4>Shop</h4>
            <div className="d-flex flex-column gap-10">
              {QUICK_LINKS.map((category) => (
                <Link key={category} to={`/product?category=${encodeURIComponent(category)}`}>
                  {category}
                </Link>
              ))}
              <Link to="/blogs">Blogs</Link>
            </div>
          </div>
          <div className="col-6 col-md-6 col-lg-2">
            <h4>Follow us</h4>
            <div className="d-flex flex-wrap gap-10">
              <a className="social-link" href="https://www.linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn">
                <BsLinkedin aria-hidden="true" />
              </a>
              <a className="social-link" href="https://www.instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
                <BsInstagram aria-hidden="true" />
              </a>
              <a className="social-link" href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub">
                <BsGithub aria-hidden="true" />
              </a>
              <a className="social-link" href="https://www.youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube">
                <BsYoutube aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
      <div className="footer-bottom py-3">
        <p className="text-center mb-0">&copy; {new Date().getFullYear()} CartFlow. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
