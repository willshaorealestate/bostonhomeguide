import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import fs from "fs";
import path from "path";
import ArticleBlock, { articlePhotos, isArticleBlock } from "./ArticleBlock";
import { articles } from "@/data/blogPosts";

const show = (para: string) => render(<ArticleBlock para={para} formatLine={(l) => l} />);

describe("article blocks", () => {
  it("renders a table with a header and one row per line", () => {
    show(":::table Fees\nDocument | Fee\nDeed | $155\nMortgage | $205");
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByRole("rowheader", { name: "Deed" })).toBeTruthy();
    expect(screen.getByText("$205")).toBeTruthy();
  });

  it("renders a photo with its alt text and caption", () => {
    show(":::photo /a.jpeg | A house | Caption here");
    expect(screen.getByAltText("A house").getAttribute("src")).toBe("/a.jpeg");
    expect(screen.getByText("Caption here")).toBeTruthy();
    expect(articlePhotos("Text\n\n:::photo /a.jpeg | A house")).toEqual(["/a.jpeg"]);
  });

  // A block that isn't its own paragraph would show up as raw ":::table" text on the page.
  it("has only well-formed blocks in published and queued posts", () => {
    const queue = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../../content/blog-queue.json"), "utf8"));
    for (const post of [...articles, ...queue]) {
      for (const para of post.content.split("\n\n")) {
        if (para.includes(":::")) {
          expect(isArticleBlock(para), `${post.slug}: ${para.slice(0, 60)}`).toBe(true);
          expect(para.split(":::").length, `${post.slug}: ${para.slice(0, 60)}`).toBe(2);
        }
      }
    }
  });
});
