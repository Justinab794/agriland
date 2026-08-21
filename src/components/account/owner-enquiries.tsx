"use client";

import { useState } from "react";

import { ReportSenderButton } from "@/components/account/report-sender-button";
import { useToast } from "@/components/feedback/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { markEnquiryReadAction } from "@/lib/listings/enquiry-actions";
import type { EnquiryStatus } from "@/lib/listings/types";
import type { EnquiryWithListingTitle } from "@/lib/listings/queries";

const STATUS_VARIANT: Record<EnquiryStatus, "default" | "secondary"> = {
  new: "default",
  read: "secondary",
  closed: "secondary",
};

/**
 * Enquiries received across a user's own listings (Phase 2E). A flat list,
 * not grouped/threaded per listing — matches the "not a chat system"
 * constraint; there is nothing here beyond reading a lead and marking it
 * read.
 */
export function OwnerEnquiries({ enquiries }: { enquiries: EnquiryWithListingTitle[] }) {
  if (enquiries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No enquiries yet. When a buyer contacts you about a listing,
        it&apos;ll show up here.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {enquiries.map((enquiry) => (
        <EnquiryRow key={enquiry.id} enquiry={enquiry} />
      ))}
    </div>
  );
}

function EnquiryRow({ enquiry }: { enquiry: EnquiryWithListingTitle }) {
  const { showToast } = useToast();
  const [status, setStatus] = useState<EnquiryStatus>(enquiry.status);
  const [pending, setPending] = useState(false);

  async function handleMarkRead() {
    setPending(true);
    const result = await markEnquiryReadAction(enquiry.id);
    setPending(false);
    if (result.ok) {
      setStatus("read");
    } else {
      showToast(result.message);
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border/80 px-3 py-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{enquiry.listingTitle}</p>
          <p className="truncate text-xs text-muted-foreground">
            {enquiry.senderName} · {enquiry.senderContact}
          </p>
        </div>
        <Badge variant={STATUS_VARIANT[status]} className="shrink-0">
          {status}
        </Badge>
      </div>
      <p className="text-sm text-foreground">{enquiry.message}</p>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {new Date(enquiry.createdAt).toLocaleDateString()}
          </span>
          <ReportSenderButton senderId={enquiry.senderId} />
        </div>
        {status === "new" && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleMarkRead}
            disabled={pending}
          >
            Mark as read
          </Button>
        )}
      </div>
    </div>
  );
}
