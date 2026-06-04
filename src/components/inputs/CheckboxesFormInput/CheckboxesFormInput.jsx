import React, {useState} from 'react';
import './CheckboxesFormInput.css';

const CheckboxesFormInput = () => {
    // State for the room number (example: 5)
    const [roomNumber] = useState(5);

    // State for the service checkboxes
    const [services, setServices] = useState({
        service1: false,
        service2: false,
        service3: false,
        service4: false,
    });

    // Handle checkbox toggles
    const handleCheckboxChange = (e) => {
        const {name, checked} = e.target;
        setServices((prevState) => ({
            ...prevState,
            [name]: checked,
        }));
    };

    // Handle form submission
    const handleSubmit = (e) => {
        e.preventDefault();
        const formData = {
            roomNumber,
            services,
        };
        // Send data to an API or handle it as needed
    };

    return (
        <form className="form-check-boxes" onSubmit={handleSubmit}>
            {/* Room Number Display */}
            <div className="form-check-boxes__row">
                <label className="form-check-boxes__label">Room number</label>
                {/* Styled box showing the room number */}
                <div className="form-check-boxes__roomNumberBox">
                    <h4 style={{margin: 0}}>{roomNumber}</h4>
                </div>
            </div>

            {/* Services with checkboxes */}
            <div className="form-check-boxes__services">
                <div className="form-check-boxes__service">
                    <img
                        src="/assets/icons/Hlogo.png"
                        alt="H logo"
                        className="form-check-boxes__icon"
                    />
                    <label htmlFor="service1" className="form-check-boxes__service-label">
                        Service 1
                    </label>
                    <input
                        id="service1"
                        name="service1"
                        type="checkbox"
                        checked={services.service1}
                        onChange={handleCheckboxChange}
                    />
                </div>

                <div className="form-check-boxes__service">
                    <img
                        src="/assets/icons/Hlogo.png"
                        alt="H logo"
                        className="form-check-boxes__icon"
                    />
                    <label htmlFor="service2" className="form-check-boxes__service-label">
                        Service 2
                    </label>
                    <input
                        id="service2"
                        name="service2"
                        type="checkbox"
                        checked={services.service2}
                        onChange={handleCheckboxChange}
                    />
                </div>

                <div className="form-check-boxes__service">
                    <img
                        src="/assets/icons/Hlogo.png"
                        alt="H logo"
                        className="form-check-boxes__icon"
                    />
                    <label htmlFor="service3" className="form-check-boxes__service-label">
                        Service 3
                    </label>
                    <input
                        id="service3"
                        name="service3"
                        type="checkbox"
                        checked={services.service3}
                        onChange={handleCheckboxChange}
                    />
                </div>

                <div className="form-check-boxes__service">
                    <img
                        src="/assets/icons/Hlogo.png"
                        alt="H logo"
                        className="form-check-boxes__icon"
                    />
                    <label htmlFor="service4" className="form-check-boxes__service-label">
                        Service 4
                    </label>
                    <input
                        id="service4"
                        name="service4"
                        type="checkbox"
                        checked={services.service4}
                        onChange={handleCheckboxChange}
                    />
                </div>
            </div>

            {/* Submit Button */}
            <button type="submit" className="form-check-boxes__submit">
                Send order
            </button>
        </form>
    );
};

export default CheckboxesFormInput;
