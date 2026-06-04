import React from 'react';
import {Box} from "@mui/material";
import {useSelector} from "react-redux";

import ChoicesInput from '@/components/inputs/ChoicesInput/ChoicesInput';
import CardsInput from '@/components/inputs/CardsInput/CardsInput';
import BasicFormInput from '@/components/inputs/BasicFormInput/BasicFormInput';
import PaymentFormInput from '@/components/inputs/PaymentFormInput/PaymentFormInput';
import QrCodeInput from '@/components/inputs/QrCodeInput/QrCodeInput';
import DynamicFormInput from '@/components/inputs/DynamicFormInput/DynamicFormInput';
import CheckboxesFormInput from '@/components/inputs/CheckboxesFormInput/CheckboxesFormInput';
import PaymentInfoInput from '@/components/inputs/PaymentInfoInput/PaymentInfoInput';
import ReservationCopyInput from '@/components/inputs/ReservationCopyInput/ReservationCopyInput';


import './InputPanel.css';

export default function InputPanel() {
    const {type, payload} = useSelector((state) => state.input);

    const Input = {
        'choices': ChoicesInput,
        'cards': CardsInput,
        'form.basic': BasicFormInput,
        'form.payment': PaymentFormInput,
        'qr': QrCodeInput,
        'form.accordion': DynamicFormInput,
        'form.dynamic': DynamicFormInput,
        'form.check_boxes': CheckboxesFormInput,
        'form.payment2': PaymentInfoInput,
        'form.copy': ReservationCopyInput,

    }[type];

    return (
        <Box
            className="InputPanel"
            sx={{
                width: '100%',
                height: '100%',
                overflowY: 'auto',
            }}
        >
            {Input && <Input payload={payload}/>}
        </Box>
    );
};
