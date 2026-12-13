import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import BreadCrumb from "../components/BreadCrumb";
import { HiOutlineArrowLeft } from "react-icons/hi";
import Meta from "../components/Meta";
import Container from "../components/Container";
import { useDispatch, useSelector } from "react-redux";
import { getABlog } from "../features/blogs/blogSlice";
import { toSafeHtml } from "../utils/sanitizeHtml";
import { getBlogImage } from "../utils/productImage";

const SingleBlog = () => {
  const blogState = useSelector((state) => state?.blog?.singleblog);
  const location = useLocation();
  const getBlogId = location.pathname.split("/")[2];

  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(getABlog(getBlogId));
  }, [dispatch, getBlogId]);
  return (
    <>
      <Meta title={blogState?.title} />
      <BreadCrumb title={blogState?.title} />
      <Container class1="blog-wrapper home-wrapper-2 py-5">
        <div className="row">
          <div className="col-12 col-lg-10 col-xl-8 mx-auto">
            <article className="single-blog-card">
              <Link to="/blogs" className="d-flex align-items-center gap-10">
                <HiOutlineArrowLeft className="fs-4" /> Go back to Blogs
              </Link>
              <h3 className="title">{blogState?.title} </h3>
              <img src={getBlogImage(blogState)} className="img-fluid w-100 my-4" alt="" />
              <p
                dangerouslySetInnerHTML={{ __html: toSafeHtml(blogState?.description) }}
              ></p>
            </article>
          </div>
        </div>
      </Container>
    </>
  );
};

export default SingleBlog;
