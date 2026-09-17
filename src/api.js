import axios from "axios"
const baseURL =
    process.env.REACT_APP_API_URL || "http://localhost:5000";

if (!localStorage.getItem("sessionId")) {
    localStorage.setItem("sessionId", crypto.randomUUID());
}

const api = axios.create({ 
    baseURL,
    headers: {
        "X-Session-ID": localStorage.getItem("sessionId")
    }
});

export default api;