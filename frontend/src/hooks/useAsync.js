import { useEffect, useState } from "react";
import { errorMessage } from "../services/api";

/** Run an async loader on mount; returns { data, error, loading }. */
export default function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true }));
    loader()
      .then((data) => !cancelled && setState({ data, error: "", loading: false }))
      .catch((e) => !cancelled && setState({ data: null, error: errorMessage(e), loading: false }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
