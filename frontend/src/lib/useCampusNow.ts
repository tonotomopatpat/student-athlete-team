import { useEffect, useState } from "react";
import { campusNow } from "./time";

export function useCampusNow() {
  const [now, setNow] = useState(campusNow);
  useEffect(() => {
    const refresh = () => setNow(campusNow());
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return now;
}
