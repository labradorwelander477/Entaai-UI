import HTask from "../pages/HTask/HTask";

const guest_routes = {
    "/": HTask,
    "/kiosk": () => <HTask trigger={false}/>,
    "/voice-only": () => <HTask voiceOnly={true} trigger={false} chat={true}/>,
};

export default guest_routes;
