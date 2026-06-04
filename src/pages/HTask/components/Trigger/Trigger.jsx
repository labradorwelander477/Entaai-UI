import React from 'react';
import {useSelector} from 'react-redux';
import {AiOutlineClose} from "react-icons/ai";
import './Trigger.css';

const Trigger = () => {
    const {images, trigger} = useSelector((state) => state.assistant);
    const assistantImage = images.png || '/assets/images/person.svg';

    return (
        <div className="embed-trigger">
            {trigger.active ? (
                <AiOutlineClose size={50} className="close-icon"/>
            ) : (
                <img src={assistantImage} alt="Assistant" className="embed-trigger-image" draggable="false"/>
            )}
        </div>
    );
};

export default Trigger;
