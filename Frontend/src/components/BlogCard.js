import React from "react";
import { Link } from "react-router-dom";
import { toPlainText } from "../utils/sanitizeHtml";
import { BLOG_PLACEHOLDER } from "../utils/productImage";

const BlogCard = (props) => {
  const { id, title, description, image, date } = props;
  return (
    <div className="blog-card d-flex flex-column">
      <Link to={"/blog/" + id} className="card-image d-block" tabIndex={-1} aria-hidden="true">
        <img src={image || BLOG_PLACEHOLDER} className="img-fluid w-100" alt="" loading="lazy" />
      </Link>
      <div className="blog-content d-flex flex-column flex-grow-1">
        <p className="date">{date}</p>
        <h5 className="title">{title}</h5>
        {/* Plain-text preview: no HTML is injected, so nothing in it can run. */}
        <p className="desc">{toPlainText(description).substring(0, 70) + "..."}</p>
        <Link to={"/blog/" + id} className="button button-ghost mt-auto align-self-start py-2">
          Read more →
        </Link>
      </div>
    </div>
  );
};

export default BlogCard;
