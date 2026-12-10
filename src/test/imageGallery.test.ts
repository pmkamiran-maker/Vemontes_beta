import { describe, expect, it } from "vitest";
import { cleanGalleryUrls, getProductImages } from "@/data/imageGallery";

describe("Product image galleries", () => {
  it("shows the main image first and does not duplicate it", () => {
    expect(getProductImages({image:"https://example.com/first.jpg",gallery:["https://example.com/first.jpg","https://example.com/second.jpg"]}))
      .toEqual(["https://example.com/first.jpg","https://example.com/second.jpg"]);
  });
  it("rejects dangerous and invalid URLs", () => {
    expect(cleanGalleryUrls(["javascript:alert(1)","//evil.test/image.jpg","http://not-secure.test",undefined,"/brand/image.jpg"]))
      .toEqual(["/brand/image.jpg"]);
  });
  it("limits galleries to twelve photos", () => {
    expect(cleanGalleryUrls(Array.from({length:18}, (_,i)=>"https://example.org/"+i))).toHaveLength(12);
  });
});
