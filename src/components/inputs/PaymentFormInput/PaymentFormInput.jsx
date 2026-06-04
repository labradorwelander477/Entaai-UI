import React, {useState} from 'react';
import {IconContext} from 'react-icons';
import * as Icons from 'react-icons/md';
import './PaymentFormInput.css';

const PaymentFormInput = () => {
    // Hardcoded form fields
    const [formData, setFormData] = useState({
        fullName: '',
        cardNumber: '',
        expiry: '',
        csv: '',
    });

    const handleChange = (e) => {
        const {name, value} = e.target;
        setFormData((prev) => ({...prev, [name]: value}));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Perform your form submission logic here
    };

    return (
        <div className="BasicFormInput">
            {/* Hardcoded title & lead text */}
            <h2 className="BasicFormInput-title text-primary">Payment info</h2>
            {/* Hardcoded image (use your own image source) */}
            <img
                src="/assets/images/card.png"
                alt="Payment Card Preview"
                className="BasicFormInput-image"
            />
            <form onSubmit={handleSubmit}>
                {/* Full Name */}
                <div className="BasicFormInput-field">
                    <label htmlFor="fullName" className="BasicFormInput-label">
                        Full Name
                    </label>
                    <input
                        id="fullName"
                        name="fullName"
                        type="text"
                        placeholder="John Doe"
                        required
                        value={formData.fullName}
                        onChange={handleChange}
                        className="BasicFormInput-input theme-secondary"
                    />
                </div>

                {/* Card Number */}
                <div className="BasicFormInput-field">
                    <label htmlFor="cardNumber" className="BasicFormInput-label">
                        Card Number
                    </label>
                    <input
                        id="cardNumber"
                        name="cardNumber"
                        type="text"
                        placeholder="1234 5678 9012 3456"
                        required
                        value={formData.cardNumber}
                        onChange={handleChange}
                        className="BasicFormInput-input theme-secondary"
                    />
                </div>

                {/* Expiry and CSV in the same row */}
                <div className="BasicFormInput-row">
                    {/* Expiry */}
                    <div className="BasicFormInput-field">
                        <label htmlFor="expiry" className="BasicFormInput-label">
                            Expiry (MM/YY)
                        </label>
                        <input
                            id="expiry"
                            name="expiry"
                            type="text"
                            placeholder="MM/YY"
                            required
                            value={formData.expiry}
                            onChange={handleChange}
                            className="BasicFormInput-input theme-secondary"
                        />
                    </div>

                    {/* CSV */}
                    <div className="BasicFormInput-field">
                        <label htmlFor="csv" className="BasicFormInput-label">
                            CSV
                        </label>
                        <input
                            id="csv"
                            name="csv"
                            type="text"
                            placeholder="123"
                            required
                            value={formData.csv}
                            onChange={handleChange}
                            className="BasicFormInput-input theme-secondary"
                        />
                    </div>
                </div>

                {/* Submit button */}
                <button
                    type="submit"
                    className="BasicFormInput-submit theme-primary"
                    style={{backgroundColor: '#17265b'}}
                >
                    <IconContext.Provider
                        value={{size: '1.5em', style: {verticalAlign: 'middle', marginRight: '8px'}}}
                    >
                        <Icons.MdLock/>
                    </IconContext.Provider>
                    Pay Now
                </button>
            </form>
        </div>
    );
};

export default PaymentFormInput;
