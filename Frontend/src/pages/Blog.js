import React, { useEffect, useMemo, useState } from "react";
import BreadCrumb from "../components/BreadCrumb";
import Meta from "../components/Meta";
import BlogCard from "../components/BlogCard";
import Container from "../components/Container";
import EmptyState from "../components/EmptyState";
import { LinesSkeleton } from "../components/Skeleton";
import { useDispatch, useSelector } from "react-redux";
import { getAllBlogs } from "../features/blogs/blogSlice";
import moment from "moment";
import { BsJournalText } from "react-icons/bs";
import { getBlogImage } from "../utils/productImage";

const Blog = () => {
  const blogState = useSelector((state) => state?.blog?.blog);
  const isLoading = useSelector((state) => state?.blog?.isLoading);
  const dispatch = useDispatch();
  const [category, setCategory] = useState("");

  useEffect(() => {
    dispatch(getAllBlogs());
  }, [dispatch]);

  // The category list comes from the posts themselves (it used to be a
  // hard-coded list that did nothing when clicked).
  const blogs = useMemo(() => (Array.isArray(blogState) ? blogState : []), [blogState]);
  const categories = useMemo(() => [...new Set(blogs.map((b) => b.category).filter(Boolean))], [blogs]);
  const shown = category ? blogs.filter((b) => b.category === category) : blogs;

  return (
    <>
      <Meta title={"Blogs"} />
      <BreadCrumb title="Blogs" />
      <Container class1="blog-wrapper home-wrapper-2 py-5">
        <div className="row">
          <div className="col-12 col-lg-3">
            <div className="filter-card mb-3">
              <h3 className="filter-title">Categories</h3>
              <ul className="ps-0">
                <li className={!category ? "fw-bold" : ""} onClick={() => setCategory("")}>
                  All posts
                </li>
                {categories.map((item) => (
                  <li key={item} className={category === item ? "fw-bold" : ""} onClick={() => setCategory(item)}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="col-12 col-lg-9">
            {isLoading && !blogs.length ? (
              <div className="row">
                {[0, 1].map((i) => (
                  <div className="col-12 col-md-6 mb-4" key={i}>
                    <div className="blog-card p-3">
                      <span className="skeleton mb-3" style={{ aspectRatio: "16 / 10", width: "100%" }} />
                      <LinesSkeleton lines={3} />
                    </div>
                  </div>
                ))}
              </div>
            ) : shown.length ? (
              <div className="row stagger" key={category}>
                {shown.map((item) => (
                  <div className="col-12 col-md-6 mb-4" key={item?._id}>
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
            ) : (
              <EmptyState icon={<BsJournalText />} title="No posts yet" text="Check back soon for news and buying guides." actionLabel="Browse the store" actionTo="/product" />
            )}
          </div>
        </div>
      </Container>
    </>
  );
};

export default Blog;
