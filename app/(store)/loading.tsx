import Image from "next/image";

/** Storefront navigation: header and footer stay, this branded skeleton shows until the page streams in. */
export default function StoreLoading() {
  const block = "animate-pulse rounded-[24px] bg-soft";
  return (
    <div role="status" aria-busy="true" aria-label="Loading page" className="container-x py-6 sm:py-8">
      <span aria-hidden className="page-progress" />
      <div className={`${block} relative grid h-[clamp(300px,34vw,500px)] place-items-center`}>
        <Image src="/brand/mark.png" alt="" width={64} height={64} className="size-14 opacity-80 motion-safe:animate-float" />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className={`${block} h-56 ${i > 1 ? "hidden sm:block" : ""} ${i > 2 ? "sm:hidden lg:block" : ""}`} />)}
      </div>
    </div>
  );
}
