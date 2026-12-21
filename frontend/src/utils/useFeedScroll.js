import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

let lastPosition;

// Back can restore the scroll position once the feed has loaded.
export default function useFeedScroll(ready) {
    const { key } = useLocation();
    useLayoutEffect(() => {
        if (!ready) return;
        if (lastPosition?.key === key) window.scrollTo(0, lastPosition.y);
        return () => { lastPosition = { key, y: window.scrollY }; };
    }, [key, ready]);
}
