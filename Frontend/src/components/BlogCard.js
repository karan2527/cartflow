import React from "react";
import { Link } from "react-router-dom";
import { toPlainText } from "../utils/sanitizeHtml";
import { BLOG_PLACEHOLDER } from "../utils/productImage";

const BlogCard = (props) => {
  const { id, title, description, image, date } = props;
  return (
    <div className="blog-card">
      <div className="card-image">
        <img
          src={image || BLOG_PLACEHOLDER}
          className="img-fluid w-100"
          alt="blog"
        />
      </div>
      <div className="blog-content">
        <p className="date">{date}</p>
        <h5 className="title">{title}</h5>
        {/* Plain-text preview: no HTML is injected, so nothing in it can run. */}
        <p className="desc">{toPlainText(description).substring(0, 70) + "..."}</p>
        <Link to={"/blog/" + id} className="button">
          Read More
        </Link>
      </div>
    </div>
  );
};

export default BlogCard;
