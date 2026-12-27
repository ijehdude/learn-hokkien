import { useEffect } from "react";

export function useTitle(title?: string) {
  useEffect(() => { document.title = title ? `${title} · Learn Hokkien` : "Learn Hokkien"; }, [title]);
}
