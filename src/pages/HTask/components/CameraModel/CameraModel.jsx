// src/components/CameraModel/CameraModel.jsx
import React, {useEffect, useRef} from 'react';
import {Dialog, DialogContent, DialogActions, Button, Slide} from '@mui/material';

const Transition = React.forwardRef(function Transition(props, ref) {
    return <Slide direction="up" ref={ref} {...props} />;
});

const CameraModel = ({visible, onCapture, onClose}) => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    useEffect(() => {
        let stream;
        if (visible) {
            navigator.mediaDevices.getUserMedia({video: true})
                .then(mediaStream => {
                    stream = mediaStream;
                    videoRef.current.srcObject = mediaStream;
                    videoRef.current.play();
                })
                .catch(err => console.error('Camera error:', err));
        }
        return () => {
            if (stream) stream.getTracks().forEach(t => t.stop());
        };
    }, [visible]);

    if (!visible) return null;

    const captureImage = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        onCapture(canvas.toDataURL('image/png'));
    };

    return (
        <Dialog
            open={visible}
            onClose={onClose}
            TransitionComponent={Transition}
            keepMounted
            PaperProps={{sx: {borderRadius: 2, overflow: 'hidden'}}}
        >
            <DialogActions sx={{justifyContent: 'flex-end'}}>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
            <DialogContent sx={{p: 0, bgcolor: 'black', display: 'flex', justifyContent: 'center'}}>
                <video
                    ref={videoRef}
                    style={{width: 360, height: 360, objectFit: 'cover'}}
                />
                <canvas ref={canvasRef} style={{display: 'none'}}/>
            </DialogContent>
            <DialogActions sx={{justifyContent: 'center', pb: 2}}>
                <Button variant="contained" onClick={captureImage}>
                    Capture
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default CameraModel;
