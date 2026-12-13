import React from "react";
import { Link } from "react-router-dom";

// One look for "nothing here yet" and "couldn't load" messages, always with
// a next step (a link or a retry button).
const EmptyState = ({ icon, title, text, actionLabel, actionTo, onAction }) => (
  <div className="empty-state" role="status">
    {icon && (
      <div className="empty-state__icon" aria-hidden="true">
        {icon}
      </div>
    )}
    <h5>{title}</h5>
    {text && <p>{text}</p>}
    {actionLabel && actionTo && (
      <Link to={actionTo} className="button">
        {actionLabel}
      </Link>
    )}
    {actionLabel && onAction && (
      <button type="button" className="button" onClick={onAction}>
        {actionLabel}
      </button>
    )}
  </div>
);

export default EmptyState;
