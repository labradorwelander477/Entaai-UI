import React from "react";
import HTask from "@/pages/HTask/HTask";
import ESRouter from "@/core/util/components/ESRouter/ESRouter";
import routes from "@/routes";
import config from '@/config';

const App = () => config.mode === 'Embed' ? <HTask/> : <ESRouter routes={routes}/>;

export default App;
