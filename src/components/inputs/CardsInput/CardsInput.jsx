import React, {useState} from 'react';
import is from '@/services/InputService';
import {IconContext} from 'react-icons';
import * as Icons from 'react-icons/md';

import './CardsInput.css';

const INPUT_STRING = '[INPUT]';

const CardsInput = ({payload}) => {
    const {cards = [], format, header} = payload || {};
    const [currentIndex, setCurrentIndex] = useState(0);

    const formatAndSend = (input) => {
        is.complete('cards', {
            selection: input,
            message: format.replace(INPUT_STRING, input),
        });
    };

    const handlePrev = () => {
        if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
    };

    const handleNext = () => {
        if (currentIndex < cards.length - 1) setCurrentIndex(currentIndex + 1);
    };

    const currentCard = cards[currentIndex];

    return (
        <div className="CardsInput">
            {/* Pagination */}
            <div className="CardsInput-pagination">
                <button
                    className="CardsInput-pg-btn theme-secondary"
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                >
                    Prev
                </button>
                <button
                    className="CardsInput-pg-btn theme-secondary"
                    onClick={handleNext}
                    disabled={currentIndex === cards.length - 1}
                >
                    Next
                </button>
            </div>

            {/* Header */}
            {header?.image && <img src={header.image} alt="Header" className="CardsInput-header-image"/>}
            {header?.label && <h3 className="CardsInput-header">{header.label}</h3>}

            {/* Single Card Display */}
            {currentCard && (
                <>
                    <div className="CardsInput-card">
                        {currentCard.picture && (
                            <img src={currentCard.picture} alt="Card" className="CardsInput-card-image"/>
                        )}
                        <h3 className="CardsInput-card-title">{currentCard.content?.title}</h3>
                        <p className="CardsInput-card-description">{currentCard.content?.description}</p>
                    </div>

                    {/* Options */}
                    <div className="CardsInput-options">
                        {currentCard.options?.map((option, idx) => {
                            const IconComponent = option.icon ? Icons[option.icon] : null;
                            return (
                                <button
                                    key={idx}
                                    className={`CardsInput-option theme-${option.bg}`}
                                    style={{backgroundColor: option.bg}}
                                    onClick={() => formatAndSend(option.value)}
                                >
                                    {IconComponent ? (
                                        <IconContext.Provider
                                            value={{size: '1.5em', style: {verticalAlign: 'middle', marginRight: '8px'}}}
                                        >
                                            <IconComponent/>
                                        </IconContext.Provider>
                                    ) : (
                                        option.alt && <img src={option.alt} alt="Option" className="choice-icon"/>
                                    )}
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
};

export default CardsInput;
