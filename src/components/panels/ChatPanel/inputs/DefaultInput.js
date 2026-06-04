import React, {useState} from 'react';
import './BasicInput.css';

const DefaultInput = ({sendInput}) => {
    const [inputValue, setInputValue] = useState('');

    const formatAndSend = () => {
        if (!inputValue.trim()) return;
        sendInput(inputValue);
        setInputValue('');
    };

    return (
        <div className="BasicInput-buttons">
            <label className="BasicInput-label"></label>
            <div className="BasicInput-group">
                <input
                    type="text"
                    className="BasicInput-input"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && formatAndSend()}
                />
                <button className="BasicInput-send" onClick={formatAndSend}>
                    Send
                </button>
            </div>
        </div>
    );
};

export default DefaultInput;    
