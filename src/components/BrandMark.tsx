/** Original Vemontes Ashgabat artwork supplied by the store owner. */
export default function BrandMark({ large = false }: { large?: boolean }) {
  return (
    <>
      <img
        className="vm-brand-image"
        src="/brand/vemontes-ashgabat-192.webp"
        srcSet="/brand/vemontes-ashgabat-192.webp 192w, /brand/vemontes-ashgabat-384.webp 384w"
        sizes={large ? "160px" : "56px"}
        width={large ? 160 : 56}
        height={large ? 160 : 56}
        alt=""
        decoding="async"
        loading={large ? "lazy" : "eager"}
      />
      <span className="vm-brand-name">VEMONTES<small>ASHGABAT</small></span>
    </>
  );
}
