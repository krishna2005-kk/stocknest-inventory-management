const Url = process.env.REACT_APP_API_URL || "http://localhost:5000/api";
const ServerUrl = Url.replace(/\/api\/?$/, "");

const config = {
    get headers() {
        const token = localStorage.getItem("token");
        return {
            "ngrok-skip-browser-warning": "true",
            "Content-Type": "application/json;charset=UTF-8",
            ...(token ? { token } : {}),
        };
    },
};
export { Url, ServerUrl, config };
