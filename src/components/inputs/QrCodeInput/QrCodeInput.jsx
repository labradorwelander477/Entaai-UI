import React from 'react';
import './QrCodeInput.css';

const QrCodeInput = ({payload}) => {
    const {qr: qr_code_image} = payload;
    const bookingCode = 'XDF-34F-EW4';


    const copyBookingCode = () => {
        navigator.clipboard.writeText(bookingCode)
            .then(() => {
                // Optionally notify the user that the code was copied
            })
            .catch(err => {
                console.error('Failed to copy!', err);
            });
    };

    return (
        <div className="BasicFormInput">
            {/* Title */}
            <h2 className="BasicFormInput-title text-primary">Scan QR Code</h2>

            {/* QR Code Image with click event */}
            <div className='bg-qr'>

                <img
                    src={qr_code_image} // Replace with your actual QR code image path
                    alt="QR Code"
                    className="BasicFormInput-image"
                    style={{cursor: 'pointer'}} // indicates it's clickable
                />

            </div>
            {/* Booking Code Text */}
            <p className="BasicFormInput-lead text-primary">Use Booking Code:</p>
            <div onClick={copyBookingCode} className='qr-code'>
                <p className="BasicFormInput-lead text-primary">{bookingCode}</p>
            </div>

            {/* Next Button */}
            <button
                type="button"
                className="BasicFormInput-submit theme-primary"
                style={{backgroundColor: '#17265b'}}
            >
                Next
            </button>
        </div>
    );
};

export default QrCodeInput;
