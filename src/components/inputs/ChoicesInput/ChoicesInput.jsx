import React from 'react';
import is from '@/services/InputService';
import {IconContext} from 'react-icons';
import * as Icons from 'react-icons/md';

import './ChoicesInput.css';

const INPUT_STRING = '[INPUT]';

const ChoicesInput = ({payload}) => {
    const {choices = [], format, header} = payload || {};

    const formatAndSend = (input) => {
        is.complete('choices', {
            selection: input,
            message: format.replace(INPUT_STRING, input),
        });
    };

    // Render
    return (
        <div className="ChoicesInput-buttons">
            {header?.image && <img src={header.image} alt="Header" className="ChoicesInput-header-image"/>}
            {header?.label && <h3 className="ChoicesInput-header">{header.label}</h3>}
            {choices.map((choice, index) => {
                const IconComponent = choice.icon ? Icons[choice.icon] : null;

                return (
                    <button
                        key={index}
                        className={`ChoicesInput-option theme-${choice.bg}`}
                        onClick={() => formatAndSend(choice.value)}
                        style={{backgroundColor: choice.bg}}
                    >
                        {IconComponent ? (
                            <IconContext.Provider value={{size: '1.5em', style: {verticalAlign: 'middle', marginRight: '8px'}}}>
                                <IconComponent/>
                            </IconContext.Provider>
                        ) : (
                            choice.alt ? <img src={choice.alt} alt="icon" className="choice-icon"/> : null
                        )}
                        {choice.label}
                    </button>
                );
            })}
        </div>
    );
};

export default ChoicesInput;
