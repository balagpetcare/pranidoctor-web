"use client";

import { createContext } from "react";

export const AdminPageFrameContext = createContext<{
  pathname: string;
  portalMode: boolean;
  registerHeader: () => () => void;
} | null>(null);
