import React, {useState} from 'react';
import is from '@/services/InputService';
import {IconContext} from 'react-icons';
import * as Icons from 'react-icons/md';

import './BasicFormInput.css';

const BasicFormInput = ({payload}) => {
    const {title, lead, sections = [], image, action = {}} = payload || {};
    const [formData, setFormData] = useState(
        sections.reduce((acc, section) => {
            acc[section.name] = section.value || '';
            return acc;
        }, {})
    );

    const handleChange = (e, name) => {
        setFormData({...formData, [name]: e.target.value});
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        is.complete('form.basic', {formData});
    };

    return (
        <div className="BasicFormInput">
            {image && (
                <img src={image} alt="Form Header" className="BasicFormInput-image"/>
            )}
            {title && <h2 className="BasicFormInput-title text-primary">{title}</h2>}
            {lead && <p className="BasicFormInput-lead text-primary">{lead}</p>}

            <form onSubmit={handleSubmit}>
                {sections.map((section, index) => (
                    <div key={index} className="BasicFormInput-field">
                        <label htmlFor={section.name} className="BasicFormInput-label">
                            {section.tooltip || section.placeholder}
                        </label>

                        {section.type === 'select' ? (
                            <select
                                id={section.name}
                                name={section.name}
                                required={section.required}
                                disabled={section.disabled}
                                value={formData[section.name]}
                                onChange={(e) => handleChange(e, section.name)}
                                className="BasicFormInput-input theme-secondary"
                            >
                                <option value="">{section.placeholder}</option>
                                {section.options?.map((option, idx) => (
                                    <option key={idx} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        ) : (
                            <input
                                id={section.name}
                                type={section.type}
                                name={section.name}
                                placeholder={section.placeholder}
                                required={section.required}
                                disabled={section.disabled}
                                value={formData[section.name]}
                                onChange={(e) => handleChange(e, section.name)}
                                className="BasicFormInput-input theme-secondary"
                            />
                        )}
                    </div>
                ))}
                <button
                    type="submit"
                    className={`BasicFormInput-submit theme-${action?.bg}`}
                    style={{backgroundColor: action?.bg}}
                >
                    {action?.icon && (
                        <IconContext.Provider value={{size: '1.5em', style: {verticalAlign: 'middle', marginRight: '8px'}}}>
                            {React.createElement(Icons[action.icon])}
                        </IconContext.Provider>
                    )}
                    {action?.label || "Submit"}
                </button>
            </form>
        </div>
    );
};

export default BasicFormInput;
