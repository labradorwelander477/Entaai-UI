import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {useSelector} from 'react-redux';
import {Box} from "@mui/material";

import ChociesInput from './inputs/ChociesInput.js';
import BasicInput from './inputs/BasicInput.js';
import CardsInput from './inputs/CardsInput.js';

import './ChatPanel.css';

export default function ChatPanel() {
    const {history, input: {type, payload}} = useSelector((state) => state.chat);
    const endRef = useRef(null);
    const panelRef = useRef(null);
    const imageRegex = useMemo(() => /https?:\/\/[^\s)"]+\.(?:png|jpe?g|gif|webp)/gi, []);

    useLayoutEffect(() => {
        const panel = panelRef.current;
        const scroll = () => {
            if (panel) {
                panel.scrollTop = panel.scrollHeight;
            }
            endRef.current?.scrollIntoView({behavior: "auto", block: "end"});
        };
        const frame = requestAnimationFrame(scroll);
        const timer = setTimeout(scroll, 0);
        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(timer);
        };
    }, [history]);

    const ChatInput = {
        choices: ChociesInput,
        basic: BasicInput,
        cards: CardsInput,
    }[type] ?? BasicInput;

    const renderMessage = (msg, idx) => {
        const text = msg.message || "";
        const matches = Array.from(new Set(text.match(imageRegex) || []));
        const cleanText = text.replace(imageRegex, "").replace(/Image generated:|Images generated:/gi, "").trim();

        if (!matches.length) {
            return (
                <div key={idx} className={"ChatPanel-item ChatPanel-message " + (msg.from === "user" ? "user" : "bot")}>
                    <p>{text}</p>
                </div>
            );
        }

        return (
            <div key={idx} className={"ChatPanel-item ChatPanel-message " + (msg.from === "user" ? "user" : "bot")}>
                {cleanText ? <p>{cleanText}</p> : null}
                <div className="ChatPanel-images">
                    {matches.map((url, imageIdx) => (
                        <img key={`${idx}-${imageIdx}`} src={url} alt="generated" loading="lazy"/>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <Box
            ref={panelRef}
            className="ChatPanel"
            sx={{
                height: '100%',
                borderRadius: 4,
            }}
        >
            {history?.filter(m => m.message?.trim()).map((msg, idx) => renderMessage(msg, idx))}
            <div ref={endRef}/>
            <ChatInput payload={payload}/>
        </Box>
    )
};
