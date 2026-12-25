import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  YAHOO_FINANCE_LIVE_VIDEO_ID,
  YoutubeEmbed,
  youtubeEmbedSrc,
} from "./YoutubeEmbed";

describe("YoutubeEmbed", () => {
  it("embeds the Yahoo Finance live stream by default", () => {
    render(<YoutubeEmbed />);

    const iframe = screen.getByTitle("Yahoo Finance 24/7 Stream");
    expect(iframe).toHaveAttribute(
      "src",
      `https://www.youtube.com/embed/${YAHOO_FINANCE_LIVE_VIDEO_ID}`,
    );
    expect(YAHOO_FINANCE_LIVE_VIDEO_ID).toBe("KQp-e_XQnDE");
  });

  it("embeds a provided video ID", () => {
    render(<YoutubeEmbed videoId="abcdefghijk" title="Sample clip" />);

    expect(screen.getByTitle("Sample clip")).toHaveAttribute(
      "src",
      "https://www.youtube.com/embed/abcdefghijk",
    );
  });

  it("does not render an iframe for an invalid video ID", () => {
    const { container } = render(<YoutubeEmbed videoId="not-a-valid-id" />);

    expect(container.querySelector("iframe")).toBeNull();
    expect(youtubeEmbedSrc("not-a-valid-id")).toBeNull();
  });
});
