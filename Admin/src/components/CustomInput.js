import React from "react";

const CustomInput = (props) => {
  const { type, label, i_id, id, i_class, name, val, onChng, onBlr } = props;
  // The label must point at the input's id (it pointed at the label text).
  const inputId = i_id || id || name;
  return (
    <div className="form-floating mt-3">
      <input
        type={type}
        className={`form-control ${i_class || ""}`}
        id={inputId}
        placeholder={label}
        name={name}
        value={val}
        onChange={onChng}
        onBlur={onBlr}
      />
      <label htmlFor={inputId}>{label}</label>
    </div>
  );
};

export default CustomInput;
