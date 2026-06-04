import React from 'react';
import './ReservationCopyInput.css';

const ReservationCopyInput = () => {
    const title = "Reservation Successful";
    const lead = "Thank you for reservation.";
    const copyLabel = "Reservation number";
    const copyValue = "XDF-34F-EW4";

    const copyReservationNumber = () => {
        navigator.clipboard.writeText(copyValue)
            .then(() => {
            })
            .catch(err => {
                console.error('Failed to copy!', err);
            });
    };

    return (
        <div className="BasicFormInput">
            {/* Title */}
            <h2 className="BasicFormInput-title text-primary">{title}</h2>

            {/* Lead Text */}
            <p className="BasicFormInput-lead text-primary">{lead}</p>

            {/* Copy Section */}
            <div className="BasicFormInput-copy">
                <p className="BasicFormInput-label text-primary">{copyLabel}</p>
                <div onClick={copyReservationNumber} className="copy-value">
                    <p className="BasicFormInput-lead text-primary">{copyValue}</p>
                </div>
            </div>

            {/* Actions */}
            <div className="BasicFormInput-row">
                <button type="button" className="BasicFormInput-submit theme-primary">
                    Checkin
                </button>
                <button type="button" className="BasicFormInput-submit theme-primary">
                    Finish
                </button>
            </div>
        </div>
    );
};

export default ReservationCopyInput;
