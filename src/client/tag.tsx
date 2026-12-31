import type { Severity } from "@/engine/types";
import { SEVERITY } from "@/product/words";

/** A strip of tape that says how serious something is. Always has the word, never colour alone. */
export function Tag({ severity }: { severity: Severity }) { return <span className={`tag ${severity}`}>{SEVERITY[severity].name}</span>; }
