import type { ChipProps } from "@mui/material";
import type { CvApplicationStatus, GeneratedCvStatus } from "../../api";

export const APP_STATUS_COLOR: Record<CvApplicationStatus, ChipProps["color"]> =
  {
    Draft: "default",
    Ready: "info",
    Applied: "primary",
    Interviewing: "warning",
    Offer: "success",
    Rejected: "error",
    Ghosted: "default",
    Archived: "default",
  };

export const CV_GEN_STATUS_COLOR: Record<
  GeneratedCvStatus,
  ChipProps["color"]
> = {
  Pending: "default",
  FetchingJob: "info",
  Planning: "secondary",
  Generating: "primary",
  RenderingPdf: "warning",
  Completed: "success",
  Failed: "error",
};

export const CV_STATUSES: CvApplicationStatus[] = [
  "Draft",
  "Ready",
  "Applied",
  "Interviewing",
  "Offer",
  "Rejected",
  "Ghosted",
  "Archived",
];

export const APP_STATUS_I18N_KEY = {
  Draft: "common.status.draft",
  Ready: "common.status.ready",
  Applied: "common.status.applied",
  Interviewing: "common.status.interviewing",
  Offer: "common.status.offer",
  Rejected: "common.status.rejected",
  Ghosted: "common.status.ghosted",
  Archived: "common.status.archived",
} as const satisfies Record<CvApplicationStatus, string>;

export const IN_PROGRESS_CV_STATUSES: GeneratedCvStatus[] = [
  "Pending",
  "FetchingJob",
  "Planning",
  "Generating",
  "RenderingPdf",
];
