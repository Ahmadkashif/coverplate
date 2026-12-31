import type { ReactNode } from "react";
import { Brand } from "@/client/icons";
export default function Layout({ children }: { children: ReactNode }) { return <div className="door"><a href="/" aria-label="Coverplate home"><Brand /></a>{children}</div>; }
