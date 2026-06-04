import guest_routes from "./guest";

const routes = [
    {
        prefix: "/",
        routes: guest_routes,
    },
];

export default routes;
