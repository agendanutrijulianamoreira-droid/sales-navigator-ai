import { usePrivateAssetUrl } from "@/hooks/usePrivateAssetUrl";
export function SlideThumbnail({ url, number }: { url?: string; number: number }) {
  const src = usePrivateAssetUrl(url);
  return src ? <img src={src} alt="" className="h-20 w-full object-cover" /> : <span className="flex h-20 items-center justify-center bg-muted text-2xl font-semibold">{number}</span>;
}