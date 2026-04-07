import React from 'react';
import './Input.css'; // We can use inline styles or modules, but let's stick to inline/utility classes defined in global or specific css

const Input = ({ label, type = "text", placeholder, value, onChange, className = "" }) => {
  return (
    <div className={`input-group ${className}`}>
      {label && <label className="input-label">{label}</label>}
      <input
        type={type}
        placeholder={placeholder}
        className="input-field"
        value={value}
        onChange={onChange}
      />
    </div>
  );
};

export default Input;
