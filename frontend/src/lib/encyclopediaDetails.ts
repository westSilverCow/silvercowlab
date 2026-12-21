import {
  ENCYCLOPEDIA_DETAILS_A,
  type EncyclopediaDetailExtension,
} from "@/lib/encyclopediaDetailsA";
import { ENCYCLOPEDIA_DETAILS_B } from "@/lib/encyclopediaDetailsB";

export type { EncyclopediaDetailExtension };

export const ENCYCLOPEDIA_DETAILS: Record<string, EncyclopediaDetailExtension> = {
  ...ENCYCLOPEDIA_DETAILS_A,
  ...ENCYCLOPEDIA_DETAILS_B,
};
