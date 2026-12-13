import { Helmet } from "react-helmet";
import React from "react";

const Meta = (props) => {
  return (
    <Helmet>
      <meta charSet="utf-8" />
      <title>{props.title ? `${props.title} | CartFlow` : "CartFlow"}</title>
    </Helmet>
  );
};

export default Meta;
