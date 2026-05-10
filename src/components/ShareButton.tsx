"use client";

import * as React from "react";
import { Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  scanId: string;
};

export function ShareButton({ scanId }: Props) {
  const [copied, setCopied] = React.useState(false);

  const onClick = async () => {
    const url = new URL(`/view/${scanId}`, window.location.origin).toString();
    // Prefer the native share sheet on mobile when available.
    if (
      typeof navigator !== "undefined" &&
      "share" in navigator &&
      /Mobi|Android/i.test(navigator.userAgent)
    ) {
      try {
        await navigator.share({ url, title: "PropertySplat walkthrough" });
        return;
      } catch {
        // User canceled or share failed — fall through to clipboard.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error("clipboard write failed", err);
    }
  };

  return (
    <Button size="sm" variant="outline" onClick={onClick}>
      {copied ? (
        <>
          <Check className="h-4 w-4" />
          Copied
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" />
          Share
        </>
      )}
    </Button>
  );
}
