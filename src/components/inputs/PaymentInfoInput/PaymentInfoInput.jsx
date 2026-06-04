import React, {useState} from 'react';
import './PaymentInfoInput.css';


const PaymentInfoInput = () => {
    const [cardNumber, setCardNumber] = useState('');

    const handleCardNumberChange = (e) => {
        let input = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        let formatted = input.match(/.{1,4}/g)?.join(' ') || '';
        setCardNumber(formatted);
    };

    return (
        <div className="payment-info-container">
            <h1 className="title">Payment Info</h1>
            <div className='bg-box'>

                <h2 className="checkout-text">Checkout 💳</h2>

                {/* Image Container */}
                <div className="image-container">
                    <div className="card-box">
                        <img src="/assets/images/cards.png" alt="Cards" className="cards-image"/>
                    </div>
                    <div className="machine-box">
                        <img src="/assets/images/cardmachine.png" alt="Card Machine" className="card-machine-image"/>
                    </div>
                </div>

                {/* Payment Form */}
                <div className="payment-container">
                    <label className="label" htmlFor="cardNumber">Card Number</label>
                    <div className="number-box">
                        <input
                            id="cardNumber"
                            type="text"
                            className="input-number"
                            placeholder="5261 4141 0151 8472"
                            value={cardNumber}
                            onChange={handleCardNumberChange}
                            maxLength={19} // 16 digits + 3 spaces
                        />
                        <div className="card-icon">
                            <img src="/assets/icons/master.png" alt="MasterCard Icon" className="master-icon"/>
                        </div>
                    </div>

                    <label className="label" htmlFor="cardholderName">Cardholder Name</label>
                    <input
                        id="cardholderName"
                        type="text"
                        className="input"
                        placeholder="Mohamed"
                    />

                    <div className="row-container">
                        <div className="half-width">
                            <label className="label" htmlFor="expiryDate">Expiry Date</label>
                            <input
                                id="expiryDate"
                                type="text"
                                className="input"
                                placeholder="06 / 2024"
                            />
                        </div>
                        <div className="half-width">
                            <label className="label" htmlFor="cvv">CVV / CVC</label>
                            <input
                                id="cvv"
                                type="password"
                                className="input"
                                placeholder="915"
                            />
                        </div>
                    </div>

                    <button className="pay-button">
                        <img src="/assets/icons/lock.png" alt="Lock Icon" className="lock-icon"/>
                        <span className="pay-button-text">Pay for the Order</span>
                    </button>
                </div>

            </div>
        </div>
    );
};

export default PaymentInfoInput;
