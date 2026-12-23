import "@fontsource/vazirmatn/700.css";
import "@fontsource/vazirmatn/800.css";
import "@fontsource/vazirmatn/900.css";
import "./style.css";
import { startApp } from "./app";
import { syncProfile } from "./app/supabase";

const app = document.getElementById("app");
if (app) startApp(app);
void syncProfile();
