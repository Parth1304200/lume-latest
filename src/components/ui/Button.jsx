import React from 'react';
import './Button.css';

const Button = ({ children, variant = "primary", onClick, className = "", type = "button", icon: Icon }) => {
    return (
        <button
            type={type}
            className={`btn btn-${variant} ${className}`}
            onClick={onClick}
        >
            {Icon && <Icon size={18} className="btn-icon" />}
            {children}
        </button>
    );
};

export default Button;
