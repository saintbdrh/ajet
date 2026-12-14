"use client";

import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/**
 * A value only the browser knows (a media query, a browser feature). The server and the first render in the browser get
 * `serverValue`, so the HTML matches; the next render reads the browser. `read` must return a primitive.
 */
export function useBrowserValue<T extends boolean | number | string>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(noSubscription, read, () => serverValue);
}
