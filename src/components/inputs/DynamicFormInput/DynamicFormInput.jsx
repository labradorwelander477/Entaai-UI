import React, {useState} from 'react';
import is from '@/services/InputService';
import {IconContext} from 'react-icons';
import * as Icons from 'react-icons/md';

import './DynamicFormInput.css';

const DynamicFormInput = ({payload}) => {
    const {title, sections = [], action} = payload || {};
    const [openSection, setOpenSection] = useState(0);
    const [formData, setFormData] = useState(
        sections.reduce((acc, section) => {
            if (section.inputs) {
                section.inputs.forEach(input => {
                    acc[input.name] = input.value || '';
                });
            } else {
                acc[section.name] = section.value || '';
            }
            return acc;
        }, {})
    );

    const toggleSection = (index) => {
        setOpenSection(openSection === index ? null : index);
    };

    const handleChange = (e, name) => {
        setFormData({...formData, [name]: e.target.value});
    };

    const handleCounterChange = (name, value) => {
        setFormData({...formData, [name]: value});
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        is.complete('form.dynamic', {formData});
    };

    return (
        <div className="DynamicFormInput">
            {title && <h2 className="DynamicFormInput-title">{title}</h2>}

            <div className="DynamicFormInput-accordion">
                {sections.map((section, index) => {
                    if (section.type) {
                        return (
                            <div key={index} className="DynamicFormInput-field">
                                <label htmlFor={section.name} className="DynamicFormInput-label">
                                    {section.tooltip || section.placeholder}
                                </label>
                                {section.type === 'textarea' ? (
                                    <textarea
                                        id={section.name}
                                        name={section.name}
                                        placeholder={section.placeholder}
                                        required={section.required}
                                        disabled={section.disabled}
                                        value={formData[section.name]}
                                        onChange={(e) => handleChange(e, section.name)}
                                        className="DynamicFormInput-input theme-secondary"
                                    />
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
                                        className="DynamicFormInput-input theme-secondary"
                                    />
                                )}
                            </div>
                        );
                    }

                    const IconComponent = section.icon ? Icons[section.icon] : null;

                    return (
                        <div key={index} className="DynamicFormInput-section">
                            <button className="DynamicFormInput-header" onClick={() => toggleSection(index)}>
                                {IconComponent ? (
                                    <IconContext.Provider value={{size: '1.5em', className: 'DynamicFormInput-icon'}}>
                                        {React.createElement(IconComponent)}
                                    </IconContext.Provider>
                                ) : (
                                    section.alt && <img src={section.alt} alt="icon" className="DynamicFormInput-icon-img"/>
                                )}
                                {section.label}
                            </button>

                            <div className={`DynamicFormInput-content ${openSection === index ? 'open' : ''}`}>
                                {section.inputs.map((input, idx) => (
                                    <div key={idx} className="DynamicFormInput-field">
                                        {input.type === 'counter' ? (
                                            <div className="DynamicFormInput-counter-row">
                                                <label htmlFor={input.name} className="DynamicFormInput-label">
                                                    {input.label}
                                                </label>
                                                <div className="DynamicFormInput-counter">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCounterChange(input.name, Math.max(input.min, formData[input.name] - 1))}
                                                        disabled={formData[input.name] <= input.min}
                                                    >
                                                        -
                                                    </button>
                                                    <span>{formData[input.name]}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCounterChange(input.name, Math.min(input.max, formData[input.name] + 1))}
                                                        disabled={formData[input.name] >= input.max}
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="DynamicFormInput-field">
                                                <label htmlFor={input.name} className="DynamicFormInput-label">
                                                    {input.label}
                                                </label>
                                                <input
                                                    id={input.name}
                                                    type={input.type}
                                                    name={input.name}
                                                    value={formData[input.name]}
                                                    onChange={(e) => handleChange(e, input.name)}
                                                    className="DynamicFormInput-input theme-secondary"
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>

            <button
                type="submit"
                className={`BasicFormInput-submit theme-${action?.bg}`}
                style={{backgroundColor: action?.bg}}
                onClick={handleSubmit}
            >
                {action?.icon && (
                    <IconContext.Provider value={{size: '1.5em', style: {verticalAlign: 'middle', marginRight: '8px'}}}>
                        {React.createElement(Icons[action.icon])}
                    </IconContext.Provider>
                )}
                {action?.label || "Submit"}
            </button>
        </div>
    );
};

export default DynamicFormInput;
