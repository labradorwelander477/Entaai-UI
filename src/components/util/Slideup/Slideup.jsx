import React, {useRef, useEffect, useState} from "react";
import {gsap} from "gsap";
import "./Slideup.css";

export default function Slideup({
                                    className,
                                    Trigger,
                                    children,
                                    active,
                                    setActive,
                                    onActiveChange,
                                }) {
    const panelRef = useRef(null);
    const [mounted, setMounted] = useState(Boolean(active));

    useEffect(() => {
        if (active) {
            setMounted(true);
        }

        if (active && panelRef.current) {
            gsap.set(panelRef.current, {scale: 0, opacity: 0});
            gsap.to(panelRef.current, {
                scale: 1,
                opacity: 1,
                duration: 0.8,
                ease: "power3.out",
            });
        }
    }, [active]);

    // Open the panel
    const openPanel = () => {
        setMounted(true);
        if (typeof onActiveChange === "function") onActiveChange(true);
        setActive(true);
    };

    // Close the panel with an animation and then update the state.
    const closePanel = () => {
        if (typeof onActiveChange === "function") onActiveChange(false);
        if (panelRef.current) {
            gsap.to(panelRef.current, {
                scale: 0,
                opacity: 0,
                duration: 0.8,
                ease: "power3.in",
                onComplete: () => {
                    setActive(false);
                    setMounted(false);
                },
            });
            return;
        }
        setActive(false);
        setMounted(false);
    };

    // Toggle panel open/close.
    const togglePanel = () => (active ? closePanel() : openPanel());

    return (
        <div className={`Slideup ${active ? "active" : ""} ${className || ""}`}>
            <div className="Slideup-trigger" onClick={togglePanel}>
                <Trigger slideupActive={active} toggleSlideup={togglePanel}/>
            </div>

            <div className="Slideup-panel">
                <div
                    className="Slideup-modal"
                    ref={panelRef}
                    style={{
                        top: 0,
                        left: 0,
                        transformOrigin: "bottom right", // Ensures the animation originates from bottom-right.
                    }}
                >
                    {mounted ? children : null}
                </div>
            </div>
        </div>
    );
}
